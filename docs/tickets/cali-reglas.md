---
fase: impl
area: CALI
depende: [RECU, cali-pasos]
toca: [src/dominio/cali/, tests/unidad/dominio/cali/, docs/tickets/cali-reglas.md, docs/deuda-diseno.md]
estado: abierto
---
# CALI: los cálculos de la calibración que enseña el bucle, como funciones puras

**Qué:** las reglas 2, 4, 5 y 6 de `features/calibracion.feature`, que el paso 2 del bucle semanal enseña. Cada una es una función pura de `src/dominio/cali/`, con los parámetros como argumentos: la diferencia media entre confianza y acierto de la última semana (CALI-2, línea 65); la silueta de cada objetivo y de cada grupo de ítems, practicados o reservados, con su aviso de datos insuficientes (CALI-4, línea 156); las tarjetas de la prueba de retención y su recuento (CALI-5, línea 280); y qué pantalla enseña cada bucle, con sus textos (CALI-6, línea 400). Las funciones reciben los intentos ya leídos: ítem, objetivo, confianza, si fue correcto y sin ayuda, si es reservado, si fue exploración, prepregunta o reintento, y su fecha. No leen el estado ni el reloj. El bucle aún no existe: las conecta `bucl-cierre`, así que aquí ningún escenario sale del rojo. Cada escenario de esas cuatro reglas (30, todos en `config/en-rojo/`) tiene al menos un test unitario con sus mismos datos y su resultado. Antes de escribir el código, escribe en este ticket una sección «## Diseño» con la interfaz elegida y otra radicalmente distinta que descartas, con su motivo (plan §0, «Diseño de módulos»). Los tipos que el bucle ya expone (`Silueta`, `Tarjeta` y `Calibracion`, `src/aplicacion/bucl/bucle.ts`) dicen qué tiene que salir. El dominio no importa de `src/aplicacion/`: el bucle traduce.

**Hecho cuando:** las funciones existen y sus tests unitarios cubren los 30 escenarios de las reglas 2, 4, 5 y 6; la sección «## Diseño» está escrita; `make check` da verde con esos escenarios aún en rojo; y el PR está fusionado.

**Leer primero:** `features/calibracion.feature:63-133` (CALI-2), `:154-278` (CALI-4), `:280-399` (CALI-5) y `:398-458` (CALI-6), por trozos; `src/aplicacion/bucl/bucle.ts:1-80` (los tipos de la calibración); los pasos de esas reglas en `tests/aceptacion/pasos/` (`git grep -n "CALI-[2456]" -- tests/aceptacion/`); `src/dominio/ayud/ajuste.ts` (una regla pura del mismo estilo, que el bucle también llama); `config/parametros/escala_confianza.json`, `minimo_items_calibracion_visual.json`, `retencion_diferida_semanas.json` y `confianza_alta_minima.json`.

## Por qué

El paso 2 del bucle enseña la calibración (BUCL-2.6 pide la confianza media, el acierto y la diferencia de CALI-2.1, y las tarjetas de CALI-6.1). Escribir esos cálculos aparte, sin esperar al bucle, deja que este ticket y `bucl` tengan carril a la vez, con `toca` disjuntos. Es el mismo patrón que `ayud-ajuste` (`src/dominio/ayud/ajuste.ts`, PR #181).

## Decisiones del dueño (06-12-2026)

1. **CALI calcula antes y el bucle solo enseña.** Las reglas de la calibración son de CALI. El bucle las llama en su paso 2 cuando se conecta, en `bucl-cierre`.
2. **El resto de CALI se divide más adelante**: las reglas 1 y 3, y el experimento de releer frente a recuperar (reglas 7 a 13). `docs/tickets/cali.md` sigue abierto hasta entonces.
