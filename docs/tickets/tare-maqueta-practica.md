---
fase: impl
area: TARE
depende: [tare-correccion-tareas]
toca: [docs/areas/TARE/maquetas/practica/, docs/tickets/tare-maqueta-practica.md, docs/tickets/tare-practica-pantallas.md, docs/tickets/tare-examen-cierre.md]
estado: abierto
---
# TARE: la maqueta de las tareas de práctica, para que el dueño la apruebe antes de las pantallas

**Qué:** las maquetas estáticas, en `docs/areas/TARE/maquetas/practica/`, de lo que va a pintar `tare-practica-pantallas`, con el estilo y los componentes de `docs/areas/PANT/maquetas/` y de `docs/areas/TARE/maquetas/` (enlazados, sin copiarlos si se puede) y un `index.html` que las lista. Hay una página por pantalla y estado: en Hoy, el botón «Tarea de práctica» en la fase avanzada, junto al del «Examen final» (TARE-1.1); la tarea con su enunciado, el texto profesional que nombra y su rúbrica (TARE-1.1, 1.4); entregar el trabajo, sin pedir a la persona que lo puntúe (TARE-1.2); «corrigiendo» mientras la IA corrige; la corrección criterio a criterio, con el nivel y su justificación, la referencia, «nota dudosa» sin ningún nivel, el aviso «La nota de la IA puede tener errores.» y sin nota global (TARE-1.7 a 1.10); las tareas practicadas; y «no quedan tareas» (TARE-1.6). Todas las páginas van en claro y en oscuro, a 412 px, con las fichas de AYUD (`src/interfaz/render/fichas.ts`) tal como son. Ningún texto nombra una aplicación, una marca ni un producto. Lo que la maqueta suponga y no digan los escenarios va en «## Notas». En el mismo PR sube `docs/tickets/tare-practica-pantallas.md` (el borrador va en la petición) y añade `tare-practica-pantallas` al `depende` de `docs/tickets/tare-examen-cierre.md`.

**Hecho cuando:** las maquetas están en `docs/areas/TARE/maquetas/practica/` y cada estado de la lista tiene su página; se ven con `agent-browser` a 412 px, en claro y en oscuro, con las capturas en `docs/areas/TARE/maquetas/practica/capturas/` y en el PR; `npm run tickets` y `make check` dan verde; y el PR no lleva la fusión automática: se fusiona cuando el dueño apruebe la maqueta.

**Leer primero:** `features/tareas.feature:34-125` (TARE-1); `docs/tickets/tare-maqueta-examen.md` y su «## Notas», el modelo de esta maqueta; `docs/areas/TARE/maquetas/index.html`, `examen.css`, `correccion-criterio-1.html` y `correccion-dudosa.html`; `docs/areas/PANT/maquetas/index.html` y `estilo.css`; `src/aplicacion/tare/practica.ts` y `src/aplicacion/tare/corregir-tarea.ts`, lo que las pantallas tendrán que enseñar.

## Por qué

Las tareas de práctica ya funcionan por dentro (`tare-practica`, `tare-correccion-tareas`), pero ninguna pantalla las usa: `git grep -n -E "pedirTarea|entregarTrabajoDeTarea" -- src/interfaz` no da nada. `tare-pantallas`, que las pintaba, se descartó el 06-12-2026 con las evaluaciones externas, y `tare-examen-pantallas` solo pintó el Examen final.

## Decisiones del dueño (08-12-2026)

1. **Pantallas antes del cierre.** Las tareas de práctica tienen pantallas antes de cerrar TARE: `tare-examen-cierre` espera a `tare-practica-pantallas`.
2. **Maqueta antes**, como con el examen (decisión 1 de `docs/tickets/tare-maqueta-examen.md`, 06-12-2026): el dueño aprueba la maqueta antes de que se construya ninguna pantalla, y aprueba con ella los supuestos de «## Notas».
3. **La tarea se pide desde Hoy**, con un botón «Tarea de práctica» en la fase avanzada, como el del «Examen final».

## Notas
