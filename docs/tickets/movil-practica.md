---
fase: impl
area: MOVI
depende: [movil-maquetas, movil-servidor]
toca: [movil/, docs/areas/MOVI.md, docs/deuda-diseno.md, docs/tickets/movil-practica.md]
estado: abierto
---
# MOVI: la versión 1 de verdad: entrar en la nube, practicar sin conexión, sincronizar, las correcciones por la cola y los avisos locales

**Qué:** las pantallas de la maqueta aprobada de `movil-maquetas` pasan a funcionar: la app entra en Firebase con la cuenta del dueño, con `@react-native-firebase` (build de desarrollo, no Expo Go); guarda el progreso en el móvil; practica sin conexión con la lógica de `src/dominio/` y `src/aplicacion/`; sincroniza con Firestore (sube la copia del progreso, baja el material que publicó el PC y, en un móvil sin progreso, recupera la copia); pide a la cola de la nube la corrección de las preguntas abiertas y registra el intento cuando llega; deja pedir un borrador de un PDF del móvil, que guarda en el móvil y sube por la cola en trozos de menos de 1 MiB, y enseña el borrador que vuelve (MOVI-9); deja revisarlo en el móvil con las reglas de MATE-4 y MATE-5, con las marcas y el texto de las páginas que trae el resultado, y manda cada decisión (aprobar, corregir, descartar o deshacer) como una petición «revisar», tras comprobar en el móvil el formato de una corrección (MOVI-10); y programa en el móvil los avisos de los repasos de hoy y del bucle semanal. Firebase entra por un puerto, para que Expo web, que no carga `@react-native-firebase`, use un doble. Si al empezar no cabe en una sesión sin relevo, se divide en partes con `toca` disjuntos: por ejemplo, entrar y sincronizar; guardar y practicar; las correcciones; y los avisos.

**Hecho cuando:** los escenarios MOVI de la app salen de `config/en-rojo/`. Las pantallas siguen la maqueta aprobada y se ven en Expo web con `agent-browser` a 412 px, en claro y en oscuro, con las capturas en el PR. El dueño las prueba en su móvil con un build de desarrollo que compila él, contra su proyecto de Firebase: practica sin conexión, sincroniza, recibe una corrección con el PC encendido y otra que esperó con el PC apagado, pide desde el móvil el borrador de un PDF y lo recibe, y aprueba una de sus piezas en el móvil y la practica tras sincronizar. `make check` da verde.

**Leer primero:** la maqueta aprobada en `docs/areas/MOVI/maquetas/` y su ticket `docs/tickets/movil-maquetas.md`; `features/movil.feature`; `docs/areas/MOVI.md`; «## Decisiones del dueño (11-12-2026)» y «## Dudas» de `docs/tickets/specs-movil.md`; y lo que dejó `docs/tickets/movil-servidor.md` sobre la forma de la cola y del material en Firestore.

## Por qué

Es la versión 1 que eligió el dueño: practicar en el móvil sin el PC encendido, desde cualquier red (`docs/tickets/arnes-movil.md`), con la copia y la cola en la nube (decisiones del 11-12-2026 de `docs/tickets/specs-movil.md`).

## Decisiones del dueño (08-12-2026)

1. **Versión 1: practicar y sincronizar**, con los avisos locales de repasos y bucle. Las tareas, el examen y los avisos al instante, en la versión 2.
2. **Las pantallas se revisan en Expo web** con `agent-browser`, y en el móvil del dueño antes de cada versión.

## Decisiones del dueño (11-12-2026)

Las de `docs/tickets/specs-movil.md`. Aquí cuentan la 2 (el móvil escribe la copia y las peticiones en Firestore), la 5 (`@react-native-firebase` con build de desarrollo, que compila el dueño) y las respuestas a sus dudas: los avisos nacen apagados, `movil/` importa también de `src/aplicacion/`, la app entra con la cuenta de Google del dueño, redactar desde el móvil entra en la versión 1 con el PDF en trozos, lo que vuelve se revisa en el móvil con peticiones «revisar», y un móvil sin progreso recupera la copia antes de subir nada.
