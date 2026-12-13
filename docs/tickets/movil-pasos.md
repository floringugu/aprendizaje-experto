---
fase: aceptacion
area: MOVI
depende: [specs-movil, arnes-movil]
toca: [tests/aceptacion/pasos/movil*.ts, tests/aceptacion/soporte/, config/en-rojo/MOVI-*, docs/tickets/movil-pasos.md, src/aplicacion/movil/, src/aplicacion/comun/, src/aplicacion/recu/preguntas-abiertas.ts, src/dominio/comun/unidades.ts]
estado: abierto
---
# MOVI: los pasos de los escenarios de la app del móvil

**Qué:** escribe los pasos de `features/movil.feature` contra la lógica y el servicio del PC, no contra la app: la sincronización con la nube (lo que sube, lo que baja y la copia que se recupera), la cola de la IA (la espera con el PC apagado, el orden, una sola vez y los errores), la corrección de las preguntas abiertas que llega por la cola, el PDF que sube en trozos y el borrador que vuelve (MOVI-9), la revisión en el móvil y las decisiones que el servicio aplica sin la IA (MOVI-10), y qué avisos locales hay que programar a partir de los repasos de hoy y del bucle. La nube entra por un doble en memoria del puerto de Firestore. Los escenarios de MOVI-1, que son las reglas de seguridad, se prueban contra el emulador de Firestore con `@firebase/rules-unit-testing`, que instala `arnes-movil` (respuesta del dueño a la duda de las reglas de `docs/tickets/specs-movil.md`). Los escenarios que fallen porque falta el código van a `config/en-rojo/`.

**Hecho cuando:** cada escenario MOVI tiene sus pasos, sin ninguno indefinido; los que esperan al código están en `config/en-rojo/`; y `npm run tickets` y la comprobación de la fase aceptacion dan verde.

**Leer primero:** `features/movil.feature`; `docs/areas/MOVI.md`; «## Dudas» de `docs/tickets/specs-movil.md`; `tests/aceptacion/soporte/mundo.ts`; los pasos de la revisión del material de MATE-4 (`git grep -n "revisión del material" -- tests/aceptacion/pasos/`); y los pasos de las preguntas abiertas de RECU-7 (`git grep -n -i "pregunta abierta" -- tests/aceptacion/pasos/`).

## Por qué

Lo pide el orden de fases (plan §6): los escenarios de `specs-movil` necesitan pasos antes de la impl.

## Decisiones del dueño (08-12-2026)

1. **Las pantallas del móvil no se prueban con Cucumber**: lo nativo se revisa en Expo web y en el móvil del dueño (decisión 6 de `docs/tickets/arnes-movil.md`). Los pasos prueban la lógica compartida y el servicio del PC. _(11-12-2026: «el servidor» pasa a ser el servicio del PC que oye la cola de Firestore; decisiones del 11-12-2026 de `docs/tickets/specs-movil.md`.)_
