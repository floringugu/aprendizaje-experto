---
fase: aceptacion
area: RECU
depende: [specs-preguntas-abiertas, tare-pasos-examen]
toca: [tests/aceptacion/pasos/preguntas-abiertas.ts, tests/aceptacion/soporte/preguntas-abiertas.ts, tests/aceptacion/soporte/escenario-recuperacion.ts, src/aplicacion/recu/preguntas-abiertas.ts, src/aplicacion/recu/casos-de-sesiones.ts, docs/areas/RECU.md, src/aplicacion/comun/aplicacion.ts, tests/aceptacion/pasos/examen-correccion.ts, tests/aceptacion/pasos/recuperacion.ts, tests/aceptacion/pasos/reintentos.ts, tests/aceptacion/soporte/externos.ts, docs/tickets/recu-pasos-preguntas-abiertas.md]
estado: abierto
---
# Pasos de las preguntas abiertas de la práctica en RECU (RECU-7.1 a 7.11)

**Qué:** los pasos de RECU-7.1 a 7.11 (una pregunta abierta de práctica la corrige la IA con el método del examen final), que hoy no tienen ninguno, de modo que fallen de verdad. RECU está cerrada: sus pendientes son los ficheros `config/en-rojo/RECU-7.*`, y el resto del área sigue en verde. Los pasos nuevos van en `pasos/preguntas-abiertas.ts` y su soporte en `soporte/preguntas-abiertas.ts`, no en `mundo.ts` ni en `acciones.ts`, que comparten todos los tickets de pasos. Escribe las firmas que llaman los pasos, con `sinImplementar`, en `src/aplicacion/recu/preguntas-abiertas.ts` (responder una pregunta abierta, consultar su corrección) y su cableado en `casos-de-sesiones.ts`. El corrector de la IA es el puerto que `tare-pasos-examen` añade en `src/aplicacion/comun/puertos.ts`, con su doble en `soporte/externos.ts`: reutilízalo, y si hace falta ampliarlo, añade a `toca` lo que cambies.

**Hecho cuando:** RECU-7.1 a 7.11 fallan de verdad (ni pendientes, ni saltados, ni en verde), los demás escenarios de RECU siguen en verde y `make check-aceptacion` da verde.

**Leer primero:** `features/recuperacion.feature`, regla RECU-7 (desde el final del fichero) y sus antecedentes; `features/tareas.feature`, regla TARE-4 (el mismo método) y los pasos de `tare-pasos-examen` (`tests/aceptacion/pasos/examen-final.ts`, `soporte/examen-final.ts`), de los que debe reutilizar la corrección tres veces y la mediana; `config/parametros/correcciones_por_pregunta_abierta.json` y `diferencia_maxima_nota_dudosa.json`; `tests/aceptacion/pasos/recuperacion.ts` y `pasos/reintentos.ts`; `docs/areas/RECU.md`.

## Por qué

`specs-preguntas-abiertas` añadió RECU-7 y los ficheros de `config/en-rojo/RECU-7.*`: sin pasos que fallen de verdad, `estado-aceptacion` no deja pasar a impl.

## Detalle

- RECU-7.7 y 7.8 miran `respuestas.csv` (INST-1.2): una pregunta acertada deja una fila con `correcta` true, una fallada con false, y una nota dudosa o sin corregir, ninguna.
- RECU-7.10 usa los pasos de reintentos (RECU-6): una pregunta abierta fallada vuelve tras `items_entre_intento_y_reintento` ítems y se corrige otra vez.
- El contenido del ítem abierto lleva en `respuesta` la `rubrica`, la `referencia` y los `ejemplos` (RECU-7, cabecera). Si el soporte necesita un contenido de prueba con ese ítem, es el «ficticio» con I8.
