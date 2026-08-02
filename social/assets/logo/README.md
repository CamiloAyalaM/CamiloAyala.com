# Marca — activos para piezas sociales

## Qué hay aquí

| Archivo | Uso |
|---|---|
| `isotipo.svg` | Monograma CA. Marca de esquina en toda pieza. Vector, nítido a cualquier tamaño. |
| `isotipo-blanco.svg` | Igual, para fondos oscuros. |

El **lockup horizontal** (isotipo + logotipo) no se duplica aquí: vive en
`public/assets/img/Camilo-Ayala-logo-retina.png` y su variante `-white`, y las
plantillas lo referencian desde ahí.

## Procedencia del vector

`isotipo.svg` es una reconstrucción geométrica medida sobre
`Camilo-Ayala-logo-retina.png` (1200×400), no un autotrace. Lo que se midió:

| Elemento | Valor | Precisión |
|---|---|---|
| Centro del anillo | (232.77, 199.46) px | — |
| Radio exterior | 119.91 px | residuo medio **0.17 px**, máx 0.43 px |
| Radio interior | 98.25 px | desviación **0.33 px** |
| Grosor del anillo | 21.66 px | — |
| Apertura derecha | ±41.9° | cortes radiales |
| Apertura izquierda | 173.7°–186.3° | cortes radiales |
| Trazo de la A | ~23 px | — |
| Diagonales de la A | pendiente ~1.85 (61.6°) | las tres paralelas entre sí |

El residuo de 0.17 px sobre el borde exterior confirma que el arco **es una
circunferencia real**, no una curva dibujada a mano. La A es lineal a trozos, así
que sus vértices se recuperaron exactamente; no hay aproximación de curvas.

Verificación: el SVG se rasterizó a 256×256 con Chrome headless y se comparó
píxel a píxel contra el original recortado. **95.2 % de coincidencia**, con la
discrepancia repartida uniformemente por los bordes (antialiasing) y sin ninguna
agrupación densa — el peor bloque de 8×8 px tiene 20 de 64 píxeles distintos, y
todos en perímetro.

## Lo que falta

**El logotipo «CAMILO AYALA» sigue siendo raster.** Es una tipografía de plantilla
con cortes en cada letra; a diferencia del monograma no se deriva de una fórmula
geométrica, así que reconstruirla exigiría redibujar doce glifos. Para el `banner`
de 1584×396 el PNG a 1200 px de ancho se escala 1.1× y aguanta, pero si aparece el
`.ai` o el `.svg` original conviene sustituirlo.

Prioridad baja: el isotipo, que es el que se usa a tamaño pequeño y en cada pieza,
ya está resuelto.

## Reglas de uso

- El monograma es **monocromo**: negro `#0a0a0a` o blanco. El dorado `#b6903a` es
  el acento del sistema y **nunca toca la marca**.
- No se recolorea, no se rota, no se le añaden efectos.
- Área de respeto mínima alrededor: el radio del propio anillo dividido entre dos.
