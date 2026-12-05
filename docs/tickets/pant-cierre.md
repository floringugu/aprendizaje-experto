---
fase: impl
area: PANT
depende: [pant, pant-adaptadores, pant-persistencia, pant-emparejamiento, pant-cliente, pant-servidor, pant-pantallas, pant-pantallas-material, pant-temas]
toca: [src/, tests/unidad/, config/cerradas/PANT, config/en-rojo/PANT-*, docs/areas/PANT.md, docs/tickets/pant-cierre.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: cerrar el área

**Qué:** los pasos 3 a 8 de la etapa 4 del plan §16 para PANT: `revisor-codigo` y `revisor-evidencia`; las siete pantallas en claro y en oscuro con `agent-browser` a 412 px, comparadas con las maquetas de `docs/areas/PANT/maquetas/`; `web-design-guidelines` sobre `src/interfaz/`, con cada hallazgo arreglado o justificado (si choca con el §17, manda el §17); LibreOffice y Claude Code reales con sus adaptadores; las secciones de `docs/areas/PANT.md` que se completan al cerrar, con las decisiones que dejaron los otros tickets de PANT (`leerIa` sin sesión, qué dominios hay), y `make cerrar-area A=PANT`. Es el «Hecho cuando» del ticket `pant` antes de dividirlo (30-11-2026).

**Hecho cuando:** `make cerrar-area A=PANT` da verde y el área está cerrada (plan §16, pasos 3 a 8), con `make check` en verde.

**Leer primero:** el plan §16 (`git grep -n "^## 16" -- docs/plan.md`); `docs/areas/PANT.md`; los tickets `pant-*`, sus secciones de decisiones.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). El cierre necesita todas las partes, y la prueba a mano con `agent-browser` y con los programas reales solo tiene sentido al final.

## Decisiones del dueño (05-12-2026)

1. **`agent-browser` sustituye al navegador de Playwright,** que dejó de funcionar. Lo instala el dueño, fuera del repositorio.
2. **La referencia son las maquetas de `pant-maquetas`,** las siete pantallas, y no la maqueta del 20-10-2026.
3. **`web-design-guidelines` revisa las pantallas al cerrar.** Cada hallazgo se arregla o se justifica. Si choca con el §17, manda el §17.
