#!/usr/bin/env node
/**
 * Cierra el bucle: qué rindió (mejora C4).
 *
 * El sistema producía y programaba, pero nada leía el resultado. Sin esto la
 * tanda número diez cuesta lo mismo que la primera y no es mejor.
 *
 * Nota honesta: LinkedIn orienta su API de estadísticas a organizaciones, no a
 * perfiles personales. Así que este script NO scrapea nada: genera
 * social/parrilla/metricas.json con los campos listos y, en cuanto Camilo los
 * llena desde el panel (dos minutos), cruza el desempeño por pilar, plantilla y
 * tono, y escribe INFORME.md. La skill de copywriting lo lee antes de la
 * siguiente tanda.
 *
 *   node scripts/metrics.mjs            # crea o actualiza la plantilla
 *   node scripts/metrics.mjs --informe  # solo regenera INFORME.md
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const P = (p) => resolve(ROOT, p);
const read = (p) => JSON.parse(readFileSync(P(p), 'utf8'));

const piezas = read('social/parrilla/piezas.json');
const calendario = read('social/parrilla/calendario.json');
const mPath = P('social/parrilla/metricas.json');

const PILARES = {
  1: 'Diseño que decide', 2: 'IA con criterio', 3: 'Dirección y liderazgo',
  4: 'Educación que forma', 5: 'Oficio y trayectoria',
};

const soloInforme = process.argv.includes('--informe');
const previas = existsSync(mPath) ? JSON.parse(readFileSync(mPath, 'utf8')) : { registros: [] };
const porSlug = new Map((previas.registros ?? []).map((r) => [r.slug, r]));

const huerfanas = calendario.entradas.filter(
  (e) => !piezas.piezas.some((x) => x.slug === e.slug),
);
if (huerfanas.length) {
  console.error('calendario.json referencia piezas que no existen en piezas.json:');
  for (const e of huerfanas) console.error(`  ✗ ${e.slug} (${e.fecha})`);
  process.exit(1);
}

const registros = calendario.entradas.map((e) => {
  const p = piezas.piezas.find((x) => x.slug === e.slug);
  const prev = porSlug.get(e.slug) ?? {};
  return {
    slug: e.slug,
    fecha: e.fecha,
    pilar: p.pilar,
    template: p.template,
    tono: p.tono,
    // A rellenar desde el panel de LinkedIn. null = todavía sin datos.
    impresiones: prev.impresiones ?? null,
    reacciones: prev.reacciones ?? null,
    comentarios: prev.comentarios ?? null,
    compartidos: prev.compartidos ?? null,
    clicsEnlace: prev.clicsEnlace ?? null,
    visitasPerfil: prev.visitasPerfil ?? null,
    conversaciones: prev.conversaciones ?? null,
    nota: prev.nota ?? '',
  };
});

// Con --informe no se toca metricas.json: solo se regenera el informe a partir
// de lo que ya haya, para no pisar datos recién escritos a mano.
if (!soloInforme) {
  writeFileSync(mPath, JSON.stringify({
    $comment: 'Rellena impresiones/reacciones/... desde el panel de LinkedIn. ' +
              'Lo que de verdad importa es "conversaciones": mensajes cualificados que nacieron de la pieza.',
    actualizado: new Date().toISOString().slice(0, 10),
    registros,
  }, null, 2) + '\n');
}

/* ── informe ── */

const conDatos = registros.filter((r) => r.impresiones != null);
const eng = (r) => {
  const i = r.impresiones || 0;
  if (!i) return null;
  return ((r.reacciones ?? 0) + (r.comentarios ?? 0) + (r.compartidos ?? 0)) / i;
};

const out = [
  `# Informe — ${piezas.meta.tanda}`,
  '',
  `Generado el ${new Date().toISOString().slice(0, 10)}. ` +
  `${conDatos.length} de ${registros.length} piezas con datos.`,
  '',
];

if (!conDatos.length) {
  out.push(
    '## Todavía sin datos',
    '',
    'Abre `social/parrilla/metricas.json` y rellena los campos desde el panel de',
    'LinkedIn (Publicaciones → cada post → Ver estadísticas). Son dos minutos.',
    '',
    'El campo que más pesa no es `impresiones`: es **`conversaciones`**, los',
    'mensajes cualificados que nacieron de la pieza. El alcance es un medio; el',
    'objetivo son conversaciones con decisores.',
    '',
  );
} else {
  const agrupar = (clave, etiquetas) => {
    const g = {};
    for (const r of conDatos) {
      const k = r[clave];
      (g[k] ??= []).push(r);
    }
    const filas = Object.entries(g).map(([k, rs]) => {
      const imp = rs.reduce((a, r) => a + (r.impresiones ?? 0), 0);
      const conv = rs.reduce((a, r) => a + (r.conversaciones ?? 0), 0);
      const e = rs.map(eng).filter((x) => x != null);
      const media = e.length ? e.reduce((a, b) => a + b, 0) / e.length : 0;
      return { k: etiquetas?.[k] ?? k, n: rs.length, imp, media, conv };
    }).sort((a, b) => b.media - a.media);
    return filas;
  };

  for (const [titulo, clave, etiquetas] of [
    ['Por pilar', 'pilar', PILARES],
    ['Por plantilla', 'template', null],
    ['Por tono', 'tono', null],
  ]) {
    out.push(`## ${titulo}`, '', '| | Piezas | Impresiones | Engagement | Conversaciones |', '|---|---|---|---|---|');
    for (const f of agrupar(clave, etiquetas)) {
      out.push(`| ${f.k} | ${f.n} | ${f.imp.toLocaleString('es-CO')} | ${(f.media * 100).toFixed(1)}% | ${f.conv} |`);
    }
    out.push('');
  }

  const orden = [...conDatos].sort((a, b) => (eng(b) ?? 0) - (eng(a) ?? 0));
  out.push('## Piezas, de mejor a peor', '', '| Pieza | Pilar | Formato | Engagement |', '|---|---|---|---|');
  for (const r of orden) {
    out.push(`| \`${r.slug}\` | ${r.pilar} | ${r.template} | ${((eng(r) ?? 0) * 100).toFixed(1)}% |`);
  }
  out.push('');

  out.push(
    '## Qué hacer con esto',
    '',
    `- El pilar que mejor rindió fue **${agrupar('pilar', PILARES)[0].k}**: sube su peso en la siguiente tanda.`,
    `- El formato más eficaz fue **\`${agrupar('template')[0].k}\`**.`,
    '- Un ángulo que rindió admite una variante en otro formato seis semanas después (mejora E6).',
    '',
  );
}

writeFileSync(P('social/parrilla/INFORME.md'), out.join('\n'));
if (soloInforme) {
  console.log(`metricas.json intacto · ${conDatos.length} de ${registros.length} piezas con datos`);
} else {
  console.log(`metricas.json: ${registros.length} registros (${conDatos.length} con datos)`);
}
console.log('INFORME.md regenerado.');
