---
fase: impl
area: PANT
depende: [pant-cache-estaticos]
toca: [src/interfaz/servidor-http.ts, src/interfaz/formulario-http.ts, src/interfaz/render/pantalla-web.ts, src/interfaz/pantallas/mate-material.ts, src/interfaz/pantallas/material/, src/interfaz/pantallas/ajustes/acciones-de-temas.ts, src/interfaz/publico/hoja-dialogo.css, tests/unidad/interfaz/servidor-http-subida.test.ts, tests/unidad/interfaz/servidor-de-prueba.ts, tests/unidad/interfaz/pantallas/mate-material-*.test.ts, tests/unidad/interfaz/pantallas/material/, tests/unidad/interfaz/pantallas/ajustes/, tests/unidad/interfaz/pantallas/peticion-de-prueba.ts, src/interfaz/publico/estilo/componentes/hoja.css, docs/areas/PANT/maquetas/, docs/areas/PANT.md, docs/areas/PANT/capturas/, docs/deuda-diseno.md, docs/tickets/pant-anadir-archivos.md]
estado: abierto
---
# PANT: un botón «Añadir archivos» arriba en Material, con varios ficheros y el dominio en el mismo formulario

**Qué:** Material sin dominio (`src/interfaz/pantallas/material/elegir-dominio.ts`) empieza con un botón ancho «Añadir archivos», antes de la lista de dominios. Al tocarlo sube una hoja `<dialog>` como la de la fuente (`src/interfaz/pantallas/material/hoja-de-fuente.ts`, sin JS: `closedby="any"`, `command` y `commandfor`). La hoja lleva un campo de fichero nativo con `multiple` y `accept=".pdf,.pptx,.docx"`, un campo «Dominio» de texto con una `<datalist>` de los dominios del índice (se elige uno o se escribe uno nuevo) y el botón «Añadir». Envía un `POST` multipart a `RUTA_DE_SUBIR` (`/material/subir`). La ruta añade cada fichero por su cuenta con `anadirMaterial`, uno detrás de otro, y redirige a `/material?dominio=<dominio>`, que dice cuáles entraron y cuáles no, cada uno con su motivo. El formulario «Subir un fichero» de la pantalla de cada dominio pasa a «Subir ficheros», con `multiple`, el mismo resumen y la misma ruta. Cada fichero admite hasta 50 MB (`BYTES_MAXIMOS_DESCARGA_WEB`) y la subida entera hasta 200 MB. Un fichero de más de 50 MB se rechaza con su motivo y los demás entran. Si la subida entera pasa de 200 MB o el dominio no vale, no se añade nada y Material lo dice en una página normal, no en una de error.

**Hecho cuando:** las pruebas comprueban, con el multipart de verdad del servidor de prueba, estos casos: varios ficheros en un `POST` llegan todos a la acción; uno de tipo no admitido se rechaza y los demás entran; uno de más de 50 MB se rechaza con su motivo y los demás entran; más de 200 MB en total no añade nada y lo dice; un dominio nuevo escrito a mano se crea; un dominio que no vale no añade nada y lo dice; el resumen nombra cada fichero (escapado) con su resultado. Además, el botón y la hoja salen en Material sin dominio y el formulario del dominio lleva `multiple`. Todo con `agent-browser` y un servidor de prueba (`DATOS` en una carpeta temporal y otro `PUERTO`), a 412 px y en escritorio, en claro y en oscuro: capturas en `docs/areas/PANT/capturas/` enlazadas en el PR; `web-design-guidelines` sin hallazgos sin justificar; `docs/areas/PANT.md` lo cuenta; `make check` en verde.

**Leer primero:** decisión 9 de `docs/tickets/pant-pantallas-material.md:30` (lo que este ticket cambia); `src/interfaz/pantallas/mate-material.ts:140-185` (`formularioDeSubir`) y `:340-400` (`subirElFichero` y su contrato); `src/interfaz/pantallas/material/anadidos.ts` (un resultado por origen: pasa a una lista para los ficheros); `src/interfaz/servidor-http.ts:66-75` (`MAXIMO_DEL_MULTIPART`) y `:250-310` (`repartirPartes`, que hoy se queda con un fichero por campo, y `leerFormulario`); `src/interfaz/pantallas/material/hoja-de-fuente.ts` y `src/interfaz/publico/hoja-dialogo.css` (la hoja que se imita); `docs/areas/MATE.md:15` (`anadirMaterial`).

## Por qué

El dueño, al usar la app en el móvil (07-12-2026): «Falta el botón de añadir archivos, solo se puede por dominio». Hoy, para añadir material hay que escribir el nombre del dominio en Material (`src/interfaz/pantallas/material/elegir-dominio.ts:12-17`), abrir su pantalla y subir los ficheros de uno en uno («Subir un fichero», `src/interfaz/pantallas/mate-material.ts:156`). `repartirPartes` (`src/interfaz/servidor-http.ts:257-265`) se queda con un solo fichero por campo, y el tope de la subida es el de un fichero (`MAXIMO_DEL_MULTIPART`, `:73`).

## Decisiones del dueño (07-12-2026)

1. **El botón va arriba en Material, antes de la lista de dominios.** Es donde se busca el material, y así Hoy no cambia («Arriba en Material (recomendado)»).
2. **Varios ficheros a la vez.** Cada uno se añade por su cuenta y la pantalla dice cuáles entraron y cuáles no, con el motivo («Varios a la vez (recomendado)»).
3. **El dominio se elige en el mismo formulario.** Uno de los del índice o uno nuevo escrito a mano, todo en un paso («En el mismo formulario (recomendado)»). Reabre en parte la decisión 9 de `pant-pantallas-material` (05-12-2026): el campo «Nombre del dominio» para abrir uno sigue, y el botón se suma a él.
4. **Sin maqueta antes: se programa siguiendo el estilo de la maqueta** (`docs/areas/PANT/maquetas/material.html`, `docs/areas/PANT/DESIGN.md`). El dueño lo revisa en el móvil al acabar («Directo, sin maqueta»).
5. **Al tocarlo, sube una hoja desde abajo, como la de la fuente,** sin JS y sin salir de Material («Abre una hoja (recomendado)»).
6. **Hasta 50 MB cada fichero y 200 MB la subida entera.** Si se pasa, la pantalla lo dice y no se pierde nada («50 MB cada uno, 200 en total (recomendado)»).
7. **El formulario de la pantalla de cada dominio también admite varios.** Pasa a «Subir ficheros», con el mismo resumen y el mismo código («Sí, también varios (recomendado)»).

## Diseño

- **Elegida: un `POST` multipart con todos los ficheros a la ruta que ya existe.** `repartirPartes` guarda todos los ficheros de un campo y la acción los recorre. Los dos formularios, la hoja y el del dominio, son el mismo con otro envoltorio. Sigue sin JS, como el resto de Material.
- **Descartada: que el navegador mande cada fichero en su propia petición con JS.** Daría el progreso de cada fichero y no necesitaría tope total, pero añade código de cliente en `src/interfaz/cliente/principal.ts`, que hoy es de otro carril (`tare-examen-pantallas`), y un camino sin JS distinto que también habría que mantener.
- El cuerpo se lee una sola vez con su tope: no se copia entero otra vez para repartirlo, porque 200 MB en memoria ya son bastantes en el PC.

## Dudas

Ninguna por ahora.
