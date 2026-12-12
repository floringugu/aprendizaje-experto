---
fase: impl
area: MOVI
depende: [movil-maquetas]
toca: [movil/, docs/areas/MOVI/maquetas/, docs/tickets/movil-calibracion-maquetas.md]
estado: abierto
---
# MOVI: las maquetas de la calibración y del experimento de releer en la app, para que el dueño las apruebe

**Qué:** añade a las maquetas de `movil-maquetas`, con datos de prueba y sin lógica real, las pantallas de CALI que la app enseña. En el paso 2 del bucle semanal, las dos pantallas de calibración, una por bucle (CALI-6). Pantalla 1: una silueta por objetivo y grupo de ítems, con «Aún no hay datos suficientes» cuando faltan (CALI-4). Pantalla 2: las tarjetas de la prueba de retención con su recuento «Siguen en pie N de M» y la tarjeta abierta (CALI-5). Desde «Ajustes», el experimento de releer (CALI-7): elegir el objetivo y empezar o el aviso de que no hay ítems suficientes (CALI-8); el estudio de las dos mitades, con el modo releer (CALI-9 y CALI-13); la prueba (CALI-10); el resultado con las dos pilas (CALI-11); y cancelar. Los textos siguen CALI-6.4: hablan de los ítems, no de la persona, y las siluetas empiezan por el nombre corto del objetivo. Si `movil-maquetas` ya dibujó el paso 2 del bucle, este lo completa. Se entra por la misma ruta de maquetas, y cada pantalla y estado se añade al índice de `docs/areas/MOVI/maquetas/` con sus supuestos.

**Hecho cuando:** cada pantalla y estado de la lista se ve en Expo web con `agent-browser` a 412 px, en claro y en oscuro, con las capturas en `docs/areas/MOVI/maquetas/capturas/` y en el PR. La exportación web queda lista para que el orquestador la enseñe al dueño. `make check` y `npm run tickets` dan verde. El PR no lleva la fusión automática: se fusiona cuando el dueño apruebe la maqueta.

**Leer primero:** `docs/tickets/movil-maquetas.md` y el índice de `docs/areas/MOVI/maquetas/`; `features/calibracion.feature`, las reglas CALI-4 a CALI-13 (`git grep -n "Regla:" -- features/calibracion.feature`); `src/aplicacion/bucl/bucle.ts`, los tipos `Silueta` y `Tarjeta`, y `src/aplicacion/cali/experimento.ts`, para que los datos de prueba tengan la forma de los de verdad; `docs/areas/PANT/DESIGN.md`.

## Por qué

Todas las pantallas de CALI son de la app del móvil (`features/calibracion.feature:9`, desde `specs-web-sin-practica`). Ningún ticket del móvil las dibujaba: `git grep -n -i -E "silueta|tarjeta|experimento" -- docs/tickets/movil-*.md` no daba nada el 12-12-2026, y `movil-maquetas` solo nombra «el bucle semanal» y «Ajustes». Ninguna pantalla se hace sin una maqueta aprobada (plan §17).

## Decisiones del dueño (12-12-2026)

1. **Un ticket MOVI nuevo, no ampliar `movil-maquetas` ni `movil-practica`**, que ya van justos de tamaño (división de `docs/tickets/cali.md`).
2. **La maqueta va aparte de las pantallas conectadas**, como `movil-maquetas` y `movil-practica`: el dueño la ve y la aprueba antes de que se conecte con la lógica.
3. Siguen valiendo las de `movil-maquetas`: maquetas nuevas pensadas para el móvil, directamente en Expo, con la identidad de la web.
