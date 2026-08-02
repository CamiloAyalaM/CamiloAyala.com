#!/usr/bin/env node
/**
 * html/ -> export/*.png  (y *.pdf para los carruseles)
 *
 * Antes de rasterizar lee el veredicto de QA que la propia página calculó sobre
 * el DOM renderizado, y falla si hay desbordes de texto (C2) o contraste
 * insuficiente (C7). El QA humano sigue existiendo; deja de ser la primera línea
 * de defensa.
 *
 * Idempotencia por hash de contenido (C6): si el HTML no cambió, no se re-exporta.
 *
 *   node scripts/export-social.mjs [--force] [--only=slug]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const P = (p) => resolve(ROOT, p);
const HTML = P('social/parrilla/html');
const OUT = P('social/parrilla/export');
const STATUS = P('social/parrilla/STATUS.json');

const args = process.argv.slice(2);
const force = args.includes('--force');
const only = (args.find((a) => a.startsWith('--only=')) ?? '').split('=')[1];

const CHROME = [
  process.env.CHROME_BIN,
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].find((p) => p && existsSync(p));

if (!CHROME) {
  console.error('No encuentro Chrome. Define CHROME_BIN con la ruta al binario.');
  process.exit(1);
}

const manifiesto = JSON.parse(readFileSync(join(HTML, '_manifiesto.json'), 'utf8'));
const status = existsSync(STATUS) ? JSON.parse(readFileSync(STATUS, 'utf8')) : { piezas: {} };
status.piezas ??= {};

mkdirSync(OUT, { recursive: true });

const chrome = (extra, file) =>
  execFileSync(CHROME, [
    '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--virtual-time-budget=4000',
    '--allow-file-access-from-files', '--font-render-hinting=none',
    ...extra, `file://${file}`,
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });

/**
 * --window-size no es el viewport: Chrome descuenta su propio cromo. Aquí son
 * 87px; en otra versión o en macOS puede ser otro. En vez de fijar el número,
 * se mide una vez por corrida con una página sonda. Así el export sale del
 * tamaño exacto en cualquier máquina.
 */
function calibrar() {
  const probe = join(tmpdir(), `sig-probe-${process.pid}.html`);
  writeFileSync(probe, '<script>document.title=innerWidth+"x"+innerHeight</script>');
  const dom = chrome(['--window-size=1000,1000', '--dump-dom'], probe);
  rmSync(probe, { force: true });
  const m = /<title>(\d+)x(\d+)<\/title>/.exec(dom);
  if (!m) return { dx: 0, dy: 0 };
  return { dx: 1000 - Number(m[1]), dy: 1000 - Number(m[2]) };
}

const chromeOffset = calibrar();
if (chromeOffset.dx || chromeOffset.dy) {
  console.log(`cromo de Chrome: ${chromeOffset.dx}x${chromeOffset.dy}px, compensado`);
}

const problemas = [];
let exportadas = 0, saltadas = 0;

for (const m of manifiesto) {
  if (only && m.slug !== only) continue;

  const file = join(HTML, `${m.slug}.html`);
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16);
  const prev = status.piezas[m.slug];
  const destino = m.template === 'carousel' ? `${m.slug}.pdf` : `${m.slug}.png`;

  if (!force && prev?.hash === hash && existsSync(join(OUT, destino))) {
    saltadas++;
    continue;
  }

  // 1. QA sobre el DOM renderizado.
  const dom = chrome([`--window-size=${m.canvas.w + chromeOffset.dx},${m.canvas.h + chromeOffset.dy}`, '--dump-dom'], file);
  // Tolerante con cómo cada versión de Chrome serialice el atributo hidden
  // (hidden, hidden="", hidden="hidden") y con el orden de los atributos.
  const qm = /<pre\b[^>]*\bid=["']?qa["']?[^>]*>([\s\S]*?)<\/pre>/i.exec(dom);
  if (!qm) {
    problemas.push(`[${m.slug}] el QA no corrió; la página no se renderizó bien.`);
    continue;
  }
  const qa = JSON.parse(qm[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));

  for (const o of qa.overflow) {
    problemas.push(`[${m.slug}] desborde en .${o.sel}: ${o.w} ancho, ${o.h} alto — «${o.txt}»`);
  }
  for (const c of qa.contrast) {
    problemas.push(`[${m.slug}] contraste ${c.ratio}:1 (necesita ${c.need}) en .${c.sel} a ${c.size}px — «${c.txt}»`);
  }
  if (qa.overflow.length || qa.contrast.length) continue;

  // 2. Rasterizado.
  const { w, h } = m.canvas;
  if (m.template === 'carousel') {
    chrome([`--print-to-pdf=${join(OUT, destino)}`, '--no-pdf-header-footer'], file);
  } else {
    chrome([
      `--screenshot=${join(OUT, destino)}`,
      `--window-size=${w + chromeOffset.dx},${h + chromeOffset.dy}`,
    ], file);
  }

  status.piezas[m.slug] = {
    hash,
    estado: 'exportada',
    archivo: destino,
    paginas: m.paginas,
    exportada: new Date().toISOString(),
    programada: prev?.programada ?? null,
    publicada: prev?.publicada ?? null,
    urn: prev?.urn ?? null,
  };
  exportadas++;
  console.log(`  ${destino}`);
}

writeFileSync(STATUS, JSON.stringify(status, null, 2) + '\n');

if (problemas.length) {
  console.error(`\nQA falló en ${problemas.length} punto(s):\n`);
  for (const p of problemas) console.error('  ✗ ' + p);
  console.error('\nCorrige la pieza y vuelve a correr. No se exportó nada de lo que falló.\n');
  process.exit(1);
}

console.log(`\n${exportadas} exportadas, ${saltadas} sin cambios.`);
console.log('Ahora abre TODOS los archivos de social/parrilla/export/, no una muestra.');
