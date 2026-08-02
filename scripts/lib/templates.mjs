/**
 * Las seis plantillas — sistema "El plano".
 *
 * Cada pieza es una lámina: marcas de registro, cartela con firma e invitación
 * a seguir, un lomo con el kicker de canto. Los carruseles llevan además una
 * portada y una contraportada con jerarquía propia — lockup completo, no una
 * lámina más — porque una tapa se ve distinta del contenido que presenta.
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
const LOGO_DARK = readFileSync(P('public/assets/img/CA-Logo-Black.svg'), 'utf8');
const LOGO_LIGHT = readFileSync(P('public/assets/img/CA-Logo-White.svg'), 'utf8');

// Ruta relativa desde social/parrilla/html/*.html hasta public/assets/img/.
const IMG = (archivo) => `../../../public/assets/img/${archivo}`;

const HANDLE = 'linkedin.com/in/camiloayalam';

export const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const gold = (s) => esc(s).replace(/\{([^}]+)\}/g, '<em class="hl">$1</em>');

const mark = (tono, cls = 'mark') => (tono === 'dark' ? ISO_LIGHT : ISO_DARK)
  .replace(/<\?xml[^>]*\?>\s*/, '')
  .replace('<svg', `<svg class="${cls}" aria-label="Camilo Ayala"`);

/** El lockup completo (isotipo + logotipo) — solo para portada y contraportada. */
const lockup = (tono, cls) => (tono === 'dark' ? LOGO_LIGHT : LOGO_DARK)
  .replace(/<\?xml[^>]*\?>\s*/, '')
  .replace('<svg', `<svg class="${cls}" aria-label="Camilo Ayala Monje"`);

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

const SPINE = (p) => `<div class="spine"><span class="spine-txt">${esc(p.kicker)}</span></div>`;

/** La cartela: firma + invitación a seguir. Vive en toda pieza que no sea
 * portada o contraportada de carrusel — esas tienen su propio cierre. */
function tblock(tono) {
  return `
  <div class="tblock-rule"></div>
  <div class="tblock">
    <span class="tblock-name">Camilo Ayala Monje</span>
    <span class="tblock-cta">Sígueme · ${esc(HANDLE)}</span>
    ${mark(tono)}
  </div>`;
}

function lamina(p, kind, inner, suffix = '', extra = '') {
  const conCaption = extra.includes('caption');
  return `<div class="sig sig--${kind} sig--${p.tono}${conCaption ? ' sig--has-caption' : ''}" data-slug="${p.slug}${suffix}">
  ${REG}
  ${SPINE(p)}
  ${inner}
  ${tblock(p.tono)}
</div>`;
}

/** Fondo fotográfico opcional. p.foto es un nombre de archivo en public/assets/img/. */
function fondoFoto(p) {
  if (!p.foto) return '';
  return `<div class="bg-photo" style="background-image:url('${IMG(p.foto)}')"></div>`;
}

function tplPost(p) {
  return lamina(p, 'post', `
  ${fondoFoto(p)}
  <div class="field">
    <h1 class="h" style="margin-top:auto">${gold(p.headline)}</h1>
  </div>`);
}

function tplStat(p) {
  const s = p.stat;
  const cifra = `${s.prefix ?? ''}${s.n}`;
  const escala = cifra.length >= 7 ? 'sm' : cifra.length >= 5 ? 'md' : 'lg';
  return lamina(p, 'stat', `
  ${fondoFoto(p)}
  <div class="field">
    <div class="stat-row">
      <span class="stat-n stat-n--${escala}">${esc(cifra)}</span>
      <span class="stat-leader"></span>
      <span class="stat-u">${esc(s.unit)}</span>
    </div>
    <div class="stat-l">${esc(s.label)}</div>
  </div>
  <div class="caption">${esc(s.source)}</div>`, '', 'caption');
}

function tplQuote(p) {
  // El tamaño responde a la longitud real de la cita — una columna a 52px
  // desborda si la cita pasa de unos 90 caracteres.
  const len = p.quote.text.length;
  const talla = len > 140 ? ' h--sm' : len > 90 ? ' h--md' : '';
  return lamina(p, 'quote', `
  ${fondoFoto(p)}
  <div class="field">
    <div class="note">
      <span class="note-dot">&rdquo;</span>
      <div class="note-body">
        <blockquote class="h${talla}">${gold(p.quote.text.replace(p.quote.hl, `{${p.quote.hl}}`))}</blockquote>
        <div class="note-attr">Camilo Ayala Monje</div>
      </div>
    </div>
  </div>`);
}

function tplStory(p) {
  return lamina(p, 'story', `
  ${fondoFoto(p)}
  <div class="field">
    <h1 class="h" style="margin-top:auto">${gold(p.headline)}</h1>
  </div>`);
}

function tplBanner(p) {
  return `<div class="sig sig--banner sig--${p.tono}" data-slug="${p.slug}">
  ${REG}
  <div class="field">
    <h1 class="h">${gold(p.headline)}</h1>
  </div>
  <div style="position:absolute;right:64px;top:50%;transform:translateY(-50%)">${mark(p.tono)
    .replace('class="mark"', 'class="mark" style="width:64px"')}</div>
</div>`;
}

/**
 * Portada de carrusel — jerarquía de tapa: lockup completo arriba, titular a
 * escala de cartel abajo, foto de fondo opcional. Sin lomo ni cartela: una
 * portada no es una lámina más.
 */
function tplCoverCarousel(p) {
  return `<div class="sig sig--carousel sig--${p.tono}" data-slug="${p.slug}-00">
  ${REG}
  ${fondoFoto(p)}
  ${lockup(p.tono, 'cover-lockup')}
  <div class="cover">
    <div class="cover-eyebrow">${esc(p.kicker)}</div>
    <h1 class="cover-title">${gold(p.headline)}</h1>
    <div class="cover-n">${p.slides.length} ideas · desliza para ver todas</div>
  </div>
</div>`;
}

/** Contraportada — el cierre invita a seguir, con el lockup completo. */
function tplBackCarousel(p) {
  return `<div class="sig sig--carousel sig--dark" data-slug="${p.slug}-99">
  ${REG}
  <div class="back">
    ${lockup('dark', 'back-lockup')}
    <div class="back-h">Sígueme para más ideas como esta.</div>
    <p class="back-sub">Escribo sobre diseño, IA con criterio y dirección — con casos reales, no fórmulas.</p>
    <span class="back-handle">${esc(HANDLE)}</span>
  </div>
</div>`;
}

/** El carrusel alterna tonos lámina a lámina: nunca dos oscuras seguidas.
 * La barra de escala numera solo el contenido — portada y contraportada
 * tienen su propio carácter y no compiten por un número de página. */
function tplCarousel(p) {
  const alt = p.tono === 'dark' ? 'paper' : 'dark';
  const total = p.slides.length;

  const scale = (i) => `<div class="scale">
    ${Array.from({ length: total }, (_, k) =>
      `<span class="scale-tick${k === i ? ' scale-tick--on' : ''}"></span>`).join('')}
    <span class="scale-n">${String(i + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}</span>
  </div>`;

  const laminas = p.slides.map((s, i) => {
    const tono = i % 2 === 0 ? alt : p.tono;
    return lamina({ ...p, tono }, 'carousel', `
  <div class="field">
    ${scale(i)}
    <div style="margin:auto 0">
      <h2 class="h" style="font-size:56px">${gold(s.t)}</h2>
      <p class="lead" style="margin-top:24px">${esc(s.d)}</p>
    </div>
  </div>`, `-${s.n}`);
  });

  return [tplCoverCarousel(p), ...laminas, tplBackCarousel(p)].join('\n');
}

export const PLANTILLAS = { post: tplPost, stat: tplStat, quote: tplQuote, carousel: tplCarousel, story: tplStory, banner: tplBanner };
