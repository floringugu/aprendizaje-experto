---
fase: impl
area: INTE
depende: [mast-pasos-fase-avanzada, inte-pasos]
toca: [src/dominio/inte/, tests/unidad/dominio/inte/, docs/tickets/inte-regla.md, docs/deuda-diseno.md]
estado: abierto
---
# INTE: la regla del intercalado, como función pura

**Qué:** la regla que decide qué problemas entran en la mezcla de una sesión y en qué orden, en `src/dominio/inte/intercalado.ts`, con los parámetros como argumentos. Cubre lo que piden los seis escenarios de INTE que siguen en rojo (`config/en-rojo/INTE-*`). Solo se intercala en la fase configurada (`fase_intercalado`, INTE-1.1 y 1.2). Solo se mezclan categorías del mismo grupo de parecidas (INTE-2.1 y 2.2). Un objetivo nuevo se practica por bloques hasta dominarlo (INTE-4.1). Los problemas reservados entran tras los demás del grupo, y una sola vez (INTE-5.1). Recibe los datos ya leídos (los objetivos con su grupo y si están dominados, los problemas con su categoría y si son reservados o del borrador, y la fase) y devuelve la lista ordenada. No lee el estado. Hoy la mezcla la hace `sesionIntercalada` (`src/aplicacion/recu/practica.ts:70-95`, «lo mínimo para MAST»). Este ticket no la cambia: la conecta `inte`, cuando AYUD deje de tocar la sesión. Por eso aquí ningún escenario sale del rojo. Cada uno de los seis tiene al menos un test unitario con sus mismos datos, y también INTE-3 y 6, que ya pasan, para que la regla nueva no los rompa. Antes de escribir el código, escribe en este ticket una sección «## Diseño» con la interfaz elegida y otra radicalmente distinta que descartas, con su motivo (plan §0, «Diseño de módulos»).

**Hecho cuando:** la función existe y sus tests unitarios cubren INTE-1.1, 1.2, 2.1, 2.2, 4.1 y 5.1, además de las reglas 3 y 6; la sección «## Diseño» está escrita; `make check` da verde con los seis aún en rojo; y el PR está fusionado.

**Leer primero:** `features/intercalado.feature` (reglas en las líneas 25, 50, 73, 86, 110 y 150); `tests/aceptacion/pasos/intercalado.ts`; `src/aplicacion/recu/practica.ts:60-100` (la mezcla de hoy); `src/dominio/comun/turnos.ts`; `config/parametros/fase_intercalado.json`; `src/dominio/ayud/ajuste.ts` (una regla pura del mismo estilo).

## Por qué

`inte` toca `src/aplicacion/comun/sesiones.ts` y `src/aplicacion/recu/practica.ts`, igual que la cadena de AYUD que está en marcha (`ayud-primera-sesion` y `ayud-autoexplicacion`). Escribir la regla aparte deja que avance ya, con un `toca` que no se solapa con nadie. Es el mismo patrón que `ayud-ajuste` (PR #181).

## Decisiones del dueño (06-12-2026)

1. **La regla ya, el montaje luego.** Este ticket escribe la regla pura. `inte` la conecta a la sesión cuando termine `ayud-autoexplicacion`.
