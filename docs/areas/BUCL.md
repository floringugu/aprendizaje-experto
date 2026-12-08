# BUCL: el bucle semanal

Archivo del área: qué se decidió al implementarla y cómo fue. Se hizo en cuatro tickets: `bucl` (la lógica de los pasos 1, 3, 4 y 5 y el estado del bucle), `cali-reglas` (los cálculos de calibración, en `src/dominio/cali/`), `bucl-pantallas` (una ficha por paso) y `bucl-cierre` (el paso 2 y el cierre). Este fichero junta el «## Diseño» de los tres tickets de BUCL.

## Mecanismo

### Cómo funciona por dentro

**Un solo bucle con estado propio, y la pantalla lo recorre con cuatro casos.** El bucle es una parte del estado (`estado.bucle`, `src/aplicacion/bucl/estado-bucle.ts`) que sabe cuándo empezó el último, hasta qué intento llegaba su semana, en qué paso va, qué intención dejó y qué tarjetas enseñó. La lógica pura (cuándo toca, el acierto de la semana, el orden de los pasos) está en `src/dominio/bucl/`, sin estado ni parámetros; el orden de las operaciones lo lleva `casos-de-bucle.ts`.

```ts
interface CasosDeBucle {
  abrirSesion(p): Resultado<AperturaSesion>;  // { bucles, proximoBucle, bucleEnCurso }: si toca, empieza el bucle
  ejecutarBucle(p): Resultado<ResultadoBucle>; // empieza uno si no hay ninguno en curso; si lo hay, lo vuelve a presentar. Trae pasoActual
  avanzarPaso(p): Resultado<ClavePaso>;        // la persona acaba el paso en curso; el siguiente queda guardado
  terminarBucle(p): Resultado<null>;           // exige una intención (nueva o confirmar la anterior)
  abrirTarjeta(p): …;                          // enunciado, respuesta y confianza de una tarjeta de la calibración
}
```

- **Cuándo toca.** La cuenta parte del inicio del último bucle o, si no hay ninguno, del fin del diagnóstico (el primer cambio de fase que sale de `diagnostico`); sin ninguno de los dos, nunca toca. Toca con `ahora ≥ base + periodicidad_bucle_dias`. Al empezar, la base pasa a ser `ahora`: así no se acumulan atrasos (BUCL-1.2) y `proximoBucle = ahora + periodicidad`. Un bucle sin terminar que ya toca de nuevo se sustituye por uno nuevo, desde el paso 1.
- **«La semana» son los intentos desde el bucle anterior**, no los últimos 7 días: se guarda el número de intentos registrados al empezar cada bucle (`respuestas.intentos` solo crece, así que ese número es un corte exacto y no depende del reloj). En el primero cuenta desde el último intento del diagnóstico. Los intentos de la semana de un bucle en curso quedan fijados al empezar: si lo retoma otro día, el paso 1 enseña lo mismo.
- **Paso 1.** Los intentos de contexto `intentoDelItem`: no la exploración, las prepreguntas ni los reintentos (BUCL-2.4, 2.7). Es la fracción de intentos acertados por objetivo (18 de 20 = 0,9). No pregunta nada a la persona.
- **Paso 2** (`src/aplicacion/bucl/calibracion.ts`, de `bucl-cierre`). Lee el estado, traduce y no guarda nada propio; las reglas son de `src/dominio/cali/`.
  - `calibracionDelBucle`: confianza media, acierto y diferencia (CALI-2) de los intentos de la semana del bucle (`desde`..`hasta`, por índice: es exacta, como el corte de `bucl`); las tarjetas del objetivo que fijó el bucle o, si no, las siluetas de todos los intentos (CALI-4, CALI-6.1). `hayRespuestas` es `diferencia !== undefined`, el mismo filtro que la calibración.
  - `objetivoDeLasTarjetas`: al empezar un bucle, el primer objetivo del contenido con tarjetas que aún no se han enseñado. Sale de las pruebas de retención de todo el historial, no solo de la semana: así el segundo objetivo de CALI-5.9 sale en el bucle siguiente.
  - `abrirTarjeta`: busca el ítem entre las tarjetas de la última pantalla y devuelve enunciado, respuesta y confianza; no cambia el estado (CALI-5.6).
  - Los intentos de calibración: `exploracion` y `prepregunta` por su contexto, `reintento`, y los demás (diagnóstico, práctica, repaso, intercalado, retención, transferencia) como `intento`; los de los experimentos no se pasan. `sinAyuda` es siempre `true`: ningún intento se responde viendo la respuesta (plan §0, «Acierto sin ayuda»).
  - Lo único que se guarda nuevo está en el bucle: `BucleGuardado` gana `tarjetas?` (el objetivo cuyas tarjetas enseñó ese bucle) y `tarjetasEnsenadas` (acumulado), en `progreso.json`. Un `progreso.json` anterior, sin ellos, se carga con la lista vacía (`src/aplicacion/comun/persistencia.ts`).
- **Paso 3.** Al empezar, una vez por objetivo con ejemplos, `ajustarPasosRetirados` con todas las respuestas de la semana a sus ítems (origen `exploracion` o `prepregunta` por el contexto, `problema` si el ítem es un problema; las de un hecho no entran) y `estado.ayuda.fijar` con los que cambian. Los `ajustes` (antes y después) se guardan con el bucle: retomarlo no los repite.
- **Paso 4.** Cada vez que se presenta el bucle, las tarjetas de FSRS de los repasos programados se recalculan con `retencion_objetivo_fsrs` (solo si `planificador_algoritmo.principal` es `fsrs`). `cantidad` es lo que devuelve `consultarRepasos` con fecha hasta `ahora + periodicidad_bucle_dias`, incluido.
- **Seguir donde iba.** `estado.bucle` guarda el paso en curso en `progreso.json`. `abrirSesion` dice con `bucleEnCurso` si hay un bucle sin terminar (nuevo o de una sesión anterior); `bucles` cuenta solo los que empieza esa llamada, y nunca más de uno.
- **Terminar.** Rechaza sin bucle en curso, sin intención, con un texto en blanco y con `confirmar_anterior` sin intención anterior. La forma «si X, entonces Y» se pide en pantalla pero no se comprueba en el texto. La intención no toca otra parte del estado (BUCL-3.4).

### Las pantallas

**Una sola ruta, `/bucle?dominio=<d>`, que enseña siempre el paso que guarda el servidor, y un `POST` por cada cosa que cambia el estado.** El paso en curso es de `estado.bucle` (`ResultadoBucle.pasoActual`), no de la página: así «vuelve a la ficha en que iba» no depende del navegador ni de JavaScript.

```
GET  /bucle?dominio=<d>[&entrada=1][&ver=<paso>][&aviso=intencion|hecha]   la ficha del paso en curso
POST /bucle/avanzar    { dominio }            avanzarPaso; 303 a /bucle?dominio=<d>
POST /bucle/terminar   { dominio, intencion=mantener|otra, si, entonces }   terminarBucle; 303 a la ficha «Revisión hecha»
```

- **Una función por ficha, un fichero por ficha** (`src/interfaz/pantallas/bucl/<paso>.ts`: `resultados`, `calibracion`, `ajuste`, `repasos`, `plan`, más `entrada` y `hecha`), cada una con `cuerpoDe…(modelo): string` y su test. `bucl-bucle.ts` solo elige la ficha y pone el marco común (cabecera con «×», progreso de cinco segmentos, pie con «Anterior» y «Siguiente»). `render/fichas.ts` y `cliente/fichas.ts` no cambian.
- **El modelo es `modeloDelBucle(ResultadoBucle)`** (`src/aplicacion/pant/pantalla-bucle.ts`, puro): redondea los porcentajes del paso 1, separa en el paso 3 los objetivos de «Menos ayuda» de los de «Más ayuda», y decide si es el primer bucle y qué objetivos siguen igual.
- **El bucle sale antes de la práctica** desde `POST /practica/empezar`: llama a `abrirSesion` y, con `bucleEnCurso`, redirige a `/bucle?dominio=<d>&entrada=1` en lugar de iniciar la sesión. El diagnóstico no pasa por aquí (BUCL-1.3). `GET /bucle` no empieza ningún bucle que no toque.
- **«Entrada»** es la ficha «Toca la revisión de la semana» (`entrada=1` con el bucle en el paso 1); con un paso posterior, un aviso «Sigues donde lo dejaste: paso N de 5». «Anterior» es solo mirar (`ver=<paso>`, nunca uno posterior al guardado).
- **Terminar.** El paso 5 lleva un formulario sin JavaScript: «Mantenerla» o «Escribir otra», y el «si…» y el «…entonces». El servidor arma `Si <si>, entonces <entonces>.` y llama a `terminarBucle`; si lo rechaza, vuelve al paso con `aviso=intencion`. Con JavaScript (`cliente/bucle.ts`), «Terminar la revisión» queda con `aria-disabled` hasta que la intención está lista; sin él, el servidor lo exige (BUCL-3.1).
- **«Revisión hecha»** (`aviso=hecha`) lee la fecha de `abrirSesion().proximoBucle` y la intención de la memoria del módulo, por dispositivo y dominio: tras terminar, `ejecutarBucle` empezaría otro bucle. Un reinicio del servidor la pierde, y la ficha sale sin esa línea.
- **Paso 3** (decisiones del dueño, 06-12-2026): una frase llana por objetivo con su chip; la explicación a la vista mientras no se ha terminado ningún bucle, después plegada en «Cómo se decide»; los que siguen igual, en una línea; y, si no cambia ninguno, «Esta semana tu ayuda no cambia en ningún objetivo.».
- **Paso 2** enseña lo que dé `ejecutarBucle`: las tres cifras si las hay, las siluetas o la lista de tarjetas con su etiqueta; con `hayRespuestas` y nada de eso, «Aún no hay datos suficientes para enseñar tu calibración.».

### Revisión de las pantallas contra la maqueta

La maqueta aprobada por el dueño el 06-12-2026 está en `docs/areas/BUCL/maquetas/`; las capturas de cada ficha (móvil y escritorio, claro y oscuro) están en `docs/areas/BUCL/capturas/`. `bucl-cierre` no cambia `src/interfaz/` (`git diff origin/main --stat -- src/interfaz` vacío): las pantallas son las de `bucl-pantallas`. Se contrastaron las capturas de las fichas del paso 2, la única que ahora recibe datos reales, con la maqueta. Las diferencias conocidas son las de las partidas D-BUCL-4 a D-BUCL-7 (el recuento «18 de 20», abrir una tarjeta, «siguen igual» y «primer bucle»), que piden cambiar `ResultadoBucle` y quedan anotadas.

## El cambio de rango del paso 1 (`bucl-rangos`, 07-12-2026)

- **`anterior`**: `BucleGuardado` guarda el inicio del bucle previo (`empezar` lo rellena; el primer bucle no lo lleva) y `progreso.json` lo escribe y lo lee; un fichero sin él carga igual. Es la fecha con la que se compara.
- **`hasta?: Date`** (tope incluido: la misma fecha cuenta) llega hasta el rango de MAST (`ultimoIntentoDeCadaItem`, `dominadoDesde`, `intentosQueCuentanDesde`, `itemsEIntentosDelObjetivo` y `rangoDelObjetivo`), así que «el rango de entonces» se calcula con la configuración de hoy y los intentos y exámenes hasta `anterior`. «Entonces» usa el historial `cambiosDominado` por fecha, no un corte por índice de intentos, porque `cambiarDominado` lo llaman también el diagnóstico y `entregar-examen.ts`.
- **Reparto**: `src/dominio/bucl/cambio-de-rango.ts` es la regla pura («sube a», «baja a», «vuelve a», «empieza en»); `src/aplicacion/bucl/cambios-de-rango.ts` la aplica a cada objetivo; `ejecutarBucle` lo pone en `cambiosDeRangoPorObjetivo`.
- **BUCL-4 con nombres (`bucl-nombres-rangos`, 08-12-2026).** El texto del cambio sale con el nombre del objetivo, no con su id: `cambiosDeRango(entorno, situacion, { dominio, entonces })` pide a `crearCasosDeNombresEIconos(...).nombresDeLosObjetivos({ dominio })` de MATE (la respuesta única, con la propuesta sin aprobar si la hay y, sin nombre, el de respaldo) y devuelve un `Resultado`: si la mesa no se puede leer, `ejecutarBucle` rechaza en vez de decir ids. La clave de `cambiosDeRangoPorObjetivo` sigue siendo el id. BUCL-4.1 a 4.6 salen de `config/en-rojo/` y pasan; la ficha que los enseña es de `pant-rangos`. El área ya estaba cerrada (`config/cerradas/BUCL`).

## Interfaces descartadas y por qué

- **Un solo bucle con estado y cuatro casos (elegida) frente a un caso de uso por paso.** Descartada: `verResultados`, `verCalibracion`, `ajustarAyuda`, `verRepasos` y `revisarPlan`, sin estado compartido. Motivo: (1) el orden de los pasos, que es la regla BUCL-2.1, pasaría a la pantalla, que puede saltarse uno; (2) «seguir donde iba» no tendría dueño, y repetir los pasos 3 y 4 al retomar duplicaría el ajuste; (3) `ResultadoBucle` y los escenarios piden los cinco pasos de una vez.
- **«La semana» como el corte por número de intentos (elegida) frente a los últimos N días.** Descartada la segunda: perdería los intentos de quien falta tres semanas y dependería de que el reloj de cada intento y el del bucle coincidan.
- **Una ruta que enseña el paso guardado (elegida) frente a todo el bucle en una página con las cinco fichas en el cliente y un solo `POST`.** Descartada la segunda: «vuelve a la ficha en que iba» no tendría dónde guardarse sin JavaScript, el servidor no distinguiría «dejó a medias» de «no empezó», y `fichas()` solo lleva texto.
- **Las tarjetas guardadas en el bucle (elegida) frente a calcularlas al presentar y guardar solo «enseñadas» en una lista aparte.** Descartada la segunda: la pantalla de un bucle retomado cambiaría de objetivo si entretanto cambia la lista, y «un objetivo por bucle» dejaría de ser una propiedad del bucle. Con `tarjetas` en el bucle, retomarlo enseña lo mismo.

## Deuda pagada

- **Pagada:** D-BUCL-3 (`bucl-cierre`, commit `7150fc2`): `hayRespuestas` ya no mira todos los intentos con confianza, sino lo mismo que la calibración (`diferencia !== undefined`).
- **Se dejan anotadas, con su porqué, en `docs/deuda-diseno.md`:**
  - D-BUCL-1 (el filtro de origen está en `src/dominio/ayud/ajuste.ts`, fuera del `toca`; lo ve `ayud-cierre`) y D-BUCL-2 (`consultarRepasos` está en `src/aplicacion/plan/repasos.ts`, fuera del `toca`).
  - D-BUCL-4, 6 y 7: piden cambiar `ResultadoBucle` y la interfaz `src/interfaz/pantallas/bucl/`, fuera del `toca`; un dato sin pantalla que lo use sería código muerto. D-BUCL-5: `abrirTarjeta` ya está conectado, falta un ticket de interfaz que lo llame (su propuesta cambió). D-BUCL-8: el arnés visual está en `/tmp`, fuera del repositorio.
  - Anotadas al cerrar (`revisor-codigo` y `revisor-evidencia`): D-BUCL-9 a D-BUCL-14 (qué intentos cuentan en el bucle, dos lecturas del algoritmo del planificador, repeticiones en `calibracion.ts`, tarjetas que se recalculan al abrirlas, `ejecucion.ts` con varias responsabilidades y detalles de nombres) y D-BUCL-15 y D-BUCL-16 (textos y parámetros que no siguen el informe). Cambiar el código ahora habría invalidado la mutación; las de interfaz y configuración caen fuera del `toca` y de la fase.
- D-PLAN-9 dice que `recalcular` no lo llama nada: ya no es cierto desde `bucl`. No es de BUCL: no se toca.

## Mutación

MUTACION_PENDIENTE

## Bloqueos de los hooks

Salida de `make bloqueos A=BUCL` al cerrar el área (06-12-2026; se ejecutó desde la carpeta principal, que es donde están los registros):

```
BUCL: 29 anotaciones en 8 conversaciones, desde 2026-12-06T11:59:01.844Z.
  - Carriles: bucl, bucl-cierre, bucl-pantallas.
  - Push: 5 en verde y 1 bloqueos (unidad 1); la comprobación tarda 59 s de mediana.
  - Implementador: 3 bloqueos (tipos 1, capas 1, lint 1).
  - Paradas del hook Stop: 0 con [DECISIÓN PENDIENTE], 3 con [RELEVO], 11 esperando a subagentes, 6 sin cambios y 0 con cambios sin commitear.
```

Lo que dicen: el push pasó a la primera 5 veces de 6 y el bloqueo fue de lo que el hook debe parar (un test unitario); el `implementador` tuvo 3 bloqueos de `make check-implementador`. Desde un carril, `make bloqueos` no ve los registros (lee `.claude/` de su propio checkout) y dice que no hay anotaciones. Ningún dato pide añadir o quitar un mecanismo del arnés por esta área.
