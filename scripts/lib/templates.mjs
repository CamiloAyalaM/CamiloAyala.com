/**
 * Las seis plantillas. Viven aparte de build-social.mjs para poder probarlas
 * con datos fijos: un cambio aquí que rompa un template sale como fallo de
 * prueba y no como un PNG raro que alguien tiene que notar a ojo (mejora E7).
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

function canvas(p, kind, inner, i = '') {
  return `<div class="sig sig--${kind} sig--${p.tono}" data-slug="${p.slug}${i}">
  <div class="cut-ring" style="width:760px;height:760px;right:-190px;bottom:-230px"></div>
  ${inner}
</div>`;
}

const cabecera = (p) => `<div class="tag">${esc(p.kicker)}</div>`;
const pie = (p, extra = '') => `<div class="foot">
    <div class="src">${extra}</div>
    ${mark(p.tono)}
  </div>`;

function tplPost(p) {
  return canvas(p, 'post', `
  ${cabecera(p)}
  <div style="margin:auto 0">
    <h1 class="h">${gold(p.headline)}</h1>
    <hr class="cut-rule cut-rule--short" style="margin-top:44px">
  </div>
  ${pie(p, 'camiloayala.com')}`);
}

function tplStat(p) {
  const s = p.stat;
  // La unidad va en su propia línea. Inline fue exactamente el fallo que
  // LogiMiles documentó: una unidad larga desborda el lienzo.
  const cifra = `${s.prefix ?? ''}${s.n}`;
  const escala = cifra.length >= 7 ? 'sm' : cifra.length >= 5 ? 'md' : 'lg';
  return canvas(p, 'stat', `
  ${cabecera(p)}
  <div style="margin-top:auto">
    <div class="stat-n stat-n--${escala}">${esc(cifra)}</div>
    <div class="stat-u">${esc(s.unit)}</div>
    <div class="stat-l">${esc(s.label)}</div>
  </div>
  <hr class="cut-rule cut-rule--short" style="margin:40px 0">
  ${pie(p, esc(s.source))}`);
}

function tplQuote(p) {
  return canvas(p, 'quote', `
  ${cabecera(p)}
  <div style="margin:auto 0">
    <div class="quote-mark">&ldquo;</div>
    <blockquote class="h">${gold(p.quote.text.replace(p.quote.hl, `{${p.quote.hl}}`))}</blockquote>
  </div>
  ${pie(p, 'Camilo Ayala Monje')}`);
}

function tplStory(p) {
  return canvas(p, 'story', `
  ${cabecera(p)}
  <h1 class="h" style="margin-top:64px">${gold(p.headline)}</h1>
  ${pie(p, 'camiloayala.com')}`);
}

function tplBanner(p) {
  return canvas(p, 'banner', `
  <div style="display:flex;align-items:center;justify-content:space-between;gap:48px;height:100%">
    <div>
      ${cabecera(p)}
      <h1 class="h" style="margin-top:18px">${gold(p.headline)}</h1>
    </div>
    ${mark(p.tono)}
  </div>`);
}

/** El carrusel alterna tonos lámina a lámina: nunca dos oscuras seguidas. */
function tplCarousel(p) {
  const alt = p.tono === 'dark' ? 'paper' : 'dark';
  const portada = canvas({ ...p }, 'carousel', `
  ${cabecera(p)}
  <h1 class="h" style="margin-top:auto">${gold(p.headline)}</h1>
  <hr class="cut-rule cut-rule--short" style="margin:40px 0">
  ${pie(p, 'Camilo Ayala Monje · camiloayala.com')}`, '-00');

  const laminas = p.slides.map((s, i) => {
    const tono = i % 2 === 0 ? alt : p.tono;
    return canvas({ ...p, tono }, 'carousel', `
  <div class="slide-n">${esc(s.n)} / ${String(p.slides.length).padStart(2, '0')}</div>
  <h2 class="h" style="font-size:62px;margin-top:auto">${gold(s.t)}</h2>
  <p class="lead" style="margin-top:28px;max-width:30ch">${esc(s.d)}</p>
  ${pie({ ...p, tono }, '')}`, `-${s.n}`);
  });

  return [portada, ...laminas].join('\n');
}

export const PLANTILLAS = { post: tplPost, stat: tplStat, quote: tplQuote, carousel: tplCarousel, story: tplStory, banner: tplBanner };

