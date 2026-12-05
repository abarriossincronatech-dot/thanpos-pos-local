# DESIGN · Bodega POS VE

<!-- impeccable:design-schema 1 -->

Modo: **Operate**. La pantalla se lee de un vistazo bajo mostrador, con luz de día y a veces con
lentes. La estética de Nimbra se mantiene como ADN (cristal, auroras, jerarquía de cifras), pero la
escala se agranda y el contraste se sube. No es un dashboard decorativo: cada tarjeta manda a una
acción real de la bodega.

Superficie gobernada: `index.html` + `styles.css` + `app.js`.

## World

- Fondo azul petróleo muy oscuro (`#050a18`) con 3 elipses de luz azul/cian/verde en movimiento
  lento (40–46 s) y grano SVG al 4–6%. En claro: `#e9eef8`.
- Superficies de cristal real: degradado interior + `backdrop-filter: blur(26px) saturate(160%)` +
  borde interior de 1 px. Sin `border` exterior. `data-glass="0"` quita el blur sin cambiar colores.
- Luz suave, sombras largas y difusas, sin bordes duros. Nada de imágenes bitmap.

## Tokens (escala accesible)

| Rol | Oscuro | Claro |
| --- | --- | --- |
| Fondo | `#050a18` | `#e9eef8` |
| Cristal | `#101a3699` | `#fffffff2` |
| Panel | `#0b132af2` | `#fafcff` |
| Texto principal | `#f5f8ff` | `#0b1730` |
| Texto secundario | `#dce5f7` | `#2b3a57` |
| Texto tenue (mínimo) | `#b9c7e6` | `#3d4b66` |
| Acento | `#4d7cff` | `#204fd8` |
| Éxito | `#5ce6ad` | `#0d7046` |
| Alerta | `#ffd06b` | `#875300` |
| Error | `#ff8b9a` | `#a91f35` |
| Radio | 12 / 16 / 22 / 28 px | ídem |

Tipografía: `Urbanist` con fallback del sistema. Cifra protagonista 40px/650; KPI 28px/650;
título 19px/650; cuerpo 17px/500; etiqueta 15px/600; micro 13px/700. Números `tabular-nums`.
Nunca menos de 13px.

## Composition

- Rail izquierdo de cristal a 14px, 84px colapsado / 240px expandido; iconos de trazo 1.9px con
  **texto visible** al expandirse. Grupos: OPERACIÓN, INVENTARIO, NEGOCIO.
- Barra superior sticky: migas, buscador, píldora de tasa con fecha, tema, usuario y «Nueva venta».
- Contenido `max-width:1500px`, gap 18px. Resumen: cifra protagonista + 3 KPIs + barras + tabla de
  riesgo + actividad. El carrito de venta es una columna de cristal siempre visible en escritorio.
- ≤1000px: rail → barra inferior de pestañas. ≤760px: una columna, `100dvh`, sin desbordamiento.

## Interacción y movimiento

Un solo momento autorizado: entrada escalonada de tarjetas (320 ms, 8px) y dibujo de barras.
Pulso lento del punto «En vivo» de la tasa. Hover con elevación de 1–2px. Sin rebotes.
`prefers-reduced-motion: reduce` congela todo sin perder información.

## Accesibilidad

- Skip link, foco visible de 3px con offset 3, `aria-live` en total del carrito y estado de tasa.
- Targets mínimos 48×48px. Contraste objetivo 7:1 en texto normal.
- El color de estado siempre acompañado de ícono o texto («Bajo», «Vence», «Moroso»).
- Impresión: hoja limpia blanca, texto negro, sin cristal ni auroras (comprobante legible).

## Contenido y verdad

- Los precios se guardan en USD; los de Bs se derivan de la tasa vigente. Cada venta guarda la tasa
  usada, inmutable. IVA 16% por defecto; IGTF 3% apagado salvo sujeto pasivo especial.
- Los comprobantes dicen explícitamente que **no sustituyen factura fiscal del SENIAT**.
- Los datos son locales y se identifican como tales. El botón de reinicio siembra datos de prueba.
