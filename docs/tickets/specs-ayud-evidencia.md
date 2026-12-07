---
fase: specs
area: AYUD
depende: []
toca: [features/ayuda.feature, config/parametros/numero_prepreguntas.json, config/parametros/combinar_ejemplos_resueltos_y_autoexplicacion.json, config/parametros/umbral_retirada_ayuda.json, config/peticion-ia.md, docs/cobertura-investigacion.md, docs/tickets/specs-ayud-evidencia.md]
estado: hecho
---
# AYUD: ajustar a la evidencia siete textos de la spec y de la configuración

**Qué:** `revisor-evidencia`, al cerrar AYUD (`ayud-cierre`, 07-12-2026), contrastó `features/ayuda.feature`, los parámetros de AYUD y `config/peticion-ia.md` con `docs/investigacion.md` y no halló ninguna contradicción grave, pero sí ocho textos que dicen más que el informe. Siete son de este ticket (specs); el octavo es de código y va a la deuda. Corrígelos uno a uno, sin cambiar ningún valor ni ningún escenario, solo el texto, el `nivel_evidencia`, la lista `seccion` o la etiqueta; si una corrección cambia el comportamiento que un escenario comprueba, para y escríbelo en «## Dudas». Los hallazgos, de más a menos importante:

1. **Media.** `features/ayuda.feature:492-526` (AYUD-8) y `config/parametros/numero_prepreguntas.json:4,7`: la regla descansa en Soderstrom y Bjork (2023), que no está en el informe, y el parámetro lista `seccion` como si el informe la apoyara. Propuesta: comprobar la cita contra el artículo o dejarla marcada como pendiente de comprobar (la regla ya lo dice), y dejar `seccion: []` en el parámetro.
2. **Media.** `features/ayuda.feature:14-21` (AYUD-4.2, 6.7 y 5.6): la ayuda completa en las fases intermedia y avanzada y, a la vez, la fase como señal de conocimiento previo para la exploración. Propuesta: nombrarlo como extrapolación en la feature y en la fila 3 de `docs/cobertura-investigacion.md`.
3. **Media.** `config/parametros/combinar_ejemplos_resueltos_y_autoexplicacion.json:5` dice «bien establecido», pero el informe solo da indicios de esa interacción (§2.2 y §6). Propuesta: cambiar el nivel al que corresponda a «indicios» (la feature habla de «prometedor»), con la nota que ya lleva, sin tocar el valor.
4. **Leve.** `features/ayuda.feature:23-26`: «en la línea de la sección 3» mezcla lo que dice el informe (la cita de la sección 3) con la lectura del autor. Propuesta: separar la cita de la lectura y decir de cuál es cada una.
5. **Leve.** `features/ayuda.feature:4-9` y `config/parametros/umbral_retirada_ayuda.json:5`: «sobre todo laboratorio» y el 0,85 son extrapolación. Propuesta: decir en los dos sitios que el efecto está bien establecido en laboratorio y que el umbral 0,85 es decisión del autor.
6. **Leve.** `features/ayuda.feature:11-12`: que ejemplo antes de problema siga siendo «sin ayuda» es decisión del autor, no del informe. Propuesta: escribirlo.
7. **Leve.** `config/peticion-ia.md:17` etiqueta O1 como respaldada, pero solo la apoya Kirschner (†). Propuesta: cambiar la etiqueta a la que corresponda a una sola fuente. La misma línea está en `docs/plan.md:1158`, que solo escribe un ticket `ARNES`: abre uno con esa línea cuando acabes.

El octavo hallazgo, `src/interfaz/pantallas/bucl/ajuste.ts:13`, con el «85 %» escrito a mano aunque `umbral_retirada_ayuda` es configurable, es de impl: está en `docs/deuda-diseno.md` (D-AYUD-9).

**Hecho cuando:** los siete textos dicen lo que dice el informe y nada más; `docs/cobertura-investigacion.md` sigue cuadrando con las filas de AYUD; la comprobación de la fase specs da verde; y el dueño ha fusionado el PR, porque `features/` y la configuración de specs tienen dueño (`.github/CODEOWNERS`).

**Leer primero:** `docs/investigacion.md` §2.2, §2.3, §3 y §4 (busca con `git grep -n "^##" -- docs/investigacion.md`); los ficheros y líneas de cada hallazgo; `docs/cobertura-investigacion.md`, filas de AYUD.

## Por qué

El informe de `revisor-evidencia` sobre AYUD (07-12-2026, en el carril `ayud-cierre`): ocho hallazgos, ninguno grave, y las filas de AYUD de la tabla de cobertura cuadran, sin hueco. Los textos de la spec y de los parámetros son lo que lee quien mantiene el área; que digan más que el informe lleva a confiar en un respaldo que no existe.

## Notas

- **Hallazgo 1.** La cita de Soderstrom y Bjork (2023) queda marcada como pendiente de comprobar, en AYUD-8 y en la nota de `numero_prepreguntas`, y `seccion` queda en `["4"]`, no en `[]` (ver «## Dudas»); la nota dice que la sección 4 es solo contexto. No se ha buscado el artículo.
- **Hallazgo 3.** `nivel_evidencia` pasa a «prometedor» (el nivel permitido más cercano a «indicios»), y `seccion` suma la 6, donde el informe habla de «indicios de interacciones negativas».
- **Hallazgo 5.** El nivel de `umbral_retirada_ayuda` sigue en «bien establecido», que es el del efecto, y la nota dice que el valor 0,85 es decisión del autor.
- **Hallazgo 7.** `config/peticion-ia.md:17` no lleva ninguna etiqueta: O1 va allí sin rótulo de respaldo, y no hay nada que cambiar. La etiqueta «Respaldada para novatos» solo está en `docs/plan.md:1158`, que escribe un ticket `ARNES`. Línea de ese ticket, con el texto exacto que se propone (cambia solo la última columna):

  `| O1 | Objetivo | La `instruccion` enseña directamente lo que hay que saber o hacer; no propone descubrirlo. | Extrapolación en lo de no descubrir: solo lo apoya Kirschner et al. (†, §2.3). §4, Fase 1: «instrucción explícita» y «Evitar: descubrimiento sin guía»; para novatos, §2.3 (Tetzlaff et al., 2025, d = 0,505). |`

  Esa línea de `docs/plan.md:1158` la escribe el ticket `ARNES` `arnes-plan-peticion-ia`, junto con las filas O2 y O3; lo crea el orquestador.

  Con ella, el plan concuerda con la fila O1 de `docs/cobertura-investigacion.md`.

## Dudas

- **`seccion: []` en `numero_prepreguntas`.** La propuesta del ticket (hallazgo 1) es dejar `seccion: []`, pero `scripts/arnes/comun/parametros.ts` exige una lista no vacía y `make check-specs` falla (««seccion» debe ser una lista no vacía»). Cambiar el validador es del arnés, no de este carril de specs. Opciones: (a) dejar `["2.2", "3", "4"]` con la nota que dice que es solo contexto cercano (lo que hace este PR); (b) un ticket `ARNES` que permita `seccion: []` cuando `nivel_evidencia` sea «extrapolación del autor», y después un PR de specs que la vacíe. Propuesta: (b), porque una lista de secciones aparenta un respaldo que no hay. Respuesta (dueño, 07-12-2026): solo la sección 4, `["4"]`, como los demás parámetros que son decisión del autor; no hace falta cambiar el validador.
