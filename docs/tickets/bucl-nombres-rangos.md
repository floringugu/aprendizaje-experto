---
fase: impl
area: BUCL
depende: [bucl-rangos, mate-iconos-datos, pant-pasos-iconos]
toca: [src/aplicacion/bucl/, src/dominio/bucl/, tests/unidad/aplicacion/bucl/, tests/unidad/dominio/bucl/, config/en-rojo/BUCL-4.*, config/cerradas/BUCL, docs/areas/BUCL.md, docs/deuda-diseno.md, docs/tickets/bucl-nombres-rangos.md]
estado: abierto
---
# BUCL: los cambios de rango nombran el objetivo por su nombre

**Qué:** cambia el id por el nombre en los cambios de rango del bucle semanal (`cambiosDeRango`, de `bucl-rangos`), con la respuesta única de `mate-iconos-datos` («con qué nombre y con qué icono se enseña un objetivo»): «Límites sube a Plata», y no «O1 sube a Plata». Saca BUCL-4.1 a 4.6 de `config/en-rojo/` y cierra BUCL. La ficha del paso 1 que enseña esos cambios es de `pant-rangos`: si un escenario de BUCL-4 la necesita y aún no está, se queda en rojo y el PR lo dice.

**Hecho cuando:** BUCL-4.1 a 4.6 pasan y salen de `config/en-rojo/`; ningún texto del bucle enseña el id de un objetivo; si ya no queda en `config/en-rojo/` ningún escenario de BUCL, `make cerrar-area A=BUCL` da verde, y si queda alguno, el PR dice cuál y de qué ticket es; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/bucle.feature:139-210` (BUCL-4); `docs/tickets/bucl-rangos.md`, «## Dudas», la respuesta del dueño que crea este ticket; `docs/tickets/mate-iconos-datos.md`; `tests/aceptacion/pasos/nombres-objetivos.ts`, de `pant-pasos-iconos`; `docs/areas/BUCL.md`, «Mecanismo».

## Por qué

`bucl-rangos` fusionó el cálculo de los cambios de rango con BUCL-4.1 a 4.6 en rojo, porque los objetivos aún no tenían nombre (respuesta del dueño del 07-12-2026 a su duda). Hasta este ticket, el bucle dice «O1 sube a Plata» y BUCL no se puede cerrar.

## Decisiones del dueño (07-12-2026)

1. **Un ticket impl BUCL aparte, después del cálculo.** Respuesta del dueño a la duda de `bucl-rangos` («Fusionar ya el cálculo (recomendado)»).
2. **Espera a `mate-iconos-datos` y a `pant-pasos-iconos`, no a las pantallas.** El texto del cambio se forma en la aplicación (resumen de la entrevista de los tickets de iconos, confirmado por el dueño).
