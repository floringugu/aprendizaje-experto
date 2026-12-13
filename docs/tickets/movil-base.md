---
fase: impl
area: MOVI
depende: [arnes-movil]
toca: [movil/, docs/areas/MOVI.md, docs/areas/MOVI/, tests/unidad/interfaz/medidas-movil.test.ts, docs/tickets/movil-base.md]
estado: hecho
---
# MOVI: el esqueleto de la app Expo en `movil/`, con la identidad de la web

**Qué:** crea la app en `movil/` con Expo y TypeScript: su `package.json`, con las dependencias que instala el propio carril (solo en `movil/`, decisión 4 de `arnes-movil`); la navegación por pestañas, vacía; los colores, la fuente y los cuatro temas en claro y oscuro de `docs/areas/PANT/DESIGN.md` como fichero de temas de la app; y un import de prueba de `src/dominio/` y otro de `src/aplicacion/` que demuestran que la app usa la lógica de siempre sin copiarla. Deja el puerto por el que entrará Firebase, con un doble para Expo web, porque `@react-native-firebase` es nativo y no carga en web; la dependencia de verdad la instala `movil-practica`. La app arranca en Expo web, y en el móvil del dueño con un build de desarrollo (no Expo Go) que compila él.

**Hecho cuando:** la app arranca en Expo web y se ve con `agent-browser` a 412 px en claro y en oscuro, con las capturas en el PR. Los tipos y los tests de `movil/` pasan en `make check` y en la CI, `npm run tickets` da verde, y el PR espera al dueño, porque lleva `movil/package.json` y su lock. `docs/areas/MOVI.md` dice dónde vive cada cosa.

**Leer primero:** `docs/tickets/arnes-movil.md`; `docs/areas/PANT/DESIGN.md`, los tokens y los temas (`git grep -n -i -E "tema|token" -- docs/areas/PANT/DESIGN.md`); `docs/plan.md:1081`; y `.dependency-cruiser.cjs`, la regla de `movil/`.

## Por qué

Ninguna pantalla del móvil puede maquetarse ni hacerse sin la app base (decisión 6 de `docs/tickets/arnes-movil.md`: las maquetas se hacen directamente en Expo).

## Decisiones del dueño (08-12-2026)

1. **La misma identidad y diseño nativo**: los colores, la fuente y los temas de la web, con navegación de app (barra de pestañas, hojas y gestos).
2. **Una sola copia de las reglas**: la app importa `src/dominio/`, sin paquete ni copia.

## Decisiones del dueño (11-12-2026)

Las de `docs/tickets/specs-movil.md`. Aquí cuentan la 5 (`@react-native-firebase` necesita build de desarrollo, no Expo Go, y compila el dueño) y la respuesta a su duda 4 (`movil/` importa también de `src/aplicacion/`).
