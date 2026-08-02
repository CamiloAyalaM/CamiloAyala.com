#!/usr/bin/env node
/**
 * Verifica que lo programado en LinkedIn coincida con calendario.json (mejora C3).
 *
 * El procedimiento anterior era «scrollea la lista completa contando entradas»,
 * y ya produjo un error real: se programó el 14 en vez del 15. Contar a ojo no
 * es verificar.
 *
 * Flujo:
 *   1. En LinkedIn, abre "Ver todas las publicaciones programadas".
 *   2. Corre en la consola el extractor que imprime `--extractor`.
 *   3. Guarda su salida en social/parrilla/programados.json
 *   4. node scripts/verify-scheduled.mjs
 *
 * Sale con código 1 si falta algo, sobra algo o una fecha no cuadra.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const P = (p) => resolve(ROOT, p);

const EXTRACTOR = `
/* Pega esto en la consola de la pestaña de publicaciones programadas.
   Scrollea hasta el final primero: LinkedIn carga la lista de forma perezosa. */
copy(JSON.stringify([...document.querySelectorAll('[data-urn], li')]
  .map(function (el) {
    var t = (el.innerText || '').trim();
    var m = /(\\d{1,2})\\s+de\\s+([a-záéíóú]+)(?:\\s+de\\s+(\\d{4}))?[^\\d]*(\\d{1,2}):(\\d{2})/i.exec(t);
    if (!m) return null;
    var meses = ['enero','febrero','marzo','abril','mayo','junio','julio',
                 'agosto','septiembre','octubre','noviembre','diciembre'];
    var mes = meses.indexOf(m[2].toLowerCase());
    if (mes < 0) return null;
    var anio = m[3] || String(new Date().getFullYear());
    return {
      fecha: anio + '-' + String(mes + 1).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0'),
      hora: String(m[4]).padStart(2, '0') + ':' + m[5],
      texto: t.slice(0, 120).replace(/\\s+/g, ' ')
    };
  })
  .filter(Boolean), null, 2));
console.log('Copiado al portapapeles. Pégalo en social/parrilla/programados.json');
`;

if (process.argv.includes('--extractor')) {
  console.log(EXTRACTOR);
  process.exit(0);
}

const calendario = JSON.parse(readFileSync(P('social/parrilla/calendario.json'), 'utf8'));
const piezas = JSON.parse(readFileSync(P('social/parrilla/piezas.json'), 'utf8'));
const progPath = P('social/parrilla/programados.json');

if (!existsSync(progPath)) {
  console.error('Falta social/parrilla/programados.json.');
  console.error('Genera el extractor con:  node scripts/verify-scheduled.mjs --extractor');
  process.exit(1);
}
const programados = JSON.parse(readFileSync(progPath, 'utf8'));

const usados = new Set();
const problemas = [];

/** Casa cada entrada del calendario con lo que LinkedIn tiene programado. */
const esperadas = [];
for (const e of calendario.entradas) {
  const pieza = piezas.piezas.find((p) => p.slug === e.slug);
  if (!pieza) {
    // Se reporta y se sigue: la salida debe ser la lista completa de
    // discrepancias, no la primera que aparezca.
    problemas.push(`[${e.slug}] está en calendario.json pero no existe en piezas.json.`);
    continue;
  }
  esperadas.push({ ...e, pieza });
}

for (const e of esperadas) {
  // Primero por fecha y hora; luego se confirma con las primeras palabras del caption.
  const idx = programados.findIndex(
    (p, i) => !usados.has(i) && p.fecha === e.fecha && p.hora === e.hora,
  );
  if (idx === -1) {
    const mismaFecha = programados.filter((p) => p.fecha === e.fecha);
    if (mismaFecha.length) {
      problemas.push(
        `[${e.slug}] esperada el ${e.fecha} a las ${e.hora}; ` +
        `en LinkedIn está a las ${mismaFecha.map((p) => p.hora).join(', ')}.`,
      );
    } else {
      problemas.push(`[${e.slug}] no aparece programada para el ${e.fecha} ${e.hora}.`);
    }
    continue;
  }
  usados.add(idx);

  const inicio = (e.pieza.caption ?? '').split('\n')[0].slice(0, 24).toLowerCase();
  const texto = (programados[idx].texto ?? '').toLowerCase();
  if (inicio && !texto.includes(inicio.slice(0, 16))) {
    problemas.push(
      `[${e.slug}] el ${e.fecha} hay algo programado, pero su texto no coincide. ` +
      `Esperado: «${inicio}…» — encontrado: «${(programados[idx].texto ?? '').slice(0, 40)}…»`,
    );
  }
}

const sobrantes = programados.filter((_, i) => !usados.has(i));
for (const s of sobrantes) {
  problemas.push(`[sobra] hay algo programado el ${s.fecha} ${s.hora} que no está en el calendario: «${(s.texto ?? '').slice(0, 50)}…»`);
}

// Estado de las piezas (mejora E3).
const statusPath = P('social/parrilla/STATUS.json');
if (existsSync(statusPath) && !problemas.length) {
  const status = JSON.parse(readFileSync(statusPath, 'utf8'));
  for (const e of esperadas) {
    if (status.piezas?.[e.slug]) {
      status.piezas[e.slug].estado = 'programada';
      status.piezas[e.slug].programada = `${e.fecha}T${e.hora}:00`;
    }
  }
  writeFileSync(statusPath, JSON.stringify(status, null, 2) + '\n');
}

console.log(`Calendario: ${esperadas.length} piezas · LinkedIn: ${programados.length} programadas`);
if (problemas.length) {
  console.error(`\n${problemas.length} discrepancia(s):\n`);
  for (const p of problemas) console.error('  ✗ ' + p);
  console.error('');
  process.exit(1);
}
console.log(`${esperadas.length} de ${esperadas.length} coinciden en fecha, hora y texto.`);
