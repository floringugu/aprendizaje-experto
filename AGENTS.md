# aprendizaje-experto con agy

Lee `CLAUDE.md` antes de nada: sus reglas valen igual para ti. Los hooks del arnés también: `.agents/hooks.json` los lanza con un adaptador (`scripts/arnes/agy/adaptador.ts`) que hace lo mismo que Claude Code. Te niega escribir en otro carril, `git push` y `gh pr create` con la comprobación de la fase en rojo, y terminar con `[RELEVO]` sin la nota completa. El orquestador solo te lanza cuando no le queda ninguna cuenta de Claude (`docs/plan.md` §6).

## Lo que cambia con agy

| En `CLAUDE.md`                                                      | Con agy                                                                                                                                                                                                |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `EnterWorktree` para entrar en el carril                            | No hace falta: el orquestador te lanza ya dentro del carril.                                                                                                                                           |
| `AskUserQuestion` para las dudas                                    | No hay nadie delante: la duda va a «## Dudas» del ticket, con «Respuesta: pendiente.». Commitea y sigue con lo que no dependa de ella.                                                                 |
| Llamar a `revisor-codigo` y a `revisor-evidencia` antes de terminar | No los llames: los lanza el orquestador cuando abres el PR. Si traen hallazgos, te reanuda con su informe; arréglalos y commitea.                                                                      |
| El subagente `implementador` (Sonnet) escribe los cuerpos           | Usa un subagente de agy con el modelo ligero si puedes elegirlo. Si no puedes, escribe tú los cuerpos y dilo en el PR.                                                                                 |
| `gh pr merge --auto` en la lista blanca                             | Nunca: la fusión automática la activa el orquestador. El adaptador niega `gh pr merge`, `--admin`, aprobar un PR, tocar los rulesets y cambiar la cuenta de `gh`.                                      |
| Relevo a los 145 k                                                  | Igual. El adaptador mide el contexto con el transcript de agy y te da el mismo aviso. Si te avisa de que ha vuelto una cuenta de Claude, acaba el paso, commitea, escribe la nota de relevo y termina. |
| Cambiar la configuración                                            | `.agents/hooks.json` y la configuración de agy no se cambian durante la sesión: el adaptador lo niega, como `bloquear-config` a Claude.                                                                |

## Ahorro de cuota

- Antes del `make check` completo, pasa la comprobación rápida sobre lo que has tocado: `npx prettier --write <ficheros>`, `npx tsc --noEmit -p .`, `npx eslint <ficheros>` y `npx knip`.
- Lee solo el tramo alrededor de `fichero:línea`. Busca primero y luego lee ese rango, nunca el fichero entero.
- Agrupa lecturas y ediciones en el mismo turno. Así gastas menos turnos.
