---
fase: impl
area: PANT
depende: [pant, pant-adaptadores, pant-persistencia, pant-emparejamiento, pant-cliente, pant-servidor, pant-pantallas, pant-pantallas-material, pant-temas]
toca: [src/, tests/unidad/, docs/areas/PANT.md, docs/areas/PANT/maquetas/, docs/tickets/pant-cierre.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: cerrar el área

**Qué:** los pasos 3 a 7 de la etapa 4 del plan §16 para PANT: `revisor-codigo` y `revisor-evidencia`; las siete pantallas en claro y en oscuro con `agent-browser` a 412 px, comparadas con las maquetas de `docs/areas/PANT/maquetas/`; `web-design-guidelines` sobre `src/interfaz/`, con cada hallazgo arreglado o justificado (si choca con el §17, manda el §17); LibreOffice y Claude Code reales con sus adaptadores; las secciones de `docs/areas/PANT.md` que se completan al cerrar, con las decisiones que dejaron los otros tickets de PANT (`leerIa` sin sesión, qué dominios hay). El paso 8 (`make cerrar-area A=PANT`, `config/cerradas/PANT`, el borrado de `config/en-rojo/PANT-*` y el PR que cierra el área) lo hace `pant-pasos-temas-listo` en el PR #168 (decisión del 06-12-2026). Es el «Hecho cuando» del ticket `pant` antes de dividirlo (30-11-2026), salvo ese paso.

**Hecho cuando:** están hechos los pasos 3 a 7 del plan §16, con `make check` en verde. No crea `config/cerradas/PANT` ni ejecuta el cierre: eso es del paso 8, en `pant-pasos-temas-listo`.

**Leer primero:** el plan §16 (`git grep -n "^## 16" -- docs/plan.md`); `docs/areas/PANT.md`; los tickets `pant-*`, sus secciones de decisiones.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). El cierre necesita todas las partes, y la prueba a mano con `agent-browser` y con los programas reales solo tiene sentido al final.

## Decisiones del dueño (05-12-2026)

1. **`agent-browser` sustituye al navegador de Playwright,** que dejó de funcionar. Lo instala el dueño, fuera del repositorio.
2. **La referencia son las maquetas de `pant-maquetas`,** las siete pantallas, y no la maqueta del 20-10-2026.
3. **`web-design-guidelines` revisa las pantallas al cerrar.** Cada hallazgo se arregla o se justifica. Si choca con el §17, manda el §17.
4. **El paso 8 del cierre pasa a `pant-pasos-temas-listo` (06-12-2026).** Este ticket ya no toca `config/cerradas/PANT` ni `config/en-rojo/PANT-*`: el carril es impl y no puede tocar `tests/aceptacion/`, y los cuatro escenarios de PANT que quedan en `config/en-rojo/` solo pueden salir de la lista con el arreglo de sus pasos, que es de la fase aceptacion. `make cerrar-area A=PANT` en verde, `config/cerradas/PANT` y el borrado de esos cuatro ficheros van en el PR #168 de `pant-pasos-temas-listo`, que depende de este ticket y espera el visto bueno del dueño.
