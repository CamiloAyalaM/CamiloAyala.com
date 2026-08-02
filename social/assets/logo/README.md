# Marca — activos para piezas sociales

## Los archivos oficiales

Los vectores de marca viven en `public/assets/img/` y **no se duplican aquí**.
Las plantillas los leen desde ahí:

| Archivo | Uso | viewBox |
|---|---|---|
| `CA-ISO-Black.svg` | Isotipo, marca de esquina sobre fondo claro | 125.55 × 144.42 |
| `CA-ISO-White.svg` | Isotipo sobre fondo oscuro | 125.55 × 144.42 |
| `CA-Logo-Black.svg` | Lockup horizontal sobre claro | 462.93 × 95.97 |
| `CA-Logo-White.svg` | Lockup horizontal sobre oscuro | 462.93 × 95.97 |

Con estos vectores, el isotipo se rasteriza nítido a cualquier tamaño y el
`banner` de 1584×396 deja de depender del PNG a 1200 px. La brecha de assets que
este sistema había anotado como pendiente **está cerrada**.

## Notas de uso

- **El isotipo no es cuadrado** (relación 0.87). En `signature.css`, `.mark` fija
  solo el ancho y deja `height: auto`. Nunca se le imponen ancho y alto iguales:
  lo deforma.
- **El negro oficial es `#231f20`**, no `#0a0a0a`. Es el que traen los SVG y es el
  que se usa. No se ajusta para «igualar» la paleta.
- **El monograma es monocromo.** El dorado es el acento del sistema y **nunca
  toca la marca**. Regla heredada: no se recolorea un logo para que combine con
  una rampa generada.
- No se rota, no se le añaden efectos, no se redibuja.
- Área de respeto mínima: el radio del propio anillo dividido entre dos.

## Sobre la geometría

Antes de que aparecieran estos SVG, el sistema reconstruyó el isotipo midiendo el
PNG a 1200×400. Esa reconstrucción se descartó al llegar los vectores oficiales,
pero dejó dos datos que siguen siendo útiles para el registro visual:

- El arco de la C **es una circunferencia real** (residuo medio de 0.17 px sobre
  el borde exterior), con aperturas de 84.7° a la derecha y 13.5° en el flanco
  izquierdo, y cortes radiales.
- Las tres diagonales de la A son **paralelas**, con pendiente ≈ 1.85 (61.6°).

De ahí sale «el corte», el recurso gráfico del sistema: `.cut-rule`, `.cut-ring`
y `.cut-frame` en `social/signature.css` reproducen esa apertura de 84.7° en vez
de inventar un ángulo arbitrario.
