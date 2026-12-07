---
fase: specs
area: MATE
depende: []
toca: [features/material.feature, features/pantallas.feature, features/bucle.feature, features/calibracion.feature, config/peticion-ia.md, config/parametros/, config/en-rojo/MATE-*, config/en-rojo/PANT-*, config/en-rojo/BUCL-*, config/en-rojo/CALI-*, docs/cobertura-investigacion.md, docs/tickets/specs-icono-objetivo.md]
estado: abierto
---
# Cada objetivo tiene un nombre corto y un icono de su tema, y Progreso los enseña en vez de «O1»

**Qué:** especifica que cada objetivo del contenido lleva un nombre corto (30 caracteres como mucho) y un icono de un catálogo fijo de la app. La IA los propone al generar el material (`config/peticion-ia.md`), y la persona los aprueba o los cambia en la revisión (MATE-2). En el material ya aprobado que no los tiene, la app se los pide a la IA la próxima vez que se abre el dominio, y entran en la revisión. En Progreso (PANT-11), cada parada del camino lleva el icono del tema dentro del círculo, del color de su rango, con la insignia del rango en una esquina y el nombre escrito al lado; la lista de objetivos enseña el icono pequeño y el nombre. En ninguna pantalla sale «O1» como nombre de un objetivo. Los escenarios nuevos van en rojo, con un fichero cada uno en `config/en-rojo/`.

**Hecho cuando:** las reglas y los escenarios nuevos están en `features/material.feature` y `features/pantallas.feature`, con sus IDs y su etiqueta (`@extrapolacion`, decisión del dueño del 07-12-2026); el límite del nombre está en `config/parametros/` con su nivel de evidencia; la exigencia nueva está en `config/peticion-ia.md`, con su id; cada escenario nuevo tiene su fichero en `config/en-rojo/`; «## Notas» dice qué tickets de aceptacion e impl hacen falta después y con qué `toca`; y `make check-specs` (o la comprobación de la fase specs) da verde. El PR toca rutas con dueño: no actives la fusión automática.

**Leer primero:** `features/material.feature:137-240` (MATE-2, la revisión y el formato de los borradores); `features/pantallas.feature:555-600` (PANT-11, el camino y la lista); `src/aplicacion/comun/contenido.ts:76` (`ObjetivoContenido`: hoy solo `id`, `instruccion`, `ejemplos_resueltos`, `diagrama` y `fuente`); `docs/plan.md:1130` y `:1151` (los borradores y la tabla de la petición a la IA); `docs/tickets/specs-rangos.md` (cómo se escribieron los rangos); las maquetas de `pant-maqueta-rangos` (PR #231: `progreso.html`, `tarjeta-rangos.html` y la nueva `revision-icono.html`), si ya están en `main` o en su rama.

## Por qué

El dueño vio la maqueta de Progreso (PR #231) y la aprobó con un cambio: «Usaría logos, no O1 literal». Hoy un objetivo solo tiene un id (`src/aplicacion/comun/contenido.ts:76`), así que el camino y la lista ponen «O1», «O2»…, que no le dicen nada a la persona.

## Decisiones del dueño (07-12-2026)

1. **Icono del tema y además insignia del rango** («Las dos cosas»): el icono del tema va dentro del círculo, del color del rango, y una insignia pequeña del rango (medalla de bronce con I, II o III, plata, oro, gema para Diamante) va en una esquina. El nombre del rango sigue escrito, porque el color y la insignia no pueden ser lo único que lo distingue (plan §17.1).
2. **Nombre corto** («Sí, nombre corto (recomendado)»): de 30 caracteres como mucho. Lo propone la IA al generar el material y la persona lo aprueba o lo cambia en la revisión.
3. **Catálogo fijo** («Catálogo fijo (recomendado)»): la app trae unos 40 iconos dibujados con su estilo. La IA elige uno por objetivo, por su id del catálogo, y la persona puede cambiarlo en la revisión. No se aceptan SVG de la IA para esto.
4. **El material ya aprobado se completa solo** («Completarlos solos»): la próxima vez que se abre el dominio, la app pide a la IA el nombre y el icono de los objetivos que no los tienen, y entran en la revisión.
5. **Mientras no se aprueban, Progreso enseña la propuesta de la IA** («La propuesta de la IA»): el nombre y el icono propuestos salen ya en el camino y en la lista, aunque la revisión aún no los haya aprobado. Si la persona los cambia, Progreso enseña los suyos.

Después de ver la segunda versión de la maqueta («Está muy guay. Necesitamos de todos los ámbitos: biología, química, economía, filosofía, filología inglesa, ingenierías, informática, etc., porque el usuario va a poder usar cualquier PDF. El estilo así minimalista me gusta mucho, si lo puedes abstraer a más ámbitos»):

6. **Unos 150 iconos, por ámbitos.** Sustituye al catálogo de unos 40 temas de la decisión 3; lo demás de la 3 sigue (catálogo fijo, la IA elige por id, la persona lo cambia en la revisión, sin SVG de la IA). Unos 10 iconos por ámbito en unos 15 ámbitos: matemáticas, física, química, biología, medicina, ingeniería, informática, economía y empresa, derecho, filosofía, historia y geografía, lenguas y literatura (con filología inglesa), arte y música, psicología y educación, y uno de respaldo («tema general»). Todos con el mismo estilo de línea minimalista.
7. **12 sugeridos y «Ver todos».** En la revisión «Nombres e iconos», la rejilla enseña 12 iconos que la IA sugiere para ese objetivo, casi siempre de su ámbito. Un botón «Ver todos» abre el catálogo entero, ordenado por ámbitos.
8. **Muestra en la maqueta.** Una página nueva con unos 4 iconos dibujados de cada ámbito, y Progreso con un segundo dominio ficticio de otro ámbito (por ejemplo, biología celular), en claro y en oscuro. Es trabajo de la maqueta (`pant-maqueta-rangos` o un ticket de PANT), no de este carril.
