---
fase: impl
area: TARE
depende: [tare-maqueta-practica]
toca: [src/aplicacion/tare/practica.ts, src/aplicacion/tare/tareas.ts, src/aplicacion/tare/casos-de-tareas.ts, tests/unidad/aplicacion/tare/, src/interfaz/pantallas/tare-*.ts, src/interfaz/pantallas/tare/, src/aplicacion/pant/pantalla-hoy.ts, src/aplicacion/pant/pantallas.ts, src/interfaz/pantallas/pant-hoy.ts, src/interfaz/cliente/, src/interfaz/publico/estilo/componentes/, tests/unidad/interfaz/pantallas/tare-*.test.ts, tests/unidad/interfaz/pantallas/tare/, tests/unidad/interfaz/pantallas/pant-hoy.test.ts, tests/unidad/aplicacion/pant/, tests/unidad/interfaz/cliente/, docs/areas/TARE/maquetas/practica/, docs/tickets/tare-practica-pantallas.md, docs/tickets/tare-maqueta-practica.md, docs/deuda-diseno.md]
estado: abierto
---
# TARE: las pantallas de las tareas de práctica

**Qué:** las pantallas de lo que ya hacen `tare-practica` y `tare-correccion-tareas`, siguiendo la maqueta que apruebe el dueño («## Maqueta aprobada», abajo): en Hoy, el botón «Tarea de práctica» en la fase avanzada; la tarea con su enunciado, su texto profesional y su rúbrica; entregar el trabajo, que llama a `entregarTrabajoDeTarea`; «corrigiendo» mientras la IA corrige; la corrección criterio a criterio de `consultarCorreccionDeTarea`, con «nota dudosa» sin nivel, el aviso «La nota de la IA puede tener errores.» y sin nota global; las tareas practicadas; y «no quedan tareas». Cada pantalla va en su propio fichero de `src/interfaz/pantallas/` (PANT, «Una pantalla por fichero»), con las fichas de AYUD (`src/interfaz/render/fichas.ts`), sin cambiarlas. Ningún escenario sale del rojo aquí: los de TARE-1 pasan por los casos de uso.

**Hecho cuando:** la maqueta está aprobada y enlazada en «## Maqueta aprobada»; cada pantalla tiene sus pruebas de `render` y las de accesibilidad de PANT; vista con `agent-browser` a 412 px, en claro y en oscuro, sigue la maqueta, con las capturas enlazadas en el PR; los escenarios de TARE siguen pasando; `make check` da verde; y el PR está fusionado.

**Leer primero:** la maqueta aprobada («## Maqueta aprobada», abajo) y las «## Notas» de `docs/tickets/tare-maqueta-practica.md`; `docs/tickets/tare-examen-pantallas.md`, el modelo de unas pantallas de TARE con maqueta; `docs/areas/PANT.md` (pantallas, render y cliente); `src/aplicacion/tare/practica.ts` y `src/aplicacion/tare/corregir-tarea.ts`.

## Por qué

Las tareas de práctica funcionan por dentro, pero ninguna pantalla las usa (`git grep -n -E "pedirTarea|entregarTrabajoDeTarea" -- src/interfaz` no da nada). Sustituye a la parte de práctica de `tare-pantallas` (descartado el 06-12-2026).

## Decisiones del dueño (08-12-2026)

1. **Maqueta antes.** Este ticket no se lanza hasta que el dueño apruebe la maqueta de `tare-maqueta-practica`.
2. **Pantallas antes del cierre:** `tare-examen-cierre` espera a este ticket.
3. **La tarea se pide desde Hoy**, con un botón «Tarea de práctica» en la fase avanzada, como el del «Examen final».
4. **Volver a una tarea sin entregar, desde la lista.** En «Tareas practicadas», una tarea practicada sin entregar se abre otra vez, con su enunciado, su texto profesional y su rúbrica, para entregar su trabajo. `entregarTrabajoDeTarea` ya acepta cualquier tarea practicada (`src/aplicacion/tare/corregir-tarea.ts:33`): no se cambia la lógica de la aplicación salvo una consulta de lectura si falta. Que las correcciones vivan solo en memoria (`src/aplicacion/tare/estado-tareas.ts:12`) y se pierdan al reiniciar se queda así: se apunta como partida en `docs/deuda-diseno.md`.
5. **Si la IA no pudo corregir: aviso y reintentar.** «La IA no pudo corregir tu trabajo ahora.», con el trabajo conservado y un botón «Entregar otra vez», con el estilo de la maqueta (como `corrigiendo.html`). Si es el límite de uso de la IA, el mismo texto que da el examen en ese caso.

## Maqueta aprobada

Aprobada por el dueño el 08-12-2026 (PR #305): `docs/areas/TARE/maquetas/practica/`, con los supuestos de su «## Notas» en `docs/tickets/tare-maqueta-practica.md`.

## Dudas

**¿Qué texto sale cuando la IA no corrige porque se agotó su límite de uso?** Respuesta (dueño, 11-12-2026): un solo texto en todos los casos, «La IA no pudo corregir tu trabajo ahora.», con el trabajo conservado y «Entregar otra vez» (la propuesta recomendada).
- **Hallazgo.** La decisión 5 pide, para el límite de uso de la IA, «el mismo texto que da el examen en ese caso». Pero el examen no da ninguno propio: `corregirPregunta` (`src/aplicacion/tare/corregir-examen.ts:115`) recoge las pasadas con `Promise.allSettled` y se traga el rechazo `LimiteDeUsoDeLaIa`, de modo que ni el examen ni la tarea (`corregir-tarea.ts`) distinguen el límite de «sin IA» o «sin pasada legible». La pantalla solo ve una corrección sin criterios.
- **Propuesta (recomendada).** Un solo texto en todos los casos, «La IA no pudo corregir tu trabajo ahora.», con el trabajo conservado y «Entregar otra vez». Es lo que cumple la decisión 5 tal como está en el código, sin tocar la lógica de la aplicación.
- **Alternativa.** Un texto propio para el límite (p. ej. «Se ha agotado el uso de la IA por ahora.»): exige un ticket de aplicación que propague el rechazo hasta `consultarCorreccionDeTarea`, y otro texto igual en el examen.
