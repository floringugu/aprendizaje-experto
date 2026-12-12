---
fase: aceptacion
area: CALI
depende: [specs-cali-siluetas, pant-pasos-iconos]
toca: [tests/aceptacion/pasos/calibracion-tarjetas.ts, tests/aceptacion/soporte/calibracion.ts, tests/aceptacion/soporte/nombres-objetivos.ts, config/en-rojo/CALI-6.4, docs/tickets/cali-acept-siluetas.md, docs/deuda-diseno.md, docs/tickets/specs-cali-siluetas.md]
estado: abierto
---
# CALI: el paso de CALI-6.4 con el nombre corto del objetivo

**Qué:** escribe la definición del paso nuevo de CALI-6.4, «los textos de las siluetas empiezan por el nombre corto del objetivo y el grupo de ítems», en `tests/aceptacion/pasos/calibracion-tarjetas.ts`, donde está el de hoy (`:323`). Quita la definición antigua si ningún otro escenario la usa. El nombre del objetivo se fija con el paso común «que el objetivo {objetivo} se llama {texto}» de `tests/aceptacion/pasos/nombres-objetivos.ts` (`pant-pasos-iconos`), sin repetir sus ayudas (partida D-PANT-21). El escenario sigue en `config/en-rojo/CALI-6.4` y debe fallar en rojo hasta que `cali` le dé el nombre al título.

**Hecho cuando:** CALI-6.4 tiene todos sus pasos y falla en rojo (`estado-aceptacion`), y la comprobación de la fase aceptacion da verde.

**Leer primero:** el escenario CALI-6.4 tal como lo deja `specs-cali-siluetas` (`git grep -n "@CALI-6.4" -- features/calibracion.feature`); `tests/aceptacion/pasos/calibracion-tarjetas.ts:315-336`; `tests/aceptacion/pasos/nombres-objetivos.ts`; la partida D-PANT-21 de `docs/deuda-diseno.md`.

## Por qué

`specs-cali-siluetas` cambia el texto de CALI-6.4, y CALI está abierta con `cali-pasos` hecho, así que su paso queda sin casar hasta que un ticket de aceptación lo reescriba. Va aparte de `cali-acept-experimento-app`, que solo toca `experimento*.ts`: así los dos pueden tener carril a la vez (decisión del dueño, 12-12-2026, en `docs/tickets/cali.md`).

## Decisiones del dueño (12-12-2026)

- **El título de la silueta y la frase son partes aparte.** El paso de CALI-6.4 comprueba que el título empieza por el nombre corto del objetivo (O1, «Límites») y el grupo de ítems («Límites, ítems practicados»), sin exigir la frase entera; así no choca con CALI-6.2, que sigue comparando la frase. No cambia `features/`. Fuente: respuesta del dueño a la duda de `docs/tickets/specs-cali-siluetas.md` («¿El paso … dice el título o toda la frase de la silueta?»), que acepta su propuesta recomendada.

## Dudas

**¿Cómo se sube este PR si `make check-aceptacion` no puede dar verde por escenarios que no son de este ticket?** Respuesta: pendiente.
- **Hallazgo.** El paso de CALI-6.4 está escrito y el escenario falla en rojo por la razón buena: «El título «O1, ítems practicados» no empieza por «Límites, ítems practicados»» (`npx cucumber-js --profile area --tags '@CALI-6.4'`). CALI-6.4 ya no sale en la lista de `estado-aceptacion`. Esa comprobación sigue fallando con otros 45 problemas, todos de otros escenarios de CALI que este ticket no toca: 23 escenarios de `config/en-rojo/CALI-[1-6].*` «no fallan» (ya pasaban en `origin/main`, ver `docs/tickets/cali.md`, y los borra el ticket `cali`) y CALI-7.1 a 13.5 «tienen pasos sin definir» (los pasos «en la app del móvil» son de `cali-acept-experimento-app`). El hook del push niega `git push` y `gh pr create` mientras falle, y `cali` depende de este ticket, así que no se puede esperar a que lo resuelva. Los revisores acabaron: `revisor-codigo` sin hallazgos nuevos (D-CALI-1 anotada); `revisor-evidencia` no aplica (no cambia `features/`, `src/` ni parámetros).
- **Propuesta (recomendada).** El dueño sube la rama y abre el PR desde su terminal, sin el hook, comprueba que solo toca `tests/aceptacion/`, `docs/` y `config/en-rojo/` y lo fusiona. Después, un ticket `ARNES` con este dato (`estado-aceptacion` falla por escenarios del área que no son del carril) decide si la fase aceptación debe comprobar solo los escenarios del ticket.
- **Alternativa.** Borrar en este PR los 23 ficheros `config/en-rojo/CALI-[1-6].*` que ya pasan. Reduce la lista, pero se solapa con el `toca` de `cali` y no arregla CALI-7 a 13, que esperan a `cali-acept-experimento-app`.
