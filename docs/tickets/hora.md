---
fase: impl
area: HORA
depende: [PANT]
toca: [src/aplicacion/hora/horas.ts, src/dominio/hora/horas.ts, src/aplicacion/hora/casos-de-horas.ts, src/interfaz/pantallas/hora-*.ts, tests/unidad/interfaz/pantallas/hora-*.test.ts, tests/unidad/aplicacion/hora/horas*.test.ts, tests/unidad/dominio/hora/horas*.test.ts, config/cerradas/HORA, config/en-rojo/HORA-*, docs/areas/HORA.md, docs/deuda-diseno.md]
estado: descartado
---
# HORA: registro de horas

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. Implementa `registrarHoras` y `consultarHoras`, hoy `sinImplementar` (`src/aplicacion/hora/casos-de-horas.ts:7-8`), y sus pantallas sobre las de PANT. Sus pantallas van en sus propios ficheros de `src/interfaz/pantallas/` (PANT, «Una pantalla por fichero»).

**Hecho cuando:** `make cerrar-area A=HORA` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/horas.feature`; `tests/aceptacion/pasos/horas.ts`; `src/aplicacion/hora/horas.ts`; `docs/areas/PANT.md`.

## Descartado (06-12-2026)

El dueño quitó el registro de horas de práctica hechas fuera de la aplicación: no ayuda al estudiante ni a la aplicación («Para que queremos eso? No creo que beneficie al esrudiante en nada ni a la app», 06-12-2026). Reabre la fila de `docs/plan.md:46`. `specs-quitar-hora` borra `features/horas.feature` y este ticket, y `arnes-quitar-hora` el código, los pasos y la fila del plan.
