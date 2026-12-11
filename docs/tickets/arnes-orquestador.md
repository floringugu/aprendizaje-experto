---
fase: impl
area: ARNES
depende: []
toca: [scripts/arnes/orquestador/, scripts/arnes/orquestador.ts, scripts/arnes/comun/anuncio-carril.ts, scripts/arnes/despachador.ts, scripts/arnes/aprobar.ts, scripts/arnes/manana.ts, scripts/arnes/comun/despachador.ts, scripts/arnes/comun/aprobados.ts, scripts/arnes/comun/diario-noche.ts, scripts/arnes/comun/fases.ts, scripts/arnes/comun/tickets.ts, tests/arnes/, Makefile, CLAUDE.md, docs/plan.md, docs/tickets/_plantilla.md, docs/tickets/arnes-orquestador.md, docs/tickets/arnes-orquestador-revision.md, docs/tickets/arnes-orquestador-cola.md]
estado: hecho
---
# ARNES: el orquestador, siempre encendido, lanza y reanuda solo cada ticket listo

**Qué:** rehace el Despachador parado (plan §6, «Noche desatendida») como un programa siempre encendido en `scripts/arnes/orquestador/`. Corre como servicio de usuario de systemd, con las cuentas de Claude de los hijos (los tokens de `~/.config/claude-hijos/`, que no son la del `/login` del dueño) y la cuenta de GitHub de los hijos, `floringugu757-lgtm`. Cada pocos minutos trae `origin`. Para cada ticket listo en `origin/main` que no se solape en `toca` con un carril abierto, abre su carril y lanza `claude -p`, sin tope de carriles a la vez. Dos de la misma fase, solo si `make juguete` acaba con ✓. Orden: primero los ARNES, después el que lleva más tiempo en `main`. El frontmatter de los tickets gana el campo opcional `modelo` (`sonnet` u `opus`); sin él, Sonnet con esfuerzo high. Un ticket con dos relevos sin avanzar sube a Opus. Este ticket pone `modelo: opus` en `arnes-orquestador-revision` y `arnes-orquestador-cola`. Si una cuenta llega a su límite, sigue con la otra; con las dos agotadas, espera al `resetsAt` del stream y reanuda con `--resume`. Aplica las reglas de parada de `queHacer` y retira el carril cuando GitHub dice que su PR está fusionado. Guarda su estado en `~/.local/state/orquestador/`. No toca los carriles que no abrió él ni lanza un ticket que ya tiene carril. Quita `make aprobar`, la lista de aprobados y la ventana nocturna. Deja en `fases.ts` Sonnet con esfuerzo high en todas las fases. Añade un modo en seco y un `make orquestador-instalar` que instala el servicio: lo ejecuta el orquestador tras fusionar, no el carril. Reescribe la «Noche desatendida» del plan y su línea de `CLAUDE.md`.

**Hecho cuando:** hay un test por regla en `tests/arnes/`: qué tickets listos se lanzan y en qué orden; los solapes y `make juguete`; el modelo del campo y la subida a Opus; el cambio de cuenta y la espera al reinicio; que no lanza un ticket con carril ni toca carriles ajenos; y las reglas de parada. `npm run tickets` acepta `modelo` con sus dos valores y rechaza cualquier otro. El modo en seco (por ejemplo, `make orquestador EN_SECO=1`) lee el `origin/main` real y dice qué lanzaría, con qué modelo y con qué cuenta, sin abrir nada. `make check` está en verde. La prueba real llega tras fusionar: el orquestador instala el servicio, y su primera vuelta lleva un ticket hasta su PR fusionado.

**Leer primero:** `docs/plan.md:626-668` («Noche desatendida», lo que se rehace) y `:331-345` (`claude -p` sin nadie delante: el tope de 10 minutos y `rate_limit_event` con `resetsAt`); `scripts/arnes/despachador.ts` entero; `scripts/arnes/comun/despachador.ts:64` (`queHacer`) y `:118-240`; `scripts/arnes/comun/estado-tickets.ts:86-160` (listo y solapes); `scripts/arnes/comun/worktrees.ts:70` (abrir) y `:173` (retirar); `scripts/arnes/comun/tickets.ts:18` y `:88` (las claves del frontmatter); `scripts/arnes/comun/fases.ts:66`; y las decisiones de abajo.

## Por qué

- **Lo mecánico lo hacía una conversación cara.** Medido el 11-12-2026 con los registros de `~/.claude/projects/`, desde el 01-12-2026: 740 $ equivalentes de API.
  - La conversación que hacía de orquestador gastó 323 $ (44 %), con un contexto medio de 126 k tokens:
    - 82 $ en 54 compactaciones;
    - 65 $ en 47 despertares programados;
    - 51 $ en 991 avisos de vigilancia.
  - Los hijos en Sonnet gastaron 229 $, sus subagentes 110 $ y los hijos en Opus 79 $.
  - Casi todo lo que hacía esa conversación es mecánico: lanzar, reanudar, cambiar de cuenta y mirar PR.
- **Los scripts se perdieron.** Desde el 04-12-2026 se lanzaba a los hijos con scripts sueltos que vivían en `/tmp`. Se perdieron en un reinicio el 11-12-2026 y hubo que recuperarlos del historial de la conversación.
- **La noche desatendida está parada** desde el 28-11-2026 (`docs/plan.md:626`).

## Lo medido que el programa reutiliza

Así se lanzaba a los hijos del 04 al 11-12-2026, con resultado:
- **Cómo se lanza:** `claude -p "<petición>" --model <m> --effort high --permission-mode auto --output-format stream-json --verbose`, con `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0`.
- **Entorno limpio:** sin las variables de una sesión de Claude que lo lance (`CLAUDECODE`, `CLAUDE_CODE_SESSION_*`, `CLAUDE_CODE_OAUTH_TOKEN`…).
- **La petición:** «Haz el ticket de este carril hasta abrir su PR. No hay nadie delante: no preguntes; si necesitas una decisión del dueño, termina con la marca de decisión pendiente del arnés.»
- **Qué cuenta usar:** antes de lanzar, una sonda barata en Haiku («Responde solo: ok») dice qué cuenta responde.
- **El corte por límite:** se ve en el `result` («hit your … limit», «usage limit», «rate limit»). Se reanuda con «La sesión se cortó por el límite de la cuenta. Sigue con el encargo donde lo dejaste.» y `--resume <session_id>`, con la otra cuenta. El stream trae también `rate_limit_event` con `resetsAt` (plan §5).

## Decisiones del dueño (11-12-2026)

1. **Un programa en el repo, siempre encendido, y no una conversación.** Lanza, reanuda y encadena sin IA. El dueño decide desde el móvil, en una conversación aparte (`arnes-orquestador-cola`). Motivo: lo mecánico costaba el 44 % («## Por qué»).
2. **Lanza todo ticket listo, sin lista de aprobados.** La aprobación del dueño es la entrevista de cada ticket, como desde el 04-12-2026. Se quitan `make aprobar` y `~/.config/aprendizaje-experto/aprobados`. Reabre lo acordado el 13-11 y el 15-11-2026 (`docs/plan.md:637-640`).
3. **Siempre encendido: la cuota, lo antes posible.** Servicio de usuario de systemd, como la app (`aprendizaje-experto.service`), sin ventana nocturna. Siguen las reglas de batería del 13-11-2026: ningún ticket nuevo por debajo del 30 %, y al 15 % se para. El bloqueo de la tapa lo sigue poniendo el dueño, con `sudo`.
4. **Sin tope de carriles a la vez.** Solo frenan los solapes de `toca` y, en la misma fase, `make juguete`. Reabre el «un solo carril» del 13-11-2026. La documentación no dice cuántas sesiones aguanta una cuenta a la vez.
5. **Orden: primero ARNES, después antigüedad en `main`.** Los ARNES desbloquean al resto.
6. **El modelo lo decide el ticket.** Campo opcional `modelo`, que fija la entrevista del ticket. Sin él, Sonnet con esfuerzo high; tras dos relevos sin avanzar, Opus. `fases.ts:69` (Opus con esfuerzo xhigh en impl) se quedó viejo: el dueño decidió Sonnet el 04-12-2026.
7. **Las cuentas de los hijos.** Los tokens de `~/.config/claude-hijos/` (hoy `oauth-token`, `oauth-token-2` y `oauth-token-3`), nunca el `/login` del dueño. Al límite de una, la siguiente; agotadas todas, espera al reinicio y reanuda. Una cuenta que falla por otra cosa que el límite (el 11-12-2026, `oauth-token-3`: «Your organization has disabled Claude subscription access for Claude Code») se salta y va a la cola del dueño. En GitHub, `floringugu757-lgtm`. Nunca `--admin`, nunca aprobar un PR, nunca la cuenta del dueño.
8. **Los carriles que no abrió, ni los toca.** Los carriles abiertos cuando llegue el programa acaban con los scripts de ahora.
9. **Se da por bueno en seco y luego de verdad.** El ticket se cierra con tests y el modo en seco. La primera vuelta real, tras fusionar, la vigila el orquestador; si falla, va a la cola del dueño.
10. **Tres tickets seguidos, en Opus.**
    - Este, el núcleo.
    - `arnes-orquestador-revision`: los revisores comprobados y los atascos.
    - `arnes-orquestador-cola`: la cola del dueño, el parte y el skill `/orquestador`.
