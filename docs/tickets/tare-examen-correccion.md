---
fase: impl
area: TARE
depende: [tare-examen, inst-pasos-examen]
toca: [src/aplicacion/tare/examen-final.ts, src/aplicacion/tare/casos-de-tareas.ts, src/aplicacion/tare/escribir-examen.ts, src/aplicacion/tare/corregir-examen.ts, src/aplicacion/tare/entregar-examen.ts, src/aplicacion/tare/resultado-examen.ts, src/aplicacion/tare/estado-examen.ts, src/aplicacion/tare/nivel-experto.ts, src/aplicacion/tare/tareas.ts, src/dominio/tare/, src/infraestructura/tare/, src/aplicacion/inst/csv.ts, src/aplicacion/inst/exportacion.ts, src/dominio/mast/criterio-dominio.ts, src/aplicacion/mast/criterio-dominio.ts, src/aplicacion/diag/estado-respuestas.ts, src/aplicacion/comun/persistencia-examen.ts, tests/unidad/aplicacion/tare/, tests/unidad/dominio/tare/, tests/unidad/infraestructura/tare/, tests/unidad/aplicacion/inst/, tests/unidad/dominio/mast/criterio-dominio*.test.ts, tests/unidad/aplicacion/mast/criterio-dominio*.test.ts, tests/unidad/aplicacion/diag/estado-respuestas*.test.ts, tests/unidad/aplicacion/comun/persistencia-examen*.test.ts, tests/unidad/aplicacion/comun/persistencia-aplicacion.test.ts, config/en-rojo/TARE-3.*, config/en-rojo/TARE-4.*, config/en-rojo/TARE-5.*, config/en-rojo/INST-1.4, config/en-rojo/INST-1.5, config/en-rojo/INST-1.6, config/en-rojo/INST-2.1, docs/tickets/tare-examen-correccion.md, docs/tickets/tare-examen-pantallas.md, docs/deuda-diseno.md]
estado: hecho
---
# TARE: corregir el examen final, el nivel experto y el suspenso

**Qué:** la segunda mitad del examen final. Las preguntas cerradas se corrigen como en la práctica (TARE-4.1). Cada abierta la corrige la IA `correcciones_por_pregunta_abierta` veces por separado, con la petición de `config/peticion-ia.md` (R1-R4); en cada criterio cuenta la mediana, y la pregunta está acertada si en todos llega al nivel que basta. Si en algún criterio la nota más alta y la más baja se separan más de `diferencia_maxima_nota_dudosa`, es «nota dudosa» y no cuenta (TARE-4.2 a 4.4). La corrección enseña cada criterio con su nivel, su descriptor, el del nivel más alto, la justificación y el aviso de que la nota de la IA puede tener errores (TARE-4.5). El cálculo de la mediana y de la nota dudosa va en `src/dominio/tare/`, sin la IA, para que `recu-preguntas-abiertas` (de `specs-preguntas-abiertas`) pueda usarlo. Después, `evaluarNivelExperto` deja de devolver siempre «no»: el nivel experto lo dan `examenes_finales_requeridos` exámenes aprobados con `acierto_examen_final`, separados al menos `separacion_minima_examenes_finales_meses` (TARE-3.1, 3.2, 3.4 a 3.7). Al suspender, los objetivos fallados dejan de estar dominados y, para su acierto, solo cuentan los intentos posteriores al examen (TARE-5): el criterio de dominio (`src/dominio/mast/criterio-dominio.ts` y `src/aplicacion/mast/criterio-dominio.ts`) recibe, por objetivo, el instante desde el que cuentan los intentos; los escenarios de MAST, AYUD, BUCL e INTE que lo usan tienen que seguir pasando. Cada examen entregado se exporta en `examenes_finales.csv`, con las columnas de INST-1.1 (INST-1.4, 2.1). Escribe en este ticket la sección «## Diseño», como `tare-examen`.

**Hecho cuando:** pasan TARE-3.1, 3.2, 3.4 a 3.7, TARE-4.1 a 4.5, TARE-5.1 y 5.2, INST-1.4 e INST-2.1, y sus ficheros de `config/en-rojo/` están borrados; la mediana, la nota dudosa, el acierto del examen y el nivel experto tienen tests unitarios con los casos de TARE-3 y TARE-4; los demás escenarios que pasaban siguen pasando; la sección «## Diseño» está escrita; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/tareas.feature:188-400` (TARE-3 a TARE-5); `features/dominio.feature:9-22` (el acierto sin ayuda) y la descripción de MAST-4; `features/instrumentacion.feature:28-45` y `:72-84`; `config/peticion-ia.md`, parte «Examen final»; `docs/tickets/specs-examen-final.md` («Decisiones del carril»); la sección «## Diseño» de `docs/tickets/tare-examen.md`; `src/aplicacion/tare/nivel-experto.ts`; `src/dominio/mast/criterio-dominio.ts`; `src/aplicacion/inst/csv.ts`.

## Por qué

Es la segunda mitad del examen final que pidió el dueño el 06-12-2026 (`docs/tickets/specs-examen-final.md`, decisiones 1, 7, 9 y 10). Depende de `inst-pasos-examen` porque saca del rojo INST-1.4 e INST-2.1, que necesitan sus pasos. El cambio del criterio de dominio va aquí y no en un ticket de MAST: lo prueba TARE-5.2, y MAST se queda sin pendientes cuando `mast-pasos-examen` saca MAST-6.5 del rojo, así que un ticket impl de MAST no se podría abrir (plan §6, estado «listo»).

## Diseño

**La interfaz elegida.** La corrección de una abierta sin la IA va en el dominio, en dos funciones de
`src/dominio/tare/correccion-abierta.ts`: `leerPasada(json, rubrica)`, que lee una pasada de la IA con el formato de
R2 o da `undefined` (esa pasada no cuenta), y `juntarPasadas(rubrica, pasadas, diferenciaMaxima)`, que esconde la
mediana (con un número par, la menor de las dos del medio), la nota dudosa por criterio, la justificación de la
primera pasada con la mediana, los dos descriptores y el resultado de la pregunta. RECU-7 y las tareas la reutilizan
(las tareas, sin `nivel_que_basta`). La aplicación (`src/aplicacion/tare/corregir-examen.ts`) solo pide las pasadas a
la IA, `correcciones_por_pregunta_abierta` por pregunta, y le pasa a `corregirEntrega` del dominio el mapa id →
`AbiertaCorregida`; una abierta sin corregir queda `dudosa`. Las notas se guardan con la pregunta (`criterios`), así
que la corrección de TARE-4.5 y `examenes_finales.csv` se leen del examen entregado, sin volver a la IA.

El nivel experto es `nivelSegunExamenes(examenes, { requeridos, separacionMeses })` (`src/dominio/tare/nivel-experto.ts`):
encadena los aprobados del más antiguo al más reciente, tomando cada vez el primero que llega a la separación, en
meses de calendario UTC con recorte al último día del mes. TARE-5 es `intentosCuentanDesde(entregados, aciertoMinimo)`
(`src/dominio/tare/examen-final.ts`): por objetivo, la entrega del último examen suspendido que lo falló. El criterio
de dominio de la aplicación (`src/aplicacion/mast/criterio-dominio.ts`) le pasa a `evaluarDominio` solo los intentos
posteriores a ese instante (`ultimoIntentoDeCadaItem(contexto, desde)`); el dominio de MAST no cambia. Al suspender,
la entrega quita el dominio de cada objetivo fallado con `cambiarDominado`, y la fase no cambia.

La entrega por tiempo (respuesta del dueño del 07-12-2026, en «## Dudas»): `entregarSiSeAcabo` sigue síncrona; si
alguna abierta tiene respuesta, el examen no pasa a los entregados, sino a un tercer hueco del examen del dominio,
`porCorregir` (`ExamenPorCorregir` en `src/aplicacion/tare/estado-examen.ts`, que se guarda en `progreso.json`). El caso
asíncrono `corregirExamenFinalPendiente` lo corrige con `corregirAbiertas`, como la entrega normal, y solo entonces
pasa a los entregados y aplica TARE-5. Mientras, `consultarExamenFinal`, `consultarResultadoExamenFinal` y
`consultarCorreccionDePregunta` dicen `corrigiendo` (y `corrigiendo` cada abierta que espera), sin aprobado ni
objetivos fallados. Como no está entre los entregados, el nivel experto, TARE-5 y `examenes_finales.csv` no ven nada
provisional sin tener que filtrarlo. Mientras hay uno por corregir no se puede empezar otro (`escribir-examen.ts`), así
que el por corregir es siempre el último. Llamar al caso al abrir la aplicación es de `tare-examen-pantallas`.

**La descartada.** Exportar primitivas sueltas, `mediana(notas)` y `esDudosa(notas, max)`, y que cada llamador las
combine: la regla «dudosa si algún criterio lo es; acertada si todos llegan» se repetiría en el examen, en RECU-7 y en
las tareas. Y un corrector con el puerto de la IA dentro del dominio: sería asíncrono e impuro, y el ticket pide el
cálculo sin la IA. Para TARE-5 se descartó borrar o marcar los intentos anteriores al examen: `respuestas.csv` los
tiene que seguir exportando, y el progreso de MAST, AYUD-2 y BUCL-2 los cuentan (deuda en `docs/deuda-diseno.md`).

## Dudas

**¿Qué pasa con las abiertas respondidas de un examen que se entrega solo al acabarse el tiempo?** Respuesta (dueño, 07-12-2026): «Corregirlas al abrir (recomendado)». Al volver a abrir la app, la entrega por tiempo corrige con la IA las abiertas respondidas igual que una entrega normal; mientras tanto, el examen sale como «corrigiendo», y así cuentan para el acierto.
- **Hallazgo.** La entrega por tiempo (`entregarSiSeAcabo`, `src/aplicacion/tare/examen-final.ts`) corre al principio
  de casos síncronos (consultar la oferta, el examen o el resultado), que no pueden esperar a la IA. Este carril la deja
  con `new Map()`: las abiertas respondidas quedan `dudosa` y no cuentan para el aprobado (TARE-2.10 no dice nada de
  cómo se corrigen).
- **Propuesta (recomendada).** Que, al reabrir, la pantalla llame a un caso asíncrono (por ejemplo
  `corregirExamenPendiente`) que corrija con la IA las abiertas respondidas que quedaron sin corregir en el último
  entregado, y vuelva a calcular su resultado y TARE-5. Es un cambio pequeño: `corregirAbiertas` ya existe y la entrega
  por tiempo solo pasaría a marcar el examen como pendiente de corregir. Necesita un escenario nuevo en `features/`.
- **Alternativa.** Dejarlas `dudosa` para siempre: el examen entregado por tiempo cuenta solo con las cerradas, y si
  todo eran abiertas, se suspende sin preguntas que cuenten.
