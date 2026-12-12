---
fase: aceptacion
area: CALI
depende: [specs-cali-siluetas, pant-pasos-iconos]
toca: [tests/aceptacion/pasos/calibracion-tarjetas.ts, tests/aceptacion/soporte/calibracion.ts, tests/aceptacion/soporte/nombres-objetivos.ts, config/en-rojo/CALI-6.4, config/en-rojo/CALI-2.*, config/en-rojo/CALI-4.*, config/en-rojo/CALI-5.2, config/en-rojo/CALI-5.3, config/en-rojo/CALI-5.7, config/en-rojo/CALI-5.8, config/en-rojo/CALI-5.9, config/en-rojo/CALI-6.1, config/en-rojo/CALI-6.2, config/en-rojo/CALI-12.2, config/en-rojo/CALI-12.3, docs/tickets/cali-acept-siluetas.md, docs/deuda-diseno.md, docs/tickets/specs-cali-siluetas.md]
estado: hecho
---
# CALI: el paso de CALI-6.4 con el nombre corto del objetivo

**Qué:** escribe la definición del paso nuevo de CALI-6.4, «los textos de las siluetas empiezan por el nombre corto del objetivo y el grupo de ítems», en `tests/aceptacion/pasos/calibracion-tarjetas.ts`, donde está el de hoy (`:323`). Quita la definición antigua si ningún otro escenario la usa. El nombre del objetivo se fija con el paso común «que el objetivo {objetivo} se llama {texto}» de `tests/aceptacion/pasos/nombres-objetivos.ts` (`pant-pasos-iconos`), sin repetir sus ayudas (partida D-PANT-21). El escenario sigue en `config/en-rojo/CALI-6.4` y debe fallar en rojo hasta que `cali` le dé el nombre al título.

**Hecho cuando:** CALI-6.4 tiene todos sus pasos y falla en rojo (`estado-aceptacion`), y la comprobación de la fase aceptacion da verde.

**Leer primero:** el escenario CALI-6.4 tal como lo deja `specs-cali-siluetas` (`git grep -n "@CALI-6.4" -- features/calibracion.feature`); `tests/aceptacion/pasos/calibracion-tarjetas.ts:315-336`; `tests/aceptacion/pasos/nombres-objetivos.ts`; la partida D-PANT-21 de `docs/deuda-diseno.md`.

## Por qué

`specs-cali-siluetas` cambia el texto de CALI-6.4, y CALI está abierta con `cali-pasos` hecho, así que su paso queda sin casar hasta que un ticket de aceptación lo reescriba. Va aparte de `cali-acept-experimento-app`, que solo toca `experimento*.ts`: así los dos pueden tener carril a la vez (decisión del dueño, 12-12-2026, en `docs/tickets/cali.md`).

## Decisiones del dueño (12-12-2026)

- **El título de la silueta y la frase son partes aparte.** El paso de CALI-6.4 comprueba que el título empieza por el nombre corto del objetivo (O1, «Límites») y el grupo de ítems («Límites, ítems practicados»), sin exigir la frase entera; así no choca con CALI-6.2, que sigue comparando la frase. No cambia `features/`. Fuente: respuesta del dueño a la duda de `docs/tickets/specs-cali-siluetas.md` («¿El paso … dice el título o toda la frase de la silueta?»), que acepta su propuesta recomendada.
- **Este carril saca del rojo los 25 escenarios de CALI que ya pasan** (CALI-2.1 a 2.6, 4.1 a 4.10, 5.2, 5.3, 5.7, 5.8, 5.9, 6.1, 6.2, 12.2 y 12.3; 26 con CALI-6.4, que sigue en rojo con el paso nuevo). Los encontró `cali-acept-experimento-app`; por ellos `make check-aceptacion` fallaba en cualquier carril de aceptación de CALI, y el dueño decidió que este carril va primero. Se comprobó, paso a paso, que cada `Entonces` mira algo que la aplicación hace (la calibración del bucle, el dibujo y la frase de la silueta, las tarjetas por ítem y objetivo, el recuento) y ninguno es un paso vacío; sus ficheros de `config/en-rojo/` se borran en un commit aparte, como hizo MATE el 08-12-2026. No se tocan los pasos de `cali-acept-experimento-app` (`experimento*.ts`): ese carril se pondrá al día cuando se fusione este. Fuente: decisión del dueño, 12-12-2026, en la petición de este carril, tras la de las siluetas.

## Dudas

**¿Cómo se sube este PR si `make check-aceptacion` aún no puede dar verde por diez escenarios de `cali-acept-experimento-app`?** Respuesta (dueño, 12-12-2026): los dos carriles se juntan; `cali-acept-experimento-app` se rebasa sobre esta rama y sube los dos tickets en un solo PR.
- **Hallazgo.** El paso de CALI-6.4 está escrito y el escenario falla en rojo por la razón buena (`El título «O1, ítems practicados» no empieza por «Límites, ítems practicados»`, con `npx cucumber-js --profile area --tags '@CALI-6.4'`). Con los 25 escenarios fuera del rojo, `estado-aceptacion` solo falla en CALI-7.1, 7.2, 7.4, 8.1, 8.2, 8.3, 8.5, 8.7, 10.4 y 13.5: «tienen pasos sin definir» (los pasos «en la app del móvil» son de `cali-acept-experimento-app`, que este carril no puede tocar) y por eso «no fallan». El hook del push niega `git push` y `gh pr create` mientras falle, y `cali-acept-experimento-app` espera a este PR para ponerse al día, así que ninguno de los dos puede dar verde antes que el otro. `revisor-codigo` acabó sin hallazgos nuevos (D-CALI-1 anotada); `revisor-evidencia` no aplica (no cambia `features/`, `src/` ni parámetros).
- **Propuesta (recomendada).** El dueño sube la rama y abre el PR desde su terminal, sin el hook, comprueba que solo toca `tests/aceptacion/`, `docs/` y `config/en-rojo/` y lo fusiona. Cuando se fusione, `cali-acept-experimento-app` solo tiene que dejar con pasos esos diez escenarios para que la comprobación dé verde.
- **Alternativa.** Que `cali-acept-experimento-app` vaya antes: tampoco da verde sin este, porque la lista de 25 escenarios que ya pasan seguiría en el rojo. Un orden no arregla nada sin que el dueño suba uno de los dos.
