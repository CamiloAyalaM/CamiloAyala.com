#!/usr/bin/env node
/**
 * piezas.json -> social/parrilla/html/
 *
 * Antes de emitir nada, valida. La regla heredada «nunca una métrica o cita
 * inventada» aquí no es una recomendación al modelo: es una comprobación que
 * rompe el build (mejora C1).
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const P = (p) => resolve(ROOT, p);
const read = (p) => JSON.parse(readFileSync(P(p), 'utf8'));

const piezas = read('social/parrilla/piezas.json');
const calendario = read('social/parrilla/calendario.json');
const banco = read('social/datos-verificados.json');
const tokens = read('tokens/tokens.json');

import { PLANTILLAS, shell } from './lib/templates.mjs';

const errors = [];
const warns = [];

/* ══════════════════════════ validación ══════════════════════════ */

const LISTA_NEGRA = [
  'nadie habla de esto', 'hilo 🧵', 'guarda este post', 'la ia llegó para quedarse',
  'el futuro es hoy', 'reinventarse o morir', 'zona de confort', 'cambio de paradigma',
  'game changer', 'disruptivo', 'sinergia', 'profundicemos',
  'no se trata solo de', 'en un mundo cada vez más', 'vertiginoso',
  'abierto a nuevas oportunidades', 'busco nuevos retos', 'en búsqueda de nuevos',
];

/** Cifras que cualquier pieza puede usar sin declararlas. */
function baseAllowed() {
  const s = new Set();
  for (let y = 1400; y <= 2100; y++) s.add(String(y)); // años
  for (let n = 1; n <= 12; n++) { s.add(String(n)); s.add(String(n).padStart(2, '0')); }
  return s;
}

/** Extrae de un texto todo lo que parezca una cifra citable. */
function numericTokens(text) {
  const out = [];
  const re = /\d[\d.,]*(?:\s?[%]|[KMkm]\b)?/g;
  let m;
  while ((m = re.exec(text))) out.push(m[0].replace(/\s/g, '').replace(/[.,]$/, ''));
  return out;
}

const hechoPorId = new Map(banco.hechos.map((h) => [h.id, h]));
const citasPorTexto = new Set(banco.citasPropias.map((c) => c.text ?? c.texto));
const prohibidas = new Set();
for (const r of banco.requierenConfirmacion ?? []) {
  for (const t of numericTokens(r.texto)) prohibidas.add(t);
}

function textoDeLaPieza(p) {
  const partes = [p.caption ?? '', p.headline ?? ''];
  if (p.stat) partes.push(p.stat.n, p.stat.unit, p.stat.label, p.stat.source);
  if (p.quote) partes.push(p.quote.text);
  for (const s of p.slides ?? []) partes.push(s.n, s.t, s.d);
  return partes.filter(Boolean).join('\n');
}

function validar(p) {
  const id = p.slug ?? '(sin slug)';

  // Un campo obligatorio ausente debe salir como error de validación, con el
  // resto de las piezas revisadas, no como un TypeError que aborta la corrida.
  if (!p.slug) errors.push('[?] una pieza no tiene slug.');
  if (typeof p.caption !== 'string' || !p.caption.trim()) {
    errors.push(`[${id}] falta el caption, o no es texto.`);
    return;
  }
  if (!PLANTILLAS[p.template]) {
    errors.push(`[${id}] plantilla desconocida: "${p.template}".`);
    return;
  }
  if (!p.tono) errors.push(`[${id}] falta el tono.`);
  if (!p.kicker) errors.push(`[${id}] falta el kicker.`);
  if (p.template === 'stat' && !p.stat) errors.push(`[${id}] plantilla stat sin bloque "stat".`);
  if (p.template === 'quote' && !p.quote) errors.push(`[${id}] plantilla quote sin bloque "quote".`);
  if (p.template === 'carousel' && !Array.isArray(p.slides)) errors.push(`[${id}] carrusel sin láminas.`);
  if (['post', 'story', 'banner', 'carousel'].includes(p.template) && !p.headline) {
    errors.push(`[${id}] plantilla ${p.template} sin headline.`);
  }

  const permitidas = baseAllowed();

  for (const pid of p.proofs ?? []) {
    const h = hechoPorId.get(pid);
    if (!h) { errors.push(`[${id}] proof desconocido: "${pid}"`); continue; }
    for (const c of h.cifras) for (const t of numericTokens(c)) permitidas.add(t);
  }
  // El propio dato de una pieza stat debe estar respaldado por sus proofs.
  const texto = textoDeLaPieza(p);

  for (const tok of numericTokens(texto)) {
    if (prohibidas.has(tok)) {
      errors.push(
        `[${id}] la cifra "${tok}" está en requiereConfirmacion del banco: no se publica ` +
        `hasta que exista fuente comprobable.`,
      );
    } else if (!permitidas.has(tok)) {
      errors.push(
        `[${id}] cifra sin respaldo: "${tok}". Añádela a social/datos-verificados.json ` +
        `con su fuente, o declara el proof correspondiente en la pieza.`,
      );
    }
  }

  if (p.quote && !citasPorTexto.has(p.quote.text)) {
    errors.push(`[${id}] la cita no está en citasPropias del banco.`);
  }

  const low = texto.toLowerCase();
  for (const frase of LISTA_NEGRA) {
    if (low.includes(frase)) errors.push(`[${id}] lista negra: "${frase}"`);
  }

  if ((p.hashtags ?? []).length > 3) errors.push(`[${id}] más de 3 hashtags.`);

  const emojis = (p.caption.match(/\p{Extended_Pictographic}/gu) ?? []).length;
  if (emojis > 1) errors.push(`[${id}] ${emojis} emojis; el máximo es 1.`);

  if (!Array.isArray(p.hashtags)) errors.push(`[${id}] hashtags debe ser una lista.`);

  const rangos = { post: [900, 1300], stat: [400, 700], quote: [300, 500], carousel: [500, 800], story: [200, 400], banner: [0, 400] };
  const [lo, hi] = rangos[p.template] ?? [0, 3000];
  const n = p.caption.length;
  if (n < lo || n > hi) {
    warns.push(`[${id}] caption de ${n} caracteres; para ${p.template} se esperan ${lo}–${hi}.`);
  }

  if (p.template === 'carousel') {
    const k = (p.slides ?? []).length;
    if (k < 7 || k > 9) errors.push(`[${id}] carrusel con ${k} láminas; deben ser 7–9.`);
    for (const s of p.slides ?? []) {
      const w = s.t.split(/\s+/).length;
      if (w > 12) errors.push(`[${id}] lámina ${s.n}: titular de ${w} palabras (máx 12).`);
    }
  }

  const enCalendario = calendario.entradas.some((e) => e.slug === p.slug);
  if (!enCalendario) errors.push(`[${id}] no está en calendario.json.`);
}

piezas.piezas.forEach(validar);

for (const e of calendario.entradas) {
  if (!piezas.piezas.some((p) => p.slug === e.slug)) {
    errors.push(`[calendario] "${e.slug}" no existe en piezas.json.`);
  }
}

// Ángulos ya publicados (mejora C5).
const angulosPath = P('social/ANGULOS.md');
if (existsSync(angulosPath)) {
  const previos = readFileSync(angulosPath, 'utf8');
  for (const p of piezas.piezas) {
    if (previos.includes(`\`${p.slug}\``)) {
      errors.push(`[${p.slug}] ese ángulo ya está en ANGULOS.md. No se repite entre tandas.`);
    }
  }
}

// Deriva de voz: la primera tanda de esta parrilla sonaba a "gurú de LinkedIn"
// — 7 de 8 piezas cerraban en pregunta retórica y repetían el mismo arco
// anécdota→lección. Camilo lo señaló y quedó documentado en la skill de
// copywriting; esto lo convierte en comprobación, no solo en instrucción.
const conCaption = piezas.piezas.filter((p) => typeof p.caption === 'string' && p.caption.trim());
const preguntas = conCaption.filter((p) => p.caption.trim().endsWith('?'));
if (preguntas.length > Math.ceil(conCaption.length * 0.15)) {
  warns.push(
    `${preguntas.length}/${conCaption.length} captions terminan en pregunta retórica ` +
    `(máx recomendado ~1 de cada 8): ${preguntas.map((p) => p.slug).join(', ')}. ` +
    `Es la firma más reconocible de un texto genérico — variar el cierre.`,
  );
}
const antitesis = conCaption.filter((p) => /\bno fue\b[^.]*\bfue\b/i.test(p.caption));
if (antitesis.length > 1) {
  warns.push(
    `la construcción "no fue X, fue Y" aparece en ${antitesis.length} piezas: ` +
    `${antitesis.map((p) => p.slug).join(', ')}. Reescribir salvo en una.`,
  );
}

// Mezcla de pilares.
const objetivo = { 1: 25, 2: 25, 3: 20, 4: 15, 5: 15 };
const total = piezas.piezas.length;
const cuenta = {};
for (const p of piezas.piezas) cuenta[p.pilar] = (cuenta[p.pilar] ?? 0) + 1;
const mezcla = Object.entries(objetivo).map(([k, v]) => {
  const real = Math.round(((cuenta[k] ?? 0) / total) * 100);
  if (Math.abs(real - v) > 15) warns.push(`pilar ${k}: ${real}% de la tanda, objetivo ${v}%.`);
  return `P${k} ${real}%/${v}%`;
}).join('  ');

/* ══════════════════════════ emisión ══════════════════════════ */

if (errors.length) {
  console.error('\nEl build no emitió nada. Errores:\n');
  for (const e of errors) console.error('  ✗ ' + e);
  console.error('');
  process.exit(1);
}

const OUT = P('social/parrilla/html');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// Salto de página para que el carrusel se imprima a PDF, una lámina por página.
const PAGEBREAK = '.sig{page-break-after:always;break-after:page}@page{size:1080px 1350px;margin:0}';

// El código de lámina (mejora del sistema visual) usa la posición real en la
// tanda programada, no el orden en que se escribieron las piezas.
const ordenCalendario = [...calendario.entradas].sort((a, b) => a.fecha.localeCompare(b.fecha));
const totalTanda = ordenCalendario.length;

for (const p of piezas.piezas) {
  const posicion = ordenCalendario.findIndex((e) => e.slug === p.slug) + 1;
  const ctx = { index: posicion || 1, total: totalTanda };
  const html = shell(p.slug, PLANTILLAS[p.template](p, ctx), p.template === 'carousel' ? PAGEBREAK : '');
  writeFileSync(resolve(OUT, `${p.slug}.html`), html);
}

writeFileSync(
  resolve(OUT, '_manifiesto.json'),
  JSON.stringify(
    piezas.piezas.map((p) => {
      const cal = calendario.entradas.find((e) => e.slug === p.slug);
      return {
        slug: p.slug, template: p.template, tono: p.tono, pilar: p.pilar,
        canvas: tokens.canvas[p.template],
        paginas: p.template === 'carousel' ? p.slides.length + 1 : 1,
        fecha: cal.fecha, hora: cal.hora, via: cal.via,
      };
    }),
    null, 2,
  ),
);

for (const w of warns) console.warn('  ! ' + w);
console.log(`\n${piezas.piezas.length} piezas emitidas en social/parrilla/html/`);
console.log(`mezcla de pilares: ${mezcla}`);
