---
fase: specs
area: MATE
depende: []
toca: [features/material.feature, features/pantallas.feature, features/bucle.feature, features/calibracion.feature, config/peticion-ia.md, config/parametros/, config/en-rojo/MATE-*, config/en-rojo/PANT-*, config/en-rojo/BUCL-*, config/en-rojo/CALI-*, docs/cobertura-investigacion.md, docs/tickets/specs-icono-objetivo.md]
estado: hecho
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

## Notas

**Ensayo de cucumber (07-12-2026).** `cucumber-js --dry-run` con las etiquetas `@MATE-10`, `@PANT-11`, `@PANT-14`, `@BUCL-4`, `@CALI-8.3` y `@CALI-11.10`: 96 escenarios con pasos sin definir, como se espera en la fase specs. Todos tienen su fichero en `config/en-rojo/` (los de BUCL-4, CALI-8.3, CALI-11.10 y PANT-11.1 a 11.7 ya lo tenían; este PR añade MATE-10.1 a 10.20, PANT-11.8, PANT-11.9, PANT-14.1, PANT-14.2 y, tras la respuesta a la primera duda, PANT-14.3). Los pasos que faltan, tal como los propone Cucumber:

- BUCL-4 (Antecedentes) y PANT-11 y PANT-14: `que los objetivos {ids} se llaman {textos}, con los iconos {textos}`. BUCL-4 no necesita más: sus textos nuevos («Límites sube a Oro») van por el paso que ya existe.
- CALI-8.3 y CALI-11.10: `que el objetivo {ids} se llama {texto}`.
- MATE-10:
  - `cada ámbito enseña sus iconos en el orden del catálogo configurado, con {texto} marcado como elegido`
  - `contenido/borradores/ficticio.json no tiene ninguna propuesta de nombre y de icono`
  - `contenido/borradores/ficticio.json no tiene ninguna propuesta de nombre y de icono de {ids}`
  - `contenido/borradores/ficticio.json tiene ese objetivo con el icono {texto} y los iconos sugeridos {textos}, en ese orden`
  - `contenido/borradores/ficticio.json tiene ese objetivo con el nombre {texto} y el icono {texto}`
  - `contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de {ids}, con el icono {texto} y los iconos sugeridos {textos}, en ese orden`
  - `contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de {ids}, con el nombre {texto} y el icono {texto}`
  - `contenido/ficticio.json tiene {ids} con el nombre {texto} y el icono {texto}`
  - `contenido/ficticio.json tiene {ids} con el nombre {texto} y el icono {texto}, y {ids} con el nombre {texto} y el icono {texto}`
  - `debajo de la rejilla está el botón {texto}`
  - `escoge {texto} y guarda la corrección`
  - `{falta}, los ejemplos resueltos y los ítems de {ids} y de {ids} no cambian`
  - `{ids} no tiene iconos sugeridos en contenido/ficticio.json`
  - `{ids} no tienen iconos sugeridos en contenido/ficticio.json`
  - `{ids} sigue pendiente en contenido/borradores/ficticio.json, con el nombre {texto} y el icono {texto}`
  - `la aplicación indica que ha apartado {int} pieza porque le falta el icono`
  - `la aplicación indica que ha apartado {int} pieza porque le falta el nombre`
  - `la aplicación indica que ha apartado {int} pieza porque su icono no está en el catálogo`
  - `la aplicación indica que ha apartado {int} pieza porque su nombre pasa de {int} caracteres`
  - `la aplicación indica que ha apartado la propuesta de {ids} porque su icono no está en el catálogo`
  - `la aplicación indica que ha apartado la propuesta de {ids} porque su nombre pasa de {int} caracteres`
  - `la aplicación no guarda la corrección e indica que el nombre pasa de {int} caracteres`
  - `la aplicación no guarda la corrección e indica que falta el nombre`
  - `la aplicación no indica que haya apartado la propuesta de {ids}`
  - `la aplicación no pide a la IA el nombre ni el icono de {ids}`
  - `la aplicación no pide nada a ninguna IA`
  - `la aplicación pide a la IA configurada el nombre y el icono de {ids}`
  - `la aplicación pide a la IA configurada el nombre y el icono de {ids}, y de ningún otro objetivo`
  - `la IA configurada entrega un borrador con {pieza_redactada} completo y {pieza_redactada} con el icono {texto}`
  - `la IA configurada entrega un borrador con {pieza_redactada} completo y {pieza_redactada} con el nombre {texto}`
  - `la IA configurada entrega un borrador con {pieza_redactada} completo y {pieza_redactada} con un icono que es un SVG`
  - `la IA configurada entrega un borrador con {pieza_redactada} completo y {pieza_redactada} con un nombre de {int} caracteres`
  - `la IA configurada entrega un borrador con {pieza_redactada} completo y {pieza_redactada} sin icono`
  - `la IA configurada entrega un borrador con {pieza_redactada} completo y {pieza_redactada} sin nombre`
  - `la IA configurada entrega un borrador con {pieza_redactada} con el nombre {texto}, el icono {texto} y los iconos sugeridos {textos}`
  - `la IA configurada entrega un borrador con {pieza_redactada} con el nombre {texto}, el icono {texto} y ningún icono sugerido`
  - `la IA configurada entrega un borrador con {pieza_redactada} con el nombre {texto} y el icono {texto}`
  - `la IA configurada propone para {ids} el nombre {texto}, el icono {texto} y los iconos sugeridos {textos}`
  - `la IA configurada propone para {ids} el nombre {texto} y el icono {texto}`
  - `la IA configurada propone para {ids} un nombre de {int} caracteres y el icono {texto}`
  - `la pantalla {texto} enseña {texto} con la marca {texto}`
  - `la pantalla {texto} ya no enseña {texto}`
  - `la parada y la fila de {ids} llevan el nombre {texto} y el icono {texto}`
  - `la persona abre la pantalla {texto} del dominio {texto}`
  - `la persona abre la revisión {texto} de {texto}`
  - `la persona abre una sesión de práctica de {texto}`
  - `la persona borra el nombre de {ids} y guarda la corrección`
  - `la persona cambia el nombre de {ids} a {texto} y el icono a {texto}, y guarda la corrección`
  - `la persona cambia el nombre de {ids} por uno de {int} caracteres y guarda la corrección`
  - `la persona escribe para {ids} el nombre {texto} y el icono {texto} en la revisión {texto} de {texto}`
  - `la persona pulsa {texto} en la rejilla de {texto} de la revisión del material de {texto}`
  - `la persona pulsa {texto} en la rejilla de {texto} de la revisión {texto} de {texto}`
  - `la persona pulsa {texto} en la revisión {texto} de {texto}`
  - `la persona vuelve a abrir la pantalla {texto} del dominio {texto}`
  - `la petición a la IA lleva el catálogo de iconos configurado, con el id y el tema de cada icono`
  - `la petición lleva {falta} de {ids} y la de {ids}, y el catálogo de iconos configurado`
  - `la petición no lleva ningún documento del material`
  - `la rejilla de iconos de {texto} enseña {int} iconos: {texto}, marcado como elegido, y después {textos}`
  - `la revisión no enseña {texto} ni {texto}`
  - `pulsa {texto}`
  - `que contenido/borradores/ficticio.json tiene el objetivo {ids}, pendiente, con el nombre {texto} con el icono {texto} y los iconos sugeridos {textos}`
  - `que contenido/borradores/ficticio.json tiene el objetivo {ids}, pendiente, con el nombre {texto} y el icono {texto}`
  - `que contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de {ids}, con el nombre {texto} con el icono {texto} y los iconos sugeridos {textos}`
  - `que contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de {ids}, con el nombre {texto} y el icono {texto}`
  - `que contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de {ids}, con el nombre {texto} y el icono {texto}, y otra de {ids}, con el nombre {texto} y el icono {texto}`
  - `que contenido/borradores/ficticio.json tiene una propuesta de nombre y de icono de {ids}, pendiente`
  - `que contenido/ficticio.json tiene {ids} con el nombre {texto} y el icono {texto}, y {ids} sin nombre ni icono`
  - `que contenido/ficticio.json tiene {ids} sin nombre ni icono`
  - `que el catálogo de iconos configurado tiene estos ámbitos, en este orden:`
  - `que {ids} tiene en el borrador los iconos sugeridos {textos}`
  - `que la aplicación ya ha pedido a la IA el nombre y el icono de {ids} y aún no tiene {falta}`
  - `que la longitud máxima configurada del nombre de {pieza_redactada} es de {int} caracteres`
  - `que la persona ha cambiado en {texto} el icono de {ids} a {texto} y lo ha guardado`
  - `que la persona ha cambiado en {texto} el nombre de {ids} a {texto} y lo ha guardado`
  - `que la persona no ha cambiado la propuesta`
  - `ve {ids} con el nombre {texto}, el icono {texto} y la marca {texto}`
  - `ve {ids} con el nombre {texto} y el icono {texto}`
  - `ve los ámbitos {textos}, en ese orden, cada uno con su nombre escrito`
  - `ve para {texto} el catálogo entero, por ámbitos, en vez de {int} iconos sugeridos`
- PANT-11 (algunos los está escribiendo `pant-pasos-rangos`, que tiene `tests/aceptacion/`):
  - `al lado dice {textos}`
  - `cada fila lleva el icono de su objetivo delante del nombre: {textos}`
  - `con el texto {texto}`
  - `con la marca del umbral en el {fraccion}`
  - `la fila de {ids} dice {textos}`
  - `la fila de {ids} enseña una barra llena hasta el {fraccion}`
  - `la fila de {ids} no enseña ninguna barra ni ninguna fecha de prueba`
  - `la lista dice {texto} en la fila de {ids}`
  - `la lista tiene tres filas: {textos}, en ese orden`
  - `la pantalla no dice {textos} ni {texto}`
  - `la parada de {ids} lleva el icono {texto} dentro del círculo y la insignia de Bronce con {texto}`
  - `la parada de {ids} lleva el icono {texto} dentro del círculo y la insignia de Diamante`
  - `la parada de {ids} lleva el icono {texto} dentro del círculo y la insignia de Oro`
  - `la parada de {ids} lleva el icono {texto} dentro del círculo y la insignia de Plata`
  - `la parada de {ids} lleva el icono {texto} dentro del círculo y ninguna insignia`
  - `la parada de {ids} lleva el icono {texto} dentro del círculo y un candado en lugar de la insignia`
  - `la parada de {ids} va del color de Bronce`
  - `la parada de {ids} va del color de Diamante`
  - `la parada de {ids} va del color de Oro`
  - `la parada de {ids} va del color de Plata`
  - `la parada de {ids} va en gris, con un candado`
  - `la parada de {ids} va en gris, sin candado`
  - `la persona abre la pantalla {texto} del dominio {texto}`
  - `no ve ninguna clasificación, ninguna comparación con otras personas ni ninguna comunidad`
  - `no ve ninguna racha ni ningún punto`
  - `que {ids} está cerrado`
  - `que {ids} está en {texto}`
  - `que {ids} está sin practicar y abierto`
  - `que los objetivos {ids} se llaman {textos}, con los iconos {textos}`
  - `ve un camino con tres paradas: {textos}, en ese orden`
- PANT-14:
  - `que la instrucción de {ids} es {texto}` (Cucumber lo propone como `que {falta} de {ids} es {texto}`; también en MATE-10.14)
  - `la fila de {ids} dice {texto}, con el icono {texto}`
  - `el título de {falta} dice {texto}`
  - `el título de {falta} dice {texto}, con el icono {texto}`
  - `el título de la autoexplicación dice {texto}`
  - `el título de la sección de {ids} dice {texto}`
  - `el título del ejemplo resuelto dice {texto}`
  - `el título del grupo de {ids} dice {texto}`
  - `{falta} del diagrama dice {texto}`
  - `la fila del acierto de {ids} dice {texto}`
  - `la parada y la fila de {ids} dice {texto}, con el icono {texto}`
  - `la persona abre {falta} de {ids} en una sesión de práctica`
  - `la persona abre la pantalla {texto} del dominio {texto}`
  - `la persona empieza una sesión de práctica de {texto}`
  - `la persona llega a la autoexplicación de {ids}`
  - `la persona ve el ejemplo resuelto de {ids} en una sesión de práctica`
  - `la persona ve el paso {int} del bucle semanal`
  - `la persona ve {falta} de {ids} en una sesión de práctica`
  - `no dice {texto}`
  - `que contenido/ficticio.json tiene aprobado {ids}`
  - `que el último bucle semanal midió el acierto de {ids}`
  - `que {falta} de {ids} tiene diagrama`
  - `que {ids} es el objetivo actual y la persona no ha visto su instrucción`
  - `que {ids} no tiene nombre, ni icono, ni ninguna propuesta de nombre y de icono`
  - `que {ids} tiene un ejemplo resuelto`
  - `que {ids} tiene un ejemplo resuelto con autoexplicación`
  - `que los objetivos {ids} se llaman {textos}, con los iconos {textos}`

**Tickets que hacen falta después** (creados el 07-12-2026 con otros ids: el 1 es `mate-pasos-iconos`; el 2, `pant-pasos-iconos`; el 3 se dividió en `mate-iconos-datos` y `mate-iconos-revision`; el 4 es `pant-iconos-nombres`, sin BUCL-4, que es de `bucl-nombres-rangos`, ni CALI-8.3 y 11.10, que son de `cali`; y `pant-iconos-dibujos` pasa los dibujos a la aplicación):

1. **aceptacion MATE**, `acep-icono-objetivo-mate`: los pasos de MATE-10, con el catálogo de prueba de sus Antecedentes y la IA de prueba que entrega `nombre`, `icono` e `iconos_sugeridos`. `toca: [tests/aceptacion/pasos/material-nombres-iconos.ts, tests/aceptacion/soporte/]`. Depende de este.
2. **aceptacion PANT**, `acep-icono-objetivo-pant`: los pasos de PANT-11 (11.1, 11.2, 11.3 y 11.6 cambiados, 11.8 y 11.9) y de PANT-14 (14.1 a 14.3), y los dos de los nombres que comparten BUCL-4 y CALI («se llaman … con los iconos …» y «se llama …»), en un fichero común. `toca: [tests/aceptacion/pasos/pantallas.ts, tests/aceptacion/pasos/nombres-objetivos.ts]`. Depende de este y de `pant-pasos-rangos` (los dos tocan `pantallas.ts`).
3. **impl MATE**, `impl-icono-objetivo-mate`: el formato (`ObjetivoContenido` de `src/aplicacion/comun/contenido.ts:76` gana `nombre` e `icono`; el borrador, además, `iconos_sugeridos`), la validación con el límite de 30 y el catálogo, los sugeridos que se quitan y se completan (MATE-10.16), la petición con el catálogo y O3, la petición al abrir una pantalla del dominio, la revisión «Nombres e iconos» con su rejilla y «Ver todos», y el aviso de Material. `toca: [src/aplicacion/comun/contenido.ts, src/aplicacion/mate/, src/interfaz/pantallas/material/, tests/unidad/, config/en-rojo/MATE-10.*]`. Depende de 1 y del catálogo (duda e).
4. **impl PANT**, `impl-icono-objetivo-pant`: el icono, la insignia y el nombre en Progreso (PANT-11) y el nombre en las pantallas de PANT-14, con el respaldo de la instrucción recortada a 30 caracteres (PANT-14.2 y 14.3). Las pantallas que hoy ponen el id: `src/interfaz/pantallas/practica/instruccion.ts:46`, `practica/ejemplo.ts:43`, `practica/autoexplicacion.ts:47`, `material/cuerpo-de-revision.ts:75`, `material/pieza-de-revision.ts:12`, `material/documento-para-leer.ts:78-80`, `bucl/ajuste.ts:38`, `bucl/resultados.ts:16`, `bucl/calibracion.ts:54` y `pant-hoy.ts:51`, y los textos de BUCL-4 y CALI-8.3 y 11.10. `toca: [src/interfaz/pantallas/, src/interfaz/iconos/, tests/unidad/, config/en-rojo/PANT-11.*, config/en-rojo/PANT-14.*, config/en-rojo/BUCL-4.*, config/en-rojo/CALI-8.3, config/en-rojo/CALI-11.10]`. Depende de 2 y de 3.
5. **ARNES**, `arnes-peticion-o2-o3`: dos filas en la tabla «Lo que se pide a la IA» de `docs/plan.md:1151`, O2 (nombre, icono y 11 sugeridos del catálogo) y O3 (solo nombre e icono de objetivos aprobados), con su origen: decisión del dueño (07-12-2026) y extrapolación del autor; el informe no lo trata. `toca: [docs/plan.md]`.
6. **ARNES**, `arnes-catalogo-iconos` (hecho): `config/parametros/catalogo_iconos_objetivo.json`, el catálogo de 148 iconos en los 15 ámbitos de la decisión 6, con el ámbito, el id y el tema de cada icono, y los dibujos de los que faltaban en la muestra de la maqueta (`docs/areas/PANT/maquetas/catalogo-iconos.html`, cada dibujo con su id en `data-icono`). Lleva «limites», «derivadas», «cadena» y «tema-general». Lo hace un ticket ARNES y no uno specs de MATE porque `config/parametros/` solo lo escriben specs y ARNES, y specs no empieza en un área cerrada con escenarios en rojo. Ver la duda e.
7. La decisión 8 (la muestra de iconos por ámbito y el segundo dominio en Progreso) es de `pant-maqueta-rangos` (PR #231) o de un ticket de PANT, no de este carril.

## Dudas

**¿Cómo se llama un objetivo que no tiene nombre ni propuesta?** Respuesta (dueño, 07-12-2026): Instrucción recortada: se nombra con su instrucción recortada a 30 caracteres, cortada antes de la palabra que no cabe y con «…» al final si se ha cortado («Palabra entera y «…»»); el icono sigue siendo «tema-general». Escrito en PANT-14.2, PANT-14.3 y MATE-10.14, con el mismo límite de config/parametros/longitud_maxima_nombre_objetivo.json.
- **Hallazgo.** Sin IA, o mientras llega la respuesta, un objetivo aprobado no tiene nombre (MATE-10.14), y las pantallas no pueden enseñar «O2» (PANT-14).
- **Propuesta (recomendada).** «Objetivo 2», con el número de su orden en el contenido, y el icono «tema-general». Así lo escribe PANT-14.2.
- **Alternativa.** La instrucción del objetivo, recortada a 30 caracteres: dice más, pero suele cortarse a mitad de frase.

**¿Se aprueban los nombres y los iconos de una vez, aunque MATE-5 pide aprobar cada pieza una a una?** Respuesta (dueño, 07-12-2026): Todos a la vez, la propuesta.
- **Hallazgo.** MATE-5 existe para que nada entre en la práctica sin que la persona lo vea; un nombre o un icono no cambian lo que se practica.
- **Propuesta (recomendada).** Un solo botón, «Aprobar los nombres y los iconos», en la revisión «Nombres e iconos», que enseña todos a la vez (MATE-10.13). Los de un objetivo nuevo del borrador se aprueban con el objetivo, una a una.
- **Alternativa.** Aprobar cada nombre por separado, como las piezas: más pulsaciones para algo que no entra en la práctica.

**¿Qué pasa con un icono sugerido que no vale, o con menos de 11?** Respuesta (dueño, 07-12-2026): Quitar y completar, la propuesta.
- **Hallazgo.** La decisión 7 pide 12 iconos en la rejilla, pero no dice qué hacer si la IA se equivoca en un sugerido.
- **Propuesta (recomendada).** El sugerido que no es del catálogo, se repite o es el elegido se quita sin apartar la pieza, y la lista se completa con el ámbito del elegido y después con el resto del catálogo, en su orden; si son más de 11, se queda con los 11 primeros (MATE-10.16). Sin propuesta de la IA, la revisión enseña el catálogo entero (MATE-10.14).
- **Alternativa.** Apartar la pieza entera, como con un icono que no vale: pierde un objetivo bueno por una ayuda para elegir.

**¿Las etiquetas de Anki y los ficheros de datos siguen con el id del objetivo?** Respuesta (dueño, 07-12-2026): Siguen con el código, la propuesta.
- **Hallazgo.** `features/dominio.feature:145` y la etiqueta de Anki usan el id, y los CSV de INST y `contenido/` también.
- **Propuesta (recomendada).** Sí: son datos, no pantallas, y un nombre puede cambiar. Este PR no los toca (`features/dominio.feature` es de `specs-dominio-perdido`).
- **Alternativa.** Poner el nombre en la etiqueta de Anki: Anki la enseña, pero cambiaría al renombrar el objetivo.

**¿Quién escribe el catálogo de unos 150 iconos, y cuándo?** Respuesta (dueño, 07-12-2026): Ticket tras la maqueta, la propuesta. La maqueta (#231) ya está aprobada y espera la fusión del dueño.
- **Hallazgo.** MATE-10 cita `config/parametros/catalogo_iconos_objetivo.json`, que este PR no crea: sus ids tienen que coincidir con los iconos dibujados, y la muestra por ámbitos (decisión 8) está en la maqueta de `pant-maqueta-rangos` (PR #231), sin fusionar.
- **Propuesta (recomendada).** Un ticket aparte, después de la maqueta, que escribe el catálogo con los ids que use la maqueta; impl lo necesita antes de empezar. Lo hace el ticket ARNES `arnes-catalogo-iconos` (decisión del dueño, 07-12-2026), no un `specs-catalogo-iconos`: ver la nota 6.
- **Alternativa.** Escribirlo ya, con ids del autor, y que la maqueta y los dibujos se ajusten a él.
