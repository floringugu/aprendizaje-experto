---
fase: impl
area: ARNES
depende: []
toca: [.github/workflows/puerta.yml, Makefile, scripts/arnes/, tests/arnes/, docs/plan.md, docs/tickets/arnes-emulador-firestore.md]
estado: abierto
---
# ARNES: la CI y `make check` arrancan el emulador de Firestore

**Qué:** deja que los escenarios MOVI-1 (las reglas de seguridad de la nube, que usan `@firebase/rules-unit-testing`) corran contra el emulador de Firestore en la CI y en `make check`. (1) En `.github/workflows/puerta.yml`, el job `comprobar` instala Java 17 (`actions/setup-java`) y guarda en la caché de Actions el `.jar` del emulador (`~/.cache/firebase/emulators/`), con una clave que lleva la versión de `firebase-tools` de `package-lock.json`; si no hay caché, lo baja con `npx firebase setup:emulators:firestore`. (2) `make check` arranca el emulador con `firebase emulators:exec --only firestore` alrededor de los pasos que lo necesitan (`aceptacion`) y fija `FIRESTORE_EMULATOR_HOST`, que ya lee `tests/aceptacion/soporte/movil-reglas.ts`; si no hay Java, el paso dice qué falta en vez de colgarse. (3) En `docs/plan.md`, la línea que enumera lo que instala la CI incluye Java y el emulador. Mientras este ticket no esté fusionado, los escenarios de MOVI-1 siguen marcados en rojo (`config/en-rojo/`), y el carril de la impl de MOVI los saca de ahí al crear `firebase/firestore.rules`.

**Hecho cuando:** la CI de un PR que pasa los escenarios MOVI-1 instala Java, restaura el `.jar` de la caché (la segunda ejecución no lo vuelve a bajar) y arranca el emulador; `make check` en un checkout sin Java termina con un mensaje claro, no con un cuelgue; y `make check` y `npm run tickets` dan verde. Los tests de `tests/arnes/` cubren el arranque del emulador con una orden falsa y el aviso de que falta Java. El PR espera el visto bueno del dueño (`.github/` y el arnés tienen dueño).

**Leer primero:** `tests/aceptacion/soporte/movil-reglas.ts:30-60` (cómo se conecta al emulador); `.github/workflows/puerta.yml`, job `comprobar` y el bloque de caché de `node_modules`; `Makefile:35-61` (`ESTATICOS` y `check`); «## Dudas» de `docs/tickets/movil-pasos.md`; y `package.json:35,42` (`@firebase/rules-unit-testing` y `firebase-tools`).

## Por qué

El carril `movil-pasos` (PR #353) escribió los pasos de MOVI-1 contra el emulador y no pudo bajar el `.jar` (`cloud-firestore-emulator`) en su entorno; `.github/workflows/puerta.yml` no instala Java ni cachea el `.jar` (`git grep -n -i "java" -- .github/workflows/puerta.yml` no da nada). Sin esto, esos escenarios no pueden pasar en la CI cuando exista `firebase/firestore.rules`. Decisión del dueño, 13-12-2026, a la duda «¿Quién instala Java y el jar del emulador…?» de `docs/tickets/movil-pasos.md`.

## Decisiones del dueño (13-12-2026)

1. Se abre este ticket del arnés; la CI instala Java y guarda el `.jar` en caché, y `make check` arranca el emulador.
2. En el PC del dueño, Java 17 ya está instalado (`~/.bashrc.d/android.sh`). El carril que haga este ticket le da en un bloque `sh` la orden que descarga el `.jar`.
