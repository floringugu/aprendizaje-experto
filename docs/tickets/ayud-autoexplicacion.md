---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos, ayud-primera-sesion, ayud-pantallas]
toca: [src/aplicacion/ayud/, src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/, src/aplicacion/pant/pantalla-practica.ts, src/interfaz/pantallas/practica/autoexplicacion.ts, tests/unidad/aplicacion/ayud/, tests/unidad/aplicacion/recu/, tests/unidad/aplicacion/pant/pantalla-practica*.test.ts, tests/unidad/interfaz/pantallas/practica/autoexplicacion.test.ts, config/en-rojo/AYUD-6.*, config/en-rojo/AYUD-8.7, docs/tickets/ayud-autoexplicacion.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: la autoexplicación tras la instrucción, con su pantalla

**Qué:** la última parte de la cadena de AYUD (`docs/tickets/ayud.md`, «Cómo se dividió»). En las fases intermedia y avanzada, tras la instrucción de un objetivo nuevo se pide una autoexplicación, que se escribe y no se corrige (regla 6). Implementa `escribirAutoexplicacion`, hoy `sinImplementar` (`src/aplicacion/ayud/casos-de-autoexplicaciones.ts`), la pone en la sesión tras la instrucción y antes del ejemplo, nunca sobre él (AYUD-6.6), y la pinta en `src/interfaz/pantallas/practica/autoexplicacion.ts` con el mismo estilo de fichas de `ayud-pantallas`: la instrucción a la vista, un campo de texto y un botón para seguir. También saca del rojo AYUD-8.7, cuya tabla (`tests/aceptacion/soporte/ayuda-orden.ts:100-160`) pide el elemento `autoexplicacion` tras la instrucción (duda (d) de `docs/tickets/ayud-primera-sesion.md`).

**Hecho cuando:** pasan AYUD-6.1, 6.2, 6.3, 6.4, 6.6, 6.7 y 6.8, y AYUD-8.7, y sus ficheros de `config/en-rojo/` están borrados; la pantalla tiene sus pruebas de `render` y las de accesibilidad de PANT (§17.1 y §17.7), y vista con `agent-browser` a 412 px en claro y en oscuro sigue el estilo de las fichas; D13 queda pagada si `ayud` la dejó para aquí; la interfaz elegida y la descartada están en «## Diseño» de este ticket; y `make check` da verde.

**Leer primero:** `features/ayuda.feature:318-419` (la regla 6) y `:20-30` (por qué va sobre la instrucción); `src/aplicacion/ayud/autoexplicaciones.ts` y `casos-de-autoexplicaciones.ts`; `tests/aceptacion/pasos/ayuda-autoexplicacion.ts`; D13 en `docs/deuda-diseno.md`; «## Diseño» de `docs/tickets/ayud.md`, `ayud-primera-sesion.md` y `ayud-pantallas.md`.

## Por qué

Son 7 de los 43 escenarios en rojo de AYUD (`config/en-rojo/`). Cambian el fichero que monta la sesión, como `ayud` y `ayud-primera-sesion`, y el modelo de la Sesión de práctica, como `ayud-pantallas`: por eso va después de las dos (decisión 1 de `ayud`, 06-12-2026).

## Decisiones del dueño (06-12-2026)

1. **Va al final de la cadena**, tras `ayud-primera-sesion` y `ayud-pantallas`, porque comparte con ellas el fichero que monta la sesión y el modelo de la pantalla (decisión 1 de `docs/tickets/ayud.md`).
2. **AYUD-8.7 va aquí**, porque pide el elemento de autoexplicación que pone este ticket. Añadirlo en `ayud-primera-sesion` habría roto AYUD-4.3, 5.4 y 8.10.
