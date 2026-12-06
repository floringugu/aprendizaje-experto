---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos, ayud]
toca: [src/interfaz/pantallas/practica/instruccion.ts, src/interfaz/pantallas/practica/ejemplo.ts, src/interfaz/pantallas/pant-practica.ts, src/interfaz/render/fichas.ts, src/interfaz/cliente/fichas.ts, src/interfaz/cliente/principal.ts, src/interfaz/publico/estilo/componentes/fichas.css, src/interfaz/publico/estilo/estilo.css, src/aplicacion/pant/pantalla-practica.ts, tests/unidad/interfaz/pantallas/practica/instruccion.test.ts, tests/unidad/interfaz/pantallas/practica/ejemplo.test.ts, tests/unidad/interfaz/pantallas/pant-practica*.test.ts, tests/unidad/interfaz/render/fichas.test.ts, tests/unidad/interfaz/cliente/fichas.test.ts, tests/unidad/aplicacion/pant/pantalla-practica*.test.ts, docs/areas/AYUD/maquetas/, docs/tickets/ayud-pantallas.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: la instrucción y los ejemplos resueltos se ven en fichas, con su diagrama y su fuente

**Qué:** lo que AYUD añade a la Sesión de práctica, en `src/interfaz/pantallas/practica/<tipo>.ts` (`docs/areas/PANT.md:41`): la instrucción y el ejemplo resuelto, que hoy se saltan (`src/aplicacion/pant/pantalla-practica.ts:24-26`). La instrucción va en una ficha por frase, partida por la app sin IA; el ejemplo, con su enunciado y su diagrama arriba y un paso por ficha (los retirados no salen); se avanza deslizando o con un botón, y al terminar el ejemplo la pantalla llama a `estudiarEjemplo`. El diagrama va al lado de su texto (AYUD-7) y cada ficha tiene el desplegable «Ver en tu documento», con la frase citada y su documento y lugar, como «Ver fuente» de MATE (`features/material.feature:87`). Parte de la maqueta del dueño del 06-12-2026, que guarda sin el aro en `docs/areas/AYUD/maquetas/`. El aro sobre el diagrama y su interruptor no son de aquí (decisión 2 de `ayud`).

**Hecho cuando:** las dos pantallas tienen sus pruebas de `render` (textos, una ficha por frase y por paso, sin la respuesta de ningún problema, sin elogios, plazos ni fechas de fin, §17.7) y las de accesibilidad de PANT (contraste de 4,5:1 en cada tema, zona táctil de 44 px y las consultas `prefers-*`, con `prefers-reduced-motion` sin animaciones, §17.1); vistas con `agent-browser` a 412 px en claro y en oscuro, coinciden con su maqueta; `web-design-guidelines` no deja ningún hallazgo sin arreglar o sin justificar en el PR (si choca con el §17, manda el §17); y `make check` da verde.

**Leer primero:** el plan §17 (`git grep -n "^## 17" -- docs/plan.md`); `docs/areas/PANT.md:36-50` («Una pantalla por fichero» y «La Sesión de práctica»); `docs/areas/PANT/DESIGN.md`; `src/interfaz/pantallas/pant-practica.ts`; `src/aplicacion/comun/sesiones.ts:90-112`; las decisiones de `docs/tickets/ayud.md`.

## Por qué

El dueño juzga el material por cómo se ve en la app: como texto plano «no se entiende nada», y con fichas, desplegables y diagramas «está bien» (06-12-2026). Vio la maqueta de las fichas y la aprobó («Guay se ve bien»). Sus `toca` no se cruzan con los de `ayud-primera-sesion`, así que van a la vez.

## Decisiones del dueño (06-12-2026)

1. **Una ficha por frase en la instrucción**, partida por la app sin IA, como en la maqueta. Si con material real salen demasiadas, se cambia luego (decisión 4 de `docs/tickets/ayud.md`).
2. **Un paso por ficha en los ejemplos resueltos**, con el enunciado y el diagrama arriba; los pasos retirados no salen (decisión 5 de `ayud`).
3. **De la maqueta entra lo que ya se puede:** las fichas, el diagrama al lado y «Ver en tu documento». El aro animado y su interruptor van en un ticket aparte, que se diseña con el de acelerar la redacción (decisión 2 de `ayud`).
