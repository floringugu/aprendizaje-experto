---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos, ayud]
toca: [src/interfaz/pantallas/practica/instruccion.ts, src/interfaz/pantallas/practica/ejemplo.ts, src/interfaz/pantallas/pant-practica.ts, src/interfaz/render/fichas.ts, src/interfaz/cliente/fichas.ts, src/interfaz/cliente/constantes.ts, src/interfaz/cliente/principal.ts, src/interfaz/pantallas/practica/estudio.ts, src/interfaz/publico/estilo/componentes/fichas.css, src/interfaz/publico/estilo/estilo.css, src/aplicacion/pant/pantalla-practica.ts, src/aplicacion/pant/pantallas.ts, src/aplicacion/pant/casos-de-pantallas.ts, tests/unidad/interfaz/pantallas/practica/instruccion.test.ts, tests/unidad/interfaz/pantallas/practica/ejemplo.test.ts, tests/unidad/interfaz/pantallas/pant-practica*.test.ts, tests/unidad/interfaz/render/fichas.test.ts, tests/unidad/interfaz/cliente/fichas.test.ts, tests/unidad/aplicacion/pant/pantalla-practica*.test.ts, tests/unidad/aplicacion/pant/pantallas-practica.test.ts, tests/unidad/interfaz/pantallas/practica-de-prueba.ts, docs/areas/AYUD/maquetas/, docs/areas/PANT/maquetas/estilo.css, docs/areas/PANT/maquetas/componentes/fichas.css, docs/tickets/ayud-pantallas.md, docs/deuda-diseno.md]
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

## Diseño

Lo recoge `ayud-cierre` en `docs/areas/AYUD.md`.

**Interfaz elegida: las fichas son un apilado de `<article>` que la página trae entero, y el cliente enseña de una en una.**

- El modelo de la Sesión de práctica gana dos pasos: `instruccion` (con la `InstruccionPresentada`) y `ejemplo` (con el `EjemploPresentado`). Salen del primer elemento de la sesión que no sea una autoexplicación (de `ayud-autoexplicacion`): hasta ahora solo salían los ítems.
- `src/interfaz/render/fichas.ts` es el módulo profundo: `partirEnFrases` (con `Intl.Segmenter`, sin IA) y `fichas`, que recibe el contenido de cada ficha y devuelve la pila con sus segmentos de progreso, y el formulario final. Las dos pantallas (`practica/instruccion.ts` y `practica/ejemplo.ts`) solo dicen qué lleva cada ficha: la frase, o el paso, con su diagrama y su «Ver en tu documento» (`<details>`). Una ficha es una `<article>` con la etiqueta «Idea 1 de 3» o «Paso 1 de 4», el texto, el diagrama y la fuente.
- **Sin JavaScript** se ven todas las fichas seguidas y, debajo, el botón del formulario que sigue («Seguir» en la instrucción, «Hecho: ir a la pregunta» en el ejemplo). **Con él**, `src/interfaz/cliente/fichas.ts` (funciones puras, como el resto del cliente; `principal.ts` solo las une al DOM) deja una ficha a la vista, enseña «Anterior» y «Siguiente», pasa con un deslizamiento de más de 50 px (como la maqueta) y cambia el «Siguiente» de la última ficha por el botón del formulario. Con `prefers-reduced-motion` la ficha no se anima.
- El ejemplo lleva arriba su diagrama (una vez) y debajo un paso por ficha; la instrucción repite el diagrama en cada ficha, como la maqueta, porque cada frase se estudia sola. El diagrama es un `<img>` que da `GET /practica/diagrama?dominio=&pieza=instruccion|ejemplo` (el SVG lo escribe la IA y nunca va inline, como en MATE): lo sirve el paso en curso del modelo.
- «Ver en tu documento» enseña la `fuente.fragmento` entre comillas y, debajo, «documento · lugar». Es la cita de la pieza entera, la misma en todas sus fichas, porque `Fuente` es una por pieza y no una por frase. Sin `fuente` (contenido escrito a mano, o la instrucción mientras `ayud-primera-sesion` no la rellene) la ficha no lleva el desplegable.
- Acabar el ejemplo es un `POST /practica/ejemplo-estudiado` con `dominio` y `ejemplo`, que solo actúa si ese ejemplo es el del paso en curso (como `/practica/responder`) y llama a `estudiarEjemplo`. Acabar la instrucción es un enlace a `/practica?dominio=&instruccion=vista`, que abre el modelo sin esa instrucción (`instruccionVista` en la petición de `abrirPantalla`).

Por qué: sirve el HTML completo y funciona sin JavaScript; el cliente solo decide qué ficha se ve, así que se prueba sin DOM, y el servidor guarda estado solo donde ya existe (la cola de `estudiarEjemplo`).

**Descartada: la lectura continua** (la instrucción como un solo bloque de texto, el ejemplo como una lista numerada con el diagrama debajo y un solo botón «Seguir»). Es lo más simple: una sola vista sin cliente, y los pasos se leen de arriba abajo. Se descarta porque es el texto plano que el dueño juzgó «no se entiende nada» (06-12-2026), sin el diagrama junto a lo que explica ni la cita a un toque.

**Lo que queda fuera, y dónde**

- El aro sobre el diagrama y su interruptor: un ticket aparte (decisión 3).
- La autoexplicación tras la instrucción: `ayud-autoexplicacion`.
- Cómo se da por vista la instrucción cuando llegue en la sesión: la duda de abajo.

## Dudas

**¿Cómo se da por vista la instrucción de la sesión, y qué enunciado lleva un ejemplo?** Respuesta (dueño, 06-12-2026): lo que ya se puede. La pantalla da por vista la instrucción sin guardar nada (`?instruccion=vista`); la acción que la guarda llega en un ticket posterior. Encima del ejemplo va «Ejemplo resuelto», el nombre de su objetivo y el diagrama; el enunciado, si se quiere, es un ticket specs aparte.
- **Hallazgo.** `sesionEnCursoDe` (`src/aplicacion/recu/sesion-en-curso.ts`) no pone la instrucción en la cola, y `CasosDeSesiones` no tiene un caso de uso para darla por vista, como `estudiarEjemplo` para el ejemplo; `ayud-primera-sesion` es quien la pone en la sesión. Además, `EjemploPresentado` no trae enunciado (el contenido solo tiene `pasos`), y el ticket pide «su enunciado y su diagrama arriba».
- **Propuesta (recomendada).** Mientras tanto, la pantalla da por vista la instrucción sin guardar nada, con `?instruccion=vista`; arriba del ejemplo va «Ejemplo resuelto» con el nombre de su objetivo y el diagrama. Cuando `ayud-primera-sesion` diga cómo se consume la instrucción, se cambia el enlace por esa acción; y si se quiere un enunciado, es un ticket specs que lo añada al contenido.
- **Alternativa.** Esperar a `ayud-primera-sesion` antes de hacer la ficha de la instrucción: bloquea este carril sin necesidad, porque la ficha y su prueba no dependen de eso.
