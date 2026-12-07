---
fase: impl
area: RECU
depende: [recu-pasos-preguntas-abiertas, tare-examen-correccion]
toca: [src/dominio/recu/, src/aplicacion/recu/preguntas-abiertas.ts, src/aplicacion/recu/casos-de-sesiones.ts, src/aplicacion/recu/respuestas.ts, src/aplicacion/recu/sesion-en-curso.ts, src/aplicacion/comun/contenido.ts, src/aplicacion/comun/parametros.ts, src/aplicacion/comun/formato-contenido.ts, src/aplicacion/comun/estado-partes.ts, src/aplicacion/recu/estado-abiertas.ts, src/aplicacion/recu/presentacion.ts, src/aplicacion/recu/practica.ts, src/aplicacion/recu/primera-sesion.ts, src/aplicacion/diag/estado-respuestas.ts, src/aplicacion/diag/diagnostico.ts, src/aplicacion/tare/corregir-examen.ts, src/aplicacion/tare/resultado-examen.ts, src/aplicacion/bucl/calibracion.ts, src/aplicacion/mate/mesa.ts, src/aplicacion/mate/mesa-guardada.ts, src/aplicacion/mate/revision-del-material.ts, src/aplicacion/mate/descarga-de-contenido.ts, tests/unidad/aplicacion/comun/, tests/unidad/dominio/recu/, tests/unidad/aplicacion/recu/, config/en-rojo/RECU-7.*, docs/areas/RECU.md, docs/deuda-diseno.md, docs/tickets/recu-preguntas-abiertas.md]
estado: hecho
---
# RECU: las preguntas abiertas de la práctica (RECU-7.1 a 7.11)

**Qué:** una pregunta abierta de práctica se presenta con su enunciado y sin rúbrica ni referencia, rechaza una respuesta en blanco, pide la confianza antes de enseñar la corrección y la corrige la IA `correcciones_por_pregunta_abierta` veces, con la petición de `config/peticion-ia.md` (R1-R4). El cálculo de la mediana por criterio y de la nota dudosa es el de `src/dominio/tare/` (lo escribe `tare-examen-correccion`, sin la IA): no lo dupliques. Una acertada deja una fila en `respuestas.csv` con `correcta` true, una fallada con false, y una nota dudosa o sin corregir (la IA no responde) no deja ninguna ni cuenta como intento. La corrección enseña cada criterio con su nivel, su descriptor, el del nivel más alto, la justificación, la respuesta de referencia y el aviso de que la nota de la IA puede tener errores. Una pregunta abierta fallada vuelve en la sesión como cualquier ítem (RECU-6) y se corrige otra vez. El contenido admite el ítem abierto: `respuesta` con `rubrica`, `referencia` y `ejemplos`, sin `opciones`, `aceptadas` ni `valor`. Quien lo implemente añade a `toca` lo que cambie en `src/`. Al terminar, `make cerrar-area A=RECU` y la retirada del carril, como en el cierre de un pendiente (plan §6).

**Hecho cuando:** pasan RECU-7.1 a 7.11, sus ficheros de `config/en-rojo/` están borrados, la lógica nueva tiene tests unitarios con los casos de RECU-7.5 a 7.7, los demás escenarios que pasaban siguen pasando y `make check` da verde.

**Leer primero:** `features/recuperacion.feature` (RECU-7 y RECU-6); `src/dominio/tare/` y `src/aplicacion/tare/corregir-examen.ts`, que escribe `tare-examen-correccion`; los pasos de `recu-pasos-preguntas-abiertas`; `config/peticion-ia.md` (I12, R1 a R4); `src/aplicacion/recu/respuestas.ts` y `src/aplicacion/recu/sesion-en-curso.ts`; `docs/areas/RECU.md`.

## Por qué

La decisión 4 de `specs-preguntas-abiertas`: la pregunta abierta de práctica cuenta como un ítem más, con el mismo método que el examen final.

## Detalle

- Esperar a `tare-examen-correccion` evita escribir dos veces la mediana y la nota dudosa; si ese ticket se retrasa mucho, dilo en «## Dudas» con la propuesta de mover el cálculo a `src/dominio/comun/`.
- La validación del borrador de MATE no cambia aquí (ver `specs-preguntas-abiertas`, «Qué no entra»).

## Diseño

**Elegido.** Tres casos de uso en `src/aplicacion/recu/preguntas-abiertas.ts` (las firmas que dejó `recu-pasos-preguntas-abiertas`): `responderPreguntaAbierta`, `declararConfianzaEnPreguntaAbierta` y `consultarCorreccionDePreguntaAbierta`. La corrección de una pregunta (pedir `correcciones_por_pregunta_abierta` pasadas por separado a `IaDeExamenes`, leerlas con `leerPasada` y juntarlas con `juntarPasadas`) se saca de `corregirUna` de `src/aplicacion/tare/corregir-examen.ts` y se exporta con una petición ya armada, así la usan el examen y la práctica y la mediana y la nota dudosa se escriben una sola vez. En `src/dominio/recu/`: si una respuesta está en blanco (RECU-7.2), qué resultado deja intento (acertada true, fallada false, dudosa ninguno; RECU-7.5 a 7.7) y la cola de la sesión sin el ítem que no cuenta (`colaTrasNoContar`, RECU-7.6, 7.8). El intento se registra con el mismo código que los cerrados (`registrarIntento` sacado de `corregirYRegistrar` en `respuestas.ts`). La última corrección de cada pregunta vive en una parte nueva del estado (`recu/estado-abiertas.ts`, en memoria, línea nueva en `estado-partes.ts`); una respuesta nueva borra la anterior, así no se enseña una corrección vieja antes de la confianza (RECU-7.4). `responderItem` y `declararConfianza` rechazan un ítem abierto. En el contenido, `ItemAbierto` (`respuesta` con `rubrica` —con `nivel_que_basta` por criterio—, `referencia` y `ejemplos`) existe solo en `ItemValidado = ItemCerrado | ItemAbierto`; `ItemContenido`, el del borrador de MATE, no cambia.

**Descartado 1: ampliar `ItemContenido.respuesta` con la abierta.** Es lo más directo, pero rompe `respuestaPara` de `tests/aceptacion/soporte/contenido.ts` (`respuesta.correcta` tras descartar `aceptadas`), que impl no puede tocar, y arrastra a MATE y PANT, cuyo borrador aún no lleva abiertas.

**Descartado 2: corregir la práctica envolviendo la pregunta en un `ExamenComprobado` de una pregunta y llamando a `corregirAbiertas`.** No toca `tare`, pero obliga a inventar modelos y duración y ata la práctica al formato del examen.

**Descartado 3: que `responderItem`/`declararConfianza` sirvan también a las abiertas.** Su retorno es síncrono y la IA es asíncrona; las firmas separadas ya están fijadas por los pasos.

## Notas

- Ticket specs pendiente (decisión del dueño del 07-12-2026): lo demás de MATE-4 con preguntas abiertas, es decir, que la IA proponga preguntas abiertas en el borrador del material y cómo se revisan. El formato del contenido ya valida la forma del ítem abierto (este ticket).
- RECU-7.1 y RECU-7.2 siguen en `config/en-rojo/` (decisión del dueño del 07-12-2026): los cierra el ticket de aceptación `recu-pasos-abiertas-argumentos`, que crea el orquestador, al añadir los argumentos de `{falta}` a los dos pasos de `tests/aceptacion/pasos/preguntas-abiertas.ts`. Este ticket se da por hecho con los otros nueve escenarios fuera del rojo.

## Dudas

**¿El validador del contenido acepta el ítem abierto, aunque lo comparte el borrador de MATE?** Respuesta (dueño, 07-12-2026): su forma (la propuesta). Una pregunta abierta sin referencia, sin ejemplos de cada nivel o sin `nivel_que_basta` se rechaza ya, también al aprobar el material, igual que hoy se rechazan las cerradas mal hechas. Lo demás de MATE-4 queda para un ticket specs aparte (ver «## Notas»).
- **Hallazgo.** `validarContenido` (`src/aplicacion/comun/formato-contenido.ts`, `GRUPOS_DE_LA_RESPUESTA`) es el mismo para `contenido/<dominio>.json` y para el borrador de MATE. Sin un grupo nuevo, un ítem con `rubrica`, `referencia` y `ejemplos` falla en «respuesta», y por eso caen los 16 escenarios de RECU-7. `specs-preguntas-abiertas` deja fuera la validación del borrador de MATE (MATE-4), y este ticket lo repite en «Detalle».
- **Propuesta (recomendada).** Validar en el formato solo la forma del ítem abierto: `rubrica` lista no vacía de criterios con `criterio`, `niveles` y `nivel_que_basta`; `referencia` texto no vacío; `ejemplos` lista de `{criterio, nivel, ejemplo}`; y sin `opciones`, `aceptadas` ni `valor`. Lo demás de MATE-4 (que la IA proponga abiertas en el borrador, cómo se revisan) queda para un ticket specs. El carril sigue con esta propuesta.
- **Alternativa.** Un validador aparte para el contenido de la práctica y dejar el del borrador sin abiertas: duplica la validación de todo lo demás del ítem y hace que un borrador aprobado con abiertas no se pueda leer luego como contenido.

**¿Quién arregla los dos pasos de RECU-7.1 y RECU-7.2 que cucumber no puede llamar?** Respuesta (dueño, 07-12-2026): Ticket de aceptación aparte, la propuesta.
- **Hallazgo.** Con la implementación, 13 de los 16 escenarios de `@RECU-7` pasan. Los otros 3 (RECU-7.1 y los dos Examples de RECU-7.2) caen antes de llegar a la aplicación: `tests/aceptacion/pasos/preguntas-abiertas.ts:73` (`'no ve {falta}, ni {falta} de referencia, ni la corrección…'`) y `:94` (`'la aplicación no acepta {falta}'`) declaran el callback sin argumentos, y el tipo `{falta}` (`tests/aceptacion/soporte/tipos-de-parametro.ts:193`) le pasa 2 y 1: cucumber da «function has 0 arguments, should have 2». impl no toca `tests/aceptacion/`.
- **Propuesta (recomendada).** Un ticket `aceptacion` de RECU que añada los parámetros (`_falta: string`, ignorados) a esos dos callbacks y saque `config/en-rojo/RECU-7.1` y `RECU-7.2`. Este carril deja esos dos ficheros en rojo y saca los demás de RECU-7.
- **Alternativa.** Esperar aquí a que se arreglen y sacar los once a la vez: el carril queda parado por dos líneas de otra fase.
