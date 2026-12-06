---
fase: impl
area: RECU
depende: [recu-pasos-preguntas-abiertas, tare-examen-correccion]
toca: [src/dominio/recu/, src/aplicacion/recu/preguntas-abiertas.ts, src/aplicacion/recu/casos-de-sesiones.ts, src/aplicacion/recu/respuestas.ts, src/aplicacion/recu/sesion-en-curso.ts, src/aplicacion/comun/contenido.ts, src/aplicacion/comun/parametros.ts, tests/unidad/dominio/recu/, tests/unidad/aplicacion/recu/, config/en-rojo/RECU-7.*, docs/areas/RECU.md, docs/deuda-diseno.md, docs/tickets/recu-preguntas-abiertas.md]
estado: abierto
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
