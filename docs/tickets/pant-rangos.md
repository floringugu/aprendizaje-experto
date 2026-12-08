---
fase: impl
area: PANT
depende: [pant-pasos-rangos, mast-rangos, bucl-rangos, pant-iconos-dibujos]
toca: [src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, src/interfaz/pantallas/pant-*.ts, src/interfaz/pantallas/bucl/, src/interfaz/render/, src/interfaz/cliente/, src/interfaz/publico/, src/interfaz/respuestas.ts, src/interfaz/servidor-http.ts, src/dominio/pant/, tests/unidad/aplicacion/pant/, tests/unidad/interfaz/, tests/unidad/dominio/pant/, docs/areas/PANT/maquetas/, docs/areas/PANT.md, config/en-rojo/PANT-*, docs/deuda-diseno.md, docs/tickets/pant-rangos.md]
estado: abierto
---
# PANT: Hoy con el color de cada fase, la pantalla «Progreso» y la tarjeta de los rangos

**Qué:** implementa PANT-10 a PANT-13 de `specs-rangos`, siguiendo la maqueta aprobada («## Maqueta aprobada», abajo). Los casos de uso dicen qué enseña Hoy (cada dominio con su fase y su color), qué enseña «Progreso» (el camino de paradas con el color de cada rango, en gris y con candado los cerrados, y la lista con el rango, la barra y el porcentaje de Bronce y la fecha de la próxima prueba de Plata y Oro) y si toca la tarjeta; la tarjeta se da por vista al enseñarse y se guarda como el aviso de títulos (`src/aplicacion/pant/aviso.ts`). Las pantallas, una por fichero de `src/interfaz/pantallas/`, pintan eso: Hoy, «Progreso» con su «?», la tarjeta justo después del aviso y, con los cambios que deja `bucl-rangos`, la ficha del paso 1 del bucle. En «Progreso», cada objetivo lleva su icono (`src/interfaz/iconos/`, de `pant-iconos-dibujos`), la insignia de su rango y su nombre corto; como los nombres aún no existen (los trae `mate-iconos-datos`), el nombre es el de respaldo, la instrucción recortada con la función de `src/dominio/pant/` de `pant-iconos-dibujos`, y el icono, «tema-general»; los nombres reales los pone `pant-iconos-nombres`. Los colores de rango y de fase entran en los temas base y cumplen PANT-13.1 con `src/dominio/pant/comprobacion-de-tema.ts`. Ningún texto nombra una aplicación, una marca ni un producto.

**Hecho cuando:** PANT-10.1 a 10.3, 11.4, 11.5, 11.7, 12.1 a 12.6 y 13.1 pasan y sus ficheros salen de `config/en-rojo/`; los de PANT-11 que nombran objetivos (11.1 a 11.3, 11.6, 11.8 y 11.9) pasan si ya pueden, y si no se quedan en rojo para `pant-iconos-nombres`, y el PR dice cuáles; cada pantalla tiene sus pruebas de `render` y las de accesibilidad de PANT; vista con `agent-browser` a 412 px, en claro y en oscuro, sigue la maqueta, con las capturas enlazadas en el PR; `revisor-evidencia` ha revisado el texto de la tarjeta; `make check` da verde; y el PR está fusionado. El área la cierra `pant-iconos-nombres`.

**Leer primero:** la maqueta aprobada («## Maqueta aprobada», abajo); `features/pantallas.feature:521-746` y `features/bucle.feature:139-210`; `docs/tickets/pant-iconos-dibujos.md`; `docs/tickets/pant-aviso.md` (el aviso de títulos, que la tarjeta sigue); `docs/tickets/tare-pantallas.md` y `docs/tickets/bucl-pantallas.md`, el modelo de unas pantallas con maqueta; `docs/areas/PANT.md` (pantallas, render y cliente) y `docs/areas/PANT/DESIGN.md`.

## Por qué

Decisiones 7 a 9 y 12 del dueño del 06-12-2026 (`docs/tickets/specs-rangos.md`). Se queda con la ficha del paso 1 del bucle porque es lo que dibuja la maqueta de `pant-maqueta-rangos`; `bucl-rangos` solo da el texto de cada cambio. Es el ticket más grande de la cadena: si al abrirlo conviene, se divide en los casos de uso y en las pantallas, y las partes heredan sus dependencias.

El 07-12-2026 se restauraron «Qué», «Hecho cuando», «Leer primero» y este «## Por qué», que el commit ca1e29f (la aprobación de la maqueta) borró sin querer, desde ea28a25. El mismo día, la entrevista de los tickets de iconos lo estrechó («## Decisiones del dueño (07-12-2026, tickets de iconos)», abajo).

## Maqueta aprobada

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

Este ticket implementa las seis primeras. `revision-icono.html`, `revision-icono-todos.html` y `material-aviso-iconos.html` son de `mate-iconos-revision`, y los dibujos de `catalogo-iconos.html` los pasa a la aplicación `pant-iconos-dibujos`.

Decisiones del dueño que las pantallas tienen que seguir (07-12-2026, más en «## Decisiones del dueño» de `docs/tickets/pant-maqueta-rangos.md`):

- «Progreso» no es una pestaña: se llega tocando un dominio en Hoy y la pantalla tiene su flecha para volver.
- El círculo de cada objetivo lleva el icono de su tema y la insignia de su rango en una esquina; no hay «O1».
- Cada objetivo tiene un nombre corto de 30 caracteres como mucho.
- El catálogo de iconos es fijo: unos 150, por unos 15 ámbitos (lista en `docs/areas/PANT/DESIGN.md`, «Iconos de los objetivos»).
- La revisión «Nombres e iconos» enseña 12 iconos sugeridos por la IA y un botón «Ver todos» con el catálogo entero por ámbitos.
- El material ya aprobado pide solo el nombre y el icono a la IA, y mientras la revisión no los aprueba, «Progreso» enseña la propuesta de la IA. En Material, una fila y la marca «Por revisar» avisan; Hoy no cambia.

Dos detalles que vio el orquestador al revisar las capturas:

- El icono de «Obra civil» (el casco) se lee mal a 20 px. Lo redibuja `pant-iconos-dibujos`.
- La fecha de «Próxima prueba» sale en la maqueta como `2026-03-23`, en formato ISO y en el pasado. En las pantallas va con el formato de fechas del resto de la aplicación y con una fecha futura.

## Hallazgo de `pant-maqueta-rangos`

`src/interfaz/pantallas/bucl/resultados.ts` pone `<progress class="bucle__barra">` como hermano de `.bucle__resultado`, dentro de `.ficha` (columna flex). Con `flex: 1 1 100%` la barra queda en 0 px de alto (medido en la maqueta con el mismo CSS: `getBoundingClientRect().height === 0`). Dentro de `.bucle__resultado` (fila con `flex-wrap`) sí se ve, y así la dibuja `bucle-paso-1.html`. Al implementar la ficha del paso 1, hay que comprobar si pasa igual en la aplicación; si sí, se arregla en este ticket al pintar los cambios de rango.

## Decisiones del dueño (07-12-2026, tickets de iconos)

1. **«Progreso» se construye ya, con el nombre de respaldo.** El nombre y el icono reales llegan después con `mate-iconos-datos` y los pone `pant-iconos-nombres`; los escenarios que los necesitan siguen en rojo hasta entonces («pant-rangos ya, con respaldo (recomendado)»).
2. **Espera a `pant-iconos-dibujos`**, que pasa los dibujos de los iconos a la aplicación y escribe la regla del recorte («Un ticket pequeño antes (recomendado)»).
3. **Las páginas de revisión y aviso de la maqueta son de `mate-iconos-revision`, y el cierre de PANT, de `pant-iconos-nombres`** (resumen de la entrevista, confirmado por el dueño).

## Dudas

**¿Cómo llegan los colores de rango y de fase a `tema.colores` para que PANT-13.1 pase?** Respuesta (dueño, 08-12-2026): los colores quedan fuera de `tema.colores`; los pasos de PANT-13 los leerán de `COLORES_DE_RANGO` en `pant-pasos-rangos-soporte`, que arregla también el soporte de PANT-10.1 a 10.3, 11.4 y 11.5.
- **Hallazgo.** Los pasos de PANT-13 leen los colores con `colorDelTema(tema, 'rango-bronce', modo)` (`tests/aceptacion/soporte/rangos-pant.ts`), o sea de `tema.colores`. Pero `tests/aceptacion/pasos/temas.ts:79` y `:91` y `tests/aceptacion/soporte/temas-de-fabrica.ts:20` exigen que `tema.colores` tenga exactamente los 25 colores de siempre: con los 18 nuevos dentro fallan 5 escenarios de PANT-4 a 6, que hoy pasan. Una fase impl no puede tocar `tests/aceptacion/`.
- **Propuesta (recomendada).** Los 18 colores quedan fuera de `tema.colores` (`COLORES_DE_RANGO` y `comprobarColoresDeRango` en `src/dominio/pant/`, ya hechos y con pruebas unitarias; coinciden con `rangos.css`). PANT-13.1 se queda en rojo en `config/en-rojo/`, y un ticket de la fase aceptacion pasa los 18 colores al soporte de temas (25 + 18) o hace que los pasos de PANT-13 los lean de `COLORES_DE_RANGO`; con eso, un ticket impl los mete en `tema.colores` si se quiere.
- **Alternativa.** Meter los 18 en `tema.colores` ahora y ampliar a mano el soporte de aceptación: exige que el dueño autorice a este carril a tocar `tests/aceptacion/`.
- **Hallazgo de PANT-10 y PANT-11.4/11.5.** De los 49 escenarios de PANT-10 a PANT-13, 39 pasan con los casos de uso; los 10 que fallan caen en el soporte de aceptación (`externos.ts` no escribe `dominios.json`; `dominarEl` deja O1 «abierto»), no en `src/`. Los arregla `pant-pasos-rangos-soporte`.
