---
fase: aceptacion
area: TARE
depende: [tare-practica]
toca: [tests/aceptacion/pasos/borradores-en-sesiones.ts, config/en-rojo/TARE-1.6, docs/tickets/tare-pasos-tareas-agotadas.md, docs/tickets/tare-practica.md]
estado: abierto
---
# TARE: el paso «pide tareas de práctica hasta que no quedan más» usa la aplicación ya preparada

**Qué:** el paso `When('pide tareas de práctica hasta que no quedan más', …)` de `tests/aceptacion/pasos/borradores-en-sesiones.ts:143-155` llama a `actual.aplicacion()` en la línea 148, y por eso TARE-1.6 sigue en rojo aunque `pedirTarea` ya lo cumple (`tare-practica`, PR #301). Con `actual.listo()`, como los demás pasos que actúan sobre la aplicación preparada, el escenario pasa: lo probó `tare-practica` en local y lo revirtió porque el fichero no era de su carril. Se cambia esa llamada, se borra `config/en-rojo/TARE-1.6` y se contesta la duda de `docs/tickets/tare-practica.md` diciendo que la arregla este ticket.

**Hecho cuando:** `@TARE-1.6` pasa y su fichero de `config/en-rojo/` está borrado, los demás escenarios que usan el paso siguen como estaban y la comprobación de la fase en verde.

**Leer primero:** `tests/aceptacion/pasos/borradores-en-sesiones.ts:143-160`; la sección «## Dudas» de `docs/tickets/tare-practica.md`; qué hace `listo()` frente a `aplicacion()` en el mundo de `tests/aceptacion/soporte/` (`git grep -n "listo()" -- tests/aceptacion/soporte/`).

## Por qué

`tare-practica` (#301) dejó TARE-1.6 en rojo con una «Respuesta: pendiente.» en sus dudas: el fallo está en el soporte de aceptación, no en el código. Es el mismo caso que `pant-acept-paso-sesion` (#296): un arreglo de pasos en su propio ticket de aceptación.
