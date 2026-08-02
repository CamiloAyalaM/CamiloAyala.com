#!/usr/bin/env node
/**
 * Lo publicado en LinkedIn alimenta el blog del sitio (mejora C8).
 *
 * Escribe src/data/linkedin-posts.json, que src/data/blog.ts importa. Se emite
 * JSON y no TypeScript a propósito: los datos son datos, y así el sitio conserva
 * su interfaz y sus funciones sin que este script tenga que generar código.
 *
 * Además arregla algo del sitio: hoy cada tarjeta del blog enlaza al perfil
 * genérico. Con la URL real de cada publicación, enlaza al post.
 *
 * Solo sincroniza piezas marcadas `blog: true` Y ya publicadas.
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
const metricasPath = P('social/parrilla/metricas.json');
const metricas = existsSync(metricasPath) ? JSON.parse(readFileSync(metricasPath, 'utf8')) : { registros: [] };
const porSlug = new Map((metricas.registros ?? []).map((r) => [r.slug, r]));

const PERFIL = 'https://www.linkedin.com/in/camiloayalam/';

/** Primera frase del caption, como resumen. */
function excerpt(caption) {
  const parrafos = caption.split('\n').filter(Boolean);
  let t = parrafos[0];
  if (t.length < 90 && parrafos[1]) t += ' ' + parrafos[1];
  return t.length > 200 ? t.slice(0, 197).trimEnd() + '…' : t;
}

/** Titular legible: el de la pieza sin las llaves del acento, o la cita. */
function titulo(p) {
  if (p.headline) return p.headline.replace(/[{}]/g, '');
  if (p.quote) return p.quote.text.split(':')[0].trim() + '.';
  if (p.stat) return `${p.stat.prefix ?? ''}${p.stat.n} ${p.stat.unit}: ${p.stat.label}`;
  return p.slug;
}

const salida = [];
for (const e of calendario.entradas) {
  const p = piezas.piezas.find((x) => x.slug === e.slug);
  if (!p?.blog) continue;

  const st = status.piezas?.[p.slug];
  if (!st?.publicada) continue; // nada entra al sitio antes de estar publicado

  const m = porSlug.get(p.slug);
  salida.push({
    id: p.slug,
    title: titulo(p),
    date: `${e.fecha}T${e.hora}:00-05:00`,
    excerpt: excerpt(p.caption),
    tags: p.hashtags,
    reactions: m?.reacciones ?? 0,
    featured: p.pilar === 1 || p.pilar === 2,
    url: st.url ?? PERFIL,
  });
}

salida.sort((a, b) => b.date.localeCompare(a.date));

writeFileSync(
  P('src/data/linkedin-posts.json'),
  JSON.stringify(salida, null, 2) + '\n',
);

console.log(`linkedin-posts.json: ${salida.length} publicaciones sincronizadas al sitio.`);
if (!salida.length) {
  console.log('Ninguna pieza está publicada todavía; el sitio conserva sus posts actuales.');
}
