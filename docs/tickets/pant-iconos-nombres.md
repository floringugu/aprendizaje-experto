---
fase: impl
area: PANT
depende: [pant-pasos-iconos, mate-iconos-revision, pant-rangos]
toca: [src/aplicacion/recu/, src/aplicacion/comun/sesiones.ts, src/aplicacion/mate/, src/aplicacion/bucl/, tests/unidad/aplicacion/recu/, tests/unidad/aplicacion/mate/, tests/unidad/aplicacion/bucl/, tests/unidad/aplicacion/comun/, src/interfaz/pantallas/, src/interfaz/render/, src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, tests/unidad/interfaz/, tests/unidad/aplicacion/pant/, config/en-rojo/PANT-11.*, config/en-rojo/PANT-14.*, config/en-rojo/MATE-10.12, config/cerradas/PANT, config/cerradas/MATE, docs/areas/PANT.md, docs/deuda-diseno.md, docs/tickets/pant-iconos-nombres.md]
estado: abierto
---
# PANT: cada pantalla nombra el objetivo por su nombre, con su icono

**Qué:** cambia el id por el nombre en todas las pantallas que nombran un objetivo, con la respuesta única de `mate-iconos-datos` («con qué nombre y con qué icono se enseña un objetivo»). En «Progreso», el nombre aprobado o la propuesta sin aprobar en lugar del nombre de respaldo que dejó `pant-rangos` (PANT-11.1 a 11.3, 11.6, 11.8, 11.9 y MATE-10.12). En las pantallas que el 07-12-2026 ponían el id (PANT-14.1): `src/interfaz/pantallas/practica/instruccion.ts`, `practica/ejemplo.ts`, `practica/autoexplicacion.ts`, `material/cuerpo-de-revision.ts`, `material/pieza-de-revision.ts`, `material/documento-para-leer.ts` (el documento que se descarga para leer, MATE-9), `bucl/ajuste.ts`, `bucl/resultados.ts`, `bucl/calibracion.ts` y `pant-hoy.ts`, también en los textos para lectores de pantalla; búscalas otra vez con `git grep`, porque `pant-rangos` y `mate-iconos-revision` habrán cambiado esos ficheros. El icono va donde la pantalla lleva iconos. Los ficheros de Anki y los de datos siguen con el id.

**Hecho cuando:** PANT-11.1 a 11.3, 11.6, 11.8, 11.9, PANT-14.1 a 14.3 y MATE-10.12 pasan y salen de `config/en-rojo/`; ninguna pantalla enseña el id de un objetivo; vista con `agent-browser` a 412 px, en claro y en oscuro, con las capturas enlazadas en el PR; si ya no queda en `config/en-rojo/` ningún escenario de PANT ni de MATE, `make cerrar-area A=PANT` y `make cerrar-area A=MATE` dan verde, y si queda alguno, el PR dice cuál y de qué ticket es; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/pantallas.feature:783-850` (PANT-14) y `features/pantallas.feature:557-690` (PANT-11); MATE-10.12 (`git grep -n "@MATE-10.12 " -- features/material.feature`); el ticket 4 de «Tickets que hacen falta después» de `docs/tickets/specs-icono-objetivo.md` (`git grep -n "impl-icono-objetivo-pant" -- docs/tickets/specs-icono-objetivo.md`); `docs/tickets/mate-iconos-datos.md`; `docs/tickets/pant-rangos.md`; `docs/areas/PANT.md`, pantallas y render.

## Por qué

El 07-12-2026 diez pantallas y el documento para leer ponían el id del objetivo, «O1», que no le dice nada a la persona (PANT-14, de `specs-icono-objetivo`). Es el ticket 4 de «Tickets que hacen falta después» de `docs/tickets/specs-icono-objetivo.md` (`impl-icono-objetivo-pant`), sin BUCL-4 ni CALI-8.3 y 11.10, que van en otros tickets.

## Decisiones del dueño (07-12-2026)

1. **«Progreso» lo construye `pant-rangos` con el nombre de respaldo, y este pone los nombres reales.** Así «Progreso» llega antes («pant-rangos ya, con respaldo (recomendado)», en la entrevista de los tickets de iconos).
2. **CALI-8.3 y CALI-11.10 son del ticket `cali`**, que todavía no está hecho. Este no toca CALI ni espera por ella («El ticket cali (recomendado)»).
3. **BUCL-4 es de `bucl-nombres-rangos`.** Lo decidió el dueño al responder la duda de `bucl-rangos` («Fusionar ya el cálculo»).
4. **Es el último de la cadena de los iconos en PANT y en MATE, y cierra las dos áreas** (resumen de la entrevista, confirmado por el dueño).
