#!/usr/bin/env node
/**
 * Snapshot de las seis plantillas (mejora E7).
 *
 * Se prueban con datos FIJOS, no con piezas.json: así editar el contenido de una
 * tanda no ensucia los snapshots, y solo un cambio real en una plantilla los
 * mueve. Antes, romper un template solo se descubría mirando el PNG.
 *
 *   node scripts/__tests__/templates.snapshot.mjs              # verifica
 *   node scripts/__tests__/templates.snapshot.mjs --actualizar # acepta cambios
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLANTILLAS, shell, esc, gold } from '../lib/templates.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const SNAP = join(AQUI, '__snapshots__');
const actualizar = process.argv.includes('--actualizar');

const base = { slug: 'fixture', pilar: 1, kicker: 'Kicker de prueba', tono: 'light' };

const FIXTURES = {
  post: { ...base, template: 'post', headline: 'Un titular con una palabra en {dorado}.' },
  stat: {
    ...base, template: 'stat', tono: 'dark',
    stat: { n: '115.000', prefix: '', unit: 'visitantes', label: 'a una exposición', source: 'Fuente de prueba.' },
  },
  'stat-corto': {
    ...base, slug: 'fixture-corto', template: 'stat',
    stat: { n: '770', prefix: '+', unit: 'consultas', label: 'a la investigación', source: 'Fuente de prueba.' },
  },
  quote: {
    ...base, template: 'quote', tono: 'dark',
    quote: { text: 'Una cita de prueba con un tramo resaltado dentro.', hl: 'tramo resaltado' },
  },
  carousel: {
    ...base, template: 'carousel', tono: 'paper', headline: 'Portada del {carrusel}.',
    slides: Array.from({ length: 7 }, (_, i) => ({
      n: String(i + 1).padStart(2, '0'), t: `Lámina ${i + 1}.`, d: 'Bajada de la lámina.',
    })),
  },
  story: { ...base, template: 'story', headline: 'Historia con {acento}.' },
  banner: { ...base, template: 'banner', tono: 'dark', headline: 'Portada de {perfil}.' },
};

/* Comprobaciones de forma, además del snapshot. */
const INVARIANTES = [
  ['el acento dorado se marca con <em class="hl">', (h, f) =>
    !/\{[^}]+\}/.test(JSON.stringify(f.headline ?? '')) || h.includes('<em class="hl">')],
  ['el isotipo va en la pieza', (h) => h.includes('class="mark"')],
  ['no quedan llaves sin resolver', (h) => !/>[^<]*\{[a-záéíóúñ]/i.test(h)],
  ['el lienzo lleva su clase de tono', (h, f) => h.includes(`sig--${f.tono}`)],
  ['el carrusel trae portada con lockup completo', (h, f) =>
    f.template !== 'carousel' || (h.includes('cover-lockup') && h.includes('cover-title'))],
  ['el carrusel trae contraportada con CTA', (h, f) =>
    f.template !== 'carousel' || (h.includes('back-lockup') && h.includes('back-handle'))],
];

mkdirSync(SNAP, { recursive: true });

let fallos = 0, nuevos = 0, ok = 0;

for (const [nombre, fixture] of Object.entries(FIXTURES)) {
  const html = shell(nombre, PLANTILLAS[fixture.template](fixture));

  for (const [desc, fn] of INVARIANTES) {
    if (!fn(html, fixture)) {
      console.error(`  ✗ ${nombre}: ${desc}`);
      fallos++;
    }
  }

  const hash = createHash('sha256').update(html).digest('hex').slice(0, 16);
  const archivo = join(SNAP, `${nombre}.html`);

  if (!existsSync(archivo) || actualizar) {
    writeFileSync(archivo, html);
    console.log(`  ${existsSync(archivo) && actualizar ? '~' : '+'} ${nombre} (${hash})`);
    nuevos++;
    continue;
  }

  const previo = readFileSync(archivo, 'utf8');
  if (previo === html) {
    ok++;
  } else {
    const a = previo.split('\n'), b = html.split('\n');
    const i = a.findIndex((l, k) => l !== b[k]);
    console.error(`  ✗ ${nombre}: la plantilla cambió en la línea ${i + 1}`);
    console.error(`      antes:  ${(a[i] ?? '').trim().slice(0, 100)}`);
    console.error(`      ahora:  ${(b[i] ?? '').trim().slice(0, 100)}`);
    fallos++;
  }
}

/* gold() y esc() son la base de todo: se prueban sueltas. */
const unidad = [
  ['esc escapa <', esc('<b>') === '&lt;b&gt;'],
  ['esc escapa &', esc('a & b') === 'a &amp; b'],
  ['gold envuelve la palabra', gold('a {b} c') === 'a <em class="hl">b</em> c'],
  ['gold escapa antes de dorar', gold('<x> {y}') === '&lt;x&gt; <em class="hl">y</em>'],
  ['gold tolera texto sin llaves', gold('sin acento') === 'sin acento'],
];
for (const [desc, pasa] of unidad) {
  if (!pasa) { console.error(`  ✗ ${desc}`); fallos++; } else ok++;
}

console.log(`\n${ok} pasaron · ${nuevos} escritos · ${fallos} fallaron`);
if (fallos) {
  console.error('Si el cambio es intencional: node scripts/__tests__/templates.snapshot.mjs --actualizar');
  process.exit(1);
}
