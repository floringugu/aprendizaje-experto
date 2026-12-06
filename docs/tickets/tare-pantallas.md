---
fase: impl
area: TARE
depende: [tare-evaluaciones]
toca: [src/interfaz/pantallas/tare-*.ts, src/interfaz/pantallas/tare/, src/aplicacion/pant/pantalla-tareas*.ts, src/interfaz/cliente/principal.ts, src/interfaz/publico/estilo/componentes/tareas.css, tests/unidad/interfaz/pantallas/tare-*.test.ts, tests/unidad/interfaz/pantallas/tare/, tests/unidad/aplicacion/pant/pantalla-tareas*.test.ts, docs/tickets/tare-pantallas.md, docs/deuda-diseno.md]
estado: descartado
---
# TARE: las pantallas de las tareas y de las evaluaciones

**Qué:** la tercera parte de TARE (tabla «Cómo se dividió» de `docs/tickets/tare.md`). Pinta lo que ya hacen `tare-practica` y `tare-evaluaciones`, siguiendo la maqueta aprobada (sección «## Maqueta aprobada» de abajo): pedir una tarea y verla con su enunciado, su texto profesional y su rúbrica; ver qué tareas están practicadas; registrar una evaluación externa, con los avisos de los datos que faltan; ver una evaluación por criterio, con el descriptor del nivel y el del más alto; y ver el nivel experto, con su aviso de que la definición es una convención. Cada pantalla va en su propio fichero de `src/interfaz/pantallas/` (PANT, «Una pantalla por fichero»), con las mismas fichas que AYUD y BUCL. Ningún escenario sale del rojo aquí: los de TARE ya pasan por los casos de uso.

**Hecho cuando:** cada pantalla tiene sus pruebas de `render` y las de accesibilidad de PANT (§17.1 y §17.7); vista con `agent-browser` a 412 px, en claro y en oscuro, sigue la maqueta; `make check` da verde; y el PR está fusionado.

**Leer primero:** la sección «## Maqueta aprobada» de este ticket y `docs/areas/TARE/maquetas/README.md`; `docs/areas/PANT.md`; `docs/areas/PANT/DESIGN.md`; `docs/tickets/ayud-pantallas.md` y `docs/tickets/bucl-pantallas.md` (cómo se hicieron las fichas de AYUD y BUCL); el plan §17 (`git grep -n "^## 17" -- docs/plan.md`).

## Por qué

`tare` era grueso (plan §6, «Tickets»). Las pantallas van aparte para que la lógica avance mientras el dueño aprueba la maqueta.

## Decisiones del dueño (06-12-2026)

1. **Maqueta antes.** Este ticket no se lanza hasta que el dueño apruebe la maqueta de TARE que hace el orquestador, como en BUCL.
2. **Las mismas fichas que AYUD y BUCL**, para que la aplicación se vea igual en todas partes.

## Maqueta aprobada

Pendiente: el orquestador la añade aquí, con su enlace, cuando el dueño la apruebe.

## Descartado (06-12-2026)

Este ticket hacía las pantallas de las evaluaciones externas, que el dueño quitó el 06-12-2026 al decidir que la aplicación es autónoma. Lo sustituyen los tickets que escribe `specs-examen-final` (`tare-examen*`, `tare-pasos-examen*`, `mast-pasos-examen*`), con el «Examen final» de la propia aplicación. Lo descarta `arnes-examen-final`.
