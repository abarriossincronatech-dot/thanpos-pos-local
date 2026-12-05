# Nimbra → Bodega POS VE: adaptación de estilo

Fuente exacta: `PROMPT-estilo-nimbra.md` + `plantilla-estilo-nimbra.html` (directorio padre).
Destino: `bodega-pos-ve/DESIGN.md` → `index.html`, `styles.css`, `app.js`.
Principio: se conserva la **mecánica visual** (cristal, auroras, jerarquía de cifras); cambian escala, contraste y controles porque el POS se lee bajo mostrador, con luz de día y a veces con lentes.

## 1. Tokens: original vs adaptado

### 1.1 Escala y sistema

| Rol / token | Nimbra (valores exactos) | POS VE (`DESIGN.md`) |
| --- | --- | --- |
| `--font` | `"Urbanist",system-ui,-apple-system,"Segoe UI",sans-serif` | `Urbanist` + fallback del sistema (misma pila) |
| Escala completa | `--fs-2xs:11px; --fs-xs:12px; --fs-sm:12.5px; --fs-md:13.5px; --fs-base:14px; --fs-lg:15px; --fs-xl:17px; --fs-2xl:20px; --fs-3xl:22px; --fs-4xl:26px; --fs-display:34px` | `13 / 15 / 17 / 19 / 28 / 40 px` (se eliminan los tamaños <13 y los peldaños intermedios sin uso) |
| Correspondencia | 11–12 → **13** (micro); 12.5–13.5 → **15** (etiqueta); 14–15 → **17** (cuerpo); 17 → **19** (título); 22 → **28** (KPI); 34 → **40** (cifra protagonista) | Cifra 40/650 · KPI 28/650 · título 19/650 · cuerpo 17/500 · etiqueta 15/600 · micro 13/700 |
| Pesos | cuerpo 500, títulos 600, micro 700 | 650 para cifra/KPI/título; 500 cuerpo; 600 etiqueta; 700 micro |
| `--r-sm/md/lg/xl` | `10 / 14 / 20 / 26 px` | `12 / 16 / 22 / 28 px` (misma jerarquía de 4 radios) |
| `--ease` | `cubic-bezier(.22,1,.36,1)` | idéntico |
| `--gap` | `16px` | `18px` |
| `--max` | `1480px` | `1500px` |
| `--blur` | `26px` | `26px` |
| Rail | `--side-w:84px` colapsado / `256px` expandido; `--side-gap:14px` | `84px` / `240px`; `14px` |
| Breakpoints | tabbar ≤760px; una columna ≤760px | rail → tabbar ≤1000px; una columna ≤760px; `100dvh` en ambos |

### 1.2 Colores redefinidos

| Token | Nimbra oscuro | Nimbra claro | POS oscuro | POS claro |
| --- | --- | --- | --- | --- |
| `--bg` | `#050a18` | `#e9eef8` | `#050a18` | `#e9eef8` |
| `--card` | `#101a3680` | `#ffffff9e` | `#101a3699` | `#fffffff2` |
| `--panel` | `#0b132ae0` | `#fafcffe6` | `#0b132af2` | `#fafcff` |
| `--ink` | `#eef3ff` | `#0d1630` | `#f5f8ff` | `#0b1730` |
| `--ink-2` | `#cdd6ec` | `#29344f` | `#dce5f7` | `#2b3a57` |
| `--muted` | `#95a2c2` | `#55617c` | `#b9c7e6` | `#3d4b66` |
| `--accent` | `#3d6bff` | `#2f5cf0` | `#4d7cff` | `#204fd8` |
| `--good` | `#4fe0a0` | `#0f7347` | `#5ce6ad` | `#0d7046` |
| `--warn` | `#fbc35e` | `#8a5600` | `#ffd06b` | `#875300` |
| `--bad` | `#ff7d8d` | `#be2639` | `#ff8b9a` | `#a91f35` |
| `--grain` | `.06` | `.05` | `.06` | `.05` |

`--info` (`#78d2ff` / `#1563b5`) se ajusta al mismo criterio de contraste que el resto de semánticos.

### 1.3 Tokens heredados

Se conservan las relaciones de luminosidad y opacidad del original: `--card-2`, `--card-3`, `--glass-hi`, `--glass-rim`, `--glass-top`, `--line`, `--line-2`, `--shadow`, `--shadow-lg`, `--accent-from/-to/-glow/-soft/-text`, `-soft` semánticos, `--c1…c4` y `--aura-a…d`. Al cambiar `--accent` a `#4d7cff` / `#204fd8`, se regeneran esos derivados manteniendo las proporciones originales; los semánticos `-soft` siguen en ~15–20 % de opacidad.

## 2. Qué se conserva exactamente

- **Receta de cristal** (tarjetas, barra superior, rail, tabbar):

```css
background: linear-gradient(160deg, var(--glass-hi), transparent 46%), var(--card);
backdrop-filter: blur(var(--blur)) saturate(var(--sat));
box-shadow:
  inset 0 0 0 1px var(--glass-rim),
  inset 0 1px 0 var(--glass-top),
  var(--shadow);
border: 0; /* el borde lo hace el inset */
overflow: hidden;
```

  Las KPI añaden el tinte `linear-gradient(var(--tile), var(--tile)), var(--card)` con `--tile` por tarjeta a ~12–16 %.

- **Auroras**: capa fija `pointer-events:none`, 4 elipses gigantes con `radial-gradient(ellipse, var(--aura-a/b/c/d), transparent 64%)`, rotadas y animadas con `drift` 36–46 s `ease-in-out infinite alternate`. Sin imágenes de fondo.
- **Grano**: SVG `feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3"` (160×160), `mix-blend-mode:overlay`, opacidad `var(--grain)` = .06 oscuro / .05 claro.
- **Cifras tabulares**: `font-variant-numeric: tabular-nums` + antialias en todo el documento.
- **Radios**: sistema de 4 peldaños, valores 12/16/22/28 px.
- **Ease**: `cubic-bezier(.22,1,.36,1)` para entradas, hovers y controles.
- **`data-glass="0"`**: mismo comportamiento exacto — `background:var(--card); backdrop-filter:none`, sin cambiar colores ni sombras interiores.

## 3. Qué cambia y por qué

| Cambio | De Nimbra | A POS VE | Por qué |
| --- | --- | --- | --- |
| Escala tipográfica | 11–34 px, microetiquetas de 9–11 px en rail/tabbar/badges | 13–40 px; nada por debajo de 13 | Lectura a distancia y uso con lentes |
| Contraste | `--muted:#95a2c2 / #55617c` | `#b9c7e6 / #3d4b66` | Objetivo 7:1 en texto normal sobre cristal |
| Targets | Botones 40 px, iconos 38 px, búsqueda 42 px | Mínimo 48×48 px | Operación con dedos, prisa y posible temblor |
| Foco | `:focus-visible` 2 px, offset 2 | 3 px, offset 3 + skip link | Visibilidad bajo luz fuerte |
| Navegación | Rail solo iconos con grupos de 9 px | Iconos de trazo 1.9 px **con texto visible** al expandir (240 px); grupos OPERACIÓN / INVENTARIO / NEGOCIO | Reconocer la acción por la palabra, no solo por el icono |
| Impresión | No definida | `@media print`: hoja blanca, texto negro, sin cristal ni auroras | Comprobante legible en papel |
| Layout | Gap 16, max 1480 | Gap 18, max 1500, carrito de cristal visible, píldora de tasa con fecha | Prioriza la venta y el total |
| Movimiento | Entradas 300–500 ms, hover magnético | Una entrada escalonada (320 ms, 8 px) + barras + pulso lento; hover 1–2 px; sin rebotes | Menos estímulos; `prefers-reduced-motion` congela todo |

## 4. Reglas de no hacer

- **Nada de texto <13 px**: prohibidos los 9/10/11/12 px del Nimbra original, incluso en badges, ejes y pestañas.
- **Nada de gris claro sobre cristal**: no usar `#95a2c2`, `#55617c`, `#cdd6ec` ni `#29344f` como texto sobre superficies translúcidas.
- **No decorar con semáforos de color**: `--good/--warn/--bad` solo para estado, siempre acompañados de ícono o texto («Bajo», «Vence», «Moroso»).
- **No rebotes**: sin `bounce`, sin `cubic-bezier` con overshoot, sin hover magnético.
- **No tarjetas planas con `border:1px`**: el borde siempre es `inset`; `border:0`.
- **No alusiones al Nimbra original** ni a dominios ajenos (clínicas, MRR) en etiquetas ni textos.

## 5. Checklist de verificación visual

### 1366×768

- [ ] Rail a 14 px de cada borde; colapsado 84 px y expandido 240 px con etiquetas legibles y grupos visibles.
- [ ] Cifra protagonista 40/650, KPI 28/650, título 19/650, cuerpo 17/500, etiqueta 15/600, micro 13/700.
- [ ] Cifras con `tabular-nums` alineadas al cambiar de Bs a USD.
- [ ] Cristal real (blur 26 + saturate + borde interior); `data-glass="0"` quita el blur sin alterar colores.
- [ ] Auroras y grano visibles sin competir con el texto; contraste adecuado en ambos temas.
- [ ] Todo control interactivo ≥48×48 px; foco de 3 px; skip link funciona con Tab.
- [ ] Resumen + KPIs + barras + tabla de riesgo + carrito sin solapes ni scroll horizontal.
- [ ] Estados con color **y** texto/ícono.
- [ ] Vista previa de impresión: blanca, negra, sin cristal/auroras/grano; aviso SENIAT presente.

### 390×844

- [ ] Rail ausente; barra inferior de pestañas de cristal a ≤1000 px con etiquetas ≥13 px.
- [ ] Una columna, `100dvh`, sin desbordamiento horizontal; barra superior sticky.
- [ ] Cifra 40/650 y total del carrito legibles sin zoom.
- [ ] Targets ≥48 px en tabbar, «Nueva venta», tema y campos del carrito.
- [ ] Diálogos con área segura inferior; `aria-live` anuncia total y tasa.
- [ ] `prefers-reduced-motion: reduce` congela entradas, barras y pulso sin ocultar información.
- [ ] Impresión legible desde móvil con la misma hoja blanca.
