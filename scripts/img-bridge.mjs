#!/usr/bin/env node
/**
 * Puente de imágenes hacia el composer de LinkedIn.
 *
 * LinkedIn no expone un input[type=file] en su composer y su CSP bloquea
 * fetch/XHR/iframe hacia localhost. La vuelta: este servidor sirve los archivos,
 * se abre en una pestaña emergente con un clic real del usuario (window.open
 * exige gesto humano) y esa pestaña reenvía los binarios a la pestaña de
 * LinkedIn por postMessage. Allí se arma un DataTransfer y se dispara un evento
 * paste sintético sobre el editor.
 *
 * Genérico: para otra cuenta solo cambia ROOTS.
 *
 *   node scripts/img-bridge.mjs [--port=8787]
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, dirname, join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOTS = [resolve(ROOT, 'social/parrilla/export')];
const PORT = Number((process.argv.find((a) => a.startsWith('--port=')) ?? '').split('=')[1] || 8787);

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.pdf': 'application/pdf', '.webp': 'image/webp' };

/** Solo sirve archivos que estén realmente dentro de ROOTS. */
function resolverSeguro(nombre) {
  const limpio = basename(nombre);
  for (const r of ROOTS) {
    const f = join(r, limpio);
    if (f.startsWith(r) && existsSync(f)) return f;
  }
  return null;
}

const PAGINA_PUENTE = `<!doctype html><meta charset="utf-8">
<title>Puente de imágenes</title>
<style>
 body{font:15px/1.5 -apple-system,system-ui,sans-serif;margin:0;display:grid;place-items:center;
      height:100vh;background:#0a0a0a;color:#f5f5f7}
 .c{text-align:center;max-width:32ch}
 b{color:#c9a14a}
</style>
<div class="c"><p>Enviando <b id="n">…</b> a LinkedIn.</p><p id="s">Esta pestaña se cierra sola.</p></div>
<script>
(async function () {
  var files = (new URLSearchParams(location.search).get('files') || '').split(',').filter(Boolean);
  document.getElementById('n').textContent = files.join(', ');
  if (!window.opener) { document.getElementById('s').textContent = 'Sin pestaña de origen.'; return; }
  var payload = [];
  for (var i = 0; i < files.length; i++) {
    var r = await fetch('/f/' + encodeURIComponent(files[i]));
    var b = await r.blob();
    payload.push({ name: files[i], type: b.type, buf: await b.arrayBuffer() });
  }
  // El destino es la pestaña de LinkedIn; se acota en vez de usar '*'.
  window.opener.postMessage({ __caBridge: true, files: payload }, 'https://www.linkedin.com');
  document.getElementById('s').textContent = 'Enviado. Puedes cerrar.';
})();
</script>`;

/** Se inyecta UNA vez por sesión de navegador en la pestaña de LinkedIn. */
const LISTENER = `
var ORIGEN = 'http://localhost:${PORT}';

window.addEventListener('message', function (ev) {
  // Este handler pega archivos en el composer, así que solo escucha al puente.
  // Sin esta comprobación, cualquier ventana capaz de hacer postMessage a la
  // pestaña de LinkedIn podría inyectar adjuntos.
  if (ev.origin !== ORIGEN) return;
  var d = ev.data;
  if (!d || !d.__caBridge) return;
  if (!Array.isArray(d.files)) return;
  // El editor correcto es el del diálogo abierto. LinkedIn instancia varios
  // .ql-editor ocultos (cajas de comentario de otros posts): un querySelector
  // genérico pega la imagen en el lugar equivocado.
  var ed = document.querySelector('[role="dialog"] .ql-editor');
  if (!ed) { console.warn('[puente] no hay composer abierto'); return; }
  var dt = new DataTransfer();
  d.files.forEach(function (f) {
    dt.items.add(new File([f.buf], f.name, { type: f.type }));
  });
  ed.focus();
  ed.dispatchEvent(new ClipboardEvent('paste', {
    clipboardData: dt, bubbles: true, cancelable: true,
  }));
  console.log('[puente] pegados', d.files.length, 'archivo(s)');
});

// window.open exige un gesto humano: por eso un botón real y no una llamada directa.
if (!document.getElementById('ca-bridge-btn')) {
  var b = document.createElement('button');
  b.id = 'ca-bridge-btn';
  b.textContent = 'Enviar imagen';
  b.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:99999;padding:12px 20px;' +
    'border:0;border-radius:999px;background:#b6903a;color:#fff;font:600 14px system-ui;cursor:pointer';
  b.onclick = function () {
    var f = window.__caBridgeFiles || [];
    window.open('http://localhost:${PORT}/bridge?files=' + encodeURIComponent(f.join(',')), '_blank', 'width=420,height=320');
  };
  document.body.appendChild(b);
}
`;

createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const cors = { 'Access-Control-Allow-Origin': '*' };

  if (url.pathname === '/bridge') {
    res.writeHead(200, { ...cors, 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(PAGINA_PUENTE);
  }

  if (url.pathname === '/listener.js') {
    res.writeHead(200, { ...cors, 'Content-Type': 'text/javascript; charset=utf-8' });
    return res.end(LISTENER);
  }

  if (url.pathname.startsWith('/f/')) {
    const f = resolverSeguro(decodeURIComponent(url.pathname.slice(3)));
    if (!f) { res.writeHead(404, cors); return res.end('no existe'); }
    res.writeHead(200, { ...cors, 'Content-Type': MIME[extname(f)] ?? 'application/octet-stream' });
    return res.end(readFileSync(f));
  }

  const disponibles = ROOTS.flatMap((r) => (existsSync(r) ? readdirSync(r) : []));
  res.writeHead(200, { ...cors, 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ puerto: PORT, raices: ROOTS, archivos: disponibles }, null, 2));
}).listen(PORT, () => {
  const n = ROOTS.flatMap((r) => (existsSync(r) ? readdirSync(r) : [])).length;
  console.log(`Puente en http://localhost:${PORT} — ${n} archivo(s) en export/`);
  console.log('');
  console.log('En la pestaña de LinkedIn, una vez por sesión de navegador:');
  console.log(`  fetch('http://localhost:${PORT}/listener.js').then(r=>r.text()).then(eval)`);
  console.log('');
  console.log('Luego, por cada pieza:');
  console.log('  1. Abre el composer ("Crear publicación").');
  console.log('  2. window.__caBridgeFiles = ["mi-pieza.png"]');
  console.log('  3. Clic REAL en el botón "Enviar imagen" de abajo a la derecha.');
  console.log('  4. Cierra la pestaña emergente y escribe el caption con el teclado.');
  console.log('  5. Reloj -> clic REAL en el día -> verifica el banner "Publicando ..." antes de programar.');
});
