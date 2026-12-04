---
fase: impl
area: PANT
depende: [pant-pantallas, pant-adaptadores]
toca: [src/interfaz/, tests/unidad/interfaz/, docs/tickets/pant-pantallas-material.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: las pantallas de MATE y el inicio de sesión de Claude Code en Ajustes

**Qué:** las pantallas de MATE del plan §17.6: el material (subir PDF, PPTX y DOCX, o una URL, y verlo), redactar un borrador, Revisión del material (los filtros Pendientes, No está en tu material y Cita no encontrada; «Ver fuente» en una hoja con el gesto de `pant-cliente`; aprobar, corregir y descartar una a una, con deshacer; el `diagrama` como imagen; «Va antes de T3»), y en Ajustes el inicio de sesión de Claude Code (el enlace y, si hace falta, la casilla del código; corta a los 5 minutos y tiene «Cancelar»; nunca muestra credenciales). Usan los casos de uso de MATE que ya existen, registradas como fija `pant-pantallas`, que le cambia `src/interfaz/` por sus ficheros en `toca`. Sale del ticket `pant` (dividido el 30-11-2026).

**Hecho cuando:** cada pantalla está en su fichero, con pruebas de `render/` y de sus acciones (también la subida de un fichero por el servidor); `revisor-evidencia` ha revisado los textos, y `make check` da verde.

**Leer primero:** el plan §17.6 y §17.7 (`git grep -n "^### 17.6" -- docs/plan.md`); el registro de pantallas en `docs/areas/PANT.md`; `features/material.feature`; `src/aplicacion/mate/casos-de-material.ts`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). Las pantallas de MATE son la mitad de las del primer release y no las necesitan Hoy ni Sesión de práctica, así que van en su propio carril, detrás del registro.
