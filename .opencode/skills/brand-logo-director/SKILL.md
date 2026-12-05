---
name: brand-logo-director
description: Auditor?a y redise?o/optimizaci?n de logotipos, isotipos, favicons, proporciones, legibilidad en tama?os peque?os y fondos claros/oscuros, consistencia tipogr?fica y gu?as de marca limpias en c?digo/SVG/CSS. Usar al evaluar o proponer identidad gr?fica de un proyecto.
---

# Brand Logo Director

Audita y propone mejoras de identidad gr?fica sin romper la marca existente.

## Alcance
- Logotipos, isotipos, wordmarks, favicons/app icons, splash, lockups horizontales/verticales.
- Archivos: `*.svg`, `*.png`, `*.webp`, `*.ico`, referencias en `index.html`, `manifest.json`, CSS, README.

## Checklist de auditor?a
1. **Inventario**: listar archivos de marca, d?nde se usan, tama?os reales de render y variantes (claro/oscuro).
2. **Legibilidad**: probar mentalmente/por c?digo a 16px, 24px, 32px, 48px; favicon; sidebar colapsada; m?vil.
3. **Construcci?n SVG**: viewBox limpio, formas simples, sin filtros innecesarios, colores con intenci?n, texto convertido a paths o tipograf?a disponible.
4. **Contraste y fondos**: versi?n sobre fondo oscuro, claro y fotograf?a; evitar dependencia de sombras para leer.
5. **Consistencia**: misma paleta, radio, grosor, lenguaje geom?trico entre icono/app/logo.
6. **Tipograf?a**: jerarqu?a marca vs descriptor; evitar dos voces tipogr?ficas que compiten.
7. **Uso en producto**: espacio libre, alineaci?n, tama?o m?nimo, no deformar.

## Entregables (no destructivos)
- Diagn?stico por archivo: `archivo:l?nea/uso ? problema ? impacto ? propuesta`.
- Propuestas en carpeta separada (`propuestas/branding-marketing-vzla/`), nunca sobrescribir el logo oficial.
- Si se propone SVG nuevo: incluir versi?n icon-only, horizontal y nota de uso sobre fondo claro/oscuro.
- Para aplicar un cambio real al logo oficial: pedir aprobaci?n expl?cita al usuario y mostrar diff/preview.

## Criterios de calidad
- Menos detalle = m?s recordaci?n en POS/retail.
- El isotipo debe funcionar solo (favicon/app icon).
- El descriptor debe leerse en una sola pasada ("Punto de venta", "Ventas claras", etc.).
- Evitar clich?s gen?ricos; priorizar confianza, rapidez y claridad.
