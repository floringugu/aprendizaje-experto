---
fase: impl
area: ARNES
depende: []
toca: [docs/plan.md, CLAUDE.md, package.json, package-lock.json, .claude/agents/implementador.md, .github/CODEOWNERS, .github/workflows/puerta.yml, .gitignore, Makefile, .dependency-cruiser.cjs, scripts/arnes/comun/guardia.ts, scripts/arnes/comun/worktrees.ts, scripts/arnes/comun/dependencias-npm.ts, scripts/arnes/comun/movil.ts, scripts/arnes/movil.ts, scripts/arnes/area-juguete.ts, docs/deuda-diseno.md, knip.json, tests/arnes/, docs/tickets/arnes-movil.md]
estado: hecho
---
# ARNES: preparar el repositorio para la app del móvil en `movil/`

**Qué:** deja el repositorio listo para que los carriles MOVI hagan la app nativa en `movil/`, sin escribir aún la app. (1) En `docs/plan.md`, la fila «Interfaz web local» de §2 (línea 100) y el «Servidor» de §17 (`git grep -n "^- \*\*Servidor" -- docs/plan.md`) dicen que la web sigue sin framework y que la app del móvil es React Native + Expo en `movil/`, con su propio `package.json`, `@react-native-firebase` y build de desarrollo, no Expo Go, que compila el dueño. La copia del progreso, el material aprobado y la cola de peticiones a la IA viven en Firebase Firestore (plan Spark, en la UE), y un servicio del PC abre él la conexión, oye la cola y hace las peticiones con Claude Code y la suscripción del dueño: sin Tailscale Funnel, sin puertos abiertos y sin dirección pública. El plan lleva los datos y los descartados de la decisión 4 del 11-12-2026 de `docs/tickets/specs-movil.md`, y que el servicio podrá pasar a un servidor sin tocar la app. Las maquetas del móvil son pantallas Expo con datos de prueba, que se revisan en Expo web con `agent-browser` (§17.2.1) y en el móvil del dueño. (2) La guardia de dependencias (`scripts/arnes/comun/guardia.ts:82`) deja `npm install` y sus variantes solo dentro de `movil/` (`--prefix movil` o `cd movil && …`) y las sigue negando fuera. `worktrees.ts` no enlaza `movil/node_modules`, así que cada carril tiene el suyo. (3) En `.github/CODEOWNERS`, `/movil/` entra en la lista blanca, y `**/package-lock.json` y `/firebase/` (las reglas de seguridad de Firestore) llevan dueño; los `package.json` y los `*.config.*` ya lo llevan. `.gitignore` deja fuera `movil/google-services.json`, que el dueño baja de la consola de Firebase y no se commitea. (4) La CI (`puerta.yml`) y `make check` pasan los tipos y los tests de `movil/` si la carpeta existe. (5) En `.dependency-cruiser.cjs`, `movil/` solo importa de `src/dominio/` y de `src/aplicacion/` (respuesta a la duda 4 de `specs-movil`), sin nada que arrastre módulos `node:`, y nada de `src/` importa de `movil/`. (6) `CLAUDE.md` y `.claude/agents/implementador.md` cuentan la excepción de las dependencias. (7) Respuesta del dueño a la duda «¿Quién instala `firebase-admin`…?» de `docs/tickets/specs-movil.md`: el carril le da al dueño el bloque `sh` que instala en la raíz, con `--save-exact`, `firebase-admin` y, como dependencias de desarrollo, `firebase-tools` y `@firebase/rules-unit-testing` (para probar las reglas con el emulador), y commitea `package.json` y el lock.

**Hecho cuando:** los tests de la guardia (`tests/arnes/guardia.test.ts` y `tests/arnes/guardia-dependencias.test.ts`, aparte porque el primero ya está en el máximo de líneas) prueban que `npm install <paquete>` pasa dentro de `movil/` y se niega fuera, también con `npm ci`. `make check`, `npm run tickets` y la CI dan verde sin `movil/` y con un `movil/` de prueba que no se commitea. El PR espera al dueño, porque toca rutas con dueño, y no lleva la fusión automática.

**Leer primero:** «## Decisiones del dueño (11-12-2026)» y «## Dudas» de `docs/tickets/specs-movil.md`; `docs/plan.md:100` y el «Servidor» de §17; `scripts/arnes/comun/guardia.ts:72-92` y `tests/arnes/guardia.test.ts`; `scripts/arnes/comun/worktrees.ts:65-90`; `.github/CODEOWNERS`; `.github/workflows/puerta.yml`; `.dependency-cruiser.cjs`; y `CLAUDE.md:40`, la lista blanca.

## Por qué

El 05-12-2026, `docs/plan.md:100` decidió una web sin framework, y el 08-12-2026 el dueño pidió una app nativa (decisiones de abajo). Hoy la guardia niega toda orden npm que cambie dependencias (`guardia.ts:82`), y `movil/` no está en la lista blanca de `.github/CODEOWNERS`. Sin este ticket, ningún carril MOVI puede empezar.

## Decisiones del dueño (08-12-2026)

1. **Una app nativa con React Native + Expo**, primero en Android y para el dueño; el iPhone, más adelante. Es el estándar del sector para una app fluida y profesional. La web del PC sigue sin framework, para añadir y revisar material.
2. **El progreso vive en el móvil.** Se practica en el móvil, también sin conexión. Cuando la app ve el servidor, manda una copia del progreso y recoge el material nuevo.
3. **La IA espera al PC**, y el PC se publica en internet con **Tailscale Funnel**: gratis, con una dirección fija `https://…ts.net` y sin Tailscale en el móvil. Si Funnel no funciona en modo usuario, Cloudflare Tunnel con dominio. Si hace falta sudo, los comandos los lanza el dueño. El dueño descartó alquilar un servidor. _(Sustituida el 11-12-2026: sin Funnel; la IA sigue en el PC, que oye una cola en Firestore. Abajo.)_
4. **Las dependencias de `movil/` las instalan los hijos**, solo en esa carpeta. Los ficheros de dependencias tienen dueño en CODEOWNERS, así que el PR que las cambia espera su visto bueno. Fuera de `movil/` sigue la regla de siempre.
5. **Se trabaja en este repositorio**, con el método de siempre: tickets, carriles y CI. En cada versión, un script copia el código limpio a `aprendizaje-experto-app` (ticket `arnes-version-movil`).
6. **Las maquetas se hacen directamente en Expo**, con la misma identidad (los colores, la fuente y los cuatro temas de `docs/plan.md:1081`) y diseño nativo: barra de pestañas, hojas y gestos. Se revisan en Expo web con `agent-browser` y en el móvil del dueño, sin emulador.
7. **Compila el dueño, en su PC.** Instala Java y el SDK de Android, y la clave de firma se queda en el PC, con copia de seguridad.
8. **Un área nueva, MOVI**, con `features/movil.feature`: la sincronización, el trabajo sin conexión y los avisos. Las reglas de práctica siguen en sus áreas.

## Decisiones del dueño (11-12-2026)

Las seis de `docs/tickets/specs-movil.md`, «Decisiones del dueño (11-12-2026)», que el punto 1 de «Qué» lleva al plan. En resumen: la copia del progreso y la cola de la IA en Firebase Firestore (Spark, UE); un servicio del PC que abre él la conexión y hace las peticiones con Claude Code; sin Funnel, sin puertos abiertos y sin dirección pública; `@react-native-firebase` con build de desarrollo; y el servicio, movible a un servidor más adelante. Y las respuestas a sus dudas: `movil/` también importa de `src/aplicacion/`; `firebase-admin`, `firebase-tools` y `@firebase/rules-unit-testing` los instala el dueño desde este carril; y las reglas de seguridad viven en `firebase/`, con dueño.

## Cómo se hizo

- La excepción de la guardia vive en `scripts/arnes/comun/dependencias-npm.ts`: `--prefix movil` o `-C movil`, o un `cd movil &&` que llegue a la orden solo por `&&` (con `;`, `||` o `&`, si el `cd` falla, la orden correría en la raíz) y sin subshells, sustituciones ni variables `npm_config_*`; el `cd movil` solo vale si `movil/package.json` ya existe (si no, npm subiría al de la raíz), y el `--prefix` se mira orden por orden. También cierra huecos que la guardia no veía: `npm --prefix .. ci`, las opciones con valor entre el gestor y la orden (`npm --omit dev ci`), los alias (`isntall`, `r`…), `audit fix`, `pkg set` y `yarn` a secas. Con `pnpm` y `yarn` no hay excepción.
- Límites conocidos de la guardia, que es una barrera contra los errores de un agente y no contra una orden ofuscada: el gestor se busca en todo el comando, así que un texto como `git commit -m "… npm install …"` también se niega (los mensajes y cuerpos de PR que lo digan se escriben con Write); con rutas absolutas a `movil/` y con `CI=1` o `time` delante de `npm` se niega (el motivo enseña la forma relativa); `yarnpkg` y `npm set` no se ven. También se niega `make instalar`, que rehace el `node_modules` de la raíz.
- `make check` y `make cerrar-area` pasan `movil-tipos` y `movil-unidad` (los scripts `tipos` y `test` del `package.json` de `movil/`, `scripts/arnes/comun/movil.ts`); sin `movil/package.json` se saltan, y sin `node_modules` fallan diciendo `npm ci --prefix movil`. `check-specs` y `check-aceptacion` no los pasan: un carril que no toca `movil/` no tiene por qué instalarlo. La CI instala `movil/node_modules` aparte, con su caché, si hay `movil/package-lock.json`.
- `.dependency-cruiser.cjs`: tres reglas nuevas (`movil-solo-dominio-y-aplicacion`, `movil-sin-modulos-de-node`, que sigue las importaciones hasta `src/aplicacion/`, y `src-sin-movil`), `.tsx` y `.jsx` entre las extensiones, y los imports rotos de `movil/` los dejan a sus tipos, porque tiene su propio `tsconfig`. Probado con un `movil/` de prueba que no se commitea.
- `knip.json` ignora las tres dependencias del punto 7 hasta que `movil-servidor` las use; entonces se quita.

## Dudas

**¿Ejecutas este bloque antes de fusionar el PR, para instalar `firebase-admin`, `firebase-tools` y `@firebase/rules-unit-testing` en la raíz?** Respuesta (dueño, 12-12-2026): sí. Instalo yo las tres dependencias de Firebase desde este carril, con el bloque `sh` de abajo, antes de fusionar el PR #336. El carril no instala nada.
- **Hallazgo.** El punto 7 de «Qué» pide que el carril dé el bloque al dueño y commitee `package.json` y el lock. La guardia niega la instalación en la raíz, los carriles comparten el `node_modules` de la carpeta principal y esta sesión no tiene a nadie delante.
- **Propuesta (recomendada).** El dueño ejecuta el bloque; deja instaladas las tres dependencias con `--save-exact` y sube el commit a la rama del PR, que espera su visto bueno de todas formas:

  ```sh
  cd /home/florin/aprendizaje-experto-arnes-movil && npm install --save-exact firebase-admin && npm install --save-exact --save-dev firebase-tools @firebase/rules-unit-testing && git add package.json package-lock.json && git commit -m "build: add firebase-admin, firebase-tools and the rules unit testing library" && git push
  ```

- **Alternativa.** Fusionar el PR sin ellas y que `movil-servidor` pida su instalación al abrirse.
