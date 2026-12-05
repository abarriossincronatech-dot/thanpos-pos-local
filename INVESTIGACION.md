# INVESTIGACIÓN · Bodega POS VE ("Caja clara")

Fecha de verificación: **30-11-2026**. Alcance: bases de producto para un POS **local, portátil y gratuito** para bodega/abasto venezolano, inspirado en Wink POS y FrixPOS, con dashboard estilo Nimbra y usable por una persona de 55–75 años.

> Convención: las cifras y casos citados provienen de las fuentes listadas al final. Cuando un número es ilustrativo se marca explícitamente como **ejemplo**. Donde una fuente no da un dato (por ejemplo, horarios o ticket promedio), se dice «sin dato verificado» en lugar de inventarlo.

---

## 1. Resumen ejecutivo

- **La bodega venezolana es bimonetaria por operación, no por excepción:** se cobra en bolívares y dólares, se dan vueltos cruzados y se fía en USD con abonos en Bs. El sistema debe modelar la moneda en cada línea, cada pago y cada abono [1][2][3].
- **El problema real no es cobrar, es recordar:** el cuaderno detrás del mostrador, el «apúntame eso» y los abonos parciales perdidos son el origen del descuadre [4][3]. Priorizar fiado y cuadre antes que pantallas bonitas.
- **Offline-first es un requisito de negocio, no una preferencia:** hay apagones e internet intermitente [3][4]; los datos, la tasa en caché y la operación deben vivir en el navegador, con respaldo manual en JSON.
- **Ninguna referencia cubre todo:** Wink POS depende de internet y solo emite recibos [1]; FrixPOS menciona el IVA en sus planes de pago y no es máquina fiscal [2]; Cuadre Diario aporta tasa BCV y caja por turno [4]. Ninguna es, a la vez, gratuita, local, sin internet y accesible para persona mayor.
- **El límite fiscal es claro:** IVA 16% configurable, IGTF apagado por defecto (solo sujetos pasivos especiales), tasa BCV y afiche QR para SUNDDE, máquina fiscal con Reporte Z, y un comprobante que **no sustituye** la factura fiscal del SENIAT [3][2].

---

## 2. Cómo vende realmente una bodega venezolana

### Día típico (caso documentado)

La fuente [3] describe el día real de Carmen, una bodeguera: en una misma jornada atiende cobros mixtos, da vuelto en otra moneda, fía a vecinos, vende por peso, sufre un apagón y al final cuadra la caja por moneda y método de pago, encuentra una diferencia en USD y registra mermas, costo promedio y reposición. No es una secuencia hipotética: es la unidad de análisis del sistema.

**Ejemplo documentado en [3] — vuelto en dos monedas:** el cliente paga con **USD 5** una compra de **USD 3,40**; el vuelto se entrega como **USD 1 + Bs 526,08**. El sistema debe calcular, explicar en pantalla e imprimir ese desglose, no redondearlo a una sola moneda.

**Ejemplo documentado en [3] — peso:** una venta de **0,750 kg de queso**. La cantidad decimal y la conversión a precio por kilo son parte del flujo normal, no un caso especial.

### Horarios y ticket promedio

- **Horarios: sin dato verificado** en las fuentes consultadas. Sí está documentado que el cierre se hace **por turno** [1] y que la caja se lleva **por turno** [4]. Por eso el sistema debe permitir apertura y cierre de turno sin asumir un horario fijo ni una duración determinada.
- **Ticket promedio: sin dato verificado.** No se inventa una cifra. Lo que sí se puede afirmar es que el importe de un ticket puede estar compuesto porbolívares, dólares, peso y abono a deuda previa en la misma operación [1][2][3].

### Formas de pago observadas

| Forma de pago | Evidencia | Implicación mínima |
| --- | --- | --- |
| Bolívares en efectivo | [2][3][4] | Moneda Bs con tasa y fecha asociadas. |
| Dólares en efectivo | [1][2][3] | Moneda USD como moneda de precio habitual [6]. |
| Pago mixto (Bs + USD) | [1][2][3] | Desglose por método; no se pierde el origen del dinero al cuadrar. |
| Vuelto en otra moneda | [1][2][3] | El vuelto puede combinar USD y Bs en la misma venta. |
| Fiado / crédito con abonos | [1][2][3][4] | Saldo por cliente en USD, abonos en cualquier moneda e historial. |
| Venta por peso | [2][3] | Cantidad decimal (kg, gramos, litros) y precio por unidad de medida. |

### Tasa y contexto de canal

- La tasa puede ser **BCV, paralela o manual** [2]; Cuadre Diario destaca la **tasa BCV automática** [4]; SUNDDE exige usar la **tasa BCV** y mantener el afiche QR [3].
- La operación ocurre detrás de un mostrador, con luz de día, lentes y a veces sin energía [3][4]. El producto se usa de pie, con una sola mano libre.
- La app gratuita de Cuadre Diario reporta **5.000 negocios** [4]: el problema del cuaderno es masivo, no anecdótico.

---

## 3. Problemas reales priorizados

P0 = impediría vender/cuadrar hoy; P1 = riesgo alto de pérdida o error; P2 = mejora necesaria para sostenibilidad.

| # | Prioridad | Problema real | Consecuencia | Requerimiento que impone al sistema |
| --- | --- | --- | --- | --- |
| 1 | P0 | El cuaderno detrás del mostrador [4] | Ventas y deudas que no se encuentran al cierre | Registro digital de cada venta y cada abono, con búsqueda inmediata por cliente |
| 2 | P0 | «Apúntame eso» (fiado de palabra, sin comprobante) [4] | Deuda sin monto, sin fecha y sin responsable | Fiado como forma de pago explícita, con cliente, monto y moneda |
| 3 | P0 | Abonos parciales perdidos [4][3] | Saldo incorrecto y desconfianza con el vecino | Abonos parciales en cualquier moneda, acumulados al saldo en USD e historial visible |
| 4 | P0 | Apagones e internet intermitente [3][4] | Ventas detenidas o datos perdidos | `file://` sin servidor, `localStorage`, caché de tasa y respaldo/importación JSON manual |
| 5 | P0 | Vuelto en otra moneda [1][2][3] | Cliente insatisfecho y caja descuadrada | Cálculo de vuelto mixto (USD + Bs) con desglose visible e imprimible |
| 6 | P0 | Cuadre con diferencia en USD [3] | No se sabe si sobra o falta, ni en qué moneda | Cierre por moneda **y** método de pago, con diferencia expresada en la moneda correcta |
| 7 | P1 | Pago mixto en una sola venta [1][2][3] | El origen del dinero se pierde al sumar el total | Líneas de pago independientes dentro de la misma venta |
| 8 | P1 | Venta por peso con decimales (0,750 kg) [2][3] | Error de carga y precio mal calculado | Cantidades decimales, precio por kg/L y subtotal recalculado en pantalla |
| 9 | P1 | Varias tasas posibles (BCV, paralela, manual) [2] | Precios inconsistentes entre turnos | Selección de fuente de tasa y tasa **inmutable** guardada en cada venta |
| 10 | P1 | Cierre por turno [1][4] | No se puede saber quién dejó la diferencia | Apertura/cierre de turno con responsable y arqueo por moneda |
| 11 | P1 | Lotes con vencimiento [1] | Producto vencido en estantería o merma no contabilizada | Lote + fecha de vencimiento + alerta visual («Vence») |
| 12 | P1 | Mermas y reposición [3] | Stock que no coincide con la realidad | Registro de merma, costo promedio y reposición de stock |
| 13 | P1 | Usuario de 55–75 años [6] | Errores de toque, lectura lenta, abandono del sistema | Texto ≥16px, targets ≥48px, contraste alto, flujo lineal y etiquetas en es-VE |
| 14 | P2 | Confusión entre recibo, comprobante y factura fiscal [1][2] | Riesgo fiscal por creer que el recibo sustituye a la máquina | Texto explícito en el comprobante y número de factura fiscal solo como anotación opcional |
| 15 | P2 | IVA e IGTF mal aplicados [2][3] | Impuesto cobrado de más o de menos | IVA 16% configurable; IGTF desactivado por defecto y activable solo para sujetos pasivos especiales |
| 16 | P2 | Proveedores y gastos [1] | Costo real desconocido | Registro mínimo de proveedor/gasto para reposición y costo promedio |

---

## 4. Referencias de producto comparadas

| Capacidad | Wink POS [1] | FrixPOS VE [2] | Cuadre Diario [4] | Este sistema |
| --- | --- | --- | --- | --- |
| Bs / USD y tasa | Vuelto en dos monedas | BCV, paralela o manual | Tasa BCV automática | Tasa en caché + manual; fuente y fecha visibles; tasa inmutable por venta |
| Pago mixto y vuelto | Sí | Sí | No documentado en la fuente | Sí, con desglose e impresión |
| Fiado con abonos | Ventas a crédito con abonos | Sí, con abonos | No documentado en la fuente | Saldo en USD, abonos en cualquier moneda, historial y límite |
| Venta por peso | No documentado en la fuente | Sí | No documentado en la fuente | Sí, cantidad decimal |
| Inventario / lotes | Lotes con vencimiento | Inventario | No documentado en la fuente | Stock, mínimos, lotes, vencimiento, mermas, reposición |
| Caja y turnos | Cierre de caja por turno | Caja | Caja por turno | Apertura/cierre por turno, por moneda y método, con diferencia |
| Reportes | Proveedores/gastos, roles | No detallado en la fuente | Reportes | Reportes locales esenciales |
| Sin internet | **No**: requiere internet | **Sí** | No documentado en la fuente | **Sí**, diseño offline-first |
| Coste / despliegue | No se indica gratuidad | IVA en planes de pago | App gratuita | Gratuito, sin suscripción, se abre desde carpeta |
| Factura fiscal | **No emite**: solo recibos | No es máquina fiscal; «Modo SENIAT» solo anota el número | No documentado en la fuente | Comprobante imprimible que **no sustituye** factura fiscal; número opcional |
| Accesibilidad persona mayor | No documentado en la fuente | No documentado en la fuente | No documentado en la fuente | Requisito central: letras grandes, contraste, targets, flujo simple |

### Qué copiar y qué NO copiar

| Producto | Copiar | NO copiar |
| --- | --- | --- |
| Wink POS [1] | Lotes con vencimiento; crédito con abonos; vuelto en dos monedas; cierre por turno; proveedores/gastos y roles | La dependencia de internet y la idea de que un recibo basta como factura fiscal |
| FrixPOS [2] | BCV / paralela / manual; pago mixto y vuelto; venta por peso; fiado con abonos; funcionamiento sin internet | El IVA dentro de planes de pago (aquí es configuración local); presentar el «Modo SENIAT» como emisión fiscal; cualquier peso de suscripción |
| Cuadre Diario [4] | Tasa BCV automática con fecha visible; caja por turno; reportes; atacar el problema del cuaderno | suponer que cubre fiado, lotes o venta por peso (no está documentado en la fuente); la dependencia de una app externa |

---

## 5. APIs de tasa evaluadas y decisión

### Fuente seleccionada: DolarApi Venezuela [5][6]

- Documentación: <https://dolarapi.com/docs/venezuela/>
- Endpoint: <https://ve.dolarapi.com/v1/dolares>
- Forma de respuesta: arreglo JSON de objetos con los campos `moneda`, `fuente`, `nombre`, `compra`, `venta`, `promedio`, `fechaActualizacion`.
- Verificación del **30-11-2026**: `oficial` con `promedio` **928,5454** y `paralelo` con `promedio` **1065,425737**. Estos valores son una observación de ese día, **no** una configuración fija.

### Decisión

1. **Usar DolarApi VE como única API externa.** Es pública, no requiere clave, devuelve un JSON simple y expone `fechaActualizacion`, necesario para mostrar «Tasa al día con fecha» y para auditar cada venta. Otras APIs no se incorporan: el producto exige una sola dependencia externa y un fallback determinista.
2. **Persistir, no depender.** Al consultar, guardar en `localStorage` la tasa, su `fuente` y `fechaActualizacion`. Cada venta almacena la tasa usada de forma inmutable, aunque la cotización cambie después.
3. **Orden de fallback:** (a) caché local con fecha visible; (b) tasa **manual** introducida por el cajero, porque FrixPOS admite tasa manual [2] y los apagones son reales [3][4]; (c) si no hay tasa, no calcular totales en Bs hasta que se indique una.
4. **No asumir disponibilidad bajo `file://`.** La petición puede fallar por entorno o conectividad; la interfaz debe seguir funcionando con la caché y el modo manual, sin bloquear la venta.
5. **Mostrar siempre la fuente y la fecha** en la píldora de tasa del dashboard, y respetar que SUNDDE exige tasa BCV [3]: la fuente BCV debe ser claramente identificable frente a paralela/manual.

---

## 6. Marco fiscal y contable

- **IVA 16%:** aplicable por defecto y configurable [6]; FrixPOS solo lo incluye en planes de pago [2], pero aquí debe ser una opción local sin coste.
- **IGTF apagado por defecto:** la fuente [3] indica que el IGTF aplica solo a **sujetos pasivos especiales** (Providencia SNAT/2022/000013). El sistema lo deja desactivado y no lo sugiere como cobro habitual.
- **SUNDDE:** usar **tasa BCV** y mantener el **afiche QR** [3]. La tasa paralela puede mostrarse como referencia, pero no debe confundirse con la tasa oficial para la cartelera.
- **Máquina fiscal:** la operación documentada incluye máquina fiscal y **Reporte Z**; se invoca el Art. 8 de la **Providencia SNAT/2011/00071** [3]. El POS es una herramienta de apoyo al mostrador.
- **Homologación de software:** la **Providencia SNAT/2026/00084** derogó la homologación de software desde el **12-08-2026** [3]. Esto no convierte al comprobante del POS en factura fiscal.
- **Comprobante ≠ factura fiscal:** Wink emite solo recibos [1]; FrixPOS no es máquina fiscal y su «Modo SENIAT» únicamente anota el número de factura [2]. Este sistema imprime un comprobante legible que debe decir explícitamente que **no sustituye la factura fiscal del SENIAT** [6], con campo opcional para el número de factura emitida por el equipo fiscal.
- **Contabilidad mínima de la bodega:** mermas, **costo promedio** y reposición [3], además de proveedores/gastos [1], son parte del día real; el sistema debe registrarlos aunque sea en forma simple.

> **Aviso:** este documento es investigación de producto, **no asesoría legal, fiscal ni contable**. Las normas citadas se reproducen como contexto de las fuentes [2][3]; su vigencia y aplicación concreta deben confirmarse con el contador o ante el SENIAT/SUNDDE antes de operar.

---

## 7. Implicaciones de diseño para persona mayor

El usuario objetivo tiene **55–75 años**, usa PC Windows de 32/64 bits, lee en dos monedas y no quiere depender del celular ni de una suscripción [6].

- **Lectura:** texto base ≥ **16px** y nunca por debajo de **13px**; cifra protagonista 40px; números con `tabular-nums` para que las columnas de Bs y USD no «bailen» [6].
- **Contraste:** objetivo **7:1** en texto normal, con texto secundario y tenue definido; el estado nunca se comunica solo con color («Bajo», «Vence», «Moroso» van acompañados de texto/ícono) [6].
- **Targets:** mínimo **48×48px**, con foco visible de 3px y `skip link` [6]. Evitar iconos sin etiqueta.
- **Flujo simple:** una sola acción principal visible («Nueva venta»); secuencia lineal **buscar → cantidad (decimal) → cobrar (mixto) → vuelto → imprimir**. Sin menús profundos para operaciones diarias.
- **Cero ambigüedad monetaria:** cada total dice su moneda; el vuelto mixto se desglose en USD y Bs antes de confirmar [3].
- **Tasa visible:** píldora con fuente y fecha, y aviso claro si se está usando tasa manual o caché [2][5].
- **Accesibilidad operativa:** `aria-live` en el total del carrito y en el estado de la tasa; `prefers-reduced-motion` congela la animación sin perder información [6].
- **Impresión:** comprobante en hoja limpia blanca, texto negro, sin cristal ni auroras, con el aviso fiscal impreso [6].
- **Escalera de ayuda:** botón de reinicio con datos de prueba (modo demo) para practicar sin riesgo [6]; nada de suscripciones, instalación ni inventario de pasos ocultos.

---

## 8. Fuentes

1. Wink POS — *Bodegas y abastos*: <https://wink-pos.com/para/bodegas-y-abastos>
2. FrixPOS — *Venezuela*: <https://frixpos.com/venezuela/>
3. Andes Ventas — *Sistema para bodegas* (día real de Carmen, vuelto en dos monedas, fiado, peso, apagón, cuadre, mermas, marco fiscal): <https://www.andesventas.com/blog/sistema-para-bodegas>
4. Estamos en Línea — *Los ingenieros portugueses crearon la app gratuita con la que las bodegas venezolanas están dejando el cuaderno* (Cuadre Diario): <https://www.estamosenlinea.com.ve/2026/11/30/ingenieros-portuguesenos-crearon-la-app-gratuita-con-la-que-las-bodegas-venezolanas-estan-dejando-el-cuaderno/>
5. DolarApi — *Documentación Venezuela*: <https://dolarapi.com/docs/venezuela/>
6. DolarApi VE — endpoint <https://ve.dolarapi.com/v1/dolares> (verificado 30-11-2026: oficial `promedio` 928,5454; paralelo `promedio` 1065,425737).

**Documentos internos de contexto (sin URL pública):** `PRODUCT.md` y `DESIGN.md` de este mismo directorio, usados como restricciones de diseño y no como fuentes externas.
