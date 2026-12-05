---
name: pos-bodega-auditor
description: Auditoría y construcción de sistemas POS para bodegas y comercios en Venezuela. Usar al revisar, corregir o diseñar cálculos multimoneda, fiscales, inventario, caja, facturación térmica y PWA de un POS venezolano.
---

# POS Bodega Auditor (Venezuela)

Skill reutilizable para auditar, corregir y construir puntos de venta locales para bodegas venezolanas. Aplica a proyectos web (HTML/CSS/JS, PWA, Supabase, Vercel) y a sistemas portátiles `file://`.

## Reglas obligatorias (no negociables)

### 1. Precisión decimal multimoneda
- Nunca usar floats JS directos para dinero. usá enteros en centavos (o `decimal.js`/`big.js`) y redondeá **solo al mostrar**.
- Tasa BCV: guardar siempre el valor congelado por venta (`tasa_usada`), nunca recalcular ventas pasadas con la tasa actual.
- Toda operación en USD/Bs debe registrar: monto original, moneda, tasa usada y equivalente.
- Vuelto y diferencia cambiaria: calcular en la moneda entregada y su equivalente, sin duplicar movimientos de caja.

### 2. Fiscalidad venezolana
- Discriminación estricta: producto **Exento `(E)`** vs **Gravado `(G)`** al IVA 16%.
- Desglose contable exacto, siempre en este orden:
  1. `SUBTOTAL` (bruto)
  2. `EXENTO (E)`
  3. `BASE IMPONIBLE 16% (G)`
  4. `IVA 16% (G)`
  5. `TOTAL`
  6. `CAMBIO`
- IGTF 3% **solo** sobre pagos en divisas **en efectivo** aplicados al total; nunca sobre Bs, Zelle, transferencias ni sobre el vuelto/sobrepago.
- El comprobante imprime **solo en Bolívares (Bs)**, con `(G)`/`(E)` por línea, correlativo y fecha/hora. No es factura fiscal SENIAT salvo emisión autorizada.

### 3. Modo PWA y sincronización
- `manifest.json`, Service Worker con caché de shell, iconos y diseño responsivo (PC + teléfono).
- Persistencia local como fallback (IndexedDB/localStorage) + sincronización en tiempo real (Supabase Realtime) con cola offline e idempotencia por `sale_id`/`device_id` para evitar ventas duplicadas al reconectar.
- Nunca depender de que el navegador esté siempre abierto: la operación crítica debe sobrevivir cortes de luz/red.

### 4. Impresión térmica
- 58 mm: ancho útil ~48 mm; 80 mm: ~72 mm; hoja normal: layout alternativo.
- `@media print` simple: blanco/negro, sin grises, sin `backdrop-filter`, sin encabezados/pies del navegador, `size:auto`, márgenes 0.
- Modo directo con Chrome/Edge `--kiosk-printing` (sin diálogo); el POS debe degradar gracefully a diálogo normal si no está en modo kiosco.

## Flujo de auditoría
1. Inventariar archivos, dependencias y punto de persistencia.
2. Mapear flujo de datos: producto → carrito → venta → stock → caja → reporte → impresión.
3. Clasificar hallazgos: Crítico / Alto / Medio / Bajo con archivo, función e impacto en caja.
4. Corregir con cambios quirúrgicos; nunca refactor amplio sin necesidad.
5. Verificar con cálculos de prueba y recarga en navegador sin errores de consola.

## Entorno
- Sin build/npm: código compatible con `file://` y con hosting estático (Vercel).
- UTF-8 limpio: prohibido `?` o caracteres de reemplazo dentro de palabras españolas.
- Roles: cajero vs admin vs superadmin; acciones sensibles (tasa, anulación, respaldo, usuarios) restringidas.
