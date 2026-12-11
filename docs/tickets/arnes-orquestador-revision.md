---
fase: impl
area: ARNES
depende: [arnes-orquestador]
toca: [scripts/arnes/orquestador/, tests/arnes/, CLAUDE.md, docs/plan.md, docs/tickets/arnes-orquestador-revision.md]
modelo: opus
estado: hecho
---
# ARNES: el orquestador activa la fusión automática solo tras los revisores y las capturas de las pantallas, y devuelve los atascos al hijo

**Qué:** en las sesiones que lanza el orquestador, el hijo abre su PR sin activar la fusión automática. El orquestador lee el stream de la sesión y, para cada revisor que piden las rutas del PR (`revisor-codigo` si toca `src/` o `tests/`; `revisor-evidencia` si toca `features/`, `config/parametros/`, `config/peticion-ia.md` o `src/`; plan §7), mira su última llamada. Si el PR toca pantallas (`src/interfaz/cliente/` o `src/interfaz/publico/`), mira también que el stream tenga capturas de `agent-browser` de las pantallas que cambia, posteriores al último commit, y que el PR las lleve. Si todo eso está y las llamadas a los revisores son posteriores al último commit con un veredicto que empieza por «Sin hallazgos», activa `gh pr merge --auto --rebase` con la cuenta de los hijos, también en los PR con rutas con dueño, que se fusionan cuando el dueño los aprueba desde la app de GitHub. Si falta un revisor, trae hallazgos o faltan las capturas, reanuda al hijo con `--resume` y se lo pide. Si la CI sale en rojo, o la sesión acaba sin PR y sin cambios, el ticket vuelve al hijo con el fallo, hasta 2 veces; a la tercera, pasa a la cola del dueño con su motivo (de momento, un fichero de `~/.local/state/orquestador/`; la cola de verdad la hace `arnes-orquestador-cola`). Las sesiones que no lanza el orquestador siguen como hoy (`CLAUDE.md:31-42`).

**Hecho cuando:** hay un test por regla en `tests/arnes/`: qué revisores piden las rutas de un PR; que un PR de pantallas sin capturas de `agent-browser` no recibe la fusión automática; el veredicto y que la llamada sea posterior al último commit; que un revisor que falta o trae hallazgos vuelve al hijo; que un PR con dueño también recibe la fusión automática; y que la CI en rojo y la sesión sin PR ni cambios vuelven al hijo dos veces y después van a la cola. `docs/plan.md:1095` dice que un PR de pantallas lleva sus capturas de `agent-browser` y no se fusiona sin ellas. El modo en seco, con un stream real de `~/.local/state/orquestador/`, dice qué haría con ese PR, y `make check` está en verde.

**Leer primero:** el ticket `arnes-orquestador` y su código en `scripts/arnes/orquestador/`; `docs/plan.md:696-720` (§7: qué revisa cada revisor); `.claude/agents/revisor-codigo.md:57-60` y `.claude/agents/revisor-evidencia.md:51-54` (la línea de veredicto); `CLAUDE.md:31-42` (cómo termina hoy un carril y cuándo activa la fusión automática); `docs/plan.md:505` y `:550`; `scripts/arnes/comun/despachador.ts:180` (lectura del stream); `docs/plan.md:1095` (`agent-browser`) y `docs/tickets/arnes-catalogo-iconos.md:20` (capturas en el PR, un ejemplo).

## Por qué

- **Muchos PR sin revisor.** Medido el 11-12-2026 en los registros de `~/.claude/projects/`, desde el 01-12-2026: 97 carriles de producto abrieron un PR, y en 62 la sesión principal no llamó nunca a `revisor-codigo` ni a `revisor-evidencia`. Hoy lo pide `CLAUDE.md` y nada lo comprueba.
- **Pantallas sin mirar.** Medido el 11-12-2026, desde el 06-12-2026, en los carriles de pantallas: los impl casi siempre usan `agent-browser` (pant-temas 5 de 5 sesiones, tare-examen-pantallas 7 de 7), pero tare-practica-pantallas en 1 de 2 y pant-pantalla-completa usó Playwright. Nada lo exige antes de fusionar: `docs/plan.md:1095` solo dice que es el navegador para mirar las pantallas.
- **Los atascos.** De la cola de la mañana del Despachador, hasta el 15-11-2026 ninguna entrada se debió a una CI en rojo (`docs/plan.md`, «Lo que pediste el 15-11-2026»). Desde el 04-12-2026, los hijos arreglan su CI solos casi siempre, cuando el orquestador los reanuda con el fallo. Este ticket hace automático lo que antes se hacía a mano.

## Decisiones del dueño (11-12-2026)

1. **Un PR se fusiona solo tras las puertas y un revisor.** Los revisores son los del propio hijo, `revisor-codigo` y `revisor-evidencia`, sin un Aprobador aparte. Sigue lo decidido el 13-11-2026: «La revisión la hace la propia sesión».
2. **Lo comprueba el programa, no el hijo.** El hijo no activa la fusión automática; la activa el orquestador cuando ve en el stream los revisores con buen veredicto.
3. **Los PR con rutas con dueño también reciben la fusión automática.** Esperan a que el dueño los apruebe en la app de GitHub, desde el móvil. Nada de `--admin`, ni del PC, ni de cambios en los rulesets. Cambia `CLAUDE.md:41` solo para las sesiones del orquestador.
4. **Los atascos vuelven al hijo hasta 2 veces.** Una CI en rojo, o parar sin PR y sin cambios, se reanuda con el fallo. A la tercera, a la cola del dueño con su motivo. Reabre «una CI en rojo, a la cola» del 13-11-2026 (era el ticket `noche-fallo-vuelve-al-agente`).
5. **Un PR de pantallas no se fusiona sin capturas de `agent-browser`** de las pantallas que cambia, en el PR (dueño, 11-12-2026: «No se testean pantallas con agent-browser»; se eligió exigirlo antes de fusionar).
6. **Qué revisor pide cada ruta** sale de plan §7. Un PR que no toca ninguna de esas rutas, como uno de solo tickets, se fusiona solo con la CI en verde.

## Dudas

**¿Cuántas veces le pide el orquestador al hijo la revisión que falta antes de mandar el ticket a la cola?** Respuesta (dueño, 11-12-2026): dos veces antes de la cola, con `MAXIMO_DE_REVISIONES = 2` y su propia cuenta, aparte de la de los atascos, tal como propone el ticket.
- **Hallazgo.** El ticket fija el tope de los atascos (CI en rojo, sesión sin PR ni cambios: 2 veces), pero no el de la revisión que falta (un revisor, un veredicto con hallazgos o las capturas).
- **Propuesta (recomendada).** El mismo, 2 veces y a la cola a la tercera: `MAXIMO_DE_REVISIONES = 2` en `scripts/arnes/orquestador/reglas-de-parada.ts:15`, con su propia cuenta, aparte de la de los atascos. Es lo que hace el PR.
- **Alternativa.** Un tope mayor (3 o 4), si un revisor con hallazgos suele necesitar más de dos vueltas; cambia solo la constante y su test.

**¿De dónde lee el orquestador la revisión: del stream de la sesión o de sus transcripts?** Respuesta (dueño, 11-12-2026): la revisión se lee de los transcripts de `~/.claude/projects/`, con los de sus subagentes, tal como propone el ticket, y no del stream.
- **Hallazgo.** El ticket dice «lee el stream de la sesión». Lo medido el 11-12-2026 son los transcripts de `~/.claude/projects/`: un revisor en segundo plano deja su informe en un mensaje posterior (`<agent-message>` o `<task-notification>`), y en tare-practica-pantallas (PR #310) las capturas las hizo un subagente, cuyo transcript está en `<sesión>/subagents/`. No está medido que el stream de `claude -p` traiga los informes en segundo plano ni las órdenes de los subagentes, y `~/.local/state/orquestador/` aún no existe, porque el orquestador no está instalado.
- **Propuesta (recomendada).** Los transcripts, con los de sus subagentes (`revision.ts`, `transcriptsDelCarril`), como hace el PR; el plan §11 dice el riesgo: si Claude Code cambia dónde deja el informe, el orquestador no lo ve y le pide al hijo que espere, hasta la cola.
- **Alternativa.** El stream, como dice el ticket: hace falta medir antes, con una sesión real del orquestador, que trae los informes en segundo plano y lo que hacen los subagentes.

**¿Las capturas tienen que ser posteriores al último commit del PR o al último que toca las pantallas?** Respuesta (dueño, 11-12-2026): posteriores al último commit que toca `src/interfaz/cliente/` o `src/interfaz/publico/`, tal como propone el ticket; las capturas se commitean aparte, fuera de `src/`.
- **Hallazgo.** El ticket dice «posteriores al último commit». Pero las capturas se commitean después de hacerlas, así que nunca serían posteriores al último commit del PR, que es el suyo; y en los carriles de pantallas medidos, los hijos commitean las capturas junto con el código.
- **Propuesta (recomendada).** Posteriores al último commit que toca `src/interfaz/cliente/` o `src/interfaz/publico/` (`revision.ts`, `faltasDeLasCapturas`), como hace el PR. El hijo commitea las pantallas, hace las capturas y las commitea aparte, fuera de `src/` (`CLAUDE.md`, «En una sesión del orquestador»; plan §17.2.1).
- **Alternativa.** Aceptar las capturas del mismo commit que el código: un hijo que lo commitea todo junto no tendría que repetir nada, pero el orquestador no sabría si las capturas son de la última versión de las pantallas.
