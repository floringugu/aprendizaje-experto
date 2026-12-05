---
fase: impl
area: ARNES
depende: []
toca: [docs/plan.md, .prettierignore, .claude/skills/web-design-guidelines/, .claude/skills/agent-browser/, docs/tickets/arnes-diseno.md]
estado: hecho
---
# ARNES: el plan con el estilo y la fuente nuevos, y los skills para revisar las pantallas

**Qué:** el plan pasa a decir lo que el dueño decidió el 05-12-2026 sobre la interfaz. En el §17 (`git grep -n "^## 17" -- docs/plan.md`), la maqueta de referencia pasa a ser `docs/areas/PANT/maquetas/` con `docs/areas/PANT/DESIGN.md`, en vez del enlace del 20-10-2026. Las hace `pant-maquetas` y valen desde que el dueño las aprueba en su PR. El estilo del §17.1 pasa de Frutiger Aero a la base de jellykit.site con el toque de juego. La fuente del §17.2 y la fila «Interfaz (20-10-2026)» de la tabla de decisiones (`git grep -n "Selawik" -- docs/plan.md`) pasan de Selawik a Inter, y `agent-browser` pasa a ser el navegador para mirar las pantallas. Además instala en `.claude/skills/` dos skills: `web-design-guidelines`, de `vercel-labs/agent-skills`, y el de `agent-browser`, de `vercel-labs/agent-browser`. Los dos se leen enteros antes de instalarlos, se fijan a un commit y se apuntan con su licencia. No toca la línea «Interfaz web local» ni «sin framework» del §17.1: el framework espera a su propio ticket.

**Hecho cuando:** `git grep -n "Frutiger\|Selawik" -- docs/plan.md` solo da las líneas que cuentan la historia, con su fecha; el §17 enlaza las maquetas y `DESIGN.md` del repositorio; los dos skills están en `.claude/skills/`, con el commit, la licencia y el SHA-256 de cada fichero en «## Origen de los skills», abajo; el plan dice cuándo se usa `web-design-guidelines` y qué pasa con lo que encuentra, y `make check` da verde.

**Leer primero:** el plan §17.1 y §17.2 (`git grep -n "^### 17.[12]" -- docs/plan.md`) y la tabla de decisiones (`git grep -n "Selawik" -- docs/plan.md`); `docs/tickets/pant-maquetas.md`, sus decisiones; los README de los dos repositorios de los skills.

## Por qué

El dueño cambió el estilo y la fuente de la interfaz el 05-12-2026 (`docs/tickets/pant-maquetas.md`, decisiones 2 y 3), y el plan sigue diciendo Frutiger Aero y Selawik en el §17.1, el §17.2 y la tabla de decisiones. Un carril de producto no puede escribir el plan, así que lo cambia este. Los skills hacen falta porque el navegador de Playwright ya no funciona en las sesiones de este equipo y `docs/areas/PANT.md` lo nombra para comparar las pantallas con la maqueta.

## Decisiones del dueño (05-12-2026)

1. **El estilo del §17.1.** Papel cálido de fondo, tinta casi negra, Inter en pesos altos, bordes finos, bloques de colores pastel, botones oscuros y una barra de pestañas abajo, con la banda de color del feedback como toque de juego. No se copia ninguna marca. El detalle está en `docs/areas/PANT/DESIGN.md`. La accesibilidad del §17.1 no cambia.
2. **La fuente del §17.2: Inter.** Licencia SIL OFL 1.1. La sirve el servidor desde `src/interfaz/publico/fuentes/`, con su `LICENSE.txt`, y sin CDN. Lo de Selawik se queda como historia, con su fecha.
3. **`web-design-guidelines` entra en el «Hecho cuando» de `pant-pantallas`, `pant-pantallas-material` y `pant-cierre`.** Cada hallazgo se arregla o se justifica en el PR. Si choca con el §17, manda el §17.
4. **`agent-browser` es el navegador para mirar las pantallas.** Sustituye al de Playwright, que dejó de funcionar. Lo instala el dueño, global y fuera del repositorio, así que no es una dependencia del proyecto.
5. **Los dos skills van en el repositorio,** en `.claude/skills/`, y no en la carpeta personal del dueño. Así los tienen todos los carriles.
6. **El framework no se decide aquí.** La línea «Interfaz web local» y «sin framework» se quedan como están hasta el ticket que decida el framework.

## Origen de los skills

Los dos se leyeron enteros antes de instalarlos (05-12-2026) y se copiaron sin cambios.

### `web-design-guidelines`

- Origen: https://github.com/vercel-labs/agent-skills, carpeta `skills/web-design-guidelines/`. Commit `5a37a6329fbad3666c3207392a6a7c0110e92efb` (HEAD del 05-12-2026); la carpeta no cambió desde el commit `53b6e3ddf96b3fa83af97b1783ed805b582ad3a7`.
- Licencia: MIT, según el apartado «License» de su README. El repositorio no trae fichero `LICENSE`, y por eso no hay ninguno junto al skill.
- El `SKILL.md` ya fija sus reglas a `vercel-labs/web-interface-guidelines` en el commit `434b7f91364665f2f733b310ec54809bf8f37937` y no las pide a la red.
- No se copió `skills/web-design-guidelines.zip`, que es el mismo contenido empaquetado.

| Fichero | SHA-256 |
|---|---|
| `.claude/skills/web-design-guidelines/SKILL.md` | `360b1240acfffa95e76373db9f837a1f28aba8f6d4c361e3d588be0eaefaa070` |
| `.claude/skills/web-design-guidelines/references/command.md` | `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234` |

### `agent-browser`

- Origen: https://github.com/vercel-labs/agent-browser, carpeta `skills/agent-browser/`. Commit `75dc0cc047a46c2885b438db46a81c7160af1e18` (HEAD del 05-12-2026); el `SKILL.md` es el del commit `4720bc3dd73f2c8f7c84f415adfa560330b924c4`.
- Licencia: Apache-2.0; su `LICENSE` está junto al skill.
- El `SKILL.md` es solo un aviso: las instrucciones de uso las da el CLI (`agent-browser skills get core`), que hay que tener instalado y cuyo contenido cambia con su versión. Trae `allowed-tools: Bash(agent-browser:*)` y `hidden: true`.

| Fichero | SHA-256 |
|---|---|
| `.claude/skills/agent-browser/SKILL.md` | `7d46deeb0101e84f8d70fd2e5cd18e3b6017edfb973607ff23e95e22c92ce73e` |
| `.claude/skills/agent-browser/LICENSE` | `014bb31e83d5c2e76aea1cc6e82217346ab41362f32cb355ad0f5c10aa0aeaff` |
