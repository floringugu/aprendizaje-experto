---
fase: specs
area: MOVI
depende: [movil-servidor]
toca: [features/movil.feature, config/en-rojo/MOVI-*, docs/areas/MOVI.md, docs/tickets/specs-movil-rubrica.md]
estado: abierto
---
# MOVI: la app no enseña la rúbrica ni la referencia de una pregunta abierta antes de responder (RECU-7.1 en el móvil)

**Qué:** el material que publica el servicio del PC lleva, en las preguntas abiertas, la rúbrica (con `nivel_que_basta`) y la respuesta de referencia, sin `ejemplos` (decisión 5 de `docs/tickets/movil-servidor.md`), así que la app las tiene en el dispositivo desde el principio. Este ticket añade a `features/movil.feature` el escenario que lo compensa: dada una pregunta abierta que aún no se ha respondido en el móvil, la pantalla de la pregunta no muestra la rúbrica, ni sus descriptores ni su nivel que basta, ni la respuesta de referencia; solo las muestra después de que la persona envíe su respuesta y, con la corrección del PC, junto a ella. Es la contrapartida móvil de RECU-7.1 y no pide cambiar lo que el servicio publica.

**Hecho cuando:** el escenario está en la regla de las preguntas abiertas de `features/movil.feature` (la de MOVI-3), con el siguiente ID libre de esa regla y las etiquetas `@evidencia-2.2` y `@extrapolacion`, como RECU-7.1; la descripción de la regla cita RECU-7.1; si la comprobación lo pide, el escenario está en `config/en-rojo/`; `make check-specs` en verde.

**Leer primero:** la decisión 8 de «## Decisiones del dueño (14-12-2026)» de `docs/tickets/movil-servidor.md` y su duda «¿Debe la app tener la rúbrica…?» (`git grep -n "rúbrica y la respuesta de referencia" -- docs/tickets/movil-servidor.md`); RECU-7.1 y su párrafo de evidencia en `features/recuperacion.feature` (`git grep -n "RECU-7.1" -- features/recuperacion.feature`); la regla de MOVI-3 en `features/movil.feature` (`git grep -n "MOVI-3\." -- features/movil.feature`).

## Por qué

`revisor-evidencia` encontró en el PR #366 (`movil-servidor`) que el material publicado lleva la rúbrica y la referencia, y que ninguna regla de `features/movil.feature` pide que la app no las enseñe antes de responder, como pide RECU-7.1 en el PC.

## Decisiones del dueño (14-12-2026)

1. **Se mantiene lo decidido: se publican la rúbrica y la referencia, sin `ejemplos`, y un escenario de MOVI pide que la app no las enseñe antes de responder** (respuesta del dueño, delegada en el orquestador, a la duda de `movil-servidor`). La alternativa descartada era publicar solo `nivel_que_basta`.
2. **Lo que dice el escenario está en la decisión 8 de `movil-servidor`**; lleva `@evidencia-2.2` y `@extrapolacion`, como RECU-7.1.
3. **Los pasos del escenario y su paso a verde llegan después** (un ticket de aceptacion de MOVI y `movil-practica`); este ticket no los escribe.
