# Prompt maestro — Sistema POS venezolano para bodega (`Bodega POS VE`)

> Este documento se crea **antes** de escribir una línea de código. Es la especificación canónica.
> Toda decisión posterior (diseño, datos, QA, zip) debe poder trazarse a este prompt.

---

## 0. Cómo usar este prompt

Copia desde `=== PROMPT ===` y pégalo en cualquier agente de código. El bloque `DATOS DEL PROYECTO`
ya está rellenado con las decisiones tomadas. Si cambia un dato, cambia solo ese bloque; la
identidad visual y las reglas de negocio se mantienen.

---

## DATOS DEL PROYECTO (rellenado)

```
- Nombre del producto: Bodega POS VE · "Caja clara"
- Tipo de negocio: bodega / abasto / minimercado venezolano de barrio.
- Usuario principal: bodeguero o cajero de 55–75 años, usa PC de 32 o 64 bits con Windows
  (también tablet o celular). Necesita leer la pantalla sin entrecerrar los ojos.
- Idioma: español de Venezuela (es-VE). Monedas: Bs (bolívares) y USD (dólar).
- Tasa: automática desde DolarApi Venezuela (/v1/dolares/oficial y /v1/dolares/paralelo),
  con caché local y override manual. Debe funcionar sin internet usando la última tasa guardada.
- Stack: HTML + CSS + JavaScript clásico (sin módulos ES, sin build, sin npm, sin frameworks,
  sin librerías de pago). Un archivo `index.html` que abre con doble clic (file://).
- Portabilidad: carpeta completa + ZIP extraíble en cualquier PC. Sin instalación.
  Compatible 32/64 bits porque no hay binarios: solo texto UTF-8.
- Persistencia: localStorage del navegador + exportación/importación JSON manual.
- Accesibilidad: texto grande (base 16–17px, cifras 30–40px), contraste AA ampliado,
  targets táctiles ≥ 48px, foco visible de 3px, sin depender solo del color.
- Entrega: ZIP `bodega-pos-ve.zip` con README, guía técnica, investigación y botón de reinicio.
```

---

=== PROMPT ===

Actúa como **diseñador de producto senior + ingeniero frontend senior + contador venezolano práctico**.
Crea una aplicación web **completa, local y portátil** para una bodega venezolana. La estética del
dashboard debe estar inspirada en **Nimbra** (cristal esmerilado, auroras suaves, tarjetas flotantes,
tipografía geométrica, cifras tabulares) pero **rediseñada para una persona mayor**: letras más
grandes, contraste más alto y cero delicateza ilegible. El contenido y las reglas son venezolanas
reales; no es un dashboard SaaS genérico.

## 1. Filosofía visual (ADN Nimbra, adaptado)

- Superficies de cristal translúcidas con borde interior luminoso y sombra suave, sobre fondo
  oscuro azul petróleo con auroras animadas lentas y grano casi invisible.
- **Regla de oro modificada**: en Nimbra la jerarquía es 34px → 22px → 15px → 12.5px.
  Aquella escala es demasiado pequeña para el usuario real. Usa:
  - cifra protagonista **40px / 650**,
  - KPIs **28px / 650**,
  - títulos de tarjeta **19px / 650**,
  - cuerpo **17px / 500**,
  - etiquetas secundarias **15px / 600**,
  - microetiquetas **13px / 700** (nunca menor a 13px).
- Nada de texto gris claro sobre cristal oscuro: `--muted` debe tener contraste ≥ 7:1 sobre el
  fondo de la tarjeta. En modo claro, `--ink` casi negro (`#0b1730`).
- Botones y campos de **mínimo 48px de alto**. Foco visible de **3px** en cian/azul con offset 3.
- El acento sigue siendo azul eléctrico, pero las acciones críticas (Cobrar, Guardar factura,
  Abrir caja) usan un azul más profundo y brillante; el verde/ámbar/rojo solo para estado.
- `prefers-reduced-motion: reduce` congela auroras y transiciones. Interruptor `data-glass="0"`
  desactiva blur por rendimiento en PCs de 32 bits sin perder colores.

## 2. Tokens obligatorios

Define todos en `:root` (tema claro) y sobrescríbelos en `[data-theme="dark"]` (tema oscuro,
predeterminado). Incluye como mínimo:

```
--font (Urbanist con fallback del sistema), --fs-xs:13px, --fs-sm:15px, --fs-base:17px,
--fs-lg:19px, --fs-xl:24px, --fs-kpi:28px, --fs-display:40px,
--r-sm:12px, --r-md:16px, --r-lg:22px, --r-xl:28px,
--gap:18px, --max:1500px, --blur:26px, --ease:cubic-bezier(.22,1,.36,1)
Oscuro:  --bg:#050a18; --card:#101a3699; --panel:#0b132af2; --ink:#f5f8ff;
         --ink-2:#dce5f7; --muted:#b9c7e6; --line:#aabeff2b; --accent:#4d7cff;
         --good:#5ce6ad; --warn:#ffd06b; --bad:#ff8b9a; --info:#78d2ff
Claro:   --bg:#e9eef8; --card:#fffffff2; --ink:#0b1730; --muted:#3d4b66;
         --accent:#204fd8; --good:#0d7046; --warn:#875300; --bad:#a91f35
```

La receta de cristal es exactamente la de Nimbra:
`linear-gradient(160deg,var(--glass-hi),transparent 46%), var(--card)` +
`backdrop-filter: blur(var(--blur)) saturate(160%)` +
`box-shadow: inset 0 0 0 1px var(--glass-rim), inset 0 1px 0 var(--glass-top), var(--shadow)` +
`border:0`.

## 3. Arquitectura técnica (no negociable)

1. **Un solo folder portable**: `index.html`, `styles.css`, `app.js`, `README.md`,
   `GUIA-TECNICA.md`, `INVESTIGACION.md`, `PRODUCT.md`, `DESIGN.md`, `INICIAR.bat` opcional.
2. `index.html` carga CSS y JS con `<link>` y `<script src>` **clásicos** (sin `type="module"`),
   para que funcione con `file://` en Windows de 32 y 64 bits sin servidor.
3. Todo el estado vive en `localStorage` bajo la clave `bodegaPosVe:v1`, con `{ version, data }`.
   Cualquier escritura pasa por `save()`; cualquier lectura por `load()`. Nunca se guarda una venta
   directamente en la memoria sin persistir.
4. **Sin backend, sin npm, sin instaladores**. La única red es `fetch` a la API de tasa; si falla,
   se usa la última tasa guardada y se muestra una píldora ámbar «Tasa guardada · sin conexión».
5. Errores de JS en consola: **cero**. Todo `fetch` lleva `try/catch` y timeout con `AbortController`.
6. Fechas en `es-VE`, números con separador de miles `.` y decimal `,` (es-VE),
   redondeo a 2 decimales para Bs y USD, 3 decimales para kg/g/l.

## 4. API de tasa (investigada y validada)

- Endpoint principal: `GET https://ve.dolarapi.com/v1/dolares` → array con
  `{moneda, fuente, nombre, compra, venta, promedio, fechaActualizacion}`.
- Endpoint específico: `/v1/dolares/oficial` y `/v1/dolares/paralelo`.
- Respuesta real verificada el 2026-11-30: oficial `promedio` 928,5454; paralelo 1065,425737.
- Estrategia: al iniciar y cada **6 horas** (o botón «Actualizar tasa»), pedir ambos; guardar
  `{oficial, paralelo, usada, fecha, origen:'api'|'manual'}`. El usuario elige cuál usar para
  precios en Bs (BCV por defecto, por SUNDDE). Campo manual siempre disponible. Nunca bloquear
  una venta porque la API no responda.

## 5. Modelo de datos (localStorage)

```
settings: { razonSocial, rif, direccion, telefono, ivaPorcentaje:16, igtfPorcentaje:3,
            igtfActivo:false, tasa:{...}, monedaPrecios:'USD', Theme, glass, numeroFactura }
users:    [{ id, nombre, pin, rol:'admin'|'cajero', activo, creado }]  // PIN guardado en texto
           solo en local; aviso en GUIA de que es demo local, no seguridad real
products: [{ id, nombre, categoria, código/barras, precioUsd, costoUsd, unidad:'un|kg|g|l|ml|paq',
            stock, stockMinimo,ivaAplica:true, vence:false, proveedorId, activo }]
lots:     [{ id, productoId, cantidad, costoUsd, vencimiento, entrada }]
customers:[{ id, nombre, telefono, saldoUsd, limiteUsd, etiqueta, activo }]
suppliers: [{ id, nombre, telefono, saldoUsd }]
sales:    [{ id, factura, fecha, usuarioId, clienteId|null, items[], subtotalUsd, descuentoUsd,
            baseUsd, ivaUsd, igtfUsd, totalUsd, tasa, pagos[], vuelto, estado, notaFiscal }]
holds:    [{ id, fecha, clienteId, items[], nota }]   // carritos en espera
shifts:   [{ id, apertura, cierre, fondoUsd, fondoBs, usuarioId, movimientos[], declarado{}, diferencia{} }]
audit:    [{ fecha, usuarioId, accion, detalle }]
```

## 6. Funciones obligatorias (criterios de aceptación)

### 6.1 Panel de usuarios
- Login local con usuario + PIN de 4 dígitos. Predeterminado `admin` / `1234` (se debe cambiar).
- Roles: Admin (todo, incluye usuarios, reinicio, respaldo) y Cajero (vender, cobrar, abrir/cerrar caja).
- Alta, edición, desactivación de usuarios. Toda anulación queda en `audit` con autor y motivo.

### 6.2 Tasa y precios
- Mostrar siempre: «Dólar oficial BCV: Bs 928,55» y «Paralelo: Bs 1.065,43» con fecha.
- Cada producto tiene precio en USD; el sistema calcula el precio en Bs con la tasa elegida.
- Cambiar la tasa actualiza **toda** la pantalla sin recargar; las ventas ya guardadas conservan la
  tasa con la que se hicieron (inmutable por venta).

### 6.3 Venta (núcleo)
- Buscar producto por nombre o código con input grande; clicking en tarjeta agrega al carrito.
- Cantidad decimal (0,750 kg), precio unitario, subtotal, descuento por línea y global.
- **IVA 16% configurable** aplicado sobre la base; productos exentos possible. **IGTF 3% apagado
  por defecto** (solo sujetos pasivos especiales); si se activa, se calcula sobre pagos en divisas.
- Pago mixto en un solo cobro: Efectivo USD, Efectivo Bs, Pago Móvil, Transferencia, Tarjeta,
  Zelle, Binance Pay. Cada pago se guarda por moneda y método.
- **Vuelto en otra moneda**: si paga USD 5 y debe USD 3,40, permite devolver USD 1,00 + Bs 526,08
  (1,60 × tasa). Mostrar desglose antes de confirmar.
- **Fiado**: si elige «Fiado», selecciona cliente, valida límite, descuenta stock, aumenta
  `saldoUsd`, no entra dinero a caja. Registrar abonos después en cualquier moneda (convierte a
  tasa del día del abono).
- **Guardar factura aunque llegue otro cliente**: botón «Dejar en espera» guarda el carrito en `holds`;
  botón «Recuperar» lo trae de vuelta. Numeración de facturas consecutiva, nunca se repite tras
  reinicio de la app (se guarda en settings).
- Al confirmar: imprimir comprobante (CSS `@media print`) con razón social, RIF, número de factura,
  fecha, items con cantidades/unidades, subtotal, IVA, IGTF, total en USD y Bs, pagos, vuelto,
  nombre del cajero y leyenda «Comprobante de venta. No sustituye factura fiscal del SENIAT».
  Campo opcional «Nº factura fiscal / máquina» para quien ya factura con máquina autorizada.

### 6.4 Caja
- Apertura con fondo en USD y Bs. Ventas, abonos, salidas (ej. hielo) y vuelto se registran por
  moneda y método.
- Cierre: esperado vs declarado por moneda/método y **diferencia en la moneda donde ocurrió**.
  Opción de cierre ciego. Turno queda guardado.

### 6.5 Inventario
- Entradas de mercancía con lote, costo USD, vencimiento y proveedor; costo promedio ponderado.
- Ventas descuentan stock; mermas con motivo; conteo físico; alertas de stock mínimo y vencidos.
- Unidades: unidad, kg, g, litro, ml, paquete. Conversiones simples (1 kg = 1000 g, 1 l = 1000 ml)
  para que el bodeguero escriba 0,750 kg o 750 g y descuente lo correcto.

### 6.6 Clientes, proveedores y reportes
- Fiado en USD con saldo, límite, etiqueta «Moroso», estado de cuenta imprimible y abonos.
- Proveedores con saldo pendiente.
- Reportes: ventas por día/semana/mes, top productos, IVA, fiado, caja por turno.
- Exportar CSV y respaldar/restaurar JSON. Importar valida versión y no destruye sin confirmar.

### 6.7 Datos y pruebas
- Botón **«Reiniciar datos de prueba»** (solo Admin) con doble confirmación: borra localStorage,
  siembra 12 productos bodegueros reales (arroz, harina, aceite, frijoles, café, pan, queso, leche,
  azúcar, jabón, refresco, huevos), 4 clientes con fiado, 2 usuarios y tasa de hoy.
- Botón «Limpiar solo ventas» para probar sin borrar catálogo.
- Indicador visual de «Datos guardados localmente · este navegador».

## 7. Layout y navegación

- Sidebar rail de cristal a 14px del borde, expandible a 240px, con grupos:
  `OPERACIÓN` (Vender, Caja, Clientes), `INVENTARIO` (Productos, Entradas, Alertas),
  `NEGOCIO` (Reportes, Usuarios, Ajustes).
- Barra superior sticky con migas, buscador global, píldora de tasa, selector de tema,
  usuario activo y botón «Nueva venta».
- Dashboard: KPI protagonista (Vendido hoy en USD + Bs), 3 KPIs de apoyo (Ventas, Fiado por cobrar,
  Stock bajo), gráfico de barras simple, tabla de productos en riesgo y feed de actividad.
- ≤1000px el rail se vuelve barra inferior de pestañas; ≤760px una columna; usar `100dvh`.

## 8. Movimiento

Solo entradas cortas (opacity + translateY 8px, 320ms), hover con elevación 1–2px, pulso del punto
«En vivo» de la tasa y dibujo de barras al cargar. Sin rebotes. `prefers-reduced-motion` anula todo.

## 9. Accesibilidad y calidad

- `lang="es-VE"`, `<meta viewport>`, skip link, `:focus-visible` 3px, ARIA en gráficos,
  `aria-live="polite"` para el total del carrito y el estado de la tasa.
- Tablas con `th scope`, botones con texto visible (no solo iconos), etiquetas asociadas a inputs.
- Contraste AA ampliado (objetivo 7:1 en texto normal). Nunca texto < 13px.
- Teclado: `F2` buscar producto, `F4` cobrar, `Esc` cerrar diálogos, `Enter` agregar producto.

## 10. Guía técnica por parte (entregable separado `GUIA-TECNICA.md`)

Cada sección del documento debe explicar: **qué hace, dónde vive en el código, cómo se prueba y
qué archivo editar para cambiarlo**. Partes: 1) tokens/diseño, 2) persistencia, 3) tasa API,
4) ventas/IVA/IGTF/vuelto, 5) caja, 6) inventario/unidades, 7) usuarios/auditoría,
8) reportes/exportación, 9) reinicio/respaldo, 10) empaquetado ZIP.

## 11. Investigación adjunta (`INVESTIGACION.md`)

Resumir hallazgos reales con fuentes:
- Wink POS: lotes/vencimiento, crédito con abonos, vuelto en dos monedas, cierre por turno;
  **requiere internet** y no emite factura fiscal.
- FrixPOS: BCV/manual/paralelo, pago mixto, venta por peso, offline, IVA en planes pagos,
  no es máquina fiscal; Modo SENIAT opcional solo anota número.
- Andes Ventas / Cuadre Diario: problemas reales — «apúntame eso» en cuaderno, abonos perdidos,
  tasa diaria, apagones, vuelto en otra moneda, cuadre por moneda, robo hormiga, reposición.
- Reglas fiscales: IVA 16%; IGTF 3% **solo para sujetos pasivos especiales** (SNAT/2022/000013);
  SUNDDE exige tasa oficial BCV y afiche QR; máquina fiscal para quien cumple Art. 8 de la
  Providencia SNAT/2011/00071; desde 12-08-2026 el software administrativo ya no requiere
  homologación (Providencia SNAT/2026/00084). Aviso: no sustituye asesoría contable.

## 12. Checklist antes de terminar

- [ ] Prompt maestro creado antes del código (este archivo).
- [ ] `index.html` abre con doble clic, sin servidor ni instalación.
- [ ] Cero errores en consola del navegador.
- [ ] Tasa se actualiza y también funciona sin internet.
- [ ] IVA 16% e IGTF apagado por defecto; vuelto en otra moneda correcto.
- [ ] Factura consecutiva, impresión y carritos en espera funcionan.
- [ ] Caja cuadra por moneda y método; fiado no descuadra la caja.
- [ ] kg/g/l/ml descuentan stock correctamente.
- [ ] Usuarios/PIN/auditoría y reinicio con doble confirmación.
- [ ] Contraste y tamaño de letra revisados a 1366×768 y 390×844.
- [ ] `GUIA-TECNICA.md`, `INVESTIGACION.md`, `PRODUCT.md`, `DESIGN.md` y ZIP entregados.
- [ ] Agentes delegados revisaron la página y se corrigieron todos los hallazgos.

=== FIN PROMPT ===
