---
fase: specs
area: PANT
depende: []
toca: [features/movil.feature, docs/areas/MOVI.md, config/parametros/, docs/tickets/specs-movil.md, docs/tickets/movil-pasos.md, docs/tickets/movil-base.md, docs/tickets/movil-maquetas.md, docs/tickets/movil-servidor.md, docs/tickets/movil-practica.md, docs/tickets/arnes-version-movil.md]
estado: abierto
---
# PANT y MOVI: las reglas de la app del móvil, de la sincronización y de la entrada desde internet

**Qué:** abre el área MOVI con `features/movil.feature` y `docs/areas/MOVI.md` (con `docs/areas/plantilla.md`). Las reglas de la versión 1: emparejar la app con el QR del PC; practicar sin conexión con la lógica de siempre; mandar al PC una copia del progreso y recoger el material nuevo cuando lo ve; avisos locales de los repasos de hoy y del bucle semanal, programados en el móvil; y la entrada desde internet: solo se responde a la dirección pública de Funnel y a las de siempre, y se limitan los intentos de emparejar. Los números nuevos, como el límite de intentos, van a `config/parametros/` con su nivel de evidencia. El mismo PR sube los tickets MOVI que esperaban a que existiera el área: `movil-pasos`, `movil-base`, `movil-maquetas`, `movil-servidor`, `movil-practica` y `arnes-version-movil`, copiados del orquestador. El ticket va en el área PANT porque MOVI no existe hasta que este PR cree `features/movil.feature` (`problemaDeArea`, `scripts/arnes/comun/alcance.ts:198`), y PANT ya tiene el emparejamiento y la lista de direcciones.

**Hecho cuando:** `features/movil.feature` tiene sus escenarios con IDs `MOVI-n.m`; `docs/areas/MOVI.md` dice el mecanismo y las interfaces descartadas; `npm run tickets` da verde con los siete tickets; la comprobación de la fase specs da verde; y el PR espera al dueño, porque `features/` tiene dueño.

**Leer primero:** `docs/tickets/arnes-movil.md`, «## Decisiones del dueño»; `docs/areas/PANT.md:18-30` (el emparejamiento y la lista de direcciones); `features/pantallas.feature`, las reglas del emparejamiento (`git grep -n -i "emparej" -- features/pantallas.feature`); `docs/plan.md:1078`; y `docs/areas/plantilla.md`.

## Por qué

El dueño pidió el 08-12-2026 una app nativa que funcione sin conexión, desde cualquier red y con avisos en el móvil (`docs/tickets/arnes-movil.md`). Ninguna feature dice hoy cómo se sincroniza ni cómo se entra desde internet: `git grep -n -i -E "sincroniz|sin conexión" -- features/` no da reglas de esto.

## Decisiones del dueño (08-12-2026)

1. **Versión 1: practicar y sincronizar.** Hoy, la sesión de práctica, el bucle semanal, Ajustes, sincronizar y los avisos locales de repasos y bucle. Las tareas, el examen final y los avisos al instante de «Corrección lista» y «Borrador listo» quedan para la versión 2, con el servicio de avisos de Expo y Firebase.
2. **El progreso vive en el móvil**: el PC guarda una copia y no practica, y su web queda para añadir y revisar material.
3. **Para entrar desde internet, el emparejamiento de siempre más una revisión**: la dirección pública en la lista, un límite de intentos y una revisión de qué rutas se ven desde fuera. Sin contraseña.
4. **Un área MOVI para todo**: la sincronización, el trabajo sin conexión y los avisos, tanto del servidor como de la app.
5. Las decisiones 1 a 8 de `docs/tickets/arnes-movil.md`.
