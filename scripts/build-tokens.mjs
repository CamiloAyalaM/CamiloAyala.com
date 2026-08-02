#!/usr/bin/env node
/**
 * tokens.json -> tokens/build/tokens.css
 *
 * Las piezas sociales no pueden importar src/styles/global.css: ese archivo trae
 * el layout entero del sitio. Este script emite solo las variables de marca, en
 * un CSS que signature.css y las plantillas cargan.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(readFileSync(resolve(ROOT, 'tokens/tokens.json'), 'utf8'));

const lines = [
  '/* Generado por scripts/build-tokens.mjs — no editar a mano.',
  `   Fuente: tokens/tokens.json (a su vez extraído de ${tokens.meta.source}). */`,
  ':root {',
];

for (const [name, t] of Object.entries(tokens.color)) {
  lines.push(`  --${name}: ${t.value};${t.comment ? ` /* ${t.comment} */` : ''}`);
}

// Tintes derivados del dorado, tal como los usa el sitio.
const gold = tokens.color.gold.value;
const rgb = [1, 3, 5].map((i) => parseInt(gold.slice(i, i + 2), 16));
for (const a of [0.08, 0.15, 0.25]) {
  lines.push(`  --gold${String(a).slice(2)}: rgba(${rgb.join(', ')}, ${a});`);
}

lines.push(`  --display: '${tokens.font.display.value}', system-ui, sans-serif;`);
lines.push(`  --sans: '${tokens.font.sans.value}', system-ui, sans-serif;`);
for (const [k, v] of Object.entries(tokens.radius)) lines.push(`  --r-${k}: ${v};`);
lines.push('}');

// @font-face apuntando a las fuentes ya auto-hospedadas del sitio.
for (const key of ['display', 'sans']) {
  const f = tokens.font[key];
  for (const file of f.files) {
    lines.push(
      '',
      '@font-face {',
      `  font-family: '${f.value}';`,
      '  font-style: normal;',
      `  font-weight: ${Math.min(...f.weights)} ${Math.max(...f.weights)};`,
      '  font-display: block;',
      `  src: url('../../public/assets/fonts/${file}') format('woff2');`,
      '}',
    );
  }
}

const out = resolve(ROOT, 'tokens/build/tokens.css');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, lines.join('\n') + '\n');
console.log(`tokens.css escrito: ${Object.keys(tokens.color).length} colores, 2 familias tipográficas`);
