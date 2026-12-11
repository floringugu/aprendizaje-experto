# TARE: tareas, examen final y nivel experto

Archivo del área: qué se decidió al implementarla y cómo fue. Se crea en la primera conversación del área copiando esta plantilla a `docs/areas/<ÁREA>.md`, y se completa al cerrarla (docs/plan.md §16, etapa 4).

El relevo de una conversación del área no va en este fichero: va en `reports/relevo.md` de su checkout, fuera de git (docs/plan.md §5, «Relevo»).

El fichero se crea en el ticket `tare-datos-pantallas`, que es el primero que lo necesita; `tare-cierre` y `tare-examen-cierre` lo completan al cerrar el área. Lo completó `tare-examen-cierre` (11-12-2026): las subsecciones de «Mecanismo» y de «Interfaces descartadas y por qué» salen de los tickets de práctica, examen, corrección del examen, corrección de tareas y pantallas.

## Mecanismo

Dominio puro: sin paso de mecanismo. Las pantallas del examen final y del nivel experto las hace `tare-examen-pantallas`, con la maqueta de `docs/areas/TARE/maquetas/`, y las de las tareas de práctica, `tare-practica-pantallas`, con la de `docs/areas/TARE/maquetas/practica/`.

El código del área vive en `src/dominio/tare/` (reglas puras), `src/aplicacion/tare/` (casos de uso y partes de estado), `src/infraestructura/tare/` (adaptador de la IA del examen), `src/interfaz/pantallas/tare*` y `src/aplicacion/pant/pantalla-examen*.ts` (pantallas y su modelo).

### Los datos de la maqueta en las consultas (ticket `tare-datos-pantallas`, 07-12-2026)

La maqueta aprobada enseña cosas que las consultas de TARE no daban. Se añadieron como campos de los tipos que ya devolvían, sin método nuevo de `Aplicacion`:

- `CorreccionDelExamen` (extiende `CorreccionDePregunta`): `enunciado` y `respuesta?`; y, en cada criterio de `CorreccionDePregunta`, `nivelQueBasta?`. El tipo aparte deja a la práctica (`CorreccionDeAbierta`, RECU) y a `tests/aceptacion/` sin tocar; `tare-examen-pantallas` usa `CorreccionDelExamen`. El nivel que basta se guarda en `CriterioCorregido` (lo pone `juntarPasadas` y lo persiste `persistencia-examen.ts`), porque el examen no se conserva tras la entrega.
- `NivelExperto`: `examenesAprobados` (fecha, acierto y porcentaje) y `regla` (exámenes requeridos, acierto para aprobar y separación mínima en meses, de `config/parametros/`).
- `ResultadoDelExamen`: `aciertoParaAprobar` y, en cada pregunta, `respondida` (una «Sin responder» es `fallada` con `respondida: false`).
- `ExamenPresentado`: `respuesta?` en cada pregunta.
- `Falta`: `abiertas`, `minimo` y `maximo` en `abiertas_fuera_de_proporcion`, y `examenDel` en `repite_enunciado_de_examen_anterior`.

### Pedir y listar las tareas de práctica (ticket `tare-practica`)

- **Datos que entran:** el contenido aprobado (las tareas en su orden, sin el borrador) y los ids ya practicados. Solo se piden en `avanzado_experto`.
- **Módulos:** `src/dominio/tare/orden-de-practica.ts` (`siguienteTareaPorPracticar`: la primera tarea cuyo id no está practicado, o `undefined`); `src/aplicacion/tare/practica.ts` (`pedirTarea` y `consultarTareas`); `src/aplicacion/tare/estado-tareas.ts` (parte de estado `tareas`, con su línea en `src/aplicacion/comun/estado-partes.ts`); `src/aplicacion/comun/persistencia-tareas.ts` (lectura y escritura en `progreso.json`).
- **Qué se guarda:** los ids practicados, en el orden en que se practicaron (`"tareas"` en cada dominio de `progreso.json`). `marcar(id)` es idempotente y cuenta como cambio de PANT-2. Una lista vacía no se escribe y un fichero anterior carga sin ninguna practicada. Un id que ya no está en el contenido se conserva en el fichero y no cuenta al listar.
- **Casos:** `pedirTarea` rechaza fuera de la fase avanzada (`fase_no_avanzada`) y sin tareas por practicar (`sin_tareas_por_practicar`); si no, presenta enunciado, rúbrica y `fuente` (texto profesional), con `pideAutoevaluacion: false`, y la marca. No toca la sesión (`src/aplicacion/comun/sesiones.ts`).

### El examen final: pedirlo a la IA, presentarlo y entregarlo (ticket `tare-examen`)

- **Datos que entran:** el JSON del examen que escribe la IA (`IaDeExamenes`, sin validar), los objetivos del dominio y los enunciados ya vistos (los del contenido y los de exámenes anteriores). El examen se ofrece solo con todos los objetivos dominados.
- **Módulos:** `src/dominio/tare/examen-final.ts` (`comprobarExamen(json, { objetivos, enunciadosDelContenido, enunciadosDeExamenes })` devuelve el `ExamenComprobado` o la lista de faltas, con un `CodigoDeFalta` por motivo, y `formato_no_valido` para lo que no se puede leer; también `corregirEntrega`, `resultadoDelExamen`); `src/dominio/tare/lectura-del-examen.ts` (`leerExamen`, la lectura del formato, que se vuelve a usar al cargar `progreso.json`); `src/aplicacion/tare/escribir-examen.ts` (`empezarExamenFinal`); `src/aplicacion/tare/examen-final.ts` (consultas y respuestas); `src/infraestructura/tare/` (adaptador de la IA, como `src/infraestructura/mate/claude-code-en-pc.ts`).
- **Qué se guarda:** la parte de estado `examen` (`src/aplicacion/tare/estado-examen.ts`, persistida por `src/aplicacion/comun/persistencia-examen.ts`): el examen en curso (examen, `empezadoEn`, respuestas) y los entregados (fecha y, por pregunta, objetivo, tipo, enunciado, respuesta y resultado). El `ExamenComprobado` conserva los nombres del formato de la IA, así que se guarda tal cual.
- **Tiempo:** los casos miran el reloj al entrar: si el examen en curso ya venció, lo entregan antes de responder. Así el tiempo corre con la aplicación cerrada, sin temporizador (TARE-2.10). Lo no respondido cuenta como fallado.
- **Interfaz elegida:** una sola función del dominio que lee y comprueba el JSON entero. Las preguntas no pasan por el borrador (TARE-2.6).

### Corregir el examen, el nivel experto y el suspenso (ticket `tare-examen-correccion`)

- **Datos que entran:** las respuestas del examen entregado, la rúbrica de cada abierta, `correcciones_por_pregunta_abierta` pasadas de la IA por pregunta, y los parámetros `diferencia_maxima_nota_dudosa`, `acierto_examen_final`, `examenes_finales_requeridos` y `separacion_minima_examenes_finales_meses`.
- **Módulos:** `src/dominio/tare/correccion-abierta.ts` (`leerPasada(json, rubrica)`, que lee una pasada con el formato de R2 o da `undefined`, y `juntarPasadas(rubrica, pasadas, diferenciaMaxima)`, que esconde la mediana, la nota dudosa por criterio, la justificación de la primera pasada con la mediana, los dos descriptores y el resultado; con un número par de notas, la menor de las dos del medio); `src/aplicacion/tare/corregir-examen.ts` (pide las pasadas a la IA y pasa a `corregirEntrega` el mapa id a `AbiertaCorregida`; una abierta sin corregir queda `dudosa`); `src/dominio/tare/nivel-experto.ts` (`nivelSegunExamenes`: encadena los aprobados del más antiguo al más reciente, tomando cada vez el primero que llega a la separación, en meses de calendario UTC con recorte al último día del mes); `src/dominio/tare/examen-final.ts` (`intentosCuentanDesde(entregados, aciertoMinimo)`: por objetivo, la entrega del último examen suspendido que lo falló); `src/aplicacion/mast/criterio-dominio.ts` (`ultimoIntentoDeCadaItem(contexto, desde)`: solo cuentan los intentos posteriores a ese instante; el dominio de MAST no cambia); `src/aplicacion/inst/csv.ts` (`examenes_finales.csv`).
- **Qué se guarda:** las notas por criterio (`criterios`) con cada pregunta entregada, junto con el nivel que basta, así que la corrección de TARE-4.5 y `examenes_finales.csv` se leen del examen entregado sin volver a la IA. Al suspender, la entrega quita el dominio de cada objetivo fallado con `cambiarDominado`; la fase no cambia.
- **Entrega por tiempo (respuesta del dueño, 07-12-2026):** `entregarSiSeAcabo` sigue síncrona. Si alguna abierta tiene respuesta, el examen pasa a un tercer hueco, `porCorregir` (`ExamenPorCorregir` en `estado-examen.ts`, guardado en `progreso.json`). El caso asíncrono `corregirExamenFinalPendiente` lo corrige con `corregirAbiertas` y solo entonces pasa a los entregados y aplica TARE-5. Mientras, las consultas dicen `corrigiendo`, sin aprobado ni objetivos fallados, y el nivel experto, TARE-5 y el CSV no ven nada provisional. No se puede empezar otro examen mientras hay uno por corregir.

### Corregir el trabajo de las tareas (ticket `tare-correccion-tareas`)

- **Datos que entran:** dominio, tarea y trabajo de la persona. La tarea aporta enunciado, rúbrica, `referencia?` y `ejemplos?` (`TareaContenido` los admite, con el formato de T6; sin ellos, la petición lleva `''` y ninguno).
- **Módulos:** `src/aplicacion/tare/corregir-tarea.ts` implementa `entregarTrabajoDeTarea` y `consultarCorreccionDeTarea` (declarados en `src/aplicacion/tare/tareas.ts`). Reutiliza `corregirPregunta` de `corregir-examen.ts` y `juntarPasadas` del dominio. Cada `CriterioCorregido` pasa a `CriterioDeTareaCorregido`: si es dudoso, `nivel`, `descriptorNivel` y `justificacion` van a `undefined` (TARE-1.8); siempre lleva el aviso `la_nota_de_la_ia_puede_tener_errores` (TARE-1.9); no hay resultado ni nota de conjunto (TARE-1.10).
- **Reglas de entrega:** rechaza si la tarea no existe en el contenido aprobado, si aún no se practicó o si el trabajo está en blanco. Nunca rechaza por culpa de la IA: sin IA o sin pasada legible, la corrección queda sin criterios.
- **Qué se guarda:** la última corrección, en `TareasDelDominio` (`src/aplicacion/tare/estado-tareas.ts`), solo en memoria: no va a `progreso.json` ni a `respuestas.csv`, ni cuenta como cambio de PANT-2, porque la tarea no cuenta para el dominio, la ayuda ni la fase. Entregar otra vez sustituye la anterior.

### Las pantallas del examen final y del nivel experto (ticket `tare-examen-pantallas`)

- **Datos que entran:** las consultas de `src/aplicacion/tare/` (`consultarExamenFinal`, `consultarOfertaExamenFinal`, `consultarResultadoExamenFinal`, `consultarCorreccionDePregunta`, el nivel experto). La maqueta aprobada el 07-12-2026 (`docs/areas/TARE/maquetas/`) fija las vistas.
- **Módulos:** una ruta por vista, cada una en su fichero de `src/interfaz/pantallas/`, con el cuerpo en `src/interfaz/pantallas/tare/`. `tare-examen.ts` (`GET /examen`: examen en curso con `?n=<k>`, «corrigiendo» o «Empezar»; `POST /examen/empezar`, `/examen/responder` y `/examen/entregar`); `tare-examen-resultado.ts` (`/examen/resultado`); `tare-examen-correccion.ts` (`/examen/correccion`, una ficha por criterio con las `fichas__*` de AYUD tal cual); `tare-nivel-experto.ts` (`/nivel-experto`, enlazado desde el resultado). El modelo, con las cuentas hechas y sin HTML, es `src/aplicacion/pant/pantalla-examen.ts`. Hoy (`pant-hoy.ts`, `pantalla-hoy.ts`, `pantallas.ts`) gana el botón «Examen final» o el texto de que aparece al dominar todos los objetivos.
- **Qué queda guardado:** el estado es del servidor (el dominio guarda cada respuesta). En memoria por dispositivo y dominio solo quedan las faltas de un examen rechazado. El reloj lo cuenta el navegador (`data-termina` en `<time>`, `src/interfaz/cliente/principal.ts`) y el servidor pinta el valor del momento de la página.
- **Decisiones del dueño (07-12-2026):** el reloj ya corre al pedir el examen, y la pantalla «Empezar el examen» lo dice; TARE-3.7 va como una línea bajo el aviso de que el nivel experto no es un título; la pantalla toma `new Date()` para el tiempo inicial; los datos que la maqueta enseña y la aplicación no daba van en `tare-datos-pantallas` (ver más arriba); el enlace «Nivel experto» va en el resultado de cada examen. Mientras `entregarExamenFinal` espera a la IA, la página no tiene campos y, si cambian las respuestas, la entrega no se aplica.

### Las pantallas de las tareas de práctica (ticket `tare-practica-pantallas`)

- **Datos que entran:** `pedirTarea`, `consultarTareas`, `entregarTrabajoDeTarea` y `consultarCorreccionDeTarea`. Maqueta aprobada el 08-12-2026 (PR #305) en `docs/areas/TARE/maquetas/practica/`. Sin Diseño propio en el ticket: se resume lo que decidió el dueño.
- **Módulos:** `src/interfaz/pantallas/tare-tarea.ts`, `tare-tarea-correccion.ts`, `tare-tarea-corrigiendo.ts`, `tare-tarea-sin-tareas.ts` y `tare-tareas.ts`, cada pantalla en su fichero, con las fichas de AYUD sin cambiarlas, y el botón «Tarea de práctica» en Hoy, en la fase avanzada, como el de «Examen final».
- **Decisiones del dueño (08-12-2026):** la tarea se pide desde Hoy; en «Tareas practicadas», una tarea practicada sin entregar se abre otra vez para entregar su trabajo (`entregarTrabajoDeTarea` ya acepta cualquier practicada); si la IA no pudo corregir, aviso «La IA no pudo corregir tu trabajo ahora.» con el trabajo conservado y «Entregar otra vez». El 11-12-2026 el dueño dejó ese mismo texto para todos los casos, también el límite de uso, porque `corregirPregunta` se traga el rechazo `LimiteDeUsoDeLaIa` y las pantallas solo ven una corrección sin criterios.
- **Qué queda guardado:** nada nuevo. Las correcciones siguen solo en memoria, y perderlas al reiniciar se apuntó como deuda en `docs/deuda-diseno.md`.

## Interfaces descartadas y por qué

- **Elegida:** campos opcionales o nuevos en los tipos que ya devuelven las consultas.
- **Descartada:** un método nuevo de `Aplicacion` que junte los datos de las pantallas. Motivo: cada dato tiene ya su consulta, y el método habría obligado a tocar `src/aplicacion/comun/aplicacion.ts`, de otro carril, y a que las pantallas juntaran dos llamadas por página.

### Pedir y listar las tareas (`tare-practica`)

- **Elegida:** un conjunto de ids practicados, y la siguiente tarea se calcula en cada petición (`siguienteTareaPorPracticar`). Oculta el orden: quien llama no sabe si hay cursor, y las evaluaciones solo leen `practicadas`.
- **Descartada:** un cursor (el índice de la siguiente tarea), con `pedirTarea` avanzándolo. Motivo: el contenido cambia, y una tarea aprobada con `antes_de` (MATE-4.11) entra en medio del orden: el índice haría pasar por practicada una tarea nueva o repetir una ya hecha. Además, quien necesita saber si una tarea concreta se practicó tendría que repetir la cuenta del orden.

### Escribir y presentar el examen (`tare-examen`)

- **Elegida:** una función del dominio, `comprobarExamen`, que lee y comprueba el JSON entero, con un código de falta por motivo; y el tiempo comprobado al entrar en cada caso.
- **Descartada:** validar con un esquema JSON en el adaptador y que el puerto devuelva un `ExamenDeLaIa` ya tipado, con un comprobador por regla en la aplicación, y entregar con un puerto `Temporizador` al vencer. Motivo: el esquema no sabe los objetivos ni los enunciados vistos, así que las faltas quedarían repartidas entre dos capas; la IA de prueba no pasa por el adaptador, así que el formato quedaría sin comprobar en los escenarios; y un temporizador no sobrevive a un reinicio, y habría que reprogramarlo al cargar, con un segundo camino de entrega.

### Corregir el examen (`tare-examen-correccion`)

- **Elegida:** `leerPasada` y `juntarPasadas` en el dominio, que esconden la mediana, la nota dudosa y el resultado; las reutilizan RECU-7 y las tareas.
- **Descartada:** exportar primitivas sueltas (`mediana(notas)`, `esDudosa(notas, max)`) para que cada llamador las combine: la regla «dudosa si algún criterio lo es; acertada si todos llegan» se repetiría en el examen, en RECU-7 y en las tareas. También un corrector con el puerto de la IA dentro del dominio, que sería asíncrono e impuro cuando el ticket pide el cálculo sin la IA.
- **TARE-5, descartada:** borrar o marcar los intentos anteriores al examen. Motivo: `respuestas.csv` los tiene que seguir exportando y el progreso de MAST, AYUD-2 y BUCL-2 los cuentan (deuda en `docs/deuda-diseno.md`). Se eligió pasar al criterio de dominio el instante desde el que cuentan los intentos.
- **Entrega por tiempo, descartada** (respuesta del dueño, 07-12-2026): dejar las abiertas `dudosa` para siempre, de modo que un examen entregado por tiempo contara solo con las cerradas.

### Corregir las tareas (`tare-correccion-tareas`)

- **Elegida:** corregir en el momento de entregar y guardar el resultado; la consulta es síncrona, barata y repetible.
- **Descartada:** guardar solo el trabajo y corregir con la IA al consultar. Motivo: la consulta pasaría a ser asíncrona y dependiente de la IA, cada consulta repetiría tres pasadas (o habría que cachear y esperar a la primera), `consultarCorreccionDeTarea` está declarada síncrona, y la persona vería un fallo de la IA al mirar y no al entregar.

### Pantallas del examen (`tare-examen-pantallas`)

- **Elegida:** una ruta por vista, con el estado en el servidor.
- **Descartada:** el examen entero en una sola página con el estado en el navegador (un formulario largo, o una aplicación de cliente que guarda las respuestas en local y las manda al entregar). Motivo: el dominio guarda cada respuesta (`responderPreguntaDelExamen`) y el tiempo corre con la aplicación cerrada (TARE-2.10), así que salir o recargar perdería respuestas; y en PANT el servidor pinta y el cliente solo añade lo mínimo.

### Pantallas de la práctica (`tare-practica-pantallas`)

El ticket no escribió un Diseño con alternativas. Lo descartado por el dueño (08-12-2026 y 11-12-2026): un texto propio para el límite de uso de la IA (exigía un ticket de aplicación que propagara el rechazo hasta `consultarCorreccionDeTarea`, y otro texto igual en el examen); y que las correcciones sobrevivan al reinicio (se queda en memoria y se apunta como deuda).

## Deuda pagada

Cierre del área (`tare-examen-cierre`, 11-12-2026), sin cambiar el comportamiento: `make check` verde antes y después de cada lote. El dueño decidió pagar las partidas pequeñas y locales y dejar anotadas, con su porqué, las que cambian el guardado o la arquitectura.

- **Pagadas:** D-TARE-3, 4, 6, 7, 9, 10, 15, 17, 19, 20, 22 y 24; D-TARE-5 (lo de TARE) y D-TARE-16 en parte. Con el lote C, sin id propio: las constantes de tiempo (`MS_POR_SEGUNDO`, `SEGUNDOS_POR_MINUTO` en `src/dominio/comun/unidades.ts`), `estaEnBlanco` en `tare-tarea.ts`, las guardas de forma (`src/dominio/comun/guardas.ts`) y el cálculo del porcentaje de acierto (`proporcionDeAcierto` y `porcentajeDeAcierto` en `porcentaje.ts`).
- **Se quedan:** D-TARE-2, 8, 11, 12, 13, 14, 18, 21, 23, 25 a 28. Cada fila de `docs/deuda-diseno.md` lleva «Se queda (tare-examen-cierre, 11-12-2026)» con el porqué: casi todas tocan `tests/aceptacion/`, `features/` o la regla de capas `cliente-aislado`, que impl no puede cambiar, o el guardado (D-TARE-12, D-TARE-27).
- **Corregida la tabla:** D-TARE-3 y D-TARE-4 estaban dos veces; las filas repetidas eran idénticas a D-TARE-11 y D-TARE-12 y se unieron sin perder ninguna.
- **Nuevas de la revisión de cierre:** D-TARE-29 a 34 (`revisor-codigo`, 12 hallazgos), D-TARE-30 y 35 a 41 (`revisor-evidencia`, 8 hallazgos, ninguno grave), D-TARE-42 a 46 (lo que los lotes C y D no pagaron: `terminaEn`, `esPositivo`, guardas de otras áreas, nombres `ExamenDelDominio`/`TareasDelDominio`, `estado-examen.ts`), D-TARE-47 (pantalla frente a maqueta) y D-TARE-48 (mutantes vivos).

## Mutación

`npx stryker run --force --mutate <65 ficheros de TARE y los que tocó el cierre>` (11-12-2026, 22 minutos, sobre el código con el lote C): **95,08 %** (umbral `break` 95 %), 4 266 mutantes, 151 vivos. El registro está en `reports/mutacion-tare.log` del carril (fuera de git). Los menos cubiertos de TARE son `src/interfaz/pantallas/tare/tarea.ts` (80,95 %, 12 vivos), `empezar.ts` (89,29 %, 10), `correccion.ts` (94,51 %, 8) y `src/aplicacion/tare/corregir-tarea.ts` (89,23 %, 7): casi todos cambian texto o atributos de HTML sin que un test los mire. No se mataron en este ticket: quedan en D-TARE-48. La lista `--mutate` de la ejecución no lleva las exclusiones de `stryker.config.json` (`criterio-dominio.ts` sale con 45 %, `csv.ts`, `rangos.ts`); la CI pasa la configuración entera, con su incremental.

## Pantallas frente a la maqueta

Revisadas con `agent-browser` a 412 px, en claro y oscuro, tras el lote C: 28 escenarios (examen: empezar, en curso, corrigiendo, resultado, corrección y nivel experto; práctica: tarea, corrección, lista), 56 capturas. Sin errores en la consola, sin desborde horizontal y con toques de 44 px o más (salvo los radios de la pregunta cerrada, dentro de una fila de 60 px). El desborde de 2 px que a veces mide la ficha de `tarea-correccion` es de la animación de entrada y desaparece a los 1,5 s. Cuatro diferencias menores con la maqueta, sin cambiar pantallas: D-TARE-47. Las capturas elegidas (12 escenarios × claro y oscuro) y sus medidas están en `docs/areas/TARE/capturas-cierre/` (`<escenario>-<claro|oscuro>-412.png`, `medidas.jsonl`).

## Bloqueos de los hooks

`make bloqueos A=TARE` solo funciona desde la carpeta principal, que tiene el registro; desde este carril no se pudo medir. Lo mide el dueño con `cd /home/florin/aprendizaje-experto && make bloqueos A=TARE` (el 07-12-2026 el registro no tenía anotaciones con esta área en curso).
