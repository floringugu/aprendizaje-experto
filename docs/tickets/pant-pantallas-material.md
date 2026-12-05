---
fase: impl
area: PANT
depende: [pant-pantallas, pant-adaptadores, pant-maquetas, arnes-diseno, arnes-interfaz]
toca: [src/interfaz/pantallas/mate-*.ts, src/interfaz/pantallas/pant-ajustes.ts, src/interfaz/render/, src/interfaz/cliente/, src/interfaz/publico/estilo/, tests/unidad/interfaz/pantallas/mate-*.test.ts, tests/unidad/interfaz/pantallas/pant-ajustes.test.ts, tests/unidad/interfaz/render/, tests/unidad/interfaz/cliente/, docs/tickets/pant-pantallas-material.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: las pantallas de MATE y el inicio de sesión de Claude Code en Ajustes

**Qué:** las pantallas de MATE del plan §17.6: el material (subir PDF, PPTX y DOCX, o una URL, y verlo), redactar un borrador, Revisión del material (los filtros Pendientes, No está en tu material y Cita no encontrada; «Ver fuente» en una hoja con el gesto de `pant-cliente`; aprobar, corregir y descartar una a una, con deshacer; el `diagrama` como imagen; «Va antes de T3»), y en Ajustes el inicio de sesión de Claude Code (el enlace y, si hace falta, la casilla del código; corta a los 5 minutos y tiene «Cancelar»; nunca muestra credenciales). Usan los casos de uso de MATE que ya existen, cada una en su fichero `src/interfaz/pantallas/mate-<pantalla>.ts`, como fija `pant-pantallas` (PANT, «Una pantalla por fichero»). Sale del ticket `pant` (dividido el 30-11-2026).

**Hecho cuando:** cada pantalla está en su fichero, con pruebas de `render/` y de sus acciones (también la subida de un fichero por el servidor); `revisor-evidencia` ha revisado los textos; `web-design-guidelines` no deja ningún hallazgo sin arreglar o sin justificar en el PR (si choca con el §17, manda el §17); Material, Revisión del material y el inicio de sesión de Ajustes, vistos con `agent-browser` a 412 px en claro y en oscuro, coinciden con sus maquetas de `docs/areas/PANT/maquetas/`, y `make check` da verde.

**Leer primero:** el plan §17.6 y §17.7 (`git grep -n "^### 17.6" -- docs/plan.md`); el registro de pantallas en `docs/areas/PANT.md`; `docs/areas/PANT/DESIGN.md` y las maquetas de Material y Revisión del material en `docs/areas/PANT/maquetas/`; `features/material.feature`; `src/aplicacion/mate/casos-de-material.ts`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). Las pantallas de MATE son la mitad de las del primer release y no las necesitan Hoy ni Sesión de práctica, así que van en su propio carril, detrás del registro.

## Decisiones del dueño (05-12-2026)

1. **Las maquetas de `pant-maquetas` son la referencia.** El estilo, la fuente Inter y los colores salen de `docs/areas/PANT/DESIGN.md`, no del Frutiger Aero ni de la Selawik del §17.1 y el §17.2, que actualiza `arnes-diseno`.
2. **`web-design-guidelines` revisa las pantallas.** Cada hallazgo se arregla o se justifica en el PR. Si choca con el §17, manda el §17.
3. **Resuelta: sin framework ni compilación** (`arnes-interfaz`, 05-12-2026; plan §2, «Interfaz web local»). Este ticket no se reescribe. Los datos y las técnicas, en `docs/areas/PANT/prototipo-interfaz.md`.
4. **La hoja de la fuente es un `<dialog>`** que se abre y se cierra sin JS (`closedby="any"`, `command` y `commandfor`); su arrastre lo lleva el cliente, con la curva `--muelle-hoja` que fija `pant-pantallas`. Qué hace falta, en `docs/areas/PANT/prototipo-interfaz.md`, técnica 4; cómo anima al abrirse y al cerrarse, en la decisión 5.
5. **La hoja de la fuente sube desde abajo al abrirse y baja al cerrarse** (dueño, 05-12-2026). Sube con la curva de `--muelle-hoja`. Al cerrarse con «Cerrar», con Escape o con un toque fuera, baja con la misma curva, solo con CSS: `@starting-style` y `transition-behavior: allow-discrete` en `display` y `overlay`. Con «reducir movimiento» no se anima (`docs/areas/PANT/DESIGN.md`, «Qué sí y qué no»).
