---
fase: impl
area: MATE
depende: [mate-pasos-descarga, pant-pantallas-material]
toca: [src/aplicacion/mate/descarga*.ts, src/aplicacion/mate/casos-de-descarga.ts, src/aplicacion/comun/aplicacion.ts, src/interfaz/pantallas/mate-*.ts, src/interfaz/pantallas/material/, src/interfaz/respuestas.ts, src/interfaz/servidor-http.ts, src/interfaz/render/, src/interfaz/cliente/, src/interfaz/publico/estilo/, src/interfaz/publico/hoja-dialogo.css, docs/areas/PANT/maquetas/, tests/unidad/aplicacion/mate/descarga*.test.ts, tests/unidad/interfaz/pantallas/mate-*.test.ts, tests/unidad/interfaz/pantallas/material/, tests/unidad/interfaz/servidor-http-recursos.test.ts, tests/unidad/interfaz/render/, config/en-rojo/MATE-*, docs/areas/MATE.md, docs/deuda-diseno.md, docs/tickets/mate-descarga.md]
estado: hecho
---
# Lo aprobado se descarga desde Material, para leerlo y para Anki

**Qué:** implementa la regla de la descarga de `specs-descarga`. Un caso de uso de MATE da lo que se descarga de un dominio (sin borrador ni reservados, y solo con el diagnóstico hecho), y la interfaz lo pinta: en Material, junto a cada dominio con contenido aprobado, «Descargar para leer» y «Descargar para Anki». Para leer, una página con su CSS de impresión y un botón «Guardar como PDF» que abre el imprimir del navegador; el diagrama va con `<img>`, como fija `pant-pantallas-material`. Para Anki, un fichero `.txt` separado por tabuladores que se descarga como adjunto, con las cabeceras que lee Anki (`#separator:tab`, `#html:true`, `#tags column:3`). Diseñado dos veces: escribe en «Mecanismo» de `docs/areas/MATE.md` la interfaz elegida y la descartada. Se usa en Material, que hace `pant-pantallas-material`.

**Hecho cuando:** los escenarios de la regla pasan y sus ficheros salen de `config/en-rojo/`; la página y el fichero tienen pruebas de `render/`; `revisor-evidencia` ha revisado los textos; la página, vista con `agent-browser` a 412 px en claro y en oscuro y en la vista de impresión, se lee bien; `make cerrar-area A=MATE` da verde; y `make check` da verde.

**Leer primero:** las «Decisiones del dueño (05-12-2026)» de `docs/tickets/specs-descarga.md`; la regla nueva de `features/material.feature`; «Mecanismo» de `docs/areas/MATE.md`; `docs/areas/PANT/DESIGN.md`; la decisión 8 de `docs/tickets/pant-pantallas-material.md` (el diagrama con `<img>`).

## Por qué

El dueño lo pidió el 05-12-2026 (`specs-descarga`, «## Por qué»).

## Dudas

**¿Debe la página de descarga decir «Se puede descargar después del diagnóstico» si se abre su URL a mano antes del diagnóstico?** Respuesta: pendiente.
- **Hallazgo.** Con el diagnóstico sin terminar, `GET /material/descargar` y sus recursos dan un 404 sin texto (`src/interfaz/pantallas/mate-descarga.ts`); el texto solo sale en Material, junto al dominio (`elegir-dominio.ts`). @MATE-9.13 (`features/material.feature:880-892`) dice «intenta descargar … la aplicación le dice …», que el caso de uso cumple.
- **Propuesta (recomendada).** Dejarlo así: Material no enseña el enlace en ese caso, así que solo llega a la URL quien la escribe a mano o un enlace viejo; una página de error propia sería código para un camino que la interfaz no ofrece.
- **Alternativa.** La página rechazada muestra una página con ese texto y un enlace a Material en vez del 404; cuesta una pantalla más y su test.
