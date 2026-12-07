---
fase: impl
area: PANT
depende: [pant-pasos-rangos, mast-rangos, bucl-rangos]
toca: [src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, src/interfaz/pantallas/pant-*.ts, src/interfaz/pantallas/bucl/, src/interfaz/render/, src/interfaz/cliente/, src/interfaz/publico/, src/interfaz/respuestas.ts, src/interfaz/servidor-http.ts, src/dominio/pant/, tests/unidad/aplicacion/pant/, tests/unidad/interfaz/, tests/unidad/dominio/pant/, docs/areas/PANT/maquetas/, docs/areas/PANT.md, config/en-rojo/PANT-*, config/cerradas/PANT, docs/deuda-diseno.md, docs/tickets/pant-rangos.md]
estado: abierto
---
# PANT: Hoy con el color de cada fase, la pantalla «Progreso» y la tarjeta de los rangos

**Qué:** implementa PANT-10 a PANT-13 de `specs-rangos`, siguiendo la maqueta que apruebe el dueño («## Maqueta aprobada

Aprobada por el dueño el 07-12-2026 («Aprobada»). Las maquetas están en `docs/areas/PANT/maquetas/` (la entrada es `index.html`) y son diez páginas:

- `hoy-fases.html`: Hoy con el color de cada fase y el gris del diagnóstico.
- `hoy-primera-vez.html`: el aviso y la tarjeta de los rangos en línea.
- `progreso.html`: el camino y la lista de los ocho objetivos, con su icono, su insignia y su nombre corto, en todos los estados.
- `progreso-biologia.html`: el segundo dominio ficticio, de biología celular, con 8 objetivos.
- `tarjeta-rangos.html`: la hoja sobre «Progreso», abierta con el «?».
- `bucle-paso-1.html`: los cambios de rango.
- `revision-icono.html`: revisar el nombre y el icono de cada objetivo, con 12 sugeridos y el botón «Ver todos».
- `revision-icono-todos.html`: el catálogo entero, por ámbitos, que abre «Ver todos».
- `material-aviso-iconos.html`: el aviso «Por revisar» en Material.
- `catalogo-iconos.html`: la muestra de los iconos por ámbitos.

Decisiones del dueño que las pantallas tienen que seguir (07-12-2026, más en «## Decisiones del dueño» de `docs/tickets/pant-maqueta-rangos.md`):

- «Progreso» no es una pestaña: se llega tocando un dominio en Hoy y la pantalla tiene su flecha para volver.
- El círculo de cada objetivo lleva el icono de su tema y la insignia de su rango en una esquina; no hay «O1».
- Cada objetivo tiene un nombre corto de 30 caracteres como mucho.
- El catálogo de iconos es fijo: unos 150, por unos 15 ámbitos (lista en `docs/areas/PANT/DESIGN.md`, «Iconos de los objetivos»).
- La revisión «Nombres e iconos» enseña 12 iconos sugeridos por la IA y un botón «Ver todos» con el catálogo entero por ámbitos.
- El material ya aprobado pide solo el nombre y el icono a la IA, y mientras la revisión no los aprueba, «Progreso» enseña la propuesta de la IA. En Material, una fila y la marca «Por revisar» avisan; Hoy no cambia.

Dos detalles que vio el orquestador al revisar las capturas, para que las pantallas los arreglen:

- El icono de «Obra civil» (el casco) se lee mal a 20 px: hay que redibujarlo para que se reconozca a ese tamaño.
- La fecha de «Próxima prueba» sale en la maqueta como `2026-03-23`, en formato ISO y en el pasado. En las pantallas va con el formato de fechas del resto de la aplicación y con una fecha futura.

## Hallazgo de `pant-maqueta-rangos`

`src/interfaz/pantallas/bucl/resultados.ts` pone `<progress class="bucle__barra">` como hermano de `.bucle__resultado`, dentro de `.ficha` (columna flex). Con `flex: 1 1 100%` la barra queda en 0 px de alto (medido en la maqueta con el mismo CSS: `getBoundingClientRect().height === 0`). Dentro de `.bucle__resultado` (fila con `flex-wrap`) sí se ve, y así la dibuja `bucle-paso-1.html`. Al implementar la ficha del paso 1, hay que comprobar si pasa igual en la aplicación; si sí, se arregla en este ticket al pintar los cambios de rango.
