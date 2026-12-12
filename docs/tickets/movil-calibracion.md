---
fase: impl
area: MOVI
depende: [movil-practica, movil-calibracion-maquetas, cali-experimento-prueba]
toca: [movil/, docs/areas/MOVI.md, docs/deuda-diseno.md, docs/tickets/movil-calibracion.md]
estado: abierto
---
# MOVI: las pantallas de calibración y del experimento de releer funcionan en la app

**Qué:** las pantallas de la maqueta aprobada de `movil-calibracion-maquetas` pasan a funcionar con la lógica de CALI, sin copiarla. El paso 2 del bucle semanal enseña la pantalla de calibración que toca, con las siluetas o las tarjetas que calcula `src/aplicacion/bucl/calibracion.ts`, y abrir una tarjeta no cuenta como intento. «Ajustes» ofrece el experimento de releer y lo lleva entero con los casos de uso de `src/aplicacion/cali/casos-de-experimento.ts`: empezar, estudiar las dos mitades, la prueba, el resultado y cancelar. Lo que se hace en el experimento se guarda en el móvil y sube con la copia del progreso como el resto (`movil-practica`). Si la maqueta pedía algo que la lógica no da, se anota en «## Dudas» y no se inventa.

**Hecho cuando:** cada pantalla de la maqueta funciona en Expo web con datos de verdad, con capturas de `agent-browser` a 412 px en claro y en oscuro en el PR. Los escenarios de CALI siguen en verde y `make check` da verde. El PR no se fusiona sin las capturas.

**Leer primero:** `docs/tickets/movil-calibracion-maquetas.md` y su maqueta aprobada en `docs/areas/MOVI/maquetas/`; `docs/tickets/movil-practica.md`; `docs/areas/CALI.md`; `src/aplicacion/cali/casos-de-experimento.ts` y `src/aplicacion/bucl/calibracion.ts`.

## Por qué

Es la segunda mitad de las pantallas de CALI en la app (decisiones 2 y 3 del 12-12-2026 en `docs/tickets/movil-calibracion-maquetas.md`). Va al final, cuando la lógica de CALI está entera (`cali-experimento-prueba` cierra el área) y la app ya guarda y sincroniza el progreso (`movil-practica`).
