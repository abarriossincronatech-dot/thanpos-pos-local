# Bodega POS VE · Caja clara

Punto de venta **local, portátil y gratuito** para una bodega o abasto venezolano.
Funciona en el navegador, sin instalar nada, sin servidor y sin pago mensual.
Guarda todos sus datos en este navegador y puede exportarlos a un archivo JSON.

---

## 1. Cómo abrirlo

**Opción A (recomendada):** haga doble clic en `INICIAR.bat`.

**Opción B:** haga doble clic en `index.html` (o arrastre el archivo a Chrome, Edge o Firefox).

No necesita internet para vender. Solo se usa internet para consultar la tasa de cambio; si no hay conexión, el sistema usa la última tasa guardada y lo indica con una píldora ámbar.

### Requisitos

- Windows de 32 o 64 bits, macOS o Linux; también funciona en tablet/celular.
- Navegador moderno (Chrome, Edge, Firefox o Safari).
- No requiere instalación, permisos de administrador ni módulos ES.

> **Importante:** no mueva ni cambie de nombre la carpeta mientras use sus datos. El navegador asocia el `localStorage` con la ruta del archivo. Antes de mover la carpeta, descargue un respaldo JSON y restáurelo en la nueva ubicación.

---

## 2. Primer uso

1. Abra `index.html`.
2. Entre con **Administrador** y PIN **1234** (predeterminado).
3. Vaya a **Usuarios** y cambie el PIN. Cree usuarios cajeros si hay más de una persona.
4. Vaya a **Ajustes** y llene razón social, RIF, dirección y teléfono.
5. En **Ajustes → Tasa de cambio** confirme que usa **Oficial BCV** (recomendado por SUNDDE) y pulse «Actualizar ahora».
6. En **Caja**, abra el turno con el fondo real en USD y Bs. Ya puede vender.

El PIN es un control de caja local, **no seguridad bancaria**: se guarda en texto dentro del navegador.

---

## 3. Qué puede hacer

| Área | Funciones |
| --- | --- |
| **Vender** | Buscar por nombre o código, cantidades decimales (0,750 kg), kg/g/l/ml, descuentos, IVA 16 %, pago mixto en 7 métodos, vuelto en otra moneda, fiado con límite, comprobante imprimible, ventas en espera. |
| **Caja** | Apertura con fondo en USD y Bs, movimientos por moneda y método, salidas (hielo, compras), cierre con esperado vs declarado y diferencia en la moneda correcta. |
| **Clientes** | Saldo en USD, límite de crédito, etiqueta «Moroso», abonos en USD o Bs, estado de cuenta. |
| **Productos** | Precio USD y costo USD, stock, mínimos, unidades, IVA aplicable, activar/desactivar. |
| **Entradas** | Lotes con costo, vencimiento y proveedor; costo promedio ponderado. |
| **Alertas** | Stock bajo, lotes por vencer en 7 días, mermas con motivo. |
| **Reportes** | Ventas por periodo, IVA, top productos, exportación CSV y respaldo JSON. |
| **Usuarios** | Admin / Cajero, PIN, alta/edición/desactivación, auditoría de acciones. |
| **Ajustes** | Datos del negocio, IVA, IGTF (apagado), tema claro/oscuro, efecto cristal, tasa oficial/paralela/manual, reinicio y respaldo. |

### Vuelto en otra moneda

Si debe USD 3,40 y le pagan USD 5,00, el sistema calcula USD 1,60 de vuelto. Puede devolver, por ejemplo, USD 1,00 + Bs 526,08 (el resto a la tasa vigente). Escriba ambos montos en el carrito antes de confirmar; el sistema valida que cuadre.

### Factura fiscal

Este programa genera **comprobantes de venta**, no sustituye la factura fiscal del SENIAT. Si su negocio usa máquina fiscal, anote el número en el comprobante. El IGTF 3 % viene apagado: solo debe activarlo si es sujeto pasivo especial.

---

## 4. Respaldos y reinicio

- **Respaldo:** Reportes o Ajustes → «Descargar copia». Guarde el JSON en otro disco o en la nube.
- **Restaurar:** «Restaurar JSON», seleccione el archivo y confirme. Reemplaza todos los datos.
- **Borrar solo ventas:** para probar sin perder catálogo, clientes ni usuarios.
- **Reiniciar datos de prueba:** borra todo y siembra 12 productos bodegueros, 4 clientes, 2 usuarios y la tasa actual. Pide **dos confirmaciones**.

---

## 5. Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `F2` | Ir a buscar producto |
| `F4` | Cobrar la venta actual |
| `Esc` | Cerrar diálogo |

---

## 6. Solución de problemas

| Síntoma | Solución |
| --- | --- |
| «Sin conexión: se mantiene la última tasa guardada» | Es normal sin internet. Conecte y pulse el botón de actualizar tasa. |
| La pantalla se ve lenta | Ajustes → desactive «Usar efecto cristal». |
| No aparecen los datos de antes | Verifique que abre el mismo `index.html` desde la misma ruta; restaure el respaldo JSON. |
| No imprime | Use Chrome o Edge, Ctrl+P, seleccione impresora y active «Fondos de página» si quiere el tinte. El comprobante se imprime en blanco y negro. |
| El navegador bloquea el archivo | En Chrome, permita el acceso a archivos locales o abra con `INICIAR.bat`. |

---

## 7. Contenido de la carpeta / ZIP

```
index.html            Interfaz y estructura
styles.css            Tokens, tema claro/oscuro, cristal, impresión
app.js                Toda la lógica (ventas, caja, tasa, datos)
INICIAR.bat           Atajo para abrir en Windows
README.md             Esta guía rápida
GUIA-TECNICA.md       Guía técnica por parte (10 secciones)
INVESTIGACION.md      Referencias y problemas reales de bodega
NIMBRA-ADAPTACION.md  Adaptación del estilo Nimbra
PRODUCT.md            Contexto de producto
DESIGN.md             Decisiones de diseño
PROMPT-POS-BODEGA-VE.md (en la carpeta padre) Prompt maestro original
```

**Versión 1.0 · Datos guardados localmente en este navegador.**

Aviso: esta herramienta es de apoyo operativo y no sustituye asesoría contable, legal ni fiscal.


---

## Despliegue 24/7 (Supabase + Vercel) y módulos avanzados

### 1. Base de datos
1. Crea proyecto en **Supabase**.
2. Copia el contenido de `supabase/schema.sql` en **SQL Editor** y ejecütalo.
3. Copia `Project URL` y `anon key` en `config.js` (`supabaseUrl`, `supabaseAnonKey`). Nunca pongas la `service_role` key.
4. Habilita Realtime (el SQL ya agrega las tablas a la publicación).

### 2. Vercel + GitHub
1. `git init && git add . && git commit -m "ThanPos initial"` (el repo ya viene preparado).
2. Crea repo en GitHub y haz `git remote add origin <URL>` + `git push -u origin main`.
3. En Vercel → **Import Project** → selecciona el repo → Deploy. Los futuros `git push` despliegan automáticamente.
4. Variables de entorno: no son necesarias en runtime porque `config.js` es estático; si prefieres env vars, inyéctalas en build.

### 3. Panel Super Admin
Accesible solo con `abarrios.sincronatech@gmail.com` y claim `app_metadata.role = 'superadmin'`.
Muestra negocios/estado, dispositivos en tiempo real y botones Pausar/Bloquear/Reactivar. El bloqueo se refleja en el POS vía Realtime y bloquea escrituras en Supabase por trigger.

### 4. Factura y reporte contable
- **Editor de factura**: edita razón social, RIF, dirección, pie, papel (58/80/hoja), colores y campos visibles. La factura imprime **solo en Bs** con `(G)`/`(E)`, `SUBTTL`, `EXENTO`, `BI G16,00%`, `IVA G16,00%`, `TOTAL` y `CAMBIO`.
- **Reporte contable**: desglose de Subtotal, Exento, Base Gravada, IVA, Total, métodos de pago y correlativos, con exportación `.xlsx` (ExcelJS) y botón **Compartir por WhatsApp** (`navigator.share` + respaldo `wa.me`).

### 5. Impresión directa
Ejecuta `ACCESO-DIRECTO-IMPRESION.bat`, pega la URL de Vercel y se abre Chrome/Edge con `--kiosk-printing`: al imprimir no aparece la vista previa. Configura la impresora térmica como predeterminada. Desde el teléfono, abre la URL y usa **Compartir** para enviar el Excel a la contable por WhatsApp.
