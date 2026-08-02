#!/usr/bin/env node
/**
 * piezas.json + calendario.json + STATUS.json -> PARRILLA.md
 *
 * La versión legible de la tanda: lo que Camilo revisa antes de aprobar y lo que
 * tiene al lado cuando programa. El JSON es para las máquinas.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const P = (p) => resolve(ROOT, p);
const read = (p) => JSON.parse(readFileSync(P(p), 'utf8'));

const piezas = read('social/parrilla/piezas.json');
const calendario = read('social/parrilla/calendario.json');
const statusPath = P('social/parrilla/STATUS.json');
const status = existsSync(statusPath) ? JSON.parse(readFileSync(statusPath, 'utf8')) : { piezas: {} };

const PILARES = {
  1: 'Diseño que decide', 2: 'IA con criterio', 3: 'Dirección y liderazgo',
  4: 'Educación que forma', 5: 'Oficio y trayectoria',
};

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const dia = (iso) => DIAS[new Date(iso + 'T12:00:00Z').getUTCDay()];

const out = [
  `# Parrilla ${piezas.meta.tanda}`,
  '',
  `${piezas.piezas.length} piezas · publicación a las ${calendario.meta.hora} ` +
  `(${calendario.meta.zona})`,
  '',
  '| # | Fecha | Día | Formato | Pilar | Vía | Estado |',
  '|---|---|---|---|---|---|---|',
];

const ordenadas = calendario.entradas
  .map((e) => ({ e, p: piezas.piezas.find((x) => x.slug === e.slug) }))
  .sort((a, b) => a.e.fecha.localeCompare(b.e.fecha));

ordenadas.forEach(({ e, p }, i) => {
  const st = status.piezas?.[p.slug];
  const estado = st?.publicada ? 'publicada' : st?.programada ? 'programada' : st?.estado ?? 'sin exportar';
  out.push(`| ${i + 1} | ${e.fecha} | ${dia(e.fecha)} | \`${p.template}\` | ${p.pilar} | ${e.via} | ${estado} |`);
});

out.push('', '---', '');

for (const { e, p } of ordenadas) {
  const st = status.piezas?.[p.slug];
  out.push(
    `## ${e.fecha} · ${p.template} · ${PILARES[p.pilar]}`,
    '',
    `**slug:** \`${p.slug}\` · **tono:** ${p.tono} · **vía:** ${e.via}` +
    (st?.archivo ? ` · **archivo:** \`${st.archivo}\`` : ''),
    '',
  );

  if (p.headline) out.push(`**Titular de la pieza:** ${p.headline.replace(/\{([^}]+)\}/g, '**$1**')}`, '');
  if (p.stat) out.push(`**Dato:** ${p.stat.prefix ?? ''}${p.stat.n} ${p.stat.unit} — ${p.stat.label}`, '', `*Fuente:* ${p.stat.source}`, '');
  if (p.quote) out.push(`> ${p.quote.text}`, '');
  if (p.slides) {
    out.push('**Láminas:**', '');
    for (const s of p.slides) out.push(`${s.n}. **${s.t}** — ${s.d}`);
    out.push('');
  }

  out.push('**Caption:**', '', '```', p.caption, '```', '');
  out.push(`**Hashtags:** ${p.hashtags.map((h) => '#' + h).join(' ')}`, '');
  if (p.proofs?.length) out.push(`**Respaldo:** ${p.proofs.map((x) => `\`${x}\``).join(', ')}`, '');
  out.push('---', '');
}

writeFileSync(P('social/parrilla/PARRILLA.md'), out.join('\n'));
console.log(`PARRILLA.md escrita: ${ordenadas.length} piezas.`);
