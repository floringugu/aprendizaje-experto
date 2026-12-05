# La interfaz sin framework ni compilación: datos y técnicas

Resumen de las pruebas del 05-12-2026 que llevaron a la decisión del plan §2 («Interfaz web local»): HTML, CSS y JS sin framework y sin compilar. Lleva los datos de la decisión y lo que hace falta para hacer las cinco técnicas de las pantallas. Lo leen `pant-pantallas` y `pant-pantallas-material` antes de abrir su carril.

## Por qué

Se probó la misma Sesión de práctica (siete fases, de la pregunta al feedback) en tres variantes con el mismo aspecto: las 21 fotos, a 412×915, salen iguales píxel a píxel.

| Variante | Qué es |
|---|---|
| A | Sin framework y sin compilar. |
| B | El mismo código compilado con Vite 8. |
| C | Preact 11 con signals. |

### Prueba a ciegas en el móvil

Una sesión de 7 pares de 15, casi todos puntuados 5 de 5. En «¿Cuál prefieres?»: A–B 1–2, A–C 1–0 y B–C 2–1. Ninguna llega a los 4 de 5 que se pedía para compilar o para Preact; con tan pocos pares, un 3–2 es ruido.

### Medida en el móvil

Solo de B y C: A no se midió en el móvil. En el PC, con la CPU frenada ×4, A y B navegan igual (69 ms hasta la siguiente pregunta los dos).

| | B | C |
|---|---|---|
| Cambios de fase con fotogramas perdidos | 27 % | 29 % |
| Hasta la siguiente pregunta (mediana) | 145 ms, prerenderizada el 100 % | 83 ms |
| Interacción, p98 | 80 ms | 112 ms |

Todo queda por debajo de los 200 ms que Chrome da por «bueno» en la medida de interacción (INP).

### Coste

| | A | B | C |
|---|---|---|---|
| Paquetes en `node_modules` | 0 | 15 (37 MB) | 91 (59 MB) |
| Líneas propias de la pantalla | 97 | 97 | 224 |
| Configuración de compilación | ninguna | 4 ficheros | la de Vite y `tsconfig` ampliado |
| JS que llega | 12,1 KB sin comprimir, en 8 módulos | 1,2 KB comprimido | 10,1 KB comprimido |

Dos fallos de aspecto salieron solo al compilar o al usar JSX, y cuentan en la decisión:

- Con su objetivo por defecto, el minificador de CSS de Vite reescribe un selector con `:has()` y cambia su especificidad: la respuesta correcta elegida salía azul en vez de verde. Se arregla fijando el objetivo del CSS en navegadores con `:has()`. Sin compilar, lo que se escribe es lo que llega.
- En JSX, una frase con un dato dentro («La respuesta correcta es «{opción}».») son tres nodos de texto, y Chrome no aplica el *kerning* entre nodos. Se arregla con una sola cadena por frase.

### Lo que A paga

- **Red.** Sirve el CSS y el JS sin minificar y sin comprimir, y revalida cada recurso con `no-cache` y `ETag`: 36 peticiones 304 por pregunta (17,7 KB) y 388 KB en frío, de ellos 344 KB de la fuente. Con compresión al vuelo con `node:zlib` (sin dependencias ni compilación), el CSS bajaría de 26,8 KB a 5,9 KB y el JS de 12,1 KB a 4,9 KB. Con `immutable` desaparecerían las revalidaciones, pero sin compilar los nombres no llevan hash.
- **Nada que instalar ni que compilar.** Arranque del servidor en 77–84 ms.

## Las cinco técnicas

Se hicieron las cinco con CSS, HTML y cabeceras, sin más JS que el de los gestos. Cada una dice dónde entra y qué hace falta.

### 1. View Transitions entre documentos

El cambio de pantalla se anima solo, sin JS: `@view-transition { navigation: auto }` en el CSS de base. Es lo que anima los pasos de una fase a la siguiente cuando cada una es un documento.

- Funciona también después de un formulario `POST` que responde con 303 y redirige a un `GET`: la transición se dispara igual que con un enlace. No hace falta otra vía.
- Funciona en un contexto no seguro (`http://192.168.x.x`).
- Mientras dura la transición de entrada (≈ 0,5 s), un toque no llega al botón: el navegador lo manda al documento. Con personas no debería notarse.

### 2. Precarga de la pregunta siguiente

En la fase de feedback, la respuesta lleva la cabecera `Speculation-Rules: "/ruta/de/la/regla"`. La regla apunta a la pregunta siguiente (`prerender`, con `eagerness: immediate`), y Chrome la pide y la renderiza mientras la persona lee el feedback.

Hace falta:

- **El tipo `application/speculationrules+json`** en la ruta de la regla. Con `application/json` o `text/plain` Chrome la ignora en silencio: ni petición ni error.
- **Una ruta por regla** que el servidor genere para la pregunta que viene, y la cabecera solo en la fase de feedback.
- **Ningún cambio de CSP.** Con la regla en la cabecera, `default-src 'self'` sirve tal cual.
- **`Cache-Control: no-store` no impide el prerender:** la página destino se pide con `Sec-Purpose: prefetch;prerender` y se activa igual.
- **Sin contexto seguro** (`http://192.168.x.x` por la wifi de casa) solo se pierde el prefetch, que hace de red de seguridad cuando Chrome descarta el prerender por memoria o por ahorro de batería. Por cable y con `adb reverse`, `http://localhost` es seguro y no se pierde nada.
- **Con las herramientas de desarrollo del navegador conectadas, Chrome no prerenderiza nunca.** Una prueba automática con el navegador controlado no ve el prerender; se comprueba a mano en el móvil, sin abrir `chrome://inspect`.

Resultado en el móvil, en la variante compilada (la cabecera y la regla son las mismas que las de A): la pregunta siguiente llegó prerenderizada en el 100 % de los cambios y tardó 145 ms de mediana.

### 3. Muelles `linear()` como tokens

Cada muelle es un token de CSS con su curva `linear()` y su duración, calculados una vez fuera del CSS:

- `--muelle-banda` (la banda del feedback al subir): amortiguamiento 0,85 y respuesta 0,35 s, 488 ms;
- `--muelle` (la pulsación, que escala a 0,97 y vuelve): 0,6 y 0,3 s, 486 ms;
- `--muelle-hoja` (la hoja de la fuente al subir): 0,8 y 0,3 s, 405 ms.

Hace falta:

- **La curva se calcula con el oscilador amortiguado:** posición = 1 − e^(−ζωt)·(cos ω<sub>d</sub>t + (ζω/ω<sub>d</sub>)·sen ω<sub>d</sub>t), con ω = 2π/respuesta, ω<sub>d</sub> = ω·√(1 − ζ²) y ζ el amortiguamiento. Se muestrea en unos 25 puntos hasta que queda a menos de 0,001 del final, y la duración es ese instante.
- **Los parámetros los eligió el prototipo,** no las maquetas, que usaban `cubic-bezier(0.34, 1.56, 0.64, 1)` en 380 ms y 260 ms para la banda. El dueño eligió los del prototipo (decisión 8 de `pant-pantallas`, 05-12-2026), y las maquetas ya los llevan en `medidas.css`.
- **Un cálculo de la curva en JS** también para la hoja, porque al soltar el arrastre la animación sale de donde la dejó el dedo, con la misma curva.
- **Respetar «reducir movimiento»** (plan §17.1), también con los muelles.

### 4. La hoja de la fuente como `<dialog>`

La hoja es un `<dialog>` que se abre y se cierra sin JS: el botón lleva `command="show-modal"` y `commandfor="<id de la hoja>"`; el de cerrar, `command="close"`; y el `<dialog>` lleva `closedby="any"`, que lo cierra con Escape o con un toque fuera.

- El **arrastre** lo lleva el cliente: sigue el dedo y, al soltar, anima con la curva de `--muelle-hoja` desde donde lo dejó.
- Al cerrarse (con «Cerrar», con Escape o con un toque fuera) la hoja baja con la misma curva, solo con CSS (`@starting-style` y `transition-behavior: allow-discrete` en `display` y `overlay`), por decisión del dueño del 05-12-2026 (decisión 5 de `pant-pantallas-material`). Con «reducir movimiento» no se anima.
- El `<dialog>` trae estilos del navegador (margen, borde, fondo): hay que reiniciarlos, y el reinicio va sin capa o en una propia para que gane a las capas de las maquetas.

### 5. El deslizador de confianza declara también en `pointerup`

Con JS, la confianza se declaraba en `input`, y un toque justo en el valor de partida (50) no lo dispara: el deslizador no declaraba y el botón seguía desactivado. Con el dedo tampoco llega `click`. Se declara también en `pointerup`.

- Sin JS, el formulario envía el 50 del `value` inicial: no hay forma de saber si la persona tocó. Es un límite conocido, que el cliente con JS sí resuelve.
- El botón «Comprobar la respuesta» sale con `aria-disabled="true"` en la maqueta. Sin JS funciona (envía el 50), pero un lector de pantalla lo anuncia como desactivado: conviene que lo ponga el cliente, no el HTML.

## Lo que queda abierto

- **El chat del tutor socrático.** Es la única modalidad con varios turnos seguidos y respuestas que llegan poco a poco, y no está en estas pruebas. Se prueba con un prototipo pequeño sin framework antes de implementarlo (plan §2, `specs-tutor-socratico`).
- **Compresión y caché de los estáticos** (el apartado «Lo que A paga»): la mide `pant-pantallas` con sus pantallas reales en el móvil y, si compensa, abre un ticket PANT.
