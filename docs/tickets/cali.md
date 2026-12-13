---
fase: impl
area: CALI
depende: [BUCL, RECU, cali-pasos, mate-iconos-datos, pant-pasos-iconos, cali-acept-siluetas, cali-acept-tarjetas]
toca: [src/aplicacion/recu/respuestas.ts, src/aplicacion/recu/preguntas-abiertas.ts, src/aplicacion/bucl/, src/aplicacion/comun/sesiones.ts, src/dominio/cali/, tests/unidad/aplicacion/bucl/, tests/unidad/aplicacion/comun/dependencias-de-prueba.ts, tests/unidad/aplicacion/comun/que-hace-cada-contexto.test.ts, tests/unidad/aplicacion/recu/, tests/unidad/aplicacion/diag/estado-respuestas.test.ts, tests/unidad/dominio/cali/, config/en-rojo/CALI-[1-6].*, docs/deuda-diseno.md, docs/tickets/cali.md]
estado: abierto
---
# CALI: la calibración de la confianza (CALI-1 a CALI-6) y sus dos deudas

**Qué:** estrechado el 12-12-2026 (tabla «Cómo se dividió» abajo). Pone en verde las reglas CALI-1 a CALI-6, la calibración sin el experimento. De sus 32 escenarios en `config/en-rojo/`, 23 pasaban ya en `origin/main` y `cali-acept-siluetas` los sacó del rojo (CALI-2, 4, 5.2, 5.3, 5.7 a 5.9, 6.1 y 6.2); quedan 9 en `config/en-rojo/CALI-[1-6].*`, y fallan: CALI-1.2 (se aceptan las confianzas -1 y 101), CALI-3.2 (después de ver las pantallas y abrir las tarjetas cambian las fechas de repaso, `tests/aceptacion/pasos/calibracion.ts:211`), CALI-5.1 y 6.3 (el paso de calibración no muestra «Siguen en pie N de 12», `calibracion-tarjetas.ts:186`), CALI-5.4 (la tarjeta sale para I1 y no para I2: cuenta la confianza del último intento antes de la prueba), CALI-5.5 y 5.10 (el bucle rechaza «Solo se mide la retención de un objetivo dominado.», `tests/aceptacion/soporte/tarjetas.ts:289`) y CALI-5.6 («La aplicación no deja abrir la tarjeta», `soporte/experimento-resultado.ts:84`). Además, CALI-6.4 con el nombre corto (`specs-cali-siluetas`). Paga dos partidas de `docs/deuda-diseno.md`. D-PANT-47: el título de la silueta lleva el nombre corto que da `nombresPorObjetivo` (`ResultadoBucle.resultados`), no el id. D-BUCL-9: con su propuesta, un campo `origenEnElBucle` en `QUE_HACE_CADA_CONTEXTO` (`src/aplicacion/comun/sesiones.ts`) que leen los tres sitios, y fuera la lista paralela de `src/aplicacion/bucl/calibracion.ts`, para que los intentos del experimento no cuenten en los pasos 1 y 3 cuando existan. No toca pantallas: todas las de CALI son de la app del móvil (`features/calibracion.feature:9`) y las hace `movil-calibracion`. Si un fallo resulta ser del paso y no del código, no se arregla aquí (impl no toca `tests/aceptacion/`): va a «## Dudas».

**Hecho cuando:** pasan los escenarios de CALI-1 a CALI-6 (`npx cucumber-js --profile area --tags '@CALI-1 or @CALI-2 or @CALI-3 or @CALI-4 or @CALI-5 or @CALI-6'`), sus ficheros `config/en-rojo/CALI-[1-6].*` están borrados, D-PANT-47 y D-BUCL-9 quedan pagadas en `docs/deuda-diseno.md`, y `make check` da verde.

**Leer primero:** `features/calibracion.feature`, reglas CALI-1 a CALI-6 (`git grep -n "Regla:" -- features/calibracion.feature`); `tests/aceptacion/pasos/calibracion.ts`, `calibracion-tarjetas.ts` y `calibracion-siluetas.ts`; `tests/aceptacion/soporte/tarjetas.ts`; `src/aplicacion/bucl/calibracion.ts`; `src/dominio/cali/`; las partidas D-BUCL-9 y D-PANT-47 (`git grep -n -E "D-BUCL-9|D-PANT-47" -- docs/deuda-diseno.md`).

## Por qué

El ticket `cali` entero tocaba 11 rutas y 78 escenarios en rojo, y con más de 15 entradas en «toca» 7 de cada 10 tickets han necesitado relevo. Medido el 12-12-2026 en `origin/main` (62a9f823), con cucumber y las etiquetas de cada regla: de CALI-1 a CALI-6 fallan 9 de 49 ejecuciones (los esquemas cuentan cada ejemplo). De CALI-7 a CALI-13 fallan 45 con «Sin implementar», porque los 8 casos de uso de `src/aplicacion/cali/casos-de-experimento.ts:7-14` son `sinImplementar`, y 12 no tienen pasos (los escribe `cali-acept-experimento-app`). La calibración y el experimento no comparten casos de uso, así que se dividen por ahí.

## Cómo se dividió (12-12-2026)

| Ticket | Qué hace | Espera además a |
|---|---|---|
| `specs-cali-siluetas` | CALI-6.4: las siluetas empiezan por el nombre corto del objetivo (D-PANT-47) | nada |
| `cali-acept-siluetas` | El paso nuevo de CALI-6.4 y sacar del rojo los 25 escenarios de CALI que ya pasaban (sube con `cali-acept-experimento-app` en un solo PR) | `specs-cali-siluetas` |
| `cali` (este) | La calibración, CALI-1 a CALI-6: los 9 escenarios que fallan, CALI-6.4, y D-BUCL-9 y D-PANT-47 | `cali-acept-siluetas` |
| `cali-acept-experimento-app` | Ya existía: los pasos del experimento «en la app del móvil» | — |
| `cali-experimento-estudio` | Empezar, el reparto, las dos mitades, releer y cancelar (CALI-7, 8, 9 y 13) | `cali` y `cali-acept-experimento-app` |
| `cali-experimento-prueba` | La prueba, el resultado y los intentos que no cuentan (CALI-10, 11 y 12); `docs/areas/CALI.md` y el cierre del área | `cali-experimento-estudio` |
| `movil-calibracion-maquetas` | Las maquetas de las pantallas de calibración y del experimento en la app | `movil-maquetas` |
| `movil-calibracion` | Esas pantallas, conectadas con la lógica de CALI | `movil-practica`, `movil-calibracion-maquetas` y `cali-experimento-prueba` |

`specs-cali-siluetas` y `cali-acept-experimento-app` pueden tener carril a la vez, y también `cali-acept-siluetas` con `cali-acept-experimento-app`. Después van `cali`, `cali-experimento-estudio` y `cali-experimento-prueba`, uno detrás de otro. `movil-calibracion-maquetas` va cuando esté `movil-maquetas`; `movil-calibracion`, la última.

## Decisiones del dueño (12-12-2026)

1. **Tres tickets de lógica: la calibración, el estudio del experimento y su prueba.** Cada uno, con unas 8 a 10 entradas en «toca». Las alternativas eran dos tickets, con un experimento entero de más de 15 rutas, o cuatro, con un `cali-cierre` aparte como `bucl-cierre`.
2. **Sin PANT en `depende`.** Los tickets de CALI solo tocan la lógica (`src/dominio/cali/`, `src/aplicacion/`) y PANT no se cierra hasta `movil-practica`. La regla CALI-2 ya pasa con BUCL cerrada, así que tampoco necesita ticket propio.
3. **Las pantallas del móvil, en dos tickets MOVI nuevos:** la maqueta, que el dueño aprueba en su PR, y las pantallas conectadas. Ningún ticket del móvil las dibujaba (`git grep -n -i -E "silueta|tarjeta|experimento" -- docs/tickets/movil-*.md` no daba nada).
4. **Las siluetas llevan el nombre corto del objetivo** (D-PANT-47), con `specs-cali-siluetas` y `cali-acept-siluetas` antes de este.
5. **Este ticket se estrecha a la calibración y mantiene el id `cali`**, como `bucl` y `pant`.
6. **Modelos:** Opus para `cali-experimento-estudio`, que diseña el módulo del experimento; Haiku para `specs-cali-siluetas`; Sonnet para los demás.

## Nombres de los objetivos (dueño, 07-12-2026)

CALI-8.3 y CALI-11.10 nombran el objetivo por su nombre corto. Los pone en verde este ticket, con la respuesta única de `mate-iconos-datos` («con qué nombre y con qué icono se enseña un objetivo») y con los pasos comunes de `tests/aceptacion/pasos/nombres-objetivos.ts` (`pant-pasos-iconos`); por eso depende también de esos dos. El ticket de los nombres en las pantallas, `pant-iconos-nombres`, no toca CALI («El ticket cali (recomendado)», en la entrevista de los tickets de iconos). Desde la división del 12-12-2026, CALI-8.3 lo pone en verde `cali-experimento-estudio` y CALI-11.10, `cali-experimento-prueba`.

## Decisión de ingeniería: el empate de fecha (12-12-2026)

CALI-5.4 («cuenta la confianza del último intento antes de la prueba») y CALI-4 no dicen qué pasa si dos intentos de un ítem tienen la misma fecha. `ultimoIntentoDeCadaItem` (`src/dominio/cali/intentos.ts`) deja ganar el último de la lista, es decir, el más reciente por orden de registro. No está en ningún escenario: si el dueño quiere la regla en la especificación, es un ticket specs aparte.

## Dudas

**CALI-3.2: ¿se arregla el paso de aceptación o se cambia cómo se programan los repasos?** Respuesta (dueño, 12-12-2026): arreglar el FSRS falso de los tests para que recalcule desde el último repaso, como el adaptador real de ts-fsrs. Va en el ticket de aceptación `cali-acept-tarjetas`, sin tocar `src/`.
- **Hallazgo.** No es del código de CALI. Con la planificación FSRS por defecto, el bucle de la persona que ve las pantallas ejecuta el paso 4 (`recalcularRepasos`, `src/aplicacion/bucl/ejecucion.ts`) y el FSRS de prueba (`tests/aceptacion/soporte/planificador.ts:33`, `recalcular` siempre «Good» desde `ahora`) mueve las fechas; la otra persona no ejecuta el bucle y las suyas no cambian. Sin `recalcularRepasos` el escenario pasa.
- **Propuesta (recomendada).** Un ticket de aceptación: en `verLaPantallaYAbrirLasTarjetas` (`tests/aceptacion/soporte/calibracion.ts:265`) que las dos personas ejecuten el bucle, o que el doble de `recalcular` sea idempotente. No toca `src/`.
- **Alternativa.** Guardar la retención con que se programó cada repaso y recalcular solo si cambió (toca `src/aplicacion/plan/` y `progreso.json`): un ticket nuevo `ARNES` o del plan, más grande, y cambia lo que se guarda.

**CALI-5.5, 5.6, 5.10 y 6.4: ¿se crea un ticket de aceptación para estos cuatro pasos?** Respuesta (dueño, 12-12-2026): `cali` espera abierto hasta que pasen los cinco escenarios (CALI-3.2, 5.5, 5.6, 5.10 y 6.4) y salgan de `config/en-rojo/`. Se crea el ticket de aceptación `cali-acept-tarjetas` con los arreglos del soporte, incluido el del FSRS falso, en su propio PR (#340, receta «Ticket nuevo»). Pendiente al retomar: cuando #340 esté en `main`, añadir `cali-acept-tarjetas` al `depende` de este ticket (no se puede antes: `make tickets` rechaza una dependencia que aún no es un ticket de `main`), esperar a que pase, y borrar de `config/en-rojo/` CALI-3.2, 5.5, 5.6, 5.10 y 6.4 antes de poner `estado: hecho`.
- **Hallazgo.** Con el código de CALI listo siguen en rojo por el soporte, que `impl` no puede tocar (`tests/aceptacion/`). Comprobado con un arreglo temporal en cada caso, ya revertido:
  - CALI-5.5 y 5.10: `ejecutarLosPlanes` (`tests/aceptacion/soporte/tarjetas.ts:~275`) responde los ítems con solo exploración o prepregunta (I2 en 5.5, I1 en 5.10) únicamente con ese contexto, que no es intento del ítem: el objetivo queda con un ítem sin intento, no se domina y `iniciarSesion retencion` rechaza «Solo se mide la retención de un objetivo dominado.». Arreglo: que esos ítems tengan además un intento de práctica con confianza baja (< 80).
  - CALI-5.6: `abrirLaTarjeta` (`tests/aceptacion/soporte/instrumentacion.ts:135`) solo ve la pantalla si `actual.bucle.resultado` es `undefined`, pero la preparación (`cerrarBucleSemanal` en `ejecutarLosPlanes`) ya lo dejó puesto con el bucle de antes de la prueba, sin tarjetas. Arreglo: no mirar `bucle.resultado` (basta `!hayResultado(actual)`): con eso el escenario pasa.
  - CALI-6.4: `nombrarObjetivo` (`tests/aceptacion/soporte/nombres-objetivos.ts`) deja solo el `nombre`, y la aplicación solo enseña el del contenido si tiene `nombre` e `icono` (MATE-10.12, `nombreEIconoDelObjetivo`); si no, usa el respaldo «Instrucción de O1». Arreglo: dejar también un icono del catálogo si el objetivo no lo tiene: con eso el escenario pasa.
- **Propuesta (recomendada).** Un ticket de aceptación `cali-acept-tarjetas` (fase aceptacion, sin `src/`) con estos tres arreglos y el de CALI-3.2 si el dueño elige la primera opción de arriba; este ticket se queda abierto hasta que pasen los cinco y los saque de `config/en-rojo/`.
- **Alternativa.** Estrechar este ticket y pasar los cinco escenarios al nuevo, dejando este en `hecho`.

**Los textos de «sin datos» de la pantalla de calibración hablan de la persona («tu», «declaraste»): ¿se reformulan?** Respuesta (dueño, 13-12-2026): no se toca la web; lo arreglan las pantallas del móvil, cuyo ticket de maquetas (`movil-calibracion-maquetas`) ya exige textos sobre los ítems. No hace falta ticket nuevo.
- **Hallazgo.** `revisor-evidencia` (12-12-2026) señala `src/interfaz/pantallas/bucl/calibracion.ts:92-93`: «Aún no hay datos suficientes para enseñar tu calibración.» y «Esta semana no declaraste tu confianza en ninguna respuesta…». CALI-6.4 dice que los textos hablan de la tarea y no de la persona, y CALI-2.2 dice «no hay respuestas para calibrar»; el segundo texto sale también cuando solo hubo exploración, prepreguntas o reintentos. Es de `src/interfaz/` y de la spec: fuera del `toca` de este ticket.
- **Propuesta (recomendada).** Un ticket nuevo que reformule los dos textos hablando de los ítems («No hay respuestas con confianza declarada esta semana») con su test; no cambia `features/`.
- **Alternativa.** Aclarar en la spec que CALI-6.4 solo cubre siluetas y tarjetas (ticket specs) y dejar los textos.

**La descripción de `config/parametros/minimo_items_calibracion_visual.json` habla de las tarjetas «un mes después»: ¿se corrige?** Respuesta (dueño, 13-12-2026): sí. Un ticket specs pequeño, `specs-minimo-items-descripcion` (PR #346, receta «Ticket nuevo»), que solo cambia la descripción de `config/parametros/minimo_items_calibracion_visual.json` a «las tarjetas de la prueba de retención de la última de las semanas configuradas»; el valor (5) y las reglas no cambian.
- **Hallazgo.** `revisor-evidencia` (12-12-2026): la línea 2 de ese parámetro dice «un mes después», pero CALI-5 define la prueba de retención «de la última de las semanas configuradas». Es de la fase specs (`config/parametros/`).
- **Propuesta (recomendada).** Un ticket specs que cambie la descripción a «en la última de las semanas de retención configuradas».
- **Alternativa.** Dejarla: con la configuración por defecto la última semana es la cuarta, y el texto coincide.
