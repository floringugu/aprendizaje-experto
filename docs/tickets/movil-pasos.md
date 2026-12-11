---
fase: aceptacion
area: MOVI
depende: [specs-movil]
toca: [tests/aceptacion/pasos/movil*.ts, tests/aceptacion/soporte/, config/en-rojo/MOVI-*, docs/tickets/movil-pasos.md]
estado: abierto
---
# MOVI: los pasos de los escenarios de la app del móvil

**Qué:** escribe los pasos de `features/movil.feature` contra la lógica y el servidor, no contra la app: la sincronización (lo que sube y lo que baja), la entrada desde internet (las direcciones y el límite de intentos), el emparejamiento de la app, y qué avisos locales hay que programar a partir de los repasos de hoy y del bucle. Los escenarios que fallen porque falta el código van a `config/en-rojo/`.

**Hecho cuando:** cada escenario MOVI tiene sus pasos, sin ninguno indefinido; los que esperan al código están en `config/en-rojo/`; y `npm run tickets` y la comprobación de la fase aceptacion dan verde.

**Leer primero:** `features/movil.feature`; `docs/areas/MOVI.md`; `tests/aceptacion/soporte/mundo.ts`; y los pasos del emparejamiento de PANT (`git grep -n -i "emparej" -- tests/aceptacion/pasos/`).

## Por qué

Lo pide el orden de fases (plan §6): los escenarios de `specs-movil` necesitan pasos antes de la impl.

## Decisiones del dueño (08-12-2026)

1. **Las pantallas del móvil no se prueban con Cucumber**: lo nativo se revisa en Expo web y en el móvil del dueño (decisión 6 de `docs/tickets/arnes-movil.md`). Los pasos prueban la lógica compartida y el servidor.
