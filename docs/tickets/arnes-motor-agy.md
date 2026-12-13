---
fase: impl
area: ARNES
depende: [arnes-relevo-programa]
toca: [AGENTS.md, .agents/, scripts/arnes/agy/, scripts/arnes/orquestador/, scripts/arnes/orquestador.ts, .claude/hooks/, tests/arnes/, .github/CODEOWNERS, knip.json, CLAUDE.md, docs/plan.md, docs/tickets/arnes-motor-agy.md]
modelo: opus
estado: abierto
---
# Cuando no queda cuenta de Claude, el orquestador lleva los tickets con agy (Antigravity: Gemini y, si se agota, Claude/GPT)

**Qué:** el orquestador gana un segundo motor, la CLI de Antigravity (`agy -p`, con la suscripción Google AI Pro del dueño), que entra solo cuando no queda ninguna cuenta de Claude. Hoy, en ese caso, el servicio espera al reinicio (`scripts/arnes/orquestador/marcha.ts`, «todas las cuentas agotadas; espero hasta las …»). Con este ticket, en vez de esperar, lanza `agy` usando primero el grupo de cuota de Gemini (`Gemini Models`) y, si se agota ese grupo, el grupo de otros proveedores (`Claude and GPT models`), eligiendo siempre el modelo según el ticket y el rol (un modelo ligero del grupo activo para tickets normales, revisores y subagentes; el modelo alto solo para `modelo: opus` o tras 2 relevos sin avanzar, como `modeloDeLaMarcha`). `agy` puede seguir un carril que paró Claude o empezar cualquier ticket listo, también los `ARNES`, y lo lleva hasta el PR. Lo vigilan las mismas guardas que a Claude:
- `agy` lee un `AGENTS.md` corto que remite a `CLAUDE.md`, con una tabla de lo que cambia con `agy`;
- `.agents/hooks.json` llama a un solo adaptador, en `scripts/arnes/agy/`, que traduce la entrada de `agy` al formato de Claude Code, llama al mismo hook de `.claude/hooks/` y traduce su respuesta;
- los revisores los lanza el servicio, en sesiones de `agy` aparte, de solo lectura y con el modelo ligero, con el texto de `.claude/agents/revisor-*.md`; en segundas pasadas tras arreglos, `revisor-codigo` recibe solo el diff de corrección y `revisor-evidencia` no se repite si el arreglo no tocó textos, umbrales ni ficheros de evidencia;
- `CLAUDE.md`, `AGENTS.md` y la petición del orquestador incorporan para ambos motores las pautas de ahorro de cuota medidas el 13-12-2026: pre-comprobación rápida (`prettier --write`, `tsc --noEmit`, `eslint`, `knip`) antes del `make check` completo, lectura por tramos alrededor de `fichero:línea` en vez de ficheros enteros, y agrupación de ediciones/lecturas para reducir turnos.

**Hecho cuando:**
- `make check` pasa en verde.
- `tests/arnes` comprueba con entradas grabadas de `agy` real:
  - el adaptador con cada hook;
  - la elección del motor: `agy` solo sin cuenta de Claude, y si vuelve una, `agy` acaba su sesión;
  - la elección de modelo y grupo de cuota de `agy`: primero `Gemini Models` y, cuando se agota, `Claude and GPT models`; en ambos grupos, modelo ligero por defecto y en revisores/subagentes, y modelo alto solo en `modelo: opus` o tras 2 relevos sin avanzar;
  - la lectura de `agy usage --json` (`gemini-5h`/`gemini-weekly` y `3p-5h`/`3p-weekly`) y la espera solo cuando se agotan las cuentas de Claude y los dos grupos de cuota de `agy`;
  - la revisión que lanza el servicio, incluida la segunda pasada acotada (`revisor-codigo` sobre el diff de corrección y omitir `revisor-evidencia` si el arreglo no tocó evidencia);
  - las capturas leídas del registro de `agy`;
  - el aviso de relevo a los 145 k.
- La prueba real con `agy` instalado, en copias desechables fuera de los carriles, muestra que `agy`:
  - no puede escribir en otro carril;
  - no puede hacer `git push` ni `gh pr create` con la comprobación de la fase en rojo;
  - no termina sin la nota de relevo cuando pasa del umbral.

  La salida de esa prueba va en el cuerpo del PR.
- `make orquestador EN_SECO=1` dice «agy» y su modelo cuando no queda cuenta de Claude.

**Leer primero:**
- `docs/plan.md`:
  - §5, los hooks y el relevo: `git grep -n "145 k" -- docs/plan.md`, hacia la línea 418;
  - §6, «El orquestador» (línea 630) y «La revisión» (líneas 658-664);
  - §7, los subagentes (línea 698).
- En `scripts/arnes/orquestador/`:
  - `cuentas.ts` y `seleccion.ts` (`modeloDeLaMarcha`);
  - `procesos.ts`: `tokensDeLosHijos`, `lanzarClaude` y `transcriptsDelCarril`;
  - `marcha.ts`: `PETICION`, `argumentosDeLaSesion` y la espera sin cuentas;
  - `stream.ts`, `revision.ts` y `reglas-de-parada.ts`.
- `.claude/settings.json`, la lista de hooks.
- La documentación de `agy`:
  - https://antigravity.google/docs/cli/headless/
  - https://antigravity.google/docs/cli/reference/
  - https://antigravity.google/docs/hooks/
  - https://antigravity.google/docs/customization-discovery/
- `agy` está en `~/.local/bin/agy`, con la sesión del dueño ya iniciada.

## Por qué

El 12-12-2026 el servicio esperó sin ninguna cuenta de Claude tres veces (`journalctl --user -u orquestador.service`, «todas las cuentas agotadas»): de 12:38 a 16:20, de 18:16 a 21:20 y de 22:19 a 02:20. En total, casi 11 de las 24 horas, con los tickets listos parados. Ese día:
- `oauth-token-2` estaba agotada hasta el lunes 14-12;
- `oauth-token-3` estaba bloqueada por su organización;
- `oauth-token` duraba alrededor de una hora por ventana de 5 h.

El dueño tiene una suscripción Google AI Pro que da cuota en Antigravity y que hoy no se usa.

**Medición real del 13-12-2026 con `agy`:** cerrar `plan-acept-parametros` + 2 revisores + PR #341 usando `gemini-4-neon-high` en todo (y heredado por los dos subagentes revisores) consumió ~28 % de la ventana de 5 h (`gemini-5h`, 71,5 % restante) y ~8 % de la semanal (`gemini-weekly`, 92 % restante). El propio `agy usage --json` confirma que la cuota se consume de forma proporcional al coste de los tokens, por lo que usar el modelo más caro para revisores, lecturas largas, pre-checks repetidos y tickets normales agotaría la ventana en ~3 carriles.

## Decisiones del dueño (13-12-2026)

1. **`agy` es un relevo cuando no queda cuenta de Claude, no un reparto fijo.** Claude sigue haciendo la mayor parte del trabajo, y el servicio no se para cuando se agotan sus cuentas.
2. **Va directo a este ticket, sin una prueba previa medida.** Lo que no se sabe de `agy` (el formato de sus hooks, sus tokens en el stream, sus subagentes) se mide dentro del ticket, con `agy` real.
3. **Las mismas guardas que en Claude, como hooks de `agy`.** Son las de `proteger-rutas`, `bloquear-config`, el guardia del push, el formateo y el relevo. La CI, CODEOWNERS y los rulesets siguen protegiendo `main` igual.
4. **`agy` hace el ticket entero, hasta el PR.** Hace los commits, el `git push -u origin HEAD` y el `gh pr create --fill`, con la misma cuenta de GitHub que los hijos de Claude. No activa la fusión automática: la activa el servicio (`docs/plan.md:662`). El adaptador niega a `agy`, como a Claude, `gh pr merge`, `--admin`, aprobar un PR y tocar los rulesets.
5. **Si vuelve una cuenta de Claude mientras trabaja `agy`, `agy` acaba su sesión.** Hace commit y deja la nota de relevo, y Claude sigue en la vuelta siguiente, con la petición de `arnes-relevo-programa`. No se corta a nadie a medias.
6. **Orden de grupos de cuota en `agy` y reparto por ticket y rol (actualizado 13-12-2026 tras medir `agy`):** primero usa el grupo `Gemini Models` (`gemini-4-carbon-medium` o `gemini-4-neon-low` para tickets normales, revisores y subagentes; `gemini-4-neon-high` solo para `modelo: opus` o tras `RELEVOS_SIN_AVANZAR_A_OPUS` relevos sin avanzar). Cuando se agota la cuota de Gemini, pasa automáticamente al grupo `Claude and GPT models` con el mismo reparto en constantes a partir de `agy models` (p. ej. `claude-sonnet-5-5-medium` para tickets normales, revisores y subagentes; `claude-opus-5-5-high` solo para `modelo: opus` o tras 2 relevos sin avanzar).
7. **`agy` coge cualquier ticket listo, también los `ARNES`.** Un PR del arnés hecho por `agy` espera, como siempre, tu aprobación en GitHub.
8. **Los revisores los lanza el servicio, no el hijo, con re-revisión acotada.** Cuando el hijo de `agy` abre el PR, el servicio lanza en una sesión de `agy` aparte, de solo lectura y con el modelo ligero, cada revisor que piden las rutas (`docs/plan.md:660`), con el texto de `.claude/agents/revisor-*.md`, y guarda su informe. Si el informe no empieza por «Sin hallazgos», reanuda al hijo con él (`agy --conversation <id>`), hasta 2 veces; a la tercera, el ticket va a la cola. En las pasadas siguientes, `revisor-codigo` revisa solo el diff de corrección (no el PR entero desde cero) y `revisor-evidencia` no se relanza si el arreglo no tocó `features/`, `config/parametros/`, `config/peticion-ia.md`, textos de interfaz ni umbrales pedagógicos. Así no depende de que el hijo se acuerde (en 62 de 97 carriles de Claude no llamó a ninguno, `docs/plan.md:658`) y se evita multiplicar la cuota.
9. **Un `AGENTS.md` corto que remite a `CLAUDE.md`, más pautas de ahorro de cuota en ambos.** `AGENTS.md` lleva la tabla de lo que cambia con `agy` (no hay `EnterWorktree` ni `AskUserQuestion`, los revisores los lanza el servicio y las dudas van a «## Dudas» del ticket). Tanto `CLAUDE.md` como `AGENTS.md` y la petición del orquestador (`marcha.ts`) añaden tres reglas de ahorro válidas para Claude y `agy`:
   - pasar una pre-comprobación rápida (`prettier --write`, `tsc --noEmit`, `eslint`, `knip`) antes del `make check` / `make check-aceptacion` completo;
   - leer solo los tramos alrededor de `fichero:línea` al aplicar hallazgos de revisión o editar ficheros largos, evitando cargar ficheros enteros innecesariamente;
   - agrupar lecturas y ediciones para reducir el número de turnos (el coste del historial crece con cada vuelta).
10. **`AGENTS.md` y `.agents/` llevan dueño en `.github/CODEOWNERS`,** como el resto del arnés.
11. **Un solo adaptador para los hooks.** Traduce la entrada de `agy` (sus nombres de herramienta y su JSON) a la de Claude Code y llama al mismo hook de `.claude/hooks/`. Un cambio de hook vale así para los dos motores. Como los de Claude, los hooks de `.agents/hooks.json` apuntan a la carpeta principal.
12. **La prueba real con `agy` va en el «Hecho cuando».** La documentación no deja claro si un hook de `agy` niega con un código de salida o con un JSON (https://github.com/google-antigravity/antigravity-cli/issues/548 avisa de que `-p` puede saltarse permisos). Una guarda mal traducida lo dejaría pasar todo sin que nadie lo viera.
13. **Control de las dos cuotas de `agy` (`agy usage --json`):** el servicio lee ambos grupos de cuota: `Gemini Models` (buckets `gemini-5h` y `gemini-weekly`) y `Claude and GPT models` (buckets `3p-5h` y `3p-weekly`). Si se agota el de Gemini, sigue con el grupo de Claude/GPT; solo cuando se agotan las cuentas directas de Claude y los dos grupos de `agy`, espera hasta el primer `reset_time` disponible (de Claude o de cualquiera de los dos grupos de `agy`). No se activa `useG1Credits`, porque esos créditos del plan del dueño pueden hacer falta para otra cosa.
14. **En impl, los cuerpos y los tests unitarios los escribe un subagente de `agy` con el modelo ligero del grupo activo** (el Gemini ligero o el Sonnet de `agy`), como hace Claude con el `implementador` en Sonnet. Si `agy` no tiene subagentes o no deja elegir su modelo, el hijo los escribe él mismo y lo dice en el PR.
15. **El relevo de `agy` salta a los mismos 145 k tokens,** medidos en su stream por el adaptador, con la misma nota en `reports/relevo.md`. Si el stream de `agy` no da los tokens, el carril lo apunta como duda en este ticket.
16. **Es un solo ticket en Opus,** aunque llegue a 10 rutas.
17. **Depende de `arnes-relevo-programa`.** Ese ticket toca `marcha.ts` y es el que pasa la nota de relevo y el estado del carril a la sesión siguiente, de Claude o de `agy`.
18. **Todas las mejoras de ahorro de cuota van dentro de este ticket (13-12-2026):** en vez de abrir un carril `ARNES` aparte que se solape con `arnes-relevo-programa`, el dueño confirmó incluir aquí el reparto de modelos de `agy` y las mejoras de flujo/re-revisión acotada para `AGENTS.md`, `CLAUDE.md` y `scripts/arnes/orquestador/`.
19. **Relevo entre las dos cuotas de `agy` (13-12-2026):** al comprobar `agy usage --json`, `agy` tiene una cuota separada para Google (`Gemini Models`, `gemini-5h`/`gemini-weekly`) y otra para terceros (`Claude and GPT models`, `3p-5h`/`3p-weekly`). Cuando se agote la de Google, el servicio sigue con el grupo de otros proveedores antes de esperar al reinicio.
