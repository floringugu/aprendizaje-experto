---
fase: aceptacion
area: PANT
depende: [mate-pasos-iconos]
toca: [tests/aceptacion/pasos/nombres-objetivos.ts, tests/aceptacion/pasos/rangos-pant.ts, tests/aceptacion/pasos/pantallas.ts, tests/aceptacion/pasos/nombres-pantallas.ts, tests/aceptacion/pasos/nombres-pantallas-acciones.ts, tests/aceptacion/pasos/rangos-pant-iconos.ts, tests/aceptacion/pasos/revision.ts, tests/aceptacion/soporte/, src/aplicacion/comun/aplicacion.ts, config/en-rojo/PANT-11.*, config/en-rojo/PANT-14.*, docs/areas/PANT.md, docs/tickets/pant-pasos-iconos.md]
estado: hecho
---
# Los escenarios de los nombres y los iconos en Progreso y en las pantallas (PANT-11 y PANT-14) tienen pasos y fallan en rojo

**Qué:** escribe los pasos de PANT-11.1, 11.2, 11.3 y 11.6, que `specs-icono-objetivo` cambió para nombrar los objetivos; de PANT-11.8 y 11.9 (el icono, la insignia y el nombre de cada parada, y el icono pequeño de cada fila de la lista); y de PANT-14.1 a 14.3 (cada pantalla nombra el objetivo por su nombre, y el nombre de respaldo). Los dos pasos de los nombres que comparten BUCL-4 y CALI, «que los objetivos {ids} se llaman {textos}, con los iconos {textos}» y «se llama …», van en un fichero común, `tests/aceptacion/pasos/nombres-objetivos.ts`, y dejan el nombre y el icono en el contenido aprobado de prueba con lo que dejó `mate-pasos-iconos`. Los pasos que ya escribió `pant-pasos-rangos` en `tests/aceptacion/pasos/rangos-pant.ts` se cambian, no se repiten. Si un paso necesita un caso de uso que no existe, va a `src/aplicacion/comun/aplicacion.ts` devolviendo `sinImplementar`; nada más de `src/`.

**Hecho cuando:** PANT-11.1 a 11.3, 11.6, 11.8, 11.9 y 14.1 a 14.3 fallan por una comprobación y no por un paso sin definir, o pasan si la aplicación ya lo hace (y entonces su fichero sale de `config/en-rojo/`); BUCL-4.1 a 4.6 y CALI-8.3 y 11.10 no tienen pasos de nombres sin definir; los demás escenarios siguen como estaban; y `make check-aceptacion` da verde.

**Leer primero:** `features/pantallas.feature:557-690` (PANT-11) y `features/pantallas.feature:783-850` (PANT-14); BUCL-4 (`features/bucle.feature:139-210`) y CALI-8.3 y 11.10 (`git grep -n -E "@CALI-(8\.3|11\.10) " -- features/`), por los pasos comunes; los pasos nuevos que lista `docs/tickets/specs-icono-objetivo.md` (`git grep -n "se llaman {textos}" -- docs/tickets/specs-icono-objetivo.md`) y su ticket 2 de «Tickets que hacen falta después»; `docs/tickets/pant-pasos-rangos.md` y `tests/aceptacion/pasos/rangos-pant.ts`; `tests/aceptacion/pasos/material-nombres-iconos.ts`, de `mate-pasos-iconos`.

## Por qué

`specs-icono-objetivo` (07-12-2026) cambió PANT-11.1, 11.2, 11.3 y 11.6, añadió PANT-11.8, 11.9 y PANT-14, y dejó en BUCL-4 y CALI pasos de nombres que nadie ha escrito. Es el ticket 2 de «Tickets que hacen falta después» de `docs/tickets/specs-icono-objetivo.md`, que lo llamaba `acep-icono-objetivo-pant`.

## Decisiones del dueño (07-12-2026)

1. **Espera a `mate-pasos-iconos`.** Los dos tocan `tests/aceptacion/soporte/`, y el paso común de los nombres usa el contenido de prueba con nombre e icono que deja aquel (resumen de la entrevista de los tickets de iconos, confirmado por el dueño).
2. **Los dos pasos comunes, en `nombres-objetivos.ts`.** Como proponía `specs-icono-objetivo`. Los usan BUCL-4 (`bucl-nombres-rangos`) y CALI (`cali`).
