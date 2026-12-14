---
fase: aceptacion
area: MOVI
depende: [movil-servidor]
toca: [src/aplicacion/movil/rutas.ts, src/aplicacion/movil/publicar-material.ts, src/aplicacion/movil/hacer-revisar.ts, tests/aceptacion/soporte/movil-nube.ts, tests/unidad/aplicacion/movil/, docs/deuda-diseno.md, docs/tickets/movil-pasos-contenido.md]
estado: abierto
---
# MOVI: el material publicado declara las preguntas abiertas sin `ejemplos`, sin el `as` (D-MOVI-32)

**Qué:** `MaterialPublicado.contenido` (`src/aplicacion/movil/rutas.ts`) es un `ContenidoDominio`, pero el servicio del PC publica las preguntas abiertas sin sus `ejemplos` (decisión 5 de `docs/tickets/movil-servidor.md`), y para eso `src/aplicacion/movil/publicar-material.ts` usa un `as` y un `JSON.parse(JSON.stringify)`. En un solo PR, este ticket cambia el tipo a uno que declare las abiertas con `rubrica` (con `nivel_que_basta`) y `referencia` pero sin `ejemplos`, quita el `as` y el round-trip, hace que `publicarElMaterial` decida solo con la huella si cambió el aprobado, y adapta `tests/aceptacion/soporte/movil-nube.ts` (`documentoDelMaterial` y `materialDeLaNube`) al tipo nuevo. Es de la fase aceptacion porque un carril impl no toca `tests/aceptacion/`.

**Hecho cuando:** ningún `as` ni round-trip en `publicar-material.ts`; el tipo nuevo de `contenido` no tiene `ejemplos` y un test unitario lo comprueba al publicar; los escenarios MOVI que ya pasaban siguen pasando; D-MOVI-32 sale de `docs/deuda-diseno.md` como pagada, o se estrecha a lo que quede; y `make check-aceptacion` en verde.

**Leer primero:** las decisiones 5 y 7 de «## Decisiones del dueño (14-12-2026)» de `docs/tickets/movil-servidor.md` y su duda «¿Quién cambia `MaterialPublicado.contenido`…?» (`git grep -n "MaterialPublicado.contenido" -- docs/tickets/movil-servidor.md`); la partida D-MOVI-32 (`git grep -n "D-MOVI-32" -- docs/deuda-diseno.md`); `src/aplicacion/movil/rutas.ts` (`MaterialPublicado`), `src/aplicacion/movil/publicar-material.ts` y `src/aplicacion/movil/hacer-revisar.ts`; `tests/aceptacion/soporte/movil-nube.ts`.

## Por qué

La revisión del PR #366 (`movil-servidor`) dejó D-MOVI-32, una fuga de información: el tipo dice que el material publicado lleva los `ejemplos` y no los lleva, y el `as` lo tapa (`src/aplicacion/movil/publicar-material.ts`). El carril impl no podía cambiar el tipo porque rompe `tests/aceptacion/soporte/movil-nube.ts`.

## Decisiones del dueño (14-12-2026)

1. **Un ticket de la fase aceptacion, en un solo PR** (respuesta del dueño, delegada en el orquestador, a la duda de `movil-servidor`): cambia el tipo, quita el `as` y el round-trip y adapta `movil-nube.ts`. La alternativa descartada era un ticket de aceptación y después otro impl. No hay que esperar a `movil-pasos-deuda`, fusionado en el PR #367.
2. **Se publican la rúbrica, con `nivel_que_basta`, y la referencia; los `ejemplos`, no** (decisión 5 de `movil-servidor`). Este ticket no cambia qué se publica, solo su tipo.
3. **Paga la partida entera si cabe, también que «¿cambió el aprobado?» se decida solo por huella** (delegada en el orquestador): así `movil-vigilar-contenido`, que depende de este ticket, publica con una sola regla.
