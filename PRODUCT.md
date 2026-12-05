# PRODUCT · Bodega POS VE ("Caja clara")

<!-- impeccable:product-context 1 -->

## producto

Sistema de punto de venta **local, portátil y gratuito** para una bodega/abasto venezolano de barrio.
Corre en el navegador desde una carpeta; no requiere instalación, servidor, internet permanente ni
pago mensual. Guarda todos los datos en el `localStorage` del navegador y permite respaldo/importación
manual en JSON.

## usuario real

Bodeguero o cajero de 55–75 años. Trabaja en una PC Windows de 32 o 64 bits, a veces con cortes de
luz e internet intermitente. Lee precios en dólares y bolívares, fía a vecinos ("apúntame eso"), vende
por kilo/gramo/litro y cuadra la caja por moneda al final del turno. Necesita letras grandes y acciones
obvias: no quiere depender del celular ni de una suscripción.

## trabajo que debe hacer el producto

1. Vender rápido: buscar producto, agregar cantidad (incluido decimal), cobrar con pago mixto y dar
   vuelto aunque sea en otra moneda.
2. No perder el fiado: saldo por cliente en USD, abonos en cualquier moneda y límite de crédito.
3. Saber qué hay: stock por unidad, mínimos, lotes con vencimiento, mermas y reposición.
4. Cuadrar la caja: apertura/cierre por moneda y método, diferencias en la moneda correcta.
5. Cumplir con lo básico: IVA 16% configurable, IGTF desactivado por defecto, comprobante
   imprimible y número de factura fiscal opcional (el sistema no sustituye a la máquina del SENIAT).
6. Seguir funcionando sin internet: tasa en caché, datos locales y operación offline.

## restricciones

- HTML + CSS + JS clásico, sin módulos ES ni build; abrir con `file://`.
- Sin librerías de pago, sin backend propio, sin binarios (compatible 32/64 bits).
- API externa única: DolarApi Venezuela (`ve.dolarapi.com`), con fallback manual.
- Interfaz en es-VE, contraste alto, texto base ≥ 16px, targets ≥ 48px.
- Modo demo con datos sembrados y botón de reinicio para pruebas.

## contexto heredado

Inspiración visual: `PROMPT-estilo-nimbra.md` y `plantilla-estilo-nimbra.html` (directorio padre).
Inspiración de producto: Wink POS y FrixPOS (Venezuela), adaptados a un escenario **offline-first**
y accesible para personas mayores. Investigación detallada en `INVESTIGACION.md`.
