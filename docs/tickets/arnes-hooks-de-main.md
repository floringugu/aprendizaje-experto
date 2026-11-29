---
fase: impl
area: ARNES
depende: [arnes-area-juguete]
toca: [.claude/settings.json, scripts/arnes/comun/raiz.ts, scripts/arnes/comun/checkout.ts, scripts/arnes/comun/anuncio-carril.ts, scripts/arnes/despachador.ts, scripts/arnes/comun/despachador.ts, .claude/hooks/, tests/arnes/, CLAUDE.md, docs/plan.md]
estado: hecho
---
# Los hooks de un carril se cargan desde la carpeta principal: solo hay una copia del arnés en marcha

**Qué:** paso 5a del rediseño del arnés (decisión Q26). `.claude/settings.json:13-132` llama a cada hook con `$CLAUDE_PROJECT_DIR`, que en un carril es el carril: cada carril ejecuta su copia del arnés, la de la base de su rama, y un arreglo del arnés no llega a los carriles abiertos. Con este ticket, los hooks se cargan por la ruta absoluta de la carpeta principal, también en los carriles ARNES. El carril se sigue sabiendo por el `cwd` de la entrada del hook (`scripts/arnes/comun/checkout.ts:41-45`), y `RAIZ` (`scripts/arnes/comun/raiz.ts:4`) pasa a ser la carpeta principal en todos. Si un hook se rompe en `main`, lo arregla el dueño desde su terminal.

**Hecho cuando:** `.claude/settings.json` no nombra `$CLAUDE_PROJECT_DIR`; una sesión de carril ejecuta los hooks de la carpeta principal y escribe en sus registros (`.claude/registro-*.jsonl`), con el carril que le toca; los hooks que miran el checkout siguen mirando el del carril, con tests; `CLAUDE.md` y el plan §5 y §6 lo dicen, con qué hacer si un hook se rompe en `main`; `make check` da verde.

**Leer primero:** `.claude/settings.json`; `scripts/arnes/comun/raiz.ts`; `scripts/arnes/comun/checkout.ts:1-60`; quién usa `RAIZ` (`git grep -l "RAIZ" -- .claude/hooks scripts/arnes`).

## Por qué

- Causa 4 de la auditoría de las tres fábricas (28-11-2026): el arnés viaja en las mismas ramas que el producto.
- Medida de los PR con `--admin` (28-11-2026): 13 de los 52 tocaron el arnés.
