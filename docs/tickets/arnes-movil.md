---
fase: impl
area: ARNES
depende: []
toca: [docs/plan.md, CLAUDE.md, .claude/agents/implementador.md, .github/CODEOWNERS, .github/workflows/puerta.yml, .gitignore, Makefile, .dependency-cruiser.cjs, scripts/arnes/comun/guardia.ts, scripts/arnes/comun/worktrees.ts, tests/arnes/, docs/tickets/arnes-movil.md]
estado: abierto
---
# ARNES: preparar el repositorio para la app del móvil en `movil/`

**Qué:** deja el repositorio listo para que los carriles MOVI hagan la app nativa en `movil/`, sin escribir aún la app. (1) En `docs/plan.md`, la fila de la línea 100 y el «Servidor» de la 1078 dicen que la web sigue sin framework y que la app del móvil es React Native + Expo en `movil/`, con su propio `package.json`. El móvil entra desde cualquier red por Tailscale Funnel. Las maquetas del móvil son pantallas Expo con datos de prueba, que se revisan en Expo web con `agent-browser` (§17.2.1) y en el móvil del dueño. (2) La guardia de dependencias (`scripts/arnes/comun/guardia.ts:82`) deja `npm install` y sus variantes solo dentro de `movil/` (`--prefix movil` o `cd movil && …`) y las sigue negando fuera. `worktrees.ts` no enlaza `movil/node_modules`, así que cada carril tiene el suyo. (3) En `.github/CODEOWNERS`, `/movil/` entra en la lista blanca y `**/package-lock.json` lleva dueño; los `package.json` y los `*.config.*` ya lo llevan. (4) La CI (`puerta.yml`) y `make check` pasan los tipos y los tests de `movil/` si la carpeta existe. (5) En `.dependency-cruiser.cjs`, `movil/` solo importa de `src/dominio/`, y nada de `src/` importa de `movil/`. (6) `CLAUDE.md` y `.claude/agents/implementador.md` cuentan la excepción de las dependencias.

**Hecho cuando:** los tests de la guardia (`tests/arnes/guardia.test.ts`) prueban que `npm install <paquete>` pasa dentro de `movil/` y se niega fuera, también con `npm ci`. `make check`, `npm run tickets` y la CI dan verde sin `movil/` y con un `movil/` de prueba que no se commitea. El PR espera al dueño, porque toca rutas con dueño, y no lleva la fusión automática.

**Leer primero:** `docs/plan.md:100` y `:1078`; `scripts/arnes/comun/guardia.ts:72-92` y `tests/arnes/guardia.test.ts`; `scripts/arnes/comun/worktrees.ts:65-90`; `.github/CODEOWNERS`; `.github/workflows/puerta.yml`; `.dependency-cruiser.cjs`; y `CLAUDE.md:40`, la lista blanca.

## Por qué

El 05-12-2026, `docs/plan.md:100` decidió una web sin framework, y el 08-12-2026 el dueño pidió una app nativa (decisiones de abajo). Hoy la guardia niega toda orden npm que cambie dependencias (`guardia.ts:82`), y `movil/` no está en la lista blanca de `.github/CODEOWNERS`. Sin este ticket, ningún carril MOVI puede empezar.

## Decisiones del dueño (08-12-2026)

1. **Una app nativa con React Native + Expo**, primero en Android y para el dueño; el iPhone, más adelante. Es el estándar del sector para una app fluida y profesional. La web del PC sigue sin framework, para añadir y revisar material.
2. **El progreso vive en el móvil.** Se practica en el móvil, también sin conexión. Cuando la app ve el servidor, manda una copia del progreso y recoge el material nuevo.
3. **La IA espera al PC**, y el PC se publica en internet con **Tailscale Funnel**: gratis, con una dirección fija `https://…ts.net` y sin Tailscale en el móvil. Si Funnel no funciona en modo usuario, Cloudflare Tunnel con dominio. Si hace falta sudo, los comandos los lanza el dueño. El dueño descartó alquilar un servidor.
4. **Las dependencias de `movil/` las instalan los hijos**, solo en esa carpeta. Los ficheros de dependencias tienen dueño en CODEOWNERS, así que el PR que las cambia espera su visto bueno. Fuera de `movil/` sigue la regla de siempre.
5. **Se trabaja en este repositorio**, con el método de siempre: tickets, carriles y CI. En cada versión, un script copia el código limpio a `aprendizaje-experto-app` (ticket `arnes-version-movil`).
6. **Las maquetas se hacen directamente en Expo**, con la misma identidad (los colores, la fuente y los cuatro temas de `docs/plan.md:1081`) y diseño nativo: barra de pestañas, hojas y gestos. Se revisan en Expo web con `agent-browser` y en el móvil del dueño, sin emulador.
7. **Compila el dueño, en su PC.** Instala Java y el SDK de Android, y la clave de firma se queda en el PC, con copia de seguridad.
8. **Un área nueva, MOVI**, con `features/movil.feature`: la sincronización, el trabajo sin conexión y los avisos. Las reglas de práctica siguen en sus áreas.
