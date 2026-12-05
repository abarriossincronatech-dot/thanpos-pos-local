# Guía técnica · Bodega POS VE

Documento de arquitectura del sistema que se está construyendo en esta carpeta. Describe **cómo está
pensado** el producto, no solo qué hace: dónde vive cada responsabilidad, cómo se comprueba y qué
hay que tocar para cambiarla. La superficie de código es siempre la misma triada:
`index.html` (estructura) + `styles.css` (presentación) + `app.js` (todo el comportamiento).
No hay build, no hay módulos ES, no hay servidor: se abre con `file://`.

---

## Índice

1. [Tokens y diseño visual](#1-tokens-y-diseño-visual)
2. [Persistencia y modelo de datos](#2-persistencia-y-modelo-de-datos)
3. [Tasa automática DolarApi](#3-tasa-automática-dolarapi)
4. [Ventas, IVA, IGTF, vuelto y facturación](#4-ventas-iva-igtf-vuelto-y-facturación)
5. [Caja](#5-caja)
6. [Inventario y unidades](#6-inventario-y-unidades)
7. [Usuarios, PIN y auditoría](#7-usuarios-pin-y-auditoría)
8. [Clientes, fiado y proveedores](#8-clientes-fiado-y-proveedores)
9. [Reportes, exportación y reinicio](#9-reportes-exportación-y-reinicio)
10. [Empaquetado y portabilidad](#10-empaquetado-y-portabilidad)

---

## Convenciones del código

Estas reglas se aplican en **todas** las partes. Si una función aparece aquí, se espera que exista
con ese nombre y esa responsabilidad; no se inventa un equivalente con otro nombre.

| Función / símbolo | Responsabilidad esperada |
| --- | --- |
| `load()` | Única puerta de lectura. Lee `localStorage['bodegaPosVe:v1']`, valida `{version,data}`, migra si hace falta y devuelve `data` en memoria. |
| `save()` | Única puerta de escritura. Serializa `{version: DATA_VERSION, data}` y lo guarda. Ningún módulo escribe en `localStorage` directamente. |
| `fmtMoney(n)` | Formatea USD: símbolo `$`, dos decimales, separador de miles inglés. `tabular-nums` en la vista. |
| `fmtBs(n)` | Formatea bolívares: dos decimales con convención `es-VE` (miles `.`, decimal `,`). |
| `toBs(usd, rate)` / `toUsd(bs, rate)` | Conversiones puras, sin redondeo intermedio. El redondeo a 2 decimales ocurre solo al mostrar o al cerrar la venta. |
| `calcSale(cart, rate, opts)` | Función pura. Devuelve `{subtotalUsd, baseUsd, ivaUsd, igtfUsd, totalUsd, totalBs, rateUsed}`. No muta el carrito. |
| `render()` | Repinta la vista activa leyendo el estado en memoria. **Nunca** guarda ni dispara fetch. |
| `renderCart()`, `renderRatePill()`, `renderCash()`, `renderInventory()` | Sub-renders parciales invocados por `render()`. |
| `getRate()` / `fetchRate()` | `fetchRate()` trae de DolarApi; `getRate()` decide qué tasa se usa según prioridad. |
| `state` | Objeto global único con el estado volatile (carrito, vista activa, filtros, sesión). `data` es el estado persistente. Solo hay una fuente de verdad por dominio. |

Convenciones de estilo:

- Nombres en `camelCase`; constantes inmutables en `UPPER_SNAKE_CASE` (`STORAGE_KEY`,
  `DATA_VERSION`, `UNITS`, `PAY_METHODS`); IDs de DOM en `kebab-case` (`#rate-pill`, `#pay-modal`).
- Un solo namespace global o IIFE en `app.js`; cero `import`/`export`. Orden de carga en
  `index.html`: primero `styles.css` en `<head>`, luego `app.js` al final de `<body>` con `defer`.
- Los importes se guardan **siempre en USD** como número. Los Bs se derivan. Toda venta guarda la
  tasa usada (`rateUsed`) para que el comprobante sea inmutable aunque cambie la tasa después.
- Todo punto de entrada del usuario valida y muestra error por `aria-live`, nunca solo por
  `alert()`. Los `fetch` van siempre en `try/catch` con `AbortController`.
- Los auxiliares de dinero son puros y deterministas: se pueden probar en consola sin tocar datos.
- Los textos de la interfaz son `es-VE`; el IVA por defecto es 16 % y el IGTF 3 % **apagado**.

---

## 1. Tokens y diseño visual

**Qué hace**

Define el sistema visual completo sin mezclar lógica de negocio: paleta azul petróleo con cristal
esmerilado y auroras lentas, tema claro/oscuro, escala tipográfica accesible (nunca menos de 13 px,
cuerpo base 17 px, cifra protagonista 40 px, KPI 28 px), radios de 12/16/22/28 px, targets mínimos
de 48 × 48 px y una hoja de impresión limpia. El color de estado siempre va acompañado de texto o
ícono («Bajo», «Vence», «Moroso»), nunca va solo. `prefers-reduced-motion` congela las animaciones
sin ocultar información.

**Dónde vive**

- `styles.css`: bloque `:root` con los tokens (colores, radios, tipografía `Urbanist` con fallback
  del sistema, espaciado); `[data-theme="light"]` con los valores claros del cuadro de `DESIGN.md`;
  `[data-glass="0"]` que anula `backdrop-filter` sin alterar colores; `@media print` (fondo blanco,
  texto negro, sin auroras ni cristal); `@media (prefers-reduced-motion: reduce)`; y los
  breakpoints de 1000 px (rail → pestañas inferiores) y 760 px (una columna, `100dvh`).
- `index.html`: `<html data-theme="dark" data-glass="1">` lleva los atributos que gobiernan el
  tema; el `<link>` a `styles.css` en `<head>`; el skip link; y el contenedor oculto
  `#receipt-print` que es la única superficie visible al imprimir.
- `app.js`: `toggleTheme()` y `toggleGlass()` escriben
  `document.documentElement.dataset.theme` / `.dataset.glass` y persisten la preferencia en
  `data.settings.theme` y `data.settings.glass` mediante `save()`.

**Cómo se prueba**

Abrir `index.html` con doble clic, alternar tema y confirmar que cambian texto, cristal y acento sin
perder contraste. En DevTools, inspeccionar `getComputedStyle` antes y después de poner
`data-glass="0"`: el `backdrop-filter` desaparece, los colores no. Hacer Ctrl+P y revisar la vista
previa: sin auroras, sin cristal, comprobante en negro sobre blanco. Bajar el zoom al 80 % y medir
que ningún texto quede bajo 13 px ni ningún botón bajo 48 px. Emular
`prefers-reduced-motion: reduce` y verificar que la entrada de tarjetas y el pulso «En vivo» se
detengan.

**Qué editar para cambiarlo**

Los valores de partida están en la tabla de tokens de `DESIGN.md` y se aplican en `:root` de
`styles.css`; cambiar el acento o el texto tenue requiere tocar **ambos** bloques (oscuro y claro)
para no romper el contraste 7:1. La escala tipográfica y los radios se ajustan solo en `styles.css`.
Los umbrales de los breakpoints y las reglas de impresión viven en sus `@media` correspondientes.
`PRODUCT.md` es contexto del producto: no se edita para cambiar la apariencia.

---

## 2. Persistencia y modelo de datos

**Qué hace**

Mantener una única fuente de verdad local. Todo se guarda en `localStorage` bajo la clave
`bodegaPosVe:v1` con la forma exacta `{version, data}`: `version` es el número de esquema
(`DATA_VERSION`) y `data` es el objeto con todo el estado persistente. `load()` al arranque y
`save()` después de cada mutación. No hay base de datos ni sincronización; los datos son del
navegador y viajan en un JSON exportable.

**Dónde vive**

- `app.js`, al inicio del archivo: `STORAGE_KEY = 'bodegaPosVe:v1'`, `DATA_VERSION = 1`,
  `load()`, `save()`, `migrate(oldData)` y `seed()`. `data` contiene: `settings` (IVA, IGTF, tema,
  vidrio, tasa manual y fuente de tasa), `rate`, `products`, `batches`, `customers`, `suppliers`,
  `creditPayments`, `sales`, `holds`, `cash`, `users`, `audit` y `meta` (consecutivos de venta,
  factura y movimientos).
- `index.html`: el panel de Ajustes expone los botones «Exportar JSON» e «Importar JSON»; no hay
  ningún elemento que escriba en storage por su cuenta.
- `styles.css`: sin responsabilidad en esta parte; solo estilos del panel de Ajustes.

**Cómo se prueba**

En la consola, `localStorage.getItem('bodegaPosVe:v1')` debe mostrar `{"version":1,"data":{...}}`.
Hacer un cambio, recargar y comprobar que persiste. Forzar `version` a 0 en la consola, recargar y
verificar que `migrate()` completa los campos nuevos sin borrar lo anterior. Exportar el JSON,
borrar la clave, importar el archivo y comparar que el objeto recuperado es idéntico. Llenar el
storage hasta su cuota y confirmar que `save()` muestra un error controlado en vez de dejar la
interfaz a medias.

**Qué editar para cambiarlo**

Para agregar un campo, sumarlo en `seed()`, darle valor por defecto en `migrate()` y subir
`DATA_VERSION` si el lector viejo no lo entendería. Cambiar `STORAGE_KEY` obliga a migrar también
las instalaciones existentes: conviene mantenerla. Toda la serialización (qué se guarda, qué se
omite, redondeo antes de guardar) se decide en `save()`. La forma exacta de los datos semilla se
define en `seed()` y se reutiliza en la parte 9.

---

## 3. Tasa automática DolarApi

**Qué hace**

Traer la tasa de cambio de Venezuela desde DolarApi (`ve.dolarapi.com`), distinguir oficial y
paralelo, guardarla en caché, permitir una tasa manual y seguir operando sin internet. La píldora
de la barra superior muestra la tasa vigente, su fecha y si viene de caché o del momento. Cada venta
congela la tasa que usó.

**Dónde vive**

- `app.js`: `fetchRate()` hace el `fetch` con un `AbortController` y un temporizador de espera
  (6–8 s) que aborta la petición si la red cuelga; escribe en `data.rate` los valores `official`,
  `parallel`, `source`, `fetchedAt` y `manual`. `getRate()` aplica la prioridad: manual (si está
  activa) > fuente elegida en `data.settings.rateSource` (oficial o paralelo) > caché > última
  tasa conocida. `startRateWatcher()` programa la actualización periódica. `applyManualRate(tasa)`
  activa la tasa manual y la guarda en `data.rate`. `renderRatePill()` pinta `#rate-pill` con
  `aria-live="polite"`.
- `index.html`: píldora `#rate-pill` en la barra superior con el punto «En vivo»; campo de tasa
  manual y selector oficial/paralelo en el panel de Ajustes.
- `styles.css`: estilos de la píldora y del punto animado, detenidos por
  `prefers-reduced-motion`.

**Cómo se prueba**

Con internet, verificar que la píldora muestra fecha y hora recientes y que cambiar entre oficial y
paralelo modifica los precios en Bs del carrito. Desconectar la red, recargar y confirmar que se usa
la tasa en caché con etiqueta «Sin conexión», sin pantalla en blanco. Simular una petición que nunca
responde y comprobar que el timeout aborta y la interfaz sigue usable. Activar la tasa manual y
verificar que gana sobre la automática. Reiniciar y ver que la última tasa conocida sigue ahí.

**Qué editar para cambiarlo**

El endpoint y el mapeo de la respuesta están en `fetchRate()`; el timeout y el intervalo de
`startRateWatcher()` también. La prioridad de decisión se ajusta en `getRate()` y el valor por
defecto de `settings.rateSource` en `seed()`. Si DolarApi bloquea CORS desde `file://`, no se cambia
el navegador: se deja la caché y se documenta la tasa manual como salida (parte 10).

---

## 4. Ventas, IVA, IGTF, vuelto y facturación

**Qué hace**

Vender rápido con decimales (0,750 kg), calcular IVA 16 % configurable e IGTF 3 % apagado por
defecto, cobrar con pago mixto, dar vuelto aunque sea en otra moneda, dejar ventas en espera e
imprimir un comprobante que dice explícitamente que no sustituye la factura fiscal del SENIAT. El
número de venta no se repite al recargar.

**Dónde vive**

- `app.js`: `state.cart` es un arreglo de líneas (`productId`, `qty`, `unit`, `unitPriceUsd`);
  `addToCart(id, qty)`, `updateQty(id, qty)` y `clearCart()` lo manejan. `calcSale(cart, rate, opts)`
  es la función pura que produce subtotal, base imponible, IVA, IGTF, total USD y total Bs con la
  tasa congelada. `paySale(payments)` recibe una lista de pagos con moneda (`USD`/`Bs`), método
  (`efectivo`, `pago-movil`, `transferencia`, `tarjeta`, `fiado`) y monto; `computeChange(payments,
  totalUsd, changeCurrency)` convierte todo a la moneda elegida para el vuelto. `holdSale()` guarda
  el carrito en `data.holds` y `resumeSale(id)` lo devuelve. `printReceipt()` rellena
  `#receipt-print` y llama a `window.print()`. El consecutivo sale de `data.meta.saleSeq`.
- `index.html`: vista `#view-sale` con buscador `#product-search`, columna de carrito `#cart`,
  modal `#pay-modal` con desglose de pagos y selector de moneda de vuelto, y botón «Cobrar».
- `styles.css`: `.cart-panel`, `.pay-row`, `.receipt` y las reglas de `@media print`.

**Cómo se prueba**

Agregar 0,750 kg de un producto y confirmar que el total usa tres decimales solo en la cantidad.
Ver IVA 16 % e IGTF en 0; encender IGTF en Ajustes y ver el 3 % aparecer. Pagar 20 USD en efectivo
más 50 Bs por Pago Móvil y pedir el vuelto en Bs: el desglose debe cuadrar con la tasa usada.
Dejar la venta en espera, cobrar otra y reanudar la primera sin perder líneas. Imprimir y leer
la leyenda SENIAT. Recargar y comprobar que el siguiente consecutivo es mayor al anterior.

**Qué editar para cambiarlo**

Los valores fiscales por defecto (`DEFAULT_IVA`, `DEFAULT_IGTF`) y su activación están en
`data.settings` / `seed()`; las reglas de cálculo se concentran en `calcSale()` (no se replican en
la vista). La moneda de vuelto y su conversión se ajustan en `computeChange()`; el catálogo de
métodos de pago, en `PAY_METHODS` y en el `<select>` de `#pay-modal` (ambos deben coincidir). La
plantilla del comprobante, incluida la leyenda fiscal, está en `#receipt-print` de `index.html`.

---

## 5. Caja

**Qué hace**

Abrir la caja con un monto inicial por moneda y método, registrar cada cobro como movimiento,
cerrar con conteo físico y mostrar la diferencia **por moneda**, con opción de arqueo ciego (ocultar
el esperado hasta destaparlo). impide cobrar sin caja abierta.

**Dónde vive**

- `app.js`: `openCash(opening)` crea `data.cash.current` con `{openedAt, operatorId, opening:
  {USD, Bs}, movements: []}`. `addCashMovement({currency, method, amount, type, saleId})` se llama
  desde `paySale()` por cada pago y por egresos manuales. `closeCash(counted, blind)` calcula para
  cada moneda `counted - (opening + ingresos - egresos)` y guarda el resultado en
  `data.cash.history` junto con el responsable y la hora. `renderCash()` alimenta la vista.
- `index.html`: vista `#view-cash` con formularios de apertura y cierre, tabla de movimientos
  agrupada por moneda/método y el interruptor de ciego `#cash-blind`.
- `styles.css`: `.cash-grid`, `.cash-diff` y los colores de diferencia positiva/negativa
  (siempre con signo y texto, nunca solo color).

**Cómo se prueba**

Abrir con 100 USD y 200 Bs; hacer dos ventas mixtas; verificar que los movimientos aparecen en su
moneda y método correctos. Cerrar en ciego: el esperado debe estar oculto, se introduce el contado y
al destapar aparecen las diferencias separadas en USD y Bs. Recargar y confirmar que la caja cerrada
y su historial persisten. Intentar una venta sin caja abierta: debe bloquearse con mensaje claro.
Probar un egreso manual y ver que resta solo en la moneda indicada.

**Qué editar para cambiarlo**

Las monedas soportadas se definen en `CURRENCIES` y los métodos en `PAY_METHODS`; la fórmula de
diferencia está en `closeCash()`. La obligatoriedad de caja abierta se decide en `paySale()`. El
formato del arqueo (columnas, orden, signos) se arma en `renderCash()` y se maqueta en
`index.html`/`styles.css`.

---

## 6. Inventario y unidades

**Qué hace**

Mantener stock por unidad (`un`, `kg`, `g`, `l`, `ml`, `paq`), registrar entradas por lote con
fecha de vencimiento, descontar mermas, alertar de mínimos y vencimientos, y convertir kg↔g y l↔ml
sin perder precisión. El stock se guarda siempre en la unidad base del producto.

**Dónde vive**

- `app.js`: constantes `UNITS` y `CONVERSIONS` (kg↔g ×1000, l↔ml ×1000; `paq` usa
  `unitsPerPack` del producto). `convertQty(qty, from, to, product)` es la única conversión usable.
  `products[]` guarda `{id, name, unit, priceUsd, minStock, stockBase, unitsPerPack}`; `batches[]`
  guarda `{productId, qty, expiry, entryDate, costUsd}`. `addStock()` crea lotes,
  `applyShrinkage()` descuenta con motivo, `checkExpiries()` marca alertas y `productsInRisk()`
  alimenta la tabla de riesgo del inicio.
- `index.html`: vistas `#view-inventory` y `#view-batches`, modal de entrada de mercancía y
  badges de «Bajo» / «Vence».
- `styles.css`: `.risk-table`, `.badge-expiry`, `.badge-low`.

**Cómo se prueba**

Crear un producto en kg con 2 kg; registrar entrada de 500 g y ver 2,5 kg; vender 250 g y ver
2,25 kg. Crear un lote que vence mañana y confirmar la alerta. Aplicar merma de 100 g y ver 2,15 kg
con el movimiento registrado. Configurar 1 paq = 12 un y vender 3 un: el paquete debe descontar la
fracción correcta. Intentar vender más de lo disponible y ver el bloqueo; el stock nunca debe ser
negativo.

**Qué editar para cambiarlo**

Agregar o quitar unidades en `UNITS` y sus factores en `CONVERSIONS`; el valor de `unitsPerPack` es
por producto, no global. Toda conversión debe pasar por `convertQty()` para evitar deriva de
redondeo. El umbral de «stock bajo» se decide en `productsInRisk()` y el de vencimiento en
`checkExpiries()`; las columnas visibles están en `index.html`.

---

## 7. Usuarios, PIN y auditoría

**Qué hace**

Diferenciar administrador y cajero, pedir PIN para entrar, permitir cambiarlo y dejar bitácora de
acciones sensibles, sobre todo anulaciones. Es un control local de uso responsable, **no** una
medida de seguridad criptográfica.

**Dónde vive**

- `app.js`: `data.users[]` con `{id, name, role: 'admin' | 'cajero', pinHash}`; se guarda un hash
  con sal, nunca el PIN en texto. `authPin(pin)` valida, `changePin(oldPin, newPin)` actualiza y
  `requireRole('admin')` protege anular, ajustes fiscales, usuarios y reinicio. `logAudit({
  actorId, action, entity, entityId, detail, at })` agrega a `data.audit[]`. `annulSale(id)` revierte
  stock y movimientos de caja y deja su rastro.
- `index.html`: modal de ingreso `#login-modal`, panel de usuarios y cambio de PIN en Ajustes, y
  vista `#view-audit` con la bitácora.
- `styles.css`: estilos del modal y de la tabla de bitácora.

**Cómo se prueba**

Entrar como cajero y comprobar que el botón de anular está deshabilitado. Cambiar el PIN y verificar
que el anterior falla y el nuevo funciona. Anular una venta y confirmar que aparece en la bitácora
con usuario, hora y detalle. Recargar y ver que la bitácora sigue. Inspeccionar
`localStorage['bodegaPosVe:v1']` y verificar que el PIN no aparece en claro.

**Qué editar para cambiarlo**

La enumeración de roles y qué permite cada uno vive en `requireRole()`. La política de PIN
(longitud, intentos, bloqueo temporal) se ajusta en `authPin()` y `changePin()`. Para registrar una
acción nueva solo se añade una llamada a `logAudit()` en el punto correspondiente; los campos que
se muestran se editan en `#view-audit`. Si se cambiara el algoritmo del hash, `migrate()` debe
actualizar los usuarios existentes.

---

## 8. Clientes, fiado y proveedores

**Qué hace**

Registrar clientes con saldo en USD, fiar ventas, recibir abonos en cualquier moneda, controlar un
límite de crédito, marcar morosos y emitir estado de cuenta; además mantener proveedores para
compras y reposición.

**Dónde vive**

- `app.js`: `data.customers[]` con `{id, name, phone, limitUsd, balanceUsd, isMoroso}`;
  `data.creditPayments[]` con `{customerId, amountUsd, amountBs, rateUsed, at}`. `addCreditSale(saleId)`
  suma al saldo cuando el método de pago es `fiado`; `addAbono(customerId, amount, currency)`
  convierte a USD con la tasa vigente y descuenta; `updateMoroso()` compara saldo, límite y
  antigüedad; `customerStatement(id)` arma las filas ordenadas del estado de cuenta.
  `data.suppliers[]` guarda proveedores y sus condiciones.
- `index.html`: vistas `#view-customers` y `#view-suppliers`, modal de abono y modal de estado de
  cuenta.
- `styles.css`: badge de «Moroso» con ícono, y tabla de estado de cuenta legible en impresión.

**Cómo se prueba**

Crear un cliente con límite de 50 USD; fiar 30 USD y ver saldo 30. Abonar en Bs el equivalente a
10 USD y ver saldo 20 con la tasa usada guardada. Superar el límite y comprobar bloqueo o alerta de
morosidad. Generar el estado de cuenta y ver ventas y abonos ordenados por fecha con saldo corriente.
Recargar y verificar que el saldo no cambió. Registrar un proveedor y usarlo en una entrada de
mercancía.

**Qué editar para cambiarlo**

El límite por defecto y la regla de cuándo se considera moroso están en `seed()` y `updateMoroso()`.
La conversión de abonos se decide en `addAbono()` (debe usar la misma tasa que `getRate()`). Las
columnas del estado de cuenta se arman en `customerStatement()` y se presentan en `index.html`.
Los datos de proveedores viven en `data.suppliers` y se enlazan con las entradas de la parte 6.

---

## 9. Reportes, exportación y reinicio

**Qué hace**

Consultar ventas, inventario, caja y crédito por rango de fechas; exportar a CSV (Excel en español)
y a JSON (respaldo completo); importar un JSON validando versión; y reiniciar a datos de prueba solo
tras doble confirmación.

**Dónde vive**

- `app.js`: `reportSales(range)`, `reportInventory()`, `reportCash()`, `reportCredit()` producen
  filas a partir de `data`. `exportCSV(rows, filename)` usa `;` como separador y BOM UTF-8 para que
  Excel respete acentos. `exportJSON()` crea un Blob con `{version, data}` y un enlace de descarga
  temporal. `importJSON(file)` usa `FileReader`, valida `version` y solo entonces reemplaza el
  estado y llama a `save()`. `resetDemo()` exige dos pasos (diálogo + confirmación explícita) antes
  de invocar `seed()`.
- `index.html`: vista `#view-reports` con filtros de fecha, selector de reporte y botones de
  exportar/importar/reiniciar; el segundo paso del reinicio es un modal separado.
- `styles.css`: estilos de filtros, tablas de reporte y modal de confirmación.

**Cómo se prueba**

Generar el CSV de ventas, abrirlo en Excel y comprobar acentos y columnas separadas correctamente.
Exportar JSON, borrar la clave de storage e importar el archivo: el estado debe quedar idéntico.
Importar un archivo inválido o con otra versión: mensaje de error y datos intactos. Intentar
reiniciar: debe aparecer el primer diálogo y luego el segundo; cancelar en cualquiera de los dos
debe conservar los datos. Confirmar ambos pasos y verificar datos semilla (productos, clientes,
usuario administrador y una tasa de ejemplo).

**Qué editar para cambiarlo**

Las columnas, el separador y el nombre de archivo se definen en `exportCSV()`; la validación de
importación en `importJSON()`; el contenido semilla en `seed()`; y los textos y pasos de
confirmación en `resetDemo()` y en los modales de `index.html`. Los rangos por defecto de
`reportSales()` y las columnas de cada reporte se ajustan en sus funciones `report*()`.

---

## 10. Empaquetado y portabilidad

**Qué hace**

Entregar una carpeta que funciona en Windows de 32 o 64 bits sin instalación: doble clic en
`Iniciar.bat`, la app abre con `file://`, todo queda local y un ZIP reproducible permite llevarla
en USB o pasarla a otra PC. Incluye salidas para los fallos típicos (tasa sin conexión, navegador,
pérdida de datos).

**Dónde vive**

- La carpeta `bodega-pos-ve/` con `index.html`, `styles.css`, `app.js`, `Iniciar.bat`, `DESIGN.md`,
  `PRODUCT.md` y esta `GUIA-TECNICA.md`. El `.bat` usa ruta relativa (`start "" "%~dp0index.html"`)
  para no depender del directorio actual. El ZIP final se genera **sobre la carpeta**, de modo que
  al descomprimir aparezca `bodega-pos-ve/` como raíz y no una pila de archivos sueltos.
- `app.js`: sin dependencias externas salvo el `fetch` opcional a DolarApi; la resolución de
  problemas de tasa se apoya en `getRate()` (caché/manual) y en `applyManualRate()`.
- `index.html`: nada de URLs absolutas ni referencias a rutas del equipo de desarrollo.

**Cómo se prueba**

Descomprimir el ZIP en una PC Windows de 32 bits, ejecutar `Iniciar.bat` y comprobar que abre el
navegador con una URL `file:///.../index.html`. Recargar y ver que los datos siguen en ese perfil
del navegador. Copiar la carpeta a un USB y repetir en otra máquina con Edge y con Chrome. Cortar
internet y verificar que la app abre, usa la tasa en caché y permite vender. Buscar en los tres
archivos de código que no quede ninguna ruta `C:\...` ni dependencia de `node_modules`.

**Qué editar para cambiarlo**

El contenido y el nombre del ZIP se deciden al empaquetar; el comportamiento del(los) `.bat` se
edita en `Iniciar.bat`. No hace falta ningún flag especial del navegador para `localStorage` en
`file://` con Chrome/Edge; solo se añadiría un permiso si se decidiera leer archivos locales con
`fetch`, lo cual está fuera del diseño. Solución de problemas a documentar junto al ZIP: si
DolarApi no responde por CORS, usar tasa manual; si no abre el navegador, revisar la asociación de
`.html`; si «desaparecieron» los datos, importar el último JSON; si el storage está bloqueado,
revisar la configuración del perfil y que los archivos no estén en modo de solo lectura.
