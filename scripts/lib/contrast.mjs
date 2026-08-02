/** Cálculo de contraste WCAG 2.1. Compartido por check-contrast.mjs (rampa)
 *  y export-social.mjs (piezas ya renderizadas). */

/** '#rgb' | '#rrggbb' | 'rgb(r,g,b)' | 'rgba(r,g,b,a)' -> [r,g,b,a] 0-255 / 0-1 */
export function parseColor(str) {
  const s = String(str).trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16)).concat(1);
  m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) return [1, 3, 5].map((i) => parseInt(m[1].slice(i - 1, i + 1), 16)).concat(1);
  m = /^rgba?\(([^)]+)\)$/i.exec(s);
  if (m) {
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  return null;
}

/** Compone un color con alfa sobre un fondo opaco. */
export function flatten([r, g, b, a], bg) {
  if (a >= 1) return [r, g, b, 1];
  return [0, 1, 2].map((i) => Math.round(a * [r, g, b][i] + (1 - a) * bg[i])).concat(1);
}

export function relativeLuminance([r, g, b]) {
  const f = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(fg, bg) {
  const a = relativeLuminance(fg);
  const b = relativeLuminance(bg);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

/** Umbral WCAG AA según tamaño y peso del texto. */
export function requiredRatio({ fontSizePx, fontWeight }) {
  const large = fontSizePx >= 24 || (fontSizePx >= 18.66 && Number(fontWeight) >= 700);
  return large ? 3.0 : 4.5;
}
