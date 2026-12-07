---
fase: impl
area: PANT
depende: [pant-pasos-rangos, mast-rangos, bucl-rangos]
toca: [src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, src/interfaz/pantallas/pant-*.ts, src/interfaz/pantallas/bucl/, src/interfaz/render/, src/interfaz/cliente/, src/interfaz/publico/, src/interfaz/respuestas.ts, src/interfaz/servidor-http.ts, src/dominio/pant/, tests/unidad/aplicacion/pant/, tests/unidad/interfaz/, tests/unidad/dominio/pant/, docs/areas/PANT/maquetas/, docs/areas/PANT.md, config/en-rojo/PANT-*, config/cerradas/PANT, docs/deuda-diseno.md, docs/tickets/pant-rangos.md]
estado: abierto
---
# PANT: Hoy con el color de cada fase, la pantalla «Progreso» y la tarjeta de los rangos

**Qué:** implementa PANT-10 a PANT-13 de `specs-rangos`, siguiendo la maqueta que apruebe el dueño («## Maqueta aprobada», abajo). Los casos de uso dicen qué enseña Hoy (cada dominio con su fase y su color), qué enseña «Progreso» (el camino de paradas con el color de cada rango, en gris y con candado los cerrados, y la lista con el rango, la barra y el porcentaje de Bronce y la fecha de la próxima prueba de Plata y Oro) y si toca la tarjeta; la tarjeta se da por vista al enseñarse y se guarda como el aviso de títulos (`src/aplicacion/pant/aviso.ts`). Las pantallas, una por fichero de `src/interfaz/pantallas/`, pintan eso: Hoy, «Progreso» con su «?», la tarjeta justo después del aviso y, con los cambios que deja `bucl-rangos`, la ficha del paso 1 del bucle. Los colores de rango y de fase entran en los temas base y cumplen PANT-13.1 con `src/dominio/pant/comprobacion-de-tema.ts`. Ningún texto nombra una aplicación, una marca ni un producto.

**Hecho cuando:** la maqueta está aprobada y enlazada en «## Maqueta aprobada»; PANT-5.2, 10.1 a 10.3, 11.1 a 11.7, 12.1 a 12.6 y 13.1 pasan y sus ficheros salen de `config/en-rojo/`; cada pantalla tiene sus pruebas de `render` y las de accesibilidad de PANT; vista con `agent-browser` a 412 px, en claro y en oscuro, sigue la maqueta, con las capturas enlazadas en el PR; `revisor-evidencia` ha revisado el texto de la tarjeta; `make cerrar-area A=PANT` y `make check` dan verde; y el PR está fusionado.

**Leer primero:** la maqueta aprobada («## Maqueta aprobada», abajo); `features/pantallas.feature:521-746` y `features/bucle.feature:139-210`; `docs/tickets/pant-aviso.md` (el aviso de títulos, que la tarjeta sigue); `docs/tickets/tare-pantallas.md` y `docs/tickets/bucl-pantallas.md`, el modelo de unas pantallas con maqueta; `docs/areas/PANT.md` (pantallas, render y cliente) y `docs/areas/PANT/DESIGN.md`.

## Por qué

Decisiones 7 a 9 y 12 del dueño del 06-12-2026 (`docs/tickets/specs-rangos.md`). Se queda con la ficha del paso 1 del bucle porque es lo que dibuja la maqueta de `pant-maqueta-rangos`; `bucl-rangos` solo da el texto de cada cambio. Es el ticket más grande de la cadena: si al abrirlo conviene, se divide en los casos de uso y en las pantallas, y las partes heredan sus dependencias.

## Maqueta aprobada

Pendiente del dueño: las maquetas están en `docs/areas/PANT/maquetas/` (se abren desde `index.html`) y son diez páginas: `hoy-fases.html` (Hoy con el color de cada fase y el gris del diagnóstico), `hoy-primera-vez.html` (el aviso y la tarjeta de los rangos en línea), `progreso.html` (el camino y la lista de los ocho objetivos, con su icono, su insignia y su nombre corto, en todos los estados), `tarjeta-rangos.html` (la hoja sobre «Progreso», abierta con el «?») `bucle-paso-1.html` (los cambios de rango), `revision-icono.html` (revisar el nombre y el icono de cada objetivo, con 12 sugeridos) `revision-icono-todos.html` (el catálogo entero, por ámbitos, que abre el botón «Ver todos»), `material-aviso-iconos.html` (el aviso «Por revisar» en Material), `catalogo-iconos.html` (la muestra de los iconos por ámbitos) y `progreso-biologia.html` (el segundo dominio ficticio, de biología celular). Decisión del dueño (07-12-2026): «Progreso» no es una pestaña; se llega tocando un dominio en Hoy y la pantalla tiene su flecha para volver. La aprobación de las maquetas la escribe aquí el orquestador cuando el dueño responda.

## Hallazgo de `pant-maqueta-rangos`

`src/interfaz/pantallas/bucl/resultados.ts` pone `<progress class="bucle__barra">` como hermano de `.bucle__resultado`, dentro de `.ficha` (columna flex). Con `flex: 1 1 100%` la barra queda en 0 px de alto (medido en la maqueta con el mismo CSS: `getBoundingClientRect().height === 0`). Dentro de `.bucle__resultado` (fila con `flex-wrap`) sí se ve, y así la dibuja `bucle-paso-1.html`. Al implementar la ficha del paso 1, hay que comprobar si pasa igual en la aplicación; si sí, se arregla en este ticket al pintar los cambios de rango.
