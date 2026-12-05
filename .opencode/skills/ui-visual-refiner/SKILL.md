---
name: ui-visual-refiner
description: Auditor?a visual de interfaz (espaciado, contraste, jerarqu?a tipogr?fica, tarjetas, botones, estados vac?os/cargando, responsive m?vil y escritorio, coherencia crom?tica) manteniendo la funcionalidad intacta. Usar al pulir UI de web apps.
---

# UI Visual Refiner

Mejora la UI sin cambiar l?gica de negocio.

## Reglas
- No renombrar IDs, `data-action`, rutas, claves de storage ni contratos JS.
- No eliminar flujos; solo mejorar presentaci?n, jerarqu?a, accesibilidad y consistencia.
- Mobile-first real: probar 360x800, 390x844; nada tapado por tabbar/safe-area.

## Checklist
1. **Jerarqu?a**: una acci?n primaria por vista; t?tulos, subt?tulos y KPIs con escala clara.
2. **Contraste**: texto legible (WCAG AA m?nimo pr?ctico), especialmente para adulto mayor.
3. **Espaciado**: ritmo consistente (8/12/16/24), tarjetas respirando, tablas legibles.
4. **Componentes**: botones, pills, inputs, tablas, modales, toasts con estados hover/focus/disabled.
5. **Estados**: vac?o, cargando, error, ?xito, offline, suspendido; mensajes claros.
6. **Responsive**: sin overflow horizontal; tablas con scroll contenido; CTAs alcanzables.
7. **Color**: sem?ntica estable (?xito/aviso/error/acento), sin usar color como ?nica se?al.
8. **Rendimiento visual**: modo bajo rendimiento debe verse limpio, no "roto".

## Entregables
- Tabla de hallazgos con archivo/componente, problema, propuesta y riesgo.
- Parches peque?os y reversibles; validar con captura/smoke test.
- Para cambios grandes de layout: proponer antes de aplicar.
