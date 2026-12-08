---
fase: specs
area: MATE
depende: []
toca: [features/material.feature, config/en-rojo/MATE-2.*, docs/tickets/specs-dominio-nuevo.md]
estado: abierto
---
# MATE: un escenario para el primer borrador de un dominio que aún no tiene nada aprobado

**Qué:** añade a la regla MATE-2 de `features/material.feature` («La IA redacta borradores en un fichero aparte») un escenario en el que un dominio nuevo, con un documento en su material y sin nada aprobado, redacta su primer borrador: el borrador llega con sus piezas pendientes, la revisión las enseña, y el dominio no sale en Hoy hasta que la persona aprueba un objetivo. Como todos los escenarios del fichero parten del dominio «ficticio» con O1, O2 y O3 aprobados (los Antecedentes, `features/material.feature:23`), el escenario nuevo usa otro dominio, sin aprobado, y lo dice en su «Dado». El escenario entra en rojo, con su fichero en `config/en-rojo/`, hasta que `mate-pasos-dominio-nuevo` escriba sus pasos.

**Hecho cuando:** el escenario está en la regla MATE-2 con su ID siguiente (`@MATE-2.n`), su fichero en `config/en-rojo/` y la comprobación de la fase de especificación en verde.

**Leer primero:** `features/material.feature:18-30` (los Antecedentes) y la regla MATE-2 (`git grep -n "Regla: La IA redacta borradores" -- features/material.feature` y lee esa regla y sus escenarios); `docs/tickets/mate-dominio-nuevo.md` (lo que arregla el código y las decisiones del dueño del 08-12-2026); los escenarios de Hoy de `features/pantallas.feature` para la frase de «Hoy enseña» (`git grep -n "Entonces Hoy" -- features/pantallas.feature`).

## Por qué

El dueño, el 08-12-2026: «Le doy a redactar un borrador y no me deja». Ningún escenario redacta en un dominio sin aprobado, así que el fallo (`src/aplicacion/mate/mesa-guardada.ts:132`) pasó todas las comprobaciones. Lo cuenta `docs/tickets/mate-dominio-nuevo.md`, «## Por qué».

## Decisiones del dueño (08-12-2026)

1. **Arreglo y escenario a la vez.** `mate-dominio-nuevo` arregla el código y este ticket añade el escenario que faltaba, para que no vuelva a pasar («Arreglo y escenario a la vez (recomendado)»).
2. **El dominio sale en Hoy cuando tiene un objetivo aprobado, no antes** («Con un objetivo aprobado (recomendado)»). El escenario lo comprueba antes y después de aprobar el primer objetivo.

## Dudas

Ninguna por ahora.
