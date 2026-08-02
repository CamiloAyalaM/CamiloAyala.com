/**
 * Las seis plantillas — sistema "El plano".
 *
 * Cada pieza es una lámina: marcas de registro, cartela de título con código
 * de plano, un lomo con el kicker de canto, y un único ángulo de construcción
 * (84.7°, el de la apertura real del isotipo) como constante silenciosa.
 *
 * Viven aparte de build-social.mjs para poder probarlas con datos fijos: un
 * cambio aquí que rompa un template sale como fallo de prueba y no como un
 * PNG raro que alguien tiene que notar a ojo (mejora E7).
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const P = (p) => resolve(ROOT, p);

// Vectores oficiales de marca. No se recolorean ni se redibujan.
const ISO_DARK = readFileSync(P('public/assets/img/CA-ISO-Black.svg'), 'utf8');
const ISO_LIGHT = readFileSync(P('public/assets/img/CA-ISO-White.svg'), 'utf8');

export const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const gold = (s) => esc(s).replace(/\{([^}]+)\}/g, '<em class="hl">$1</em>');
const mark = (tono) => (tono === 'dark' ? ISO_LIGHT : ISO_DARK)
  .replace(/<\?xml[^>]*\?>\s*/, '')
  .replace('<svg', '<svg class="mark" aria-label="Camilo Ayala"');

const PILARES = {
  1: 'Diseño que decide', 2: 'IA con criterio', 3: 'Dirección y liderazgo',
  4: 'Educación que forma', 5: 'Oficio y trayectoria',
};

/**
 * QA en la pieza ya renderizada, no en el CSS (mejoras C2 y C7).
 * Escribe su veredicto en #qa; export-social.mjs lo lee con --dump-dom.
 * Mirar el CSS no es QA; medir el DOM renderizado sí.
 */
export const QA_SCRIPT = `
<pre id="qa" hidden></pre>
<script>
(function () {
  function lum(c) {
    var f = function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }
  function rgb(s) {
    var m = /rgba?\\(([^)]+)\\)/.exec(s || '');
    if (!m) return null;
    var p = m[1].split(/[,\\s\\/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  function bgOf(el) {
    for (var n = el; n && n !== document.documentElement; n = n.parentElement) {
      var c = rgb(getComputedStyle(n).backgroundColor);
      if (c && c[3] > 0.5) return c;
    }
    return [255, 255, 255, 1];
  }
  var overflow = [], contrast = [];
  document.querySelectorAll('.sig *').forEach(function (el) {
    // El SVG del isotipo lleva un <title> no visible: no es texto de la pieza.
    if (el.closest('svg')) return;
    var name = el.classList.value || el.tagName;
    var txt = (el.textContent || '').trim();
    var direct = Array.prototype.some.call(el.childNodes, function (n) {
      return n.nodeType === 3 && n.textContent.trim();
    });
    var cs = getComputedStyle(el);

    // El desborde que importa es el que el lienzo recorta, no el que
    // line-height deja asomar unos pixeles. .sig tiene overflow:hidden,
    // asi que se compara contra sus bordes reales.
    if (direct && txt) {
      var canvas = el.closest('.sig');
      var cr = canvas.getBoundingClientRect();
      var r = el.getBoundingClientRect();
      var fuera = Math.max(
        cr.left - r.left, r.right - cr.right,
        cr.top - r.top, r.bottom - cr.bottom
      );
      if (fuera > 1) {
        overflow.push({
          sel: name,
          w: Math.round(r.width) + '/' + Math.round(cr.width),
          h: Math.round(fuera) + 'px fuera del lienzo',
          txt: txt.slice(0, 60)
        });
      }
    }
    if (!direct || !txt) return;
    var fg = rgb(cs.color), bg = bgOf(el);
    if (!fg) return;
    if (fg[3] < 1) fg = [0, 1, 2].map(function (i) { return Math.round(fg[3] * fg[i] + (1 - fg[3]) * bg[i]); });
    var a = lum(fg), b = lum(bg);
    var ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    var size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400;
    var need = (size >= 24 || (size >= 18.66 && weight >= 700)) ? 3 : 4.5;
    if (ratio < need) {
      contrast.push({
        sel: name,
        ratio: Math.round(ratio * 100) / 100,
        need: need, size: Math.round(size), txt: txt.slice(0, 60)
      });
    }
  });
  document.getElementById('qa').textContent = JSON.stringify({ overflow: overflow, contrast: contrast });
})();
</script>`;

export function shell(title, body, extraCss = '') {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<link rel="stylesheet" href="../../signature.css">
${extraCss ? `<style>${extraCss}</style>` : ''}
</head><body>
${body}
${QA_SCRIPT}
</body></html>
`;
}

/** Las cuatro marcas de registro, comunes a toda lámina. */
const REG = ['tl', 'tr', 'bl', 'br'].map((c) => `<div class="reg reg--${c}"></div>`).join('');

/** El único ángulo del sistema: 84.7°, la apertura real del isotipo. */
const ANGLE = `<div class="angle"></div><div class="angle-lbl">84.7°</div>`;

const SPINE = (p) => `<div class="spine"><span class="spine-txt">${esc(p.kicker)}</span></div>`;

/** El código de lámina: CA · pilar-plantilla · posición en la tanda. */
function tblock(p, ctx) {
  const codigo = `CA · ${String(p.pilar).padStart(2, '0')} · ${String(ctx.index).padStart(2, '0')}/${String(ctx.total).padStart(2, '0')}`;
  return `
  <div class="tblock-rule"></div>
  <div class="tblock">
    <span class="tblock-code">${esc(codigo)}</span>
    <span class="tblock-pilar">${esc(PILARES[p.pilar] ?? '')}</span>
    ${mark(p.tono)}
  </div>`;
}

function lamina(p, kind, inner, ctx, suffix = '', extra = '') {
  const conCaption = extra.includes('caption');
  return `<div class="sig sig--${kind} sig--${p.tono}${conCaption ? ' sig--has-caption' : ''}" data-slug="${p.slug}${suffix}">
  ${REG}
  ${ANGLE}
  ${SPINE(p)}
  ${inner}
  ${tblock(p, ctx)}
</div>`;
}

function tplPost(p, ctx) {
  return lamina(p, 'post', `
  <div class="field">
    <h1 class="h" style="margin-top:auto">${gold(p.headline)}</h1>
  </div>`, ctx);
}

function tplStat(p, ctx) {
  const s = p.stat;
  const cifra = `${s.prefix ?? ''}${s.n}`;
  const escala = cifra.length >= 7 ? 'sm' : cifra.length >= 5 ? 'md' : 'lg';
  return lamina(p, 'stat', `
  <div class="field">
    <div class="stat-row">
      <span class="stat-n stat-n--${escala}">${esc(cifra)}</span>
      <span class="stat-leader"></span>
      <span class="stat-u">${esc(s.unit)}</span>
    </div>
    <div class="stat-l">${esc(s.label)}</div>
  </div>
  <div class="caption">${esc(s.source)}</div>`, ctx, '', 'caption');
}

function tplQuote(p, ctx) {
  // El tamaño responde a la longitud real de la cita — una columna de 40ch
  // a 52px desborda si la cita pasa de unos 90 caracteres.
  const len = p.quote.text.length;
  const talla = len > 140 ? ' h--sm' : len > 90 ? ' h--md' : '';
  return lamina(p, 'quote', `
  <div class="field">
    <div class="note">
      <span class="note-dot">&rdquo;</span>
      <div class="note-body">
        <blockquote class="h${talla}">${gold(p.quote.text.replace(p.quote.hl, `{${p.quote.hl}}`))}</blockquote>
        <div class="note-attr">Camilo Ayala Monje</div>
      </div>
    </div>
  </div>`, ctx);
}

function tplStory(p, ctx) {
  return lamina(p, 'story', `
  <div class="field">
    <h1 class="h" style="margin-top:auto">${gold(p.headline)}</h1>
  </div>`, ctx);
}

function tplBanner(p, ctx) {
  return `<div class="sig sig--banner sig--${p.tono}" data-slug="${p.slug}">
  ${REG}
  <div class="field">
    <h1 class="h">${gold(p.headline)}</h1>
  </div>
  <div style="position:absolute;right:64px;top:50%;transform:translateY(-50%)">${mark(p.tono)
    .replace('class="mark"', 'class="mark" style="width:64px"')}</div>
</div>`;
}

/** El carrusel alterna tonos lámina a lámina: nunca dos oscuras seguidas. */
function tplCarousel(p, ctx) {
  const alt = p.tono === 'dark' ? 'paper' : 'dark';
  const total = p.slides.length + 1;

  const scale = (actual) => `<div class="scale">
    ${Array.from({ length: total }, (_, i) =>
      `<span class="scale-tick${i === actual ? ' scale-tick--on' : ''}"></span>`).join('')}
    <span class="scale-n">${String(actual + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}</span>
  </div>`;

  const portada = lamina(p, 'carousel', `
  <div class="field">
    ${scale(0)}
    <h1 class="h" style="margin-top:auto">${gold(p.headline)}</h1>
  </div>`, { ...ctx, index: ctx.index }, '-00');

  const laminas = p.slides.map((s, i) => {
    const tono = i % 2 === 0 ? alt : p.tono;
    return lamina({ ...p, tono }, 'carousel', `
  <div class="field">
    ${scale(i + 1)}
    <h2 class="h" style="font-size:56px;margin:auto 0 0">${gold(s.t)}</h2>
    <p class="lead" style="margin-top:24px">${esc(s.d)}</p>
  </div>`, ctx, `-${s.n}`);
  });

  return [portada, ...laminas].join('\n');
}

export const PLANTILLAS = { post: tplPost, stat: tplStat, quote: tplQuote, carousel: tplCarousel, story: tplStory, banner: tplBanner };
