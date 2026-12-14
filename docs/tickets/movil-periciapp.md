---
fase: impl
area: MOVI
depende: [movil-base]
toca: [movil/app.json, docs/tickets/movil-periciapp.md]
estado: hecho
---
# MOVI: la app del móvil se llama Periciapp, con el paquete `com.periciapp.app`

**Qué:** `movil/app.json` pasa de «Aprendizaje experto» a Periciapp: `name` es `Periciapp`, `slug` y `scheme` son `periciapp`, y se añade `android.package` con `com.periciapp.app`, el nombre de paquete que ya está registrado en el proyecto de Firebase. Nada más cambia: no hay pantallas nuevas ni dependencias, y `android.googleServicesFile` se queda para `movil-practica`, que es quien trae `@react-native-firebase`.

**Hecho cuando:** `movil/app.json` lleva esos cuatro valores; `git grep -n -i "aprendizaje experto" -- movil/` no encuentra nada; los tipos y los tests de `movil/` pasan en `make check` y en la CI.

**Leer primero:** `movil/app.json`; `docs/tickets/specs-movil.md:102`, los pasos del dueño en Firebase; la referencia de `app.json` de Expo para `android.package`.

## Por qué

El 14-12-2026 el dueño eligió el proyecto de Firebase Periciapp (`periciapp-72c99`, con Firestore en `eur3`) y decidió que la app del móvil se llame igual. El orquestador registró ese día en el proyecto la app Android `com.periciapp.app`. El nombre de paquete de `app.json` tiene que coincidir con el de Firebase, porque si no, `google-services.json` no sirve.

## Decisiones del dueño (14-12-2026)

1. **La app del móvil se llama Periciapp,** igual que su proyecto de Firebase. Respuesta del dueño: «Sí».
2. **El nombre de paquete de Android es `com.periciapp.app`.** Sigue la convención del dominio al revés y no lleva el nombre del dueño, que quedaría público dentro del APK. Ya está registrado en Firebase y no se puede cambiar después.
3. **`slug` y `scheme` pasan a `periciapp`.** Hoy ningún enlace usa el esquema `aprendizaje-experto://` (`git grep` en `movil/`, 14-12-2026).
4. **`google-services.json` no entra en el repositorio** (`.gitignore:8`). El de Periciapp está en `~/.config/aprendizaje-experto/google-services.json`. Lo copia a `movil/` quien compile la app de desarrollo, con `movil-practica`.

## Dudas

**¿Cómo pasa `make check` este carril, si el hook niega `npm ci` dentro de `movil/`?** Respuesta (dueño, 14-12-2026): opción 1, la recomendada; cada carril instala su `movil/node_modules` con `npm ci --prefix movil` (`docs/tickets/arnes-plan-sin-qr.md:26`). Ejecutada sola en su Bash, el hook la dejó pasar y `make check` quedó en verde.

- **Hallazgo.** `movil/app.json` ya lleva los cuatro valores y `git grep -n -i "aprendizaje experto" -- movil/` no encuentra nada (commit del carril). Pero `make check` falla en el paso «movil-tipos» porque `movil/` no tiene `node_modules`, y el hook de dependencias niega tanto `npm ci --prefix movil` como `cd movil && npm ci` (14-12-2026), aunque `CLAUDE.md` los da por buenos. Sin `make check` en verde, el hook de la entrega no deja subir la rama ni abrir el PR.
- **Propuesta (recomendada).** El dueño ejecuta `npm ci --prefix movil` en este carril (o ajusta el hook para permitir `npm ci` dentro de `movil/`); el carril reanuda, pasa `make check`, abre el PR y pone `estado: hecho`.
- **Alternativa.** Usar `cd movil && npm install` sin paquete, que el hook sí permite pero puede reescribir `movil/package-lock.json`, que tiene dueño y haría esperar el PR al visto bueno.
