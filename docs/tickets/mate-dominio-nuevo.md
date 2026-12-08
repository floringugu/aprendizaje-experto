---
fase: impl
area: MATE
depende: [mate-iconos-datos]
toca: [src/aplicacion/mate/mesa-guardada.ts, src/aplicacion/mate/revision-del-material.ts, src/aplicacion/mate/material.ts, src/aplicacion/pant/pantalla-hoy.ts, src/aplicacion/comun/estado.ts, tests/unidad/aplicacion/, docs/areas/MATE.md, docs/tickets/mate-dominio-nuevo.md]
estado: hecho
---
# MATE: el primer borrador de un dominio sin nada aprobado se redacta y se revisa, y el dominio sale en Hoy cuando tiene un objetivo aprobado

**Qué:** hoy un dominio con material y sin `contenido/<dominio>.json` no deja redactar ni revisar: `leerMesa` (`src/aplicacion/mate/mesa-guardada.ts:98`) llama a `leerAprobadoConBytes`, que rechaza con «No existe el dominio «X».» (`:132`) si falta el aprobado. Este ticket hace que, en la mesa (redactar, revisar, fichas y diagramas del borrador), un aprobado que falta cuente como vacío, igual que ya hace `leerBorrador` con el borrador que falta (`:169`). Un aprobado que existe y no cumple el formato sigue rechazando como hoy (D16). Además, el dominio entra en Hoy solo cuando su aprobado tiene al menos un objetivo: `escribirPar` (`:182`) apunta el dominio en `dominios.json` solo en ese caso, y `modeloDeHoy` (`src/aplicacion/pant/pantalla-hoy.ts:25`) salta un dominio del índice cuyo aprobado no tiene objetivos (pasa tras «Deshacer» la primera aprobación). Estudiar un dominio sin nada aprobado (`enDominio`, `src/aplicacion/comun/estado.ts:80`) sigue rechazando, con un motivo claro: «El dominio «X» aún no tiene nada aprobado: revisa su borrador en Material.»

**Hecho cuando:** las pruebas unitarias de `tests/unidad/aplicacion/` comprueban, con ficheros en memoria, que en un dominio con material y sin aprobado: se redacta el primer borrador y se guarda solo el borrador; la revisión lo abre con el aprobado vacío; descartar una pieza no apunta el dominio en el índice; aprobar el primer objetivo escribe el aprobado y lo apunta; Hoy no enseña un dominio del índice con el aprobado sin objetivos; y abrirlo para estudiar rechaza con el motivo nuevo. Un aprobado que no cumple el formato sigue rechazando en la mesa. `make check` en verde.

**Leer primero:** `src/aplicacion/mate/mesa-guardada.ts:60-190` (`contenidoValidado`, `leerMesa`, `leerAprobadoConBytes`, `leerBorrador`, `escribirPar`); `src/aplicacion/mate/material.ts:343-380` (`redactarBorrador`); `src/aplicacion/mate/revision-del-material.ts:155-250` (los tres `leerMesa`); `src/aplicacion/pant/pantalla-hoy.ts:18-60` (`modeloDeHoy`, `dominioDeHoy`); `src/aplicacion/mate/indice-de-dominios.ts` (`apuntarDominio`, `leerDominios`); `src/aplicacion/comun/estado.ts:75-92` (`enDominio`); la regla MATE-2 de `features/material.feature` (`git grep -n "Regla: La IA redacta borradores" -- features/material.feature`).

## Por qué

El dueño, el 08-12-2026, al usar la app: «Le doy a redactar un borrador y no me deja». La captura enseña Material de «introduccion-algortmos» con el libro añadido y el mensaje «No existe el dominio «introduccion-algortmos»». En su carpeta de datos hay `material/` con dos dominios y no hay `contenido/`: nadie ha aprobado nada todavía, así que ningún dominio puede redactar su primer borrador. Los escenarios no lo vieron porque todos los de `features/material.feature` parten de «Dado el dominio de prueba «ficticio» con los objetivos O1, O2 y O3» (`features/material.feature:23`), que ya tiene aprobado. El escenario que falta lo añade `specs-dominio-nuevo`, a la vez que este ticket.

## Decisiones del dueño (08-12-2026)

1. **Arreglo y escenario a la vez.** Este ticket arregla el código con pruebas unitarias; `specs-dominio-nuevo` añade el escenario, y `mate-pasos-dominio-nuevo` escribe sus pasos cuando los dos estén hechos («Arreglo y escenario a la vez (recomendado)»).
2. **Un dominio sin nada aprobado cuenta como vacío al redactar y revisar, y sale en Hoy cuando tiene al menos un objetivo aprobado** («Con un objetivo aprobado (recomendado)»). Un ítem y una tarea cuelgan de un objetivo, y un dominio sin objetivos no tiene ruta ni diagnóstico. Deja de salir si se deshace la primera aprobación. Abrirlo para estudiar antes dice «El dominio «X» aún no tiene nada aprobado: revisa su borrador en Material.»
3. **Mientras, nadie toca los datos a mano para saltarse el fallo** («Esperar al arreglo (recomendado)»).

## Diseño

- **Elegida: el aprobado que falta es un `ContenidoValidado` vacío dentro de `leerAprobadoConBytes`,** con los bytes de `codificarJson` del vacío, como hace `leerBorrador`. Así los cinco llamadores de `leerMesa` (redactar, las tres de la revisión y las fichas de PANT) cambian sin tocarlos, y «Deshacer» compara bytes como siempre.
- **Descartada: crear `contenido/<dominio>.json` vacío al añadir el primer material.** Arregla la redacción sin tocar la lectura, pero deja en disco un aprobado que nadie aprobó, y el índice y Hoy tendrían que distinguir «vacío porque es nuevo» de «vacío porque se deshizo».
- `contenidoValidado` (`:71`) no cambia: lo usan el estudio y el diagnóstico, que sí necesitan contenido aprobado.

## Dudas

Ninguna que bloquee. Deuda que encontró `revisor-codigo` (no cabe en `docs/deuda-diseno.md`, que este ticket no lleva en su `toca`; que la apunte el siguiente carril MATE con `docs/deuda-diseno.md` en su `toca`):

1. **La regla «un aprobado sin objetivos no se estudia» está en tres sitios** (`escribirPar` con `tieneObjetivos`, que decodifica bytes y fuerza el tipo; `enDominio`; Hoy, que la recibe como `causa`). Propuesta: un predicado sobre `ContenidoValidado` en `comun/contenido.ts`, o que `escribirPar` quite el dominio del índice al quedarse sin objetivos (`quitarDominio`), con lo que Hoy no saltaría nada. Contra: el orden del índice cambia al volver a aprobar. Respuesta: pendiente.
2. **Un dominio del índice cuyo `contenido/<dominio>.json` se borró a mano desaparece de Hoy sin aviso**, en vez de salir como `no_se_puede_abrir` (antes salía). Propuesta: que Hoy salte solo el aprobado que existe con 0 objetivos. Respuesta: pendiente.
3. **`contenidoValidado` ya no recibe `undefined` desde producción** (rama «No existe el dominio» solo viva por su test) y `enDominio` tiene su propio lector (`contenidoDeFicheros`) distinto de `leerAprobadoConBytes`. Propuesta: que `enDominio` use `leerAprobado` y se borren la rama, `contenidoDeFicheros` y sus tests. Respuesta: pendiente.
4. **`codificarJson`, `leerJson` y el `try/catch SyntaxError` están en tres copias** (`mesa-guardada.ts`, `leerJsonDe`, `indice-de-dominios.ts`); `comun` importa de `mate/mesa-guardada.ts`. Propuesta: `comun/json.ts`. Respuesta: pendiente.
5. **Tests de `dominio-nuevo.test.ts`:** sin `@MATE-2.1` en los títulos, con `if` dentro y sin un test «aprobar → deshacer → Hoy no lo enseña»; `jsonDe` y `entornoSobre` repetidos en muchos tests. Respuesta: pendiente.
