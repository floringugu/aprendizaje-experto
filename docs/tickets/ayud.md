---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos]
toca: [src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/, src/dominio/recu/, tests/unidad/aplicacion/recu/, tests/unidad/dominio/recu/, tests/unidad/aplicacion/pant/pantallas-practica.test.ts, config/en-rojo/AYUD-1.1, config/en-rojo/AYUD-3.1, config/en-rojo/AYUD-7.2, docs/tickets/ayud.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: los ejemplos resueltos se alternan con los problemas y se estudian

**Qué:** la primera parte de AYUD, que se dividió el 06-12-2026 (abajo, «Cómo se dividió»). Implementa `estudiarEjemplo`, hoy `sinImplementar` (`src/aplicacion/recu/casos-de-sesiones.ts:18`), y que la sesión de un objetivo con ayuda alterne ejemplo resuelto y problema (AYUD-1.1), con solo los pasos no retirados y sin pedir autoexplicación por defecto (AYUD-3.1), y con el diagrama del ejemplo (AYUD-7.2). Paga D37 antes, en su propio commit: los ejemplos entran en la cola de la sesión (`docs/deuda-diseno.md:46`); y revisa D13 (`instruccionesAutoexplicacion` fijo a `[]`, `docs/deuda-diseno.md:29`) con lo que pide AYUD-6.6. Añade la fuente de la pieza (`Fuente` de `src/aplicacion/comun/contenido.ts:10`: documento, lugar y frase, `features/material.feature:11-13`), opcional porque el contenido escrito a mano no la lleva, a `EjemploPresentado`, que rellena aquí, y a `InstruccionPresentada`, que rellenará `ayud-primera-sesion`: así `ayud-pantallas` puede hacer «Ver en tu documento» a la vez que esa parte.

**Hecho cuando:** AYUD-1.1, AYUD-3.1 y AYUD-7.2 pasan y sus ficheros de `config/en-rojo/` están borrados; `estudiarEjemplo` tiene sus pruebas unitarias; D37 está pagada o anotada con su porqué; el diseño elegido y el descartado están en «## Diseño» de este ticket, para `ayud-cierre`; y `make check` da verde.

**Leer primero:** `features/ayuda.feature:37-62` (la regla 1) y `:136-146` (la regla 3); las filas «Ayuda adaptativa» y «Reintroducir la ayuda» del plan §0 (`docs/plan.md:27` y `:38`); `src/aplicacion/comun/sesiones.ts:73-140` (los tipos que se presentan); `src/aplicacion/recu/practica.ts`; `tests/aceptacion/pasos/ayuda.ts`; D37 y D13 en `docs/deuda-diseno.md`; el apartado «Una pantalla por fichero» de `docs/areas/PANT.md:36-42`.

## Por qué

AYUD tiene 43 escenarios en rojo (`ls config/en-rojo/ | grep -c ^AYUD`) y era un ticket grueso, que se divide en su primera conversación (plan §6, «Tickets»). Todas las reglas que montan la sesión cambian `src/aplicacion/recu/practica.ts`, así que van en cadena, y esta es la primera porque D37 dice que se pague al implementar `estudiarEjemplo`.

## Cómo se dividió (06-12-2026)

| Ticket | Qué | Depende de (además de lo heredado) |
|---|---|---|
| `ayud` | Ejemplos resueltos: alternar ejemplo y problema, `estudiarEjemplo`, D37, y la fuente en lo que se presenta. AYUD-1.1, 3.1 y 7.2. | — |
| `ayud-ajuste` | La regla del ajuste semanal de los pasos retirados, en el dominio y con sus pruebas. No saca escenarios del rojo: los usa el bucle de BUCL. | — |
| `ayud-primera-sesion` | La primera sesión de un objetivo: intento de exploración, prepreguntas y la instrucción con su diagrama y su fuente. AYUD-4, 5, 7.1, 7.5 y 8. | `ayud` |
| `ayud-pantallas` | Las fichas de la Sesión de práctica: la instrucción, una ficha por frase; el ejemplo, un paso por ficha; el diagrama al lado y «Ver en tu documento». | `ayud` |
| `ayud-autoexplicacion` | La autoexplicación tras la instrucción, con su pantalla. AYUD-6. | `ayud-primera-sesion`, `ayud-pantallas` |
| `ayud-cierre` | Cerrar el área, con los 12 escenarios que necesitan el bucle semanal. | todos los anteriores, `BUCL` |

`ayud` y `ayud-ajuste` pueden tener carril a la vez, y después `ayud-primera-sesion` y `ayud-pantallas`: sus `toca` no se solapan. Cada parte escribe su diseño en su propio ticket, y `ayud-cierre` lo junta en `docs/areas/AYUD.md`, para que ningún carril comparta ese fichero.

## Decisiones del dueño (06-12-2026)

1. **AYUD se divide en seis tickets**, los de la tabla de arriba, con tres partes en cadena sobre el fichero que monta la sesión (ejemplos, primera sesión y autoexplicación) y la regla semanal y las pantallas en paralelo.
2. **De la maqueta del 06-12-2026 entra lo que ya se puede:** la instrucción en una ficha por frase, el diagrama al lado y el desplegable «Ver en tu documento». El aro animado sobre la zona del diagrama de la que habla cada ficha, y su interruptor, van a un ticket aparte que se diseña con el de acelerar la redacción: el material no guarda qué zona del dibujo va con cada frase.
3. **AYUD hace la regla del ajuste semanal y BUCL la usa.** `ayud-ajuste` la escribe en el dominio con sus pruebas; la parte de BUCL que implementa `ejecutarBucle` la llama. Los 12 escenarios que necesitan el bucle (AYUD-1.2, 1.3, 2.1 a 2.7, 5.6, 7.3 y 8.12) salen del rojo en `ayud-cierre`, con BUCL cerrada.
4. **Una ficha por frase en la instrucción**, partida por la app sin IA, como en la maqueta. Si con material real salen demasiadas, se cambia luego.
5. **Un paso por ficha en los ejemplos resueltos:** el enunciado y el diagrama arriba, y los pasos retirados no salen.
