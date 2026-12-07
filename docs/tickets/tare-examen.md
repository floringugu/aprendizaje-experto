---
fase: impl
area: TARE
depende: [tare-pasos-examen]
toca: [src/aplicacion/tare/examen-final.ts, src/aplicacion/tare/casos-de-tareas.ts, src/aplicacion/tare/escribir-examen.ts, src/aplicacion/tare/estado-examen.ts, src/dominio/tare/, src/infraestructura/tare/, src/aplicacion/comun/puertos.ts, src/aplicacion/comun/dependencias.ts, src/aplicacion/comun/estado-partes.ts, src/aplicacion/comun/persistencia.ts, src/aplicacion/comun/persistencia-examen.ts, src/infraestructura/mate/claude-code-en-pc.ts, src/interfaz/servidor.ts, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, tests/unidad/infraestructura/tare/, tests/unidad/aplicacion/comun/persistencia-examen.test.ts, tests/unidad/aplicacion/comun/dependencias-de-prueba.ts, tests/unidad/aplicacion/diag/ver-fuente.test.ts, config/en-rojo/TARE-2.*, docs/tickets/tare-examen.md, docs/deuda-diseno.md]
estado: hecho
---
# TARE: la IA escribe el examen final y la aplicación lo presenta

**Qué:** implementa los casos del examen que deja `tare-pasos-examen` con `sinImplementar`, hasta presentar el examen y entregarlo. El «Examen final» se ofrece solo con todos los objetivos dominados (TARE-2.1, 2.2). Al empezarlo, la aplicación pide el examen a la IA con la petición de `config/peticion-ia.md`, parte «Examen final» (F1-F9): de modelo, los exámenes del material, que la IA reconoce entre los documentos, o, si no hay ninguno, exámenes oficiales que busca en internet, y solo en ese caso se le permite buscar (TARE-2.3 a 2.5). El adaptador de la IA va en `src/infraestructura/tare/`, junto al puerto de `puertos.ts`, y sigue a `src/infraestructura/mate/claude-code-en-pc.ts`. Antes de presentar el examen, la aplicación comprueba lo que se puede comprobar sin leerlo y, si falta algo, dice qué y ofrece pedirlo otra vez (TARE-2.7, 3.3): todos los objetivos, la proporción de abiertas ±1, modelos citados, duración, y en cada abierta la respuesta de referencia, un ejemplo por nivel y el nivel que basta en cada criterio; ningún enunciado repetido del contenido ni de un examen anterior. Las preguntas no pasan por el borrador (TARE-2.6). La duración sale de los modelos o, si no la dicen, de la IA (TARE-2.8, 2.9), y el tiempo corre aunque la persona salga: al acabarse, el examen se entrega con lo respondido y lo demás cuenta como fallado (TARE-2.10). El examen en curso es una parte de estado propia (`estado-examen.ts`, con su línea en `estado-partes.ts`) y se guarda en `progreso.json`. Antes de escribir el código, escribe en este ticket una sección «## Diseño» con la interfaz elegida y otra radicalmente distinta que descartas, con su motivo (plan §0, «Diseño de módulos»).

**Hecho cuando:** pasan TARE-2.1 a 2.10, y sus ficheros de `config/en-rojo/` están borrados (TARE-3.3 pasa al ticket `tare-pasos-examen-visto`, que borra `config/en-rojo/TARE-3.3`); el examen en curso sobrevive a guardar y cargar `progreso.json`, con su test; las comprobaciones de TARE-2.7 y 3.3 tienen tests unitarios, uno por motivo de rechazo; la sección «## Diseño» está escrita; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/tareas.feature:1-32` y `:73-187` (TARE-2); TARE-3.3 (`grep -n "@TARE-3.3" features/tareas.feature`); `config/peticion-ia.md`, parte «Examen final»; `docs/tickets/specs-examen-final.md` («Decisiones del dueño» y «Decisiones del carril»); lo que deja `tare-pasos-examen` en `src/aplicacion/tare/examen-final.ts` y `src/aplicacion/comun/puertos.ts`; `src/infraestructura/mate/claude-code-en-pc.ts`; `src/aplicacion/bucl/estado-bucle.ts` y su carga en `src/aplicacion/comun/persistencia.ts`, el modelo de una parte de estado.

## Por qué

Es la primera mitad del examen final que pidió el dueño el 06-12-2026 (`docs/tickets/specs-examen-final.md`); la corrección y el nivel experto son de `tare-examen-correccion`. Sustituye a la parte de `tare-evaluaciones` (descartado) que ya no existe. Su `toca` se solapa con el de `tare-practica` (`casos-de-tareas.ts`, `persistencia.ts`, `estado-partes.ts`, `src/dominio/tare/`), así que `make tickets` no deja abrirlos a la vez.

## Diseño

**La interfaz elegida.** El examen de la IA es JSON sin validar (`IaDeExamenes`). Una sola función del dominio,
`comprobarExamen(json, { objetivos, enunciadosDelContenido, enunciadosDeExamenes })` (`src/dominio/tare/examen-final.ts`),
lo lee y lo comprueba entero: devuelve el `ExamenComprobado` o la lista de faltas, con un código por motivo
(`CodigoDeFalta` vive en el dominio y `examen-final.ts` de la aplicación lo reexporta). Lo que no se puede leer
(no es un objeto, una pregunta sin `id` o sin opciones…) es `formato_no_valido`, un código nuevo; lo que falta y
tiene código propio (la duración, la respuesta de referencia, el nivel que basta, un ejemplo) da ese código. El
`ExamenComprobado` conserva los nombres del formato de la IA, así que `progreso.json` lo guarda tal cual y al
cargar se vuelve a leer con la misma función de formato (`leerExamen`). El dominio también da el resultado de la
entrega (`corregirEntrega`: cerradas contra su `correcta`, sin responder fallada) y el acierto (`resultadoDelExamen`).

La parte de estado `examen` (`estado-examen.ts`) solo guarda: el examen en curso (examen, `empezadoEn`,
respuestas) y los entregados (fecha y, por pregunta, objetivo, tipo, enunciado, respuesta y resultado). Los casos
(`examen-final.ts`, y `escribir-examen.ts` para `empezarExamenFinal`) miran el tiempo al entrar: si el examen en
curso ya venció, lo entregan antes de responder. Así el tiempo corre con la aplicación cerrada sin temporizador
(TARE-2.10). La corrección de las abiertas es de `tare-examen-correccion`: hasta entonces, una abierta respondida
queda como `dudosa` (no cuenta) y las consecuencias de TARE-5 no se aplican.

**La descartada.** Validar el examen con el esquema JSON en el adaptador (como `ESQUEMA_DEL_CONTENIDO`) y que el
puerto devuelva un `ExamenDeLaIa` ya tipado, con un comprobador por regla en la aplicación, y entregar el examen
con el puerto `Temporizador` al vencer. Se descarta: el esquema no sabe los objetivos ni los enunciados vistos, así
que las faltas quedarían repartidas entre dos capas; la IA de prueba no pasa por el adaptador, así que el formato
quedaría sin comprobar en los escenarios; y un temporizador no sobrevive a un reinicio, así que habría que
reprogramarlo al cargar, con un segundo camino de entrega.

## Dudas

**¿Se saca TARE-3.3 del «Hecho cuando» de este ticket y pasa a `tare-pasos-examen-visto`?** Respuesta (dueño, 07-12-2026): se saca TARE-3.3 de este ticket y pasa a `tare-pasos-examen-visto`.
- **Hallazgo.** TARE-2.1 a 2.10 pasan y sus ficheros de `config/en-rojo/` están borrados. Los dos ejemplos de TARE-3.3 fallan antes de llegar a lo que comprueban: la regla de TARE-3 no da ítems a O1, O2 y O3 (`features/tareas.feature:254-257`, frente a `:147-148` en TARE-2), así que «Y que O1, O2 y O3 están dominados» no domina nada y la aplicación responde que el examen aparece al dominar todos los objetivos. Con un parche temporal en el paso (revertido), los dos pasan: el código ya rechaza la pregunta repetida, con sus tests unitarios (`tests/unidad/dominio/tare/comprobar-examen.test.ts`). Arreglarlo es de `tests/aceptacion/` o de `features/`, que la fase impl no toca. Detalle en `docs/tickets/tare-pasos-examen-visto.md` (PR #221).
- **Propuesta (recomendada).** Estrechar este ticket: TARE-3.3 y su `config/en-rojo/TARE-3.3` pasan al ticket nuevo `tare-pasos-examen-visto` (fase aceptacion, depende de este), y este ticket queda `hecho` en cuanto se responda. Este PR ya lleva todo lo demás y deja `config/en-rojo/TARE-3.3` en su sitio.
- **Alternativa.** Dejar este ticket abierto hasta que se fusione `tare-pasos-examen-visto` y borrar aquí `config/en-rojo/TARE-3.3` en un segundo PR. Retrasa a `tare-examen-correccion`, que depende de este ticket.
