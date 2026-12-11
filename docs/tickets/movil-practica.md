---
fase: impl
area: MOVI
depende: [movil-maquetas, movil-servidor]
toca: [movil/, docs/areas/MOVI.md, docs/deuda-diseno.md, docs/tickets/movil-practica.md]
estado: abierto
---
# MOVI: la versión 1 de verdad: practicar sin conexión, sincronizar y los avisos locales

**Qué:** las pantallas de la maqueta aprobada de `movil-maquetas` pasan a funcionar: la app guarda el progreso en el móvil, practica sin conexión con la lógica de `src/dominio/`, sincroniza con el PC cuando lo ve (manda la copia del progreso y recoge el material nuevo), y programa en el móvil los avisos de los repasos de hoy y del bucle semanal. Si al empezar no cabe en una sesión sin relevo, se divide en partes con `toca` disjuntos: por ejemplo, guardar y practicar; sincronizar; y avisos.

**Hecho cuando:** los escenarios MOVI de la app salen de `config/en-rojo/`. Las pantallas siguen la maqueta aprobada y se ven en Expo web con `agent-browser` a 412 px, en claro y en oscuro, con las capturas en el PR. El dueño las prueba en su móvil con un APK de prueba. `make check` da verde.

**Leer primero:** la maqueta aprobada en `docs/areas/MOVI/maquetas/` y su ticket `docs/tickets/movil-maquetas.md`; `features/movil.feature`; `docs/areas/MOVI.md`; y la API del servidor de `docs/tickets/movil-servidor.md`.

## Por qué

Es la versión 1 que eligió el dueño: practicar en el móvil sin el PC encendido, desde cualquier red (`docs/tickets/arnes-movil.md`).

## Decisiones del dueño (08-12-2026)

1. **Versión 1: practicar y sincronizar**, con los avisos locales de repasos y bucle. Las tareas, el examen y los avisos al instante, en la versión 2.
2. **Las pantallas se revisan en Expo web** con `agent-browser`, y en el móvil del dueño antes de cada versión.
