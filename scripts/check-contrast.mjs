#!/usr/bin/env node
/**
 * Valida la rampa de marca contra WCAG AA.
 *
 * Dos comprobaciones, no una:
 *   1. Los pares declarados alcanzan su razón mínima.
 *   2. Los fallos ESPERADOS siguen fallando. Si --gold empezara a pasar AA para
 *      texto pequeño, la razón de existir de --gold-ink desaparecería y el CSS
 *      del sitio estaría documentando algo falso. Eso también es un error.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseColor, contrastRatio } from './lib/contrast.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(readFileSync(resolve(ROOT, 'tokens/tokens.json'), 'utf8'));
const rgb = (name) => parseColor(tokens.color[name].value).slice(0, 3);

let failed = 0;
console.log('Pares declarados\n');
for (const p of tokens.contrast.pairs) {
  const r = contrastRatio(rgb(p.fg), rgb(p.bg));
  const ok = r >= p.min;
  if (!ok) failed++;
  console.log(
    `  ${ok ? 'OK  ' : 'FALLA'} ${r.toFixed(2)}:1 (min ${p.min})  ` +
      `${p.fg} sobre ${p.bg} — ${p.use}`,
  );
}

console.log('\nFallos esperados (deben seguir fallando)\n');
for (const e of tokens.contrast.expectedFailures) {
  const r = contrastRatio(rgb(e.fg), rgb(e.bg));
  const stillFails = r < e.atMin;
  if (!stillFails) failed++;
  console.log(
    `  ${stillFails ? 'OK  ' : 'FALLA'} ${r.toFixed(2)}:1 (< ${e.atMin})  ` +
      `${e.fg} sobre ${e.bg}`,
  );
  console.log(`        ${e.reason}`);
}

// Hallazgos del sitio en producción. No hacen fallar este validador — las piezas
// no los heredan — pero se reportan cada vez para que no se olviden.
if (tokens.contrast.siteFindings?.length) {
  console.log('\nHallazgos del sitio (advertencia, no bloquean las piezas)\n');
  for (const f of tokens.contrast.siteFindings) {
    const r = contrastRatio(rgb(f.fg), rgb(f.bg));
    console.log(`  AVISO ${r.toFixed(2)}:1 (min ${f.min})  ${f.fg} sobre ${f.bg}`);
    console.log(`        ${f.note}`);
  }
}

if (failed) {
  console.error(`\n${failed} comprobación(es) de contraste no pasaron.`);
  process.exit(1);
}
console.log('\nContraste de las piezas conforme.');
