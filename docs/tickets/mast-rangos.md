---
fase: impl
area: MAST
depende: [mast-pasos-rangos, tare-examen-correccion]
toca: [src/dominio/mast/, src/aplicacion/mast/, src/aplicacion/comun/aplicacion.ts, src/aplicacion/comun/dependencias.ts, src/aplicacion/comun/parametros.ts, tests/unidad/dominio/mast/, tests/unidad/aplicacion/mast/, config/en-rojo/MAST-*, config/cerradas/MAST, docs/areas/MAST.md, docs/deuda-diseno.md, docs/tickets/mast-rangos.md]
estado: hecho
---
# MAST: el rango de cada objetivo, su nivel de Bronce y el rango del dominio

**Qué:** implementa MAST-9 a MAST-12 de `specs-rangos`. Una función de `src/dominio/mast/` da el rango de un objetivo en una fecha a partir de lo que ya se registra, sin guardar nada y sin CSV nuevo: sin intentos (el de exploración y las prepreguntas no cuentan), sin rango; con intentos y sin dominar, Bronce I, II o III según `corte_bronce_ii` y `corte_bronce_iii`; dominado, Plata; Oro tras la primera prueba de retención de `retencion_diferida_semanas` hecha con el objetivo aún dominado, y Diamante tras la última. Si deja de estar dominado vuelve a Bronce, y al dominarlo otra vez cuentan solo las pruebas posteriores (MAST-7.1). Otra da el rango del dominio: su fase, con Avanzado para `avanzado_experto` sin nivel experto y Experto con él (TARE-3), y sin rango en el diagnóstico. La aplicación lo expone para `bucl-rangos` y `pant-rangos`. Los intentos se cuentan como en MAST-1 (reintentos y reservados fuera).

**Hecho cuando:** MAST-9.1 a 9.7, 10.1 a 10.3, 11.1 a 11.3 y 12.1 a 12.3 pasan y sus ficheros salen de `config/en-rojo/`; el cálculo tiene tests unitarios con los bordes de los cortes (49 %, 50 %, 69 %, 70 %, 84 %, 85 %); la sección «## Diseño» de este ticket está escrita; `revisor-codigo` y `revisor-evidencia` han revisado lo de MAST; `make cerrar-area A=MAST` da verde; y `make check` da verde.

**Leer primero:** `features/dominio.feature:495-709`; `docs/tickets/mast-pasos-rangos.md`; `config/parametros/corte_bronce_ii.json` y `corte_bronce_iii.json`; `src/aplicacion/mast/criterio-dominio.ts` y `src/dominio/mast/acierto.ts` (el acierto sin ayuda); `docs/areas/MAST.md`, «Mecanismo»; el plan §6, «Pendientes de un área cerrada».

## Por qué

Decisiones 1 a 6 del dueño del 06-12-2026 (`docs/tickets/specs-rangos.md`). Depende de `tare-examen-correccion` porque el nivel experto (TARE-3.1) se calcula allí y MAST-12.1 lo necesita para dar Experto.

## Diseño

**Interfaz elegida: dos funciones puras en `src/dominio/mast/rangos.ts`, y un módulo fino en `src/aplicacion/mast/rangos.ts` que les da lo ya registrado.**

```ts
// dominio/mast/rangos.ts: sin estado, sin reloj, sin ficheros
rangoDeObjetivo(entrada: {
  dominadoDesde?: Date;                 // undefined si ahora no está dominado
  hayIntentos: boolean;                 // algún ítem no reservado con intento que cuenta (MAST-1)
  aciertoSinAyuda?: number;             // el de MAST-1; undefined mientras falte algún ítem por responder
  cortes: { bronceII: number; bronceIII: number };
  semanasDeRetencion: readonly number[];
  pruebasDeRetencion: readonly Date[];  // fechas de los intentos de contexto «retencion» del objetivo
}): { rango?: NombreDeRango; nivel?: NivelDeBronce }
rangoDeDominio(fase: Fase, nivelExperto: boolean): NombreDeRangoDeDominio | undefined
```

- Un orden de decisión, sin estado: dominado → Plata, Oro o Diamante según la posición (en `fechasDeRetencion` desde `dominadoDesde`, con `pruebaDeRetencionEnCurso`) de las pruebas hechas; no dominado → Bronce I, II o III si `hayIntentos`; si no, sin rango. Las pruebas de antes de `dominadoDesde` quedan fuera sin código aparte: caen antes de la primera fecha programada (MAST-7.1, MAST-11.3).
- «Prueba hecha» es la que cae en la ventana de una semana configurada, como en el paso 2 del bucle (`pruebaDeLaUltimaSemana`, `calibracion.ts`): una hecha tarde, con la siguiente ya llegada, cuenta para la siguiente (MAST-8.6). Cualquier prueba da Oro; la de la semana mayor da Diamante, aunque se saltara la primera; con una sola semana configurada, esa prueba ya da Diamante.
- La aplicación no calcula nada de rangos: lee las semanas y los cortes de la configuración en cada llamada, `dominadoDesde` de `AvanceDelDominio`, los intentos con la misma selección que `reevaluarObjetivo` (que se extrae para compartirla: ítems sin reservados, `ultimoIntentoDeCadaItem` y `cuentanDesde` de TARE-5) y el nivel experto de `evaluarNivelExperto`, sin repetir su cuenta. Nada se guarda: MAST-9.7 se cumple por construcción, porque la función no tiene dónde escribir.
- Los tipos (`NombreDeRango`, `NivelDeBronce`, `NombreDeRangoDeDominio`) pasan al dominio, que es de quien dependen; `dominio.ts` de la aplicación los importa.

**Descartada: guardar el rango y moverlo con cada evento** (una máquina de estados en `AvanceDelDominio`, con `cambiarRango` al registrar un intento, una prueba de retención o un cambio de dominio, y su historial en el CSV de cambios).

- Es lo que pide la intuición («el rango sube y baja»), y haría trivial la consulta y el aviso del paso 1 del bucle, que podría leer el historial.
- Se descarta porque MAST-9.7 pide que el rango no se guarde y que no haya CSV nuevo; porque el rango se movería por el paso del tiempo y no por un evento (la ventana de Oro y la de Diamante se abren con el reloj), y habría que despertar al estado sin que nadie lo toque; y porque dos escritores del mismo hecho (el dominio y el rango) acabarían contradiciéndose tras un cambio de configuración (`retencion_diferida_semanas`, los cortes), cosa que MAST-9.6 y MAST-10.2 piden que cuente enseguida.
- Lo que sí cuesta de la elegida: quien quiera «qué cambió desde el bucle anterior» (`bucl-rangos`) tiene que calcular el rango en dos fechas. Esta interfaz lo permite si la fecha entra como parámetro (hoy es la del reloj, y `Aplicacion` no cambia en este ticket); eso es de `bucl-rangos`.

**Descartada también: que el dominio reciba el estado entero** (`rangoDeObjetivo(avance, respuestas, contenido, parametros)`). Evita el módulo de la aplicación, pero ata el dominio a las clases de estado, hace los bordes (49 %, 50 %, 69 %, 70 %…) imposibles de probar sin montar un estado, y repite la lectura de los intentos de `reevaluarObjetivo`.

## Notas

- **MAST-12.2 queda en `config/en-rojo/`.** Falla porque el paso «la persona está en la fase «diagnostico»» no deshace el «novato» de los Antecedentes (`tests/aceptacion/soporte/rangos-pant.ts:128`), no por la aplicación: con un parche temporal que vacía la cola de preparación pasa sin tocar `src/`. Impl no toca `tests/aceptacion/`, así que lo arregla el ticket nuevo `mast-paso-diagnostico` (aceptación), que depende de este y borra el fichero. Los otros 15 escenarios de MAST-9 a 12 pasan y sus ficheros están borrados.
- El rango se calcula con la fecha del reloj, sin parámetro de fecha (`Aplicacion` no cambia): `bucl-rangos`, que necesita el rango «desde el bucle anterior», tendrá que ampliar la firma. Ver el segundo punto de lo descartado en «## Diseño».
- Una prueba de retención hecha después de dominar y antes de la primera semana configurada no cuenta (cae fuera de toda ventana de `pruebaDeRetencionEnCurso`): el rango sigue en Plata. La spec no lo dice.
- `make cerrar-area A=MAST` se niega el 07-12-2026 solo por MAST-12.2 (522 de 523 escenarios pasan; falla «el dominio no tiene rango», actual «Novato»), por el paso de aceptación de la nota primera. No se fuerza: lo cierra `mast-paso-diagnostico`. `make check` da verde.

## Dudas

**¿Qué rango da una prueba de retención hecha tarde, saltándose la primera, o con una sola semana configurada?** Respuesta (dueño, 07-12-2026): la propuesta. El código se queda y `specs-rangos-casos` lo escribe en MAST-9.
- **Hallazgo.** Con la semana 4 ya llegada, una sola prueba da Diamante, y vale cualquier intento de contexto `retencion`, completo o no (`src/aplicacion/mast/rangos.ts:57-59`, `src/dominio/mast/rangos.ts:75-86`). Con una sola semana en `retencion_diferida_semanas`, su prueba ya da Diamante. MAST-9.4 a 9.6 no lo dicen; se decidió como en el paso 2 del bucle (MAST-8.6).
- **Propuesta (recomendada).** Dejarlo como está y que un ticket specs lo diga en MAST-9, para que la regla quede escrita sin tocar el código.
- **Alternativa.** Exigir una prueba en cada ventana para llegar a Diamante: cambia la regla y MAST-8.6, y obliga a reabrir las decisiones de `specs-rangos`.

**¿Qué rango tiene un objetivo sin acierto medido, o cuyos intentos son todos anteriores a un examen final suspendido?** Respuesta (dueño, 07-12-2026): la propuesta. El código se queda y `specs-rangos-casos` lo escribe en MAST-9 y MAST-10.
- **Hallazgo.** Con intentos pero sin todos los ítems respondidos no hay acierto medido y sale Bronce I (`src/dominio/mast/rangos.ts:60-68`). Tras suspender un examen final (TARE-5), un objetivo no dominado cuyos intentos son todos anteriores queda sin rango, porque esos intentos ya no cuentan (`criterio-dominio.ts`, `intentosQueCuentanDesde`). La spec no cubre ninguno de los dos casos.
- **Propuesta (recomendada).** Dejarlo y decirlo en MAST-9 y MAST-10 con un ticket specs.
- **Alternativa.** Que el objetivo conserve Bronce I tras el examen suspendido: hace falta un criterio aparte para los intentos de antes y se aparta de MAST-1.

**¿Se rebaja la redacción de las citas de MAST-10 y MAST-11 en `investigacion.md`?** Respuesta (dueño, 07-12-2026): la propuesta. `specs-rangos-casos` rebaja las dos citas y recoge la advertencia de la línea 113.
- **Hallazgo.** MAST-10 cita `docs/investigacion.md:162` para «premiarían esperar o practicar», y MAST-11 cita la línea 111 para «señala qué repasar». Lo que dicen esas líneas es menos: la 162 es una correlación (r = −0,06) y la 111 trata del feedback rico. La línea 113 (Kluger y DeNisi) advierte además del feedback centrado en el yo, y un rango lo es.
- **Propuesta (recomendada).** Un ticket specs que rebaje la redacción de ambas citas a lo que dicen las líneas y recoja la advertencia de la 113.
- **Alternativa.** Dejarlas: el comportamiento no cambia, pero la spec afirma más de lo que respalda el informe.

**¿Se validan los cortes mal ordenados (`corte_bronce_ii` ≥ `corte_bronce_iii`)?** Respuesta (dueño, 07-12-2026): la propuesta. Se deja; si pasa, un ticket aparte validará todas las cifras al leer los parámetros.
- **Hallazgo.** La nota del JSON de los parámetros exige `corte_bronce_ii` < `corte_bronce_iii`, pero nada lo comprueba: con los cortes cruzados, `nivelDeBronce` nunca da II (`src/dominio/mast/rangos.ts:60-68`).
- **Propuesta (recomendada).** Dejarlo y, si pasa, un ticket aparte que lo valide al leer los parámetros, junto con las demás comprobaciones de cifras.
- **Alternativa.** Validarlo ya en `parametroNumerico` o al cargar la configuración: toca `src/aplicacion/comun/parametros.ts`, fuera del alcance de este ticket.
