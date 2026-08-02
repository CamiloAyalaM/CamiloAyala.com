# Motor de contenidos — LinkedIn personal

Sistema de cuatro capas para el perfil de Camilo Ayala Monje, adaptado del de
LogiMiles. Cada capa depende de que la anterior exista.

```
1. Tokens de marca        tokens/
        ↓
2. Registro visual        social/signature.css
        ↓
3. Producción             piezas.json → HTML → PNG/PDF
        ↓
4. Programación           img-bridge.mjs + Chrome real
```

## Puesta en marcha

```sh
npm install
npm run social:tokens     # tokens.json → CSS, y valida contraste
npm run social:build      # piezas.json → html/
npm run social:export     # html/ → export/*.png y *.pdf
npm run social:parrilla   # → PARRILLA.md legible
```

En macOS, si Chrome no está donde el script lo busca:
`CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run social:export`

## El ciclo de una tanda

**1. Escribir.** Se edita `social/parrilla/piezas.json` (qué) y
`social/parrilla/calendario.json` (cuándo). Están separados a propósito:
reprogramar no invalida ningún export.

Para el copy, la skill `camiloayala-copywriting` lleva la voz, la lista negra y
los cinco textos de referencia. Antes de escribir lee `datos-verificados.json`,
`ANGULOS.md` e `INFORME.md`.

**2. Construir.** `npm run social:build` no emite nada si algo falla:

- una cifra que no esté en `datos-verificados.json`
- una cita que no esté en el banco
- una frase de la lista negra
- más de 3 hashtags o más de 1 emoji
- un carrusel fuera de 7–9 láminas
- una pieza que no esté en el calendario, o al revés
- un ángulo ya listado en `ANGULOS.md`

**3. Exportar.** `npm run social:export` mide la pieza ya renderizada y falla si
hay texto fuera del lienzo o contraste bajo AA. Solo re-exporta lo que cambió
(hash del contenido).

**4. Mirar.** Abre **todos** los archivos de `export/`, no una muestra. Regla no
negociable: mirar el CSS no es QA, mirar el archivo renderizado sí. Las
comprobaciones automáticas cubren desborde y contraste, no si la pieza dice algo
que valga la pena.

**5. Programar.**

```sh
node scripts/img-bridge.mjs      # puerto 8787
```

En la pestaña de LinkedIn, una vez por sesión de navegador:

```js
fetch('http://localhost:8787/listener.js').then(r => r.text()).then(eval)
```

Por cada pieza:

1. Abre el composer.
2. `window.__caBridgeFiles = ["mi-pieza.png"]`
3. Clic **real** en el botón «Enviar imagen» — `window.open` exige gesto humano.
4. Cierra la emergente. Escribe el caption con el teclado, no con
   `execCommand('insertText')`: Quill no registra el texto de otra forma.
5. Reloj → clic **real** en el día del calendario. Verifica el banner
   «Publicando …» antes de programar; es la única confirmación de que la fecha
   cuajó.

Los carruseles (`via: manual` en el calendario) se suben a mano: la API de
LinkedIn no publica documentos en perfiles personales, y el composer sí.

**6. Verificar.** No cuentes entradas a ojo.

```sh
node scripts/verify-scheduled.mjs --extractor   # imprime el snippet de consola
# pega su salida en social/parrilla/programados.json
node scripts/verify-scheduled.mjs
```

Compara fecha, hora y texto contra el calendario, y reporta faltantes,
duplicados y desfases.

**7. Medir y cerrar el bucle.**

```sh
node scripts/metrics.mjs      # crea metricas.json con los campos vacíos
# rellénalos desde el panel de LinkedIn (2 min)
node scripts/metrics.mjs      # → INFORME.md cruzado por pilar, formato y tono
node scripts/sync-sitio.mjs   # lo publicado alimenta el blog del sitio
```

El campo que más pesa no es `impresiones`: es **`conversaciones`**, los mensajes
cualificados que nacieron de la pieza.

## El sistema visual

Cada pieza lleva una cartela de firma — nombre e invitación a seguir — y un
lomo con el kicker de canto. No lleva ningún código interno: la primera
versión mostraba un ángulo geométrico del isotipo con su rótulo numérico, y
Camilo señaló con razón que no comunicaba nada al lector. Se quitó. Regla de
fondo (Apple, *Simplicity*): cada elemento tiene que ganarse su lugar.

**Fotos.** Cualquier pieza puede llevar `"foto": "archivo.webp"` (un nombre
en `public/assets/img/`) para usarla de fondo con un velo que oscurece hacia
la base. `build-social.mjs` falla si el archivo no existe. **No sirve
cualquier imagen del portafolio**: algunas son capturas de sitios con texto
propio incrustado (`era-de-los-datos.webp` es un ejemplo real que se probó y
se descartó) y ese texto choca con el titular superpuesto. Antes de asignar
una foto, ábrela y confirma que es una imagen limpia — un objeto, un retrato,
una textura — no una captura de pantalla.

**Carruseles.** Llevan portada y contraportada con jerarquía propia, no una
lámina más: lockup completo (no solo el isotipo), sin lomo ni cartela
estándar. La portada presenta el tema; la contraportada es un CTA fijo —
"Sígueme para más ideas como esta" + el handle — igual en todos los
carruseles. Por eso `paginas` en el manifiesto es `slides.length + 2`, y la
barra de escala numerada solo cuenta las láminas de contenido, no la tapa ni
el cierre.

## Gotchas conocidas

- Cerrar la emergente con `tabs_close_mcp` a veces rompe el grupo de pestañas.
  Vuelve a pedir el contexto si el siguiente comando falla.
- Un clic fuera del modal abre «¿Guardar como borrador?». Ciérralo con su X,
  **nunca con «Descartar»**.
- El editor correcto es `[role="dialog"] .ql-editor`. LinkedIn instancia varios
  `.ql-editor` ocultos: un `querySelector` genérico pega la imagen en el sitio
  equivocado.
- `--window-size` de Chrome **no** es el viewport: descuenta su propio cromo.
  `export-social.mjs` lo mide en cada corrida con una página sonda, así que el
  export sale del tamaño exacto en cualquier máquina.

## Archivos

| Ruta | Qué es |
|---|---|
| `tokens/tokens.json` | Paleta y tipografía, extraídas de `src/styles/global.css` |
| `social/signature.css` | Registro visual: lienzos, tonos, «el corte», tipografía |
| `social/datos-verificados.json` | Único origen de cifras y citas |
| `social/ANGULOS.md` | Memoria de qué se ha dicho ya |
| `social/parrilla/piezas.json` | Qué se publica |
| `social/parrilla/calendario.json` | Cuándo se publica |
| `social/parrilla/STATUS.json` | Estado de cada pieza y hash de idempotencia |
| `social/parrilla/PARRILLA.md` | La tanda en legible |
| `social/parrilla/INFORME.md` | Qué rindió |
| `.claude/skills/camiloayala-copywriting/` | La voz |

`html/`, `export/`, `metricas.json` y `programados.json` no se versionan: son
salida.

## Pruebas

```sh
node scripts/__tests__/templates.snapshot.mjs
node scripts/check-contrast.mjs
```

Si una plantilla cambia a propósito:
`node scripts/__tests__/templates.snapshot.mjs --actualizar`
