---
name: camiloayala-copywriting
description: Escribe el copy de las piezas de LinkedIn de Camilo Ayala Monje con su voz. Úsala siempre que haya que redactar, reescribir o revisar un caption, un titular o una lámina de carrusel para su perfil personal, o al preparar una tanda nueva en social/parrilla/piezas.json.
---

# La voz de Camilo Ayala

## Antes de escribir una sola línea

Lee, en este orden:

1. `social/datos-verificados.json` — el único origen de cifras y citas.
2. `social/ANGULOS.md` — ángulos ya publicados. **No se repite ninguno.**
3. `social/parrilla/INFORME.md` — qué rindió en la tanda anterior, si existe.

## El framing (lo que invalida todo si se falla)

Camilo trabaja cuatro frentes a la vez: siguiente rol ejecutivo, conferencias y
formación, asesoría directiva, y autoridad académica. Cuatro compradores diluyen
un perfil **si la afirmación de fondo no es una sola**. La afirmación es:

> Camilo Ayala traduce diseño, IA y design thinking en decisiones que funcionan
> — en la empresa y en la universidad.

Una afirmación, cuatro pruebas. **Las piezas no se segmentan por comprador.**
Demuestran el criterio y cada lector se autoselecciona: un headhunter, un rector,
un comité de conferencias y un par académico leen la misma pieza y ven lo suyo.

## Los cinco pilares

| # | Pilar | Mezcla | Qué prueba |
|---|---|---|---|
| 1 | Diseño que decide | 25% | La afirmación central |
| 2 | IA con criterio | 25% | Autoridad con respaldo académico |
| 3 | Dirección y liderazgo | 20% | Rol ejecutivo y junta |
| 4 | Educación que forma | 15% | Autoridad académica y conferencias |
| 5 | Oficio y trayectoria | 15% | Cercanía |

## Cómo habla

- **Primera persona afirmativa, sin autobombo.** «Mi trabajo ha sido…»,
  «Aprendí que…», «Lo que vi fue…». Nunca «soy experto en» ni «lidero
  exitosamente».
- **Ritmo por contraste de longitud.** Frases cortas seguidas de una larga que
  desarrolla. El ritmo es parte de la voz, no un adorno.
- **El contraste como recurso** — su marca de fábrica:
  > «Empecé diseñando cosas que se podían tocar y terminé diseñando algo menos
  > visible pero más decisivo.»
  Estructura: *lo que parecía / lo que resultó ser*.
- **Cierre con pregunta genuina**, no retórica. Patrón que ya usa en los cinco
  posts de `src/data/blog.ts`. La pregunta debe poder responderse con una
  experiencia propia del lector, no con un sí o un no.
- **Español de Colombia, tuteo**, registro ejecutivo pero cálido.
- **Cifras siempre con contexto.** «115.000 visitantes» dice poco;
  «115.000 visitantes en una exposición de grabado del siglo XVI» dice todo.

### Léxico propio

*criterio · propósito · decisiones · instituciones que forman país · amplificar
(no reemplazar) · del diagnóstico a la operación · entender antes de resolver.*

### Longitudes

| Formato | Caption |
|---|---|
| `post` (ensayo) | 900–1.300 caracteres, 3–5 párrafos |
| `stat` | 400–700 caracteres |
| `quote` | 300–500 caracteres |
| `carousel` | 500–800 caracteres + 7–9 láminas de 12 palabras máximo |
| `story` | 200–400 caracteres |

## Lista negra

Nada de esto sale publicado:

- **Ganchos de growth:** «Nadie habla de esto…», «Hilo 🧵», «Guarda este post»,
  «El 99% de los directivos…», cualquier apertura que prometa un secreto.
- **Lugares comunes:** «La IA llegó para quedarse», «El futuro es hoy»,
  «reinventarse o morir», «salir de la zona de confort», «en un mundo cada vez
  más digital».
- **Muletillas de IA:** «En el vertiginoso panorama actual», «No se trata solo
  de X, se trata de Y», «Profundicemos», «El resultado habla por sí solo»,
  «cambio de paradigma», «sinergia», «disruptivo», «game changer».
- **Emojis decorativos.** Máximo uno por pieza, y solo si aporta significado.
  Nunca al principio de línea ni como viñeta.
- **Más de 3 hashtags**, y siempre al final, en español.
- **Hablar mal de personas o instituciones.** Ni indirectas.
- **Declaraciones de disponibilidad laboral.** «Abierto a nuevas
  oportunidades», «busco nuevos retos» y equivalentes fijan el perfil a un solo
  comprador y desactivan los otros tres.
- **Cualquier cifra que no esté en `datos-verificados.json`.**
  `build-social.mjs` falla el build si aparece. No es una recomendación.

## Contraste de voz obligatorio antes de exportar

Para cada pieza, responde con honestidad: **¿esto lo diría él?**

Compárala con estos cinco textos suyos, que son la referencia calibrada
(`src/data/blog.ts` y `src/components/sections/AboutSection.astro`):

1. «El diseño generativo no es solo una herramienta: es una conversación entre el
   diseñador y el pensamiento computacional. La IA no reemplaza la creatividad,
   la **amplifica**.»
2. «Las instituciones educativas no compiten en precio. Compiten en propósito. En
   la claridad de quiénes son, a quién sirven, y cuál es el futuro que ofrecen.»
3. «El diseño participativo no es una caja de consulta. Es estar dispuesto a que
   el usuario te corrija una y otra vez. Y eso duele, porque a veces significa
   botar semanas de trabajo.»
4. «¿Datos sin estrategia? Solo números bonitos. ¿Estrategia sin datos? Apuestas
   al aire.»
5. «Llegué a la estrategia desde el diseño. Esa formación es la que me enseñó a
   entender problemas complejos antes de resolverlos.»

Señales de que la pieza **no** pasa el contraste:

- Podría firmarla cualquier consultor de marketing.
- Afirma sin haberlo vivido: no hay proyecto, aula ni equipo detrás.
- Explica un concepto en vez de contar qué aprendió al aplicarlo.
- El cierre es una frase de efecto, no una pregunta que él haría de verdad.

Si una pieza no pasa, se reescribe. No se exporta «a ver qué tal».

## Estructuras que funcionan para él

**Ensayo de contraste** (pilares 1, 2, 5)
Lo que parecía → lo que resultó ser → qué cambió en su forma de decidir →
pregunta.

**Caso con prueba** (pilares 1, 3)
El encargo → la restricción real → la decisión → la cifra del banco → qué se
lleva el lector.

**Corrección honesta** (pilares 4, 5)
Lo que creía → lo que el campo o el aula le mostró → qué hace distinto ahora.
Es la estructura de MODULARIO y la que mejor rinde: la humildad concreta es
más creíble que la autoridad declarada.

**Distinción** (pilar 2)
Dos cosas que se confunden → por qué la diferencia importa en una decisión real.
