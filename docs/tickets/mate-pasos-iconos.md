---
fase: aceptacion
area: MATE
depende: [specs-icono-objetivo]
toca: [tests/aceptacion/pasos/material-nombres-iconos.ts, tests/aceptacion/pasos/material-nombres-iconos-borrador.ts, tests/aceptacion/pasos/material-nombres-iconos-revision.ts, tests/aceptacion/soporte/, src/aplicacion/comun/aplicacion.ts, config/en-rojo/MATE-10.*, docs/areas/MATE.md, docs/tickets/mate-pasos-iconos.md]
estado: hecho
---
# Los escenarios del nombre y el icono de los objetivos (MATE-10) tienen pasos y fallan en rojo

**Qué:** escribe en `tests/aceptacion/pasos/material-nombres-iconos.ts` los pasos de la regla MATE-10 de `features/material.feature:937-1195`: el catálogo de prueba de sus Antecedentes; la IA de prueba, que entrega para cada objetivo `nombre`, `icono` e `iconos_sugeridos`, también con valores que no valen; abrir una pantalla del dominio y ver qué se pide; revisar, corregir y aprobar el nombre y el icono; la rejilla de 12 iconos, «Ver todos» y escoger desde ahí; el aviso de Material; y lo que enseña «Progreso» mientras no se aprueba (MATE-10.12). Antes de escribir un paso nuevo, mira si ya está en los de borradores, revisión y aprobación (`tests/aceptacion/pasos/revision.ts`, `aprobacion.ts` y `material.ts`). Si un paso necesita un caso de uso que no existe, añádelo a `src/aplicacion/comun/aplicacion.ts` devolviendo `sinImplementar`, como hizo `pant-pasos-rangos`; nada más de `src/`.

**Hecho cuando:** MATE-10.1 a 10.20 fallan por una comprobación y no por un paso sin definir; los demás escenarios de MATE siguen como estaban; los 20 siguen con su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde.

**Leer primero:** `features/material.feature:937-1195`, la regla con sus Antecedentes; los pasos nuevos que lista `docs/tickets/specs-icono-objetivo.md` (`git grep -n "se llaman {textos}" -- docs/tickets/specs-icono-objetivo.md`) y su ticket 1 de «Tickets que hacen falta después»; `config/peticion-ia.md`, O2 y O3; `docs/tickets/pant-pasos-rangos.md`, el modelo de un ticket de pasos; `docs/areas/MATE.md`, cómo se prueba.

## Por qué

MATE-10.1 a 10.20 están en `config/en-rojo/` desde `specs-icono-objetivo` (07-12-2026) y no tienen pasos. Es el ticket 1 de «Tickets que hacen falta después» de `docs/tickets/specs-icono-objetivo.md`, que lo llamaba `acep-icono-objetivo-mate`.

## Decisiones del dueño (07-12-2026)

1. **Va antes que `pant-pasos-iconos`.** Los dos tocan `tests/aceptacion/soporte/`, y aquel espera a este. No retrasa nada: el camino más largo es este, después `mate-iconos-datos` y después las pantallas (resumen de la entrevista de los tickets de iconos, confirmado por el dueño).
