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

## Diseño

**Interfaz elegida: una función que decide la mezcla entera.** `problemasDeLaMezcla(entrada): readonly string[]` devuelve los ids de los problemas que entran en una sesión intercalada del grupo `entrada.grupo`, ya en el orden en que se presentan. Una lista vacía quiere decir «esta sesión no se intercala»: o la fase no es la configurada (INTE-1), o no hay nada que mezclar; el que llama la monta por bloques. La entrada trae los datos ya leídos y ningún acceso al estado:

- `fase` (la de la persona), `faseIntercalado` (`fase_intercalado`, ya leído) y `grupo`.
- `categorias`: `{ id, grupo? }`. Una categoría sin grupo, o de otro grupo, no entra (INTE-2.1, 2.2).
- `objetivos`: `{ id, dominado }`. Un problema de un objetivo no dominado no entra (INTE-4.1); el ticket decía «objetivos con su grupo», pero el grupo es de la categoría, no del objetivo.
- `problemas`: `{ id, categoria, objetivo, reservado, borrador, intentoIntercalado, respondido }`, en el orden del contenido. Los del borrador no entran (INTE-6.1). Solo se reciben problemas: los hechos los filtra quien llama (INTE-2.3 ya pasa y no cambia).

El orden: los problemas no reservados se mezclan por turnos entre las categorías del grupo (`intercalarPorTurnos`, una lista por categoría), para que dos seguidos casi nunca sean de la misma categoría. Los reservados van al final, y solo si todos los no reservados que entran en la mezcla ya tienen un intento intercalado; los ya respondidos no vuelven (INTE-5.1, 5.3). El tope «todos los del grupo» cuenta solo los problemas que entran: uno de un objetivo sin dominar nunca tendrá intento intercalado y bloquearía los reservados sin remedio. El contexto del intento (`intercalado` o `transferencia`) lo sigue poniendo `respuestas.ts`.

**Interfaz descartada: un predicado por problema.** `entraEnLaMezcla(problema, contexto): boolean`, y el orden en otra función aparte. Es lo más parecido a cómo se pregunta («¿entra este?») y deja cada regla en una línea. Se descarta porque la regla de los reservados depende de todo el grupo (INTE-5.1: «mientras queden problemas sin intento intercalado»), así que el contexto de cada llamada llevaría igualmente la lista entera, y el orden (reservados al final, por turnos) tendría que repetirlo cada quien que llama: dos funciones con la misma entrada y un orden de llamada que se puede equivocar. Con una función que devuelve la lista, la sesión no sabe qué reglas hay.
