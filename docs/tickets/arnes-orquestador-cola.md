---
fase: impl
area: ARNES
depende: [arnes-orquestador-revision]
toca: [scripts/arnes/orquestador.ts, scripts/arnes/orquestador/, scripts/arnes/manana.ts, scripts/arnes/comun/diario-noche.ts, scripts/arnes/comun/ramas.ts, scripts/arnes/tickets.ts, tests/arnes/, .claude/skills/orquestador/, Makefile, CLAUDE.md, docs/plan.md, docs/tickets/arnes-orquestador-cola.md, docs/deuda-diseno.md]
modelo: opus
estado: hecho
---
# ARNES: la cola del dueño, el parte diario y el skill `/orquestador` para decidir desde el móvil

**Qué:** el orquestador guarda en `~/.local/state/orquestador/` la cola de lo que espera al dueño, cada entrada con su fecha. Entran tres cosas: las dudas de un carril (cada «Respuesta: pendiente.» que un hijo escribe en las «## Dudas» de su ticket, `CLAUDE.md:19`); los fallos que el hijo no arregla (tras sus 2 vueltas, un hook que lo niega o ninguna cuenta en 24 h); y los PR que esperan el visto bueno del dueño. Para cada duda, el orquestador lanza un `claude -p` corto en Opus, con la cuenta de los hijos, que lee el ticket, lo ya decidido (plan, área y tickets) y la duda. Ese `claude -p` deja en la cola una pregunta que se entiende sola, con 2 a 4 opciones: la recomendada primero, cada una con su porqué y su fuente. La orden `responder <ticket> "<texto>"` anota la respuesta en la cola; cuando el ticket tiene todas sus entradas respondidas, el servicio reanuda al hijo con `--resume` y las respuestas, para que las escriba como «Respuesta (dueño, <fecha>): …» y siga (decisión 8). La orden `parte` calcula sin IA, desde el último parte: los PR fusionados; los carriles abiertos y su punto; los tickets que han quedado listos; la cola, con lo que lleva esperando cada entrada; el gasto de cada ticket (hijo y subagentes, en dólares equivalentes); y la cuota de cada cuenta (si está agotada y cuándo vuelve). Guarda cada parte y sustituye a `make manana`. El skill `.claude/skills/orquestador/` es para la conversación del día, que el dueño abre desde el móvil con Remote Control, en `/home/florin` y en Haiku. La conversación hace esto: empieza pidiendo el parte; vigila solo la cola, con Monitor, y avisa al móvil; pregunta cada entrada con AskUserQuestion; y pasa la respuesta con `responder`. Para entrevistas y diseño cambia a `/model opus` y usa `/grill-tickets`. Nunca escribe en el repo ni en los carriles. El dueño enlaza el skill una vez en `~/.claude/skills/orquestador`, con el bloque `sh` del PR.

**Hecho cuando:** hay un test por regla en `tests/arnes/`: qué entra en la cola y qué no; la petición al Opus (con sus fuentes) y el formato de la pregunta que deja; que `responder` anota la respuesta y que el servicio reanuda la sesión de ese ticket con las respuestas cuando las tiene todas; y el parte con datos de prueba (fusionado, en marcha, cola, gasto y cuota). El parte en seco funciona con los datos reales de `~/.local/state/orquestador/`. El skill tiene un frontmatter válido (`name` y `description`). `make check` está en verde. La prueba real es la primera conversación del día tras fusionar.

**Leer primero:** los tickets `arnes-orquestador` y `arnes-orquestador-revision`, y su código en `scripts/arnes/orquestador/`; `scripts/arnes/comun/estado-tickets.ts:157` (`dudasDelTicket`); `docs/tickets/_plantilla.md:33-45` (el formato de las dudas); `scripts/arnes/manana.ts` y `scripts/arnes/comun/diario-noche.ts` (lo que sustituye el parte); `docs/plan.md:331-345` (el coste bueno es el de `modelUsage` del `result`); y las decisiones de abajo.

## Por qué

- **La conversación que vigilaba era cara.** Medido el 11-12-2026, desde el 01-12-2026: la conversación que hacía de orquestador gastó 323 $ de 740 $.
  - Los turnos del dueño costaron 123 $.
  - Los avisos de vigilancia, 51 $ en 991 turnos, porque llegaba cualquier hito de cualquier hijo y cada turno releía un contexto medio de 126 k tokens en Opus.
- **El dueño solo necesita las decisiones, los fallos y los PR que esperan su visto bueno.** Con la cola, la conversación del día solo despierta por eso. Va en Haiku, que cuesta la quinta parte que Sonnet y la vigésima que Opus en la lectura de caché, y empieza cada día desde un parte sin IA en vez de una nota de relevo.

## Decisiones del dueño (11-12-2026)

1. **El dueño decide desde el móvil, en una conversación de Claude.** Arranca Remote Control él mismo cuando quiere hablar; no es un servicio. Abre una conversación nueva cada día: Haiku para vigilar y responder, y Opus solo para entrevistas y diseño.
2. **Los avisos, solo en la conversación.** Sin conversación abierta, la cola espera. Nada de servicios de avisos de fuera ni de la app de GitHub.
3. **La conversación vigila solo la cola** y avisa al móvil. Nunca cada commit ni cada hito.
4. **Opus prepara cada duda, en un `claude -p` corto** con la cuenta de los hijos. La conversación del día, en Haiku, la enseña tal cual. Opus solo se paga en esa lectura.
5. **El parte, al abrir la conversación.** Lo calcula el programa sin IA. Lleva lo fusionado y lo que está en marcha, la cola, el gasto por ticket y la cuota de cada cuenta. Se guarda cada uno, para el historial.
6. **El skill vive en el repo, enlazado una vez por el dueño.** Así está versionado junto al programa. La conversación se arranca fuera del repo, para no cargar en cada turno el `CLAUDE.md` de los carriles.
7. **Tres tickets seguidos, en Opus.** Este es el último. Los anteriores son `arnes-orquestador` y `arnes-orquestador-revision`.
8. **`responder` solo anota; el servicio reanuda** (11-12-2026). La orden `responder` escribe la respuesta en `cola.jsonl` y nada más. El servicio mira la cola cada 30 s y, cuando un ticket tiene todas sus entradas respondidas, lo pone en marcha y reanuda al hijo con `--resume` y las respuestas. Porqué: un solo programa escribe el estado (`estado.json`), así que la conversación del día no choca con el servicio; y el hijo recibe todas las respuestas de una vez, en vez de seguir a medias con la primera.
