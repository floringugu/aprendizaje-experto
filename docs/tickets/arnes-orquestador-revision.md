---
fase: impl
area: ARNES
depende: [arnes-orquestador]
toca: [scripts/arnes/orquestador/, tests/arnes/, CLAUDE.md, docs/plan.md, docs/tickets/arnes-orquestador-revision.md]
modelo: opus
estado: abierto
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
