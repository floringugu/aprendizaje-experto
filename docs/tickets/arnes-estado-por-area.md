---
fase: impl
area: ARNES
depende: [arnes-estado-diseno]
toca: [src/aplicacion/, tests/unidad/, docs/deuda-diseno.md]
estado: abierto
---
# Cada área guarda su estado en su módulo, y `estado.ts` solo los reúne

**Qué:** segunda mitad del paso 4d del rediseño del arnés (decisión Q25). Implementa la sección «## Diseño» de abajo, que escribe `arnes-estado-diseno`: reparte `EstadoDominio` y `EstadoPersona` por área y pasa a la interfaz nueva a quienes los usan. Solo refactoriza: no cambia el comportamiento. Si paga D36 o D37, lo apunta en `docs/deuda-diseno.md`.

**Hecho cuando:** un área nueva añade su estado con, como mucho, una línea en una lista ordenada de `src/aplicacion/estado.ts`; lo demás de «## Diseño» está aplicado; `make check` da verde sin cambiar ningún test de aceptación.

**Leer primero:** «## Diseño», abajo; `src/aplicacion/estado.ts`; D36 y D37 en `docs/deuda-diseno.md:43-44`.

## Por qué

- Las cifras están en el «Por qué» de `arnes-estado-diseno`: 6 de los 48 PR de producto tocaron estas líneas, y `estado.ts` se escapó del `toca` en 3 tickets.

## Diseño

Pendiente: lo escribe `arnes-estado-diseno`.
