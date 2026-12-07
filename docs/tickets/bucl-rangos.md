---
fase: impl
area: BUCL
depende: [bucl-pasos-rangos, mast-rangos]
toca: [src/aplicacion/bucl/, src/dominio/bucl/, src/aplicacion/mast/rangos.ts, src/aplicacion/mast/criterio-dominio.ts, src/aplicacion/mast/estado-avance.ts, src/aplicacion/diag/estado-respuestas.ts, src/aplicacion/comun/persistencia.ts, src/aplicacion/comun/aplicacion.ts, tests/unidad/aplicacion/bucl/, tests/unidad/aplicacion/mast/, tests/unidad/aplicacion/diag/, tests/unidad/aplicacion/comun/, tests/unidad/dominio/bucl/, config/en-rojo/BUCL-*, config/cerradas/BUCL, docs/areas/BUCL.md, docs/deuda-diseno.md, docs/tickets/bucl-rangos.md]
estado: hecho
---
# BUCL: el paso 1 dice los cambios de rango y de nivel desde el bucle anterior

**Qué:** implementa BUCL-2.1 (la fila nueva del paso 1) y BUCL-4 de `specs-rangos`. Al ejecutar el bucle, el paso 1 calcula el rango de cada objetivo hoy y el que tenía el día del bucle anterior (el del final del diagnóstico, si es el primero), con la función de `mast-rangos`, y devuelve junto al acierto de cada objetivo el cambio, si lo hay: «O1 empieza en Bronce I», «O1 sube a Plata», «O1 baja a Bronce II», «O1 vuelve a Bronce III». Solo cuenta el rango de entonces frente al de ahora, y los pasos 2 a 5 no lo repiten. Terminar una sesión no devuelve ningún aviso de rango. No guarda nada: el rango de entonces se calcula con los datos hasta esa fecha. El texto que ve la persona lo pinta `pant-rangos`; aquí está la cadena de cada cambio, en una sola función.

**Hecho cuando:** BUCL-2.1 y BUCL-4.1 a 4.6 pasan y sus ficheros salen de `config/en-rojo/`; la función que dice el cambio tiene un test unitario por fila de BUCL-4.1; `revisor-codigo` y `revisor-evidencia` han revisado lo de BUCL; `make cerrar-area A=BUCL` da verde; y `make check` da verde.

**Leer primero:** `features/bucle.feature:48-60` y `:139-210`; `docs/tickets/bucl-pasos-rangos.md` y `docs/tickets/mast-rangos.md`; `src/aplicacion/bucl/ejecucion.ts` y `casos-de-bucle.ts`; `docs/areas/BUCL.md`.

## Por qué

Decisión 10 del dueño del 06-12-2026 (`docs/tickets/specs-rangos.md`): información sobre la tarea una vez por semana, sin bucle de recompensa.

## Diseño

**Interfaz elegida: una función pura que dice el cambio de un objetivo, y un módulo fino de la aplicación que calcula los dos rangos con la función de `mast-rangos` y se la da.**

```ts
// dominio/bucl/cambio-de-rango.ts: pura, sin estado ni reloj
cambioDeRango(objetivo: string, antes: RangoCalculado, ahora: RangoCalculado): string | undefined
// «O1 empieza en Bronce I» | «O1 sube a Plata» | «O1 baja a Bronce II» | «O1 vuelve a Bronce III»; undefined si no cambia

// aplicacion/bucl/cambios-de-rango.ts
cambiosDeRango(entorno, situacion, entonces: Date): Readonly<Record<string, string>>   // solo los objetivos que cambian

// aplicacion/mast/rangos.ts (ya existe, ahora exportada): rangoDelObjetivo(entorno, situacion, objetivo, hasta?: Date)
```

- **El rango de entonces es el mismo cálculo con un tope de fecha, no una copia.** `hasta` baja por las cuatro lecturas que ya usa el rango: `ultimoIntentoDeCadaItem` (intentos de fecha ≤ `hasta`), `dominadoDesde` (el último cambio de `cambiosDominado` con fecha ≤ `hasta`, no el estado de hoy: BUCL-4.3 baja y recupera Plata entre los dos bucles), los exámenes finales entregados en `intentosQueCuentanDesde` (`entregadoEn` ≤ `hasta`, TARE-5) y las pruebas de retención. Sin `hasta`, todo sigue como en `mast-rangos`. Ahora y entonces no pueden discrepar de MAST-9 a MAST-11 porque pasan por el mismo código.
- **La fecha de entonces** es el inicio del bucle anterior o, si no hay, el fin del diagnóstico (BUCL-1.3, BUCL-4.4); sin ninguno, no hay cambios. El bucle guarda el `inicio` del anterior (`anterior`, un campo nuevo de `BucleGuardado` y de `progreso.json`): sin él, un bucle que se retoma a medias (`ejecutarBucle` con uno en curso) ya no sabría a qué fecha comparar, porque `empezar` sustituye al anterior. Es una fecha, no un rango: el rango sigue sin guardarse.
- **El orden de los textos está en un solo sitio.** `cambioDeRango` pone «sin rango, Bronce I, II, III, Plata, Oro, Diamante» en una escala: sube si la escala sube («empieza en» si antes no tenía rango); baja si baja, y «vuelve a» cuando se cae de un objetivo dominado (Plata o más) a Bronce. Es la única función que conoce la cadena; el paso 1 y `pant-rangos` solo la reciben.
- El texto lleva el id del objetivo («O1 sube a Plata», como dice `bucle.ts`). El nombre de MATE-10 («Límites sube a Plata») entra cuando `ObjetivoContenido` lo tenga: es una sola línea en `cambiosDeRango`. Ver «## Dudas».

**Descartada: guardar el rango al empezar cada bucle y compararlo con el del siguiente** (`BucleGuardado.rangos: Record<objetivo, rango>`).

- Es lo más corto: el cambio sería una resta de dos mapas y no haría falta tocar `mast`, ni `estado-avance`, ni los intentos.
- Se descarta porque la decisión 10 y BUCL-4 piden no guardar el rango; porque el primer bucle no tendría con qué comparar (habría que guardar también el del fin del diagnóstico, otro escritor del mismo hecho); y porque un cambio de `corte_bronce_ii`, de `corte_bronce_iii` o de `retencion_diferida_semanas` entre los dos bucles se leería como un cambio de la persona (MAST-9.6, MAST-10.2 piden que cuente la configuración de hoy, también para el rango de entonces).

**Descartada también: que `cambiosDeRango` devuelva los dos rangos y lo pinte `pant-rangos`.** Reparte la cadena entre la aplicación y la pantalla, y repite la regla de «sube», «baja» y «vuelve» donde no se prueba con la tabla de BUCL-4.1.

## Notas

- Este PR deja el cálculo (`hasta` hasta el rango, `anterior` en el bucle guardado, `cambioDeRango` y `cambiosDeRango`) y sus tests. BUCL-2.1 sale de `config/en-rojo/`; BUCL-4.1 a 4.6 siguen en rojo.
- `make cerrar-area A=BUCL` se niega mientras BUCL-4.x esté en rojo: no se fuerza. El ticket pasa a `hecho` con este PR (el trabajo del ticket es el cálculo; el cierre del área lo hace `bucl-nombres-rangos`, ver «## Dudas»).
- `cambiosDeRangoPorObjetivo` sigue opcional en `ResultadoBucle`: dos dobles de prueba de otros carriles (`tests/unidad/aplicacion/pant/pantalla-bucle.test.ts`, `tests/unidad/interfaz/pantallas/bucl-bucle-de-prueba.ts`) no lo llevan.

## Dudas

**¿Cómo se cierra BUCL si BUCL-4.1 a 4.6 no pueden pasar todavía?** Respuesta (dueño, 07-12-2026): la propuesta. Este PR fusiona el cálculo y sus tests; BUCL-4.1 a 4.6 siguen en rojo y BUCL no se cierra todavía. Cuando existan los pasos de los nombres (`pant-pasos-iconos`) y el nombre del objetivo (`mate-iconos-datos`), el ticket impl BUCL `bucl-nombres-rangos` (ya en `main`) cambia el id por el nombre en `cambiosDeRango`, saca los seis escenarios de `config/en-rojo/` y cierra el área.
- **Hallazgo.** Los seis escenarios tienen en sus Antecedentes «que los objetivos O1 y O2 se llaman «Límites» y «Derivadas», con los iconos…» (`features/bucle.feature:154`), y ese paso no existe: lo escribe el ticket `pant-pasos-iconos` (los pasos). Además `ObjetivoContenido` no tiene `nombre`: lo añade `mate-iconos-datos` (el nombre del objetivo). Impl no toca `tests/aceptacion/`, así que este carril no puede definir el paso, y sin el nombre el texto no sería «Límites sube a Oro».
- **Propuesta (recomendada).** Este PR deja la función, el cálculo y los tests unitarios (un test por fila de BUCL-4.1), y BUCL-2.1 pasa y sale de `config/en-rojo/`. BUCL-4.1 a 4.6 siguen en rojo, `make cerrar-area A=BUCL` se niega y el ticket sigue `abierto`. Cuando existan el paso y el nombre, un ticket impl BUCL (`bucl-nombres-rangos`, depende de este, de `pant-pasos-iconos` y de `mate-iconos-datos`) cambia el id por el nombre en `cambiosDeRango`, borra los seis ficheros y cierra el área.
- **Alternativa.** Esperar a los dos tickets y hacer todo `bucl-rangos` después: el código no depende de ellos y quedaría sin fusionar semanas.

**¿El rango «de ahora» del paso 1 se cierra en el inicio del bucle o cuenta hasta hoy?** Respuesta (dueño, 07-12-2026): hasta hoy, la propuesta implementada.
- **Hallazgo.** `revisor-codigo` (07-12-2026): el acierto del paso 1 está congelado a la semana del bucle (`slice(bucle.desde, bucle.hasta)`), pero el rango de «ahora» se calcula con todos los intentos hasta el reloj (`src/aplicacion/bucl/ejecucion.ts:236-238`). Un bucle que se retoma después de practicar más enseñaría un acierto de la semana y un cambio de rango que ya cuenta intentos posteriores.
- **Propuesta (la implementada).** Hasta hoy: BUCL-4.1 dice «el 2026-03-09 O1 está <ahora>» y ejecuta el bucle ese día. Es el caso normal; retomar un bucle a medias es raro.
- **Alternativa.** `hasta: bucle.inicio` en el rango de ahora: el paso 1 se ve igual al retomarlo, a costa de no reflejar lo practicado desde que empezó el bucle.
