---
fase: impl
area: PANT
depende: [pant, pant-adaptadores, pant-persistencia, pant-emparejamiento, pant-cliente, pant-servidor, pant-pantallas, pant-pantallas-material, pant-temas]
toca: [src/, tests/unidad/, docs/areas/PANT.md, docs/areas/PANT/maquetas/, docs/tickets/pant-cierre.md, docs/deuda-diseno.md]
estado: hecho
---
# PANT: cerrar el área

**Qué:** los pasos 3 a 7 de la etapa 4 del plan §16 para PANT: `revisor-codigo` y `revisor-evidencia`; las siete pantallas en claro y en oscuro con `agent-browser` a 412 px, comparadas con las maquetas de `docs/areas/PANT/maquetas/`; `web-design-guidelines` sobre `src/interfaz/`, con cada hallazgo arreglado o justificado (si choca con el §17, manda el §17); LibreOffice y Claude Code reales con sus adaptadores; las secciones de `docs/areas/PANT.md` que se completan al cerrar, con las decisiones que dejaron los otros tickets de PANT (`leerIa` sin sesión, qué dominios hay). El paso 8 (`make cerrar-area A=PANT`, `config/cerradas/PANT`, el borrado de `config/en-rojo/PANT-*` y el PR que cierra el área) lo hace `pant-pasos-temas-listo` en el PR #168 (decisión del 06-12-2026). Es el «Hecho cuando» del ticket `pant` antes de dividirlo (30-11-2026), salvo ese paso.

**Hecho cuando:** están hechos los pasos 3 a 7 del plan §16, con `make check` en verde. No crea `config/cerradas/PANT` ni ejecuta el cierre: eso es del paso 8, en `pant-pasos-temas-listo`.

**Leer primero:** el plan §16 (`git grep -n "^## 16" -- docs/plan.md`); `docs/areas/PANT.md`; los tickets `pant-*`, sus secciones de decisiones.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). El cierre necesita todas las partes, y la prueba a mano con `agent-browser` y con los programas reales solo tiene sentido al final.

## Decisiones del dueño (05-12-2026)

1. **`agent-browser` sustituye al navegador de Playwright,** que dejó de funcionar. Lo instala el dueño, fuera del repositorio.
2. **La referencia son las maquetas de `pant-maquetas`,** las siete pantallas, y no la maqueta del 20-10-2026.
3. **`web-design-guidelines` revisa las pantallas al cerrar.** Cada hallazgo se arregla o se justifica. Si choca con el §17, manda el §17.
4. **El paso 8 del cierre pasa a `pant-pasos-temas-listo` (06-12-2026).** Este ticket ya no toca `config/cerradas/PANT` ni `config/en-rojo/PANT-*`: el carril es impl y no puede tocar `tests/aceptacion/`, y los cuatro escenarios de PANT que quedan en `config/en-rojo/` solo pueden salir de la lista con el arreglo de sus pasos, que es de la fase aceptacion. `make cerrar-area A=PANT` en verde, `config/cerradas/PANT` y el borrado de esos cuatro ficheros van en el PR #168 de `pant-pasos-temas-listo`, que depende de este ticket y espera el visto bueno del dueño.

## Decisiones del dueño (06-12-2026)

Las 1 a 3 de arriba son del 05-12 y la 4 del 06-12. Estas son las respuestas del dueño a las dudas de la llamada real a `claude -p` (5 a 8) y a la elección con las medidas delante (9 a 11):

5. **Solo se endurece el esquema; la petición no cambia.** `ESQUEMA` del adaptador (ahora `ESQUEMA_DEL_CONTENIDO`, en `src/infraestructura/mate/esquema-del-contenido.ts`) describe la forma exacta del formato del contenido, que es lo que ya dice `docs/plan.md:63` (`--json-schema` del formato del contenido). `config/peticion-ia.md` no se toca. *Porqué:* la petición es de la fase specs y el fallo estaba en que el esquema solo decía «lista de objetos»; si con el esquema exacto la entrega real sigue sin cumplir el formato, sería un ticket de especificación y se escribe en «## Dudas».
6. **Antes de elegir el modelo y el plazo, se mide.** Con el esquema endurecido y el mismo documento, cinco configuraciones (Opus con esfuerzo `low`, `medium` y `high`; Sonnet con `medium` y `high`). Resultado en «## Medidas de la redacción real (06-12-2026)». *Porqué:* la llamada de la mañana (6 min 30 s, 1,77 USD) no permite decidir sin comparar.
7. **La aceleración va en un ticket aparte, no en este.** El dueño quiere reducir el tiempo con procesos deterministas (lanzar Claude Code sin conectores, skills ni memoria; que la app extraiga el texto del PDF, lo que reabriría `docs/plan.md:63`; que la app ponga ids y fuentes; partir el trabajo por objetivo). Lo diseña el dueño con el orquestador. Aquí no se implementa nada de eso; las medidas de abajo son su dato. *Porqué:* cambia el diseño del adaptador y reabre el plan.
8. **El modelo, el esfuerzo y el plazo los elige el dueño con las medidas delante.** Hasta entonces el adaptador conserva su modelo y su plazo por defecto (600 000 ms). Para medir, `crearClaudeCodeEnPc` acepta ahora `modelo` y `esfuerzo` como opciones (`--model`, `--effort`); sin ellas la orden es la de antes. *Porqué:* es una decisión de coste y de calidad que no es técnica.
9. **La redacción usa Opus con esfuerzo bajo por defecto** (`--model opus --effort low`). *Porqué:* fue la más rápida y barata de las medidas (19 s, 0,22 USD, 6 de 6 piezas válidas). En la prueba no dibujó diagrama; el dueño lo acepta mientras llega la idea de la decisión 11. `crearClaudeCodeEnPc` lo aplica sin que nadie lo pida (`MODELO_POR_DEFECTO`, `ESFUERZO_POR_DEFECTO`), y `modelo` y `esfuerzo` siguen siendo opciones para cambiarlo.
10. **El plazo de la redacción se queda en 10 minutos** (`MS_PLAZO_REDACCION_CLAUDE_CODE`, 600 000 ms, no cambia). *Porqué:* un PDF real es mucho más largo que la prueba de un párrafo, y quedarse corto pierde el borrador entero.
11. **Idea para el ticket de acelerar** (aparte, lo diseña el dueño con el orquestador; no se implementa aquí): dos llamadas, Opus bajo redacta el texto y Opus alto, con cada objetivo y ejemplo y su cita, dibuja solo los diagramas. *Porqué:* con esfuerzo bajo la redacción no dibujó diagrama, y esta idea lo recupera sin pagar el esfuerzo alto en todo el documento.

## Revisión con `web-design-guidelines` (06-12-2026)

Sobre `src/interfaz/` (reglas del skill, copia fijada). Sin cambios de código en esta pasada: lo que cumple y lo que se justifica.

- **Cumple:** foco visible con `:focus-visible` y sin `outline: none` (`base.css:135`); `prefers-reduced-motion` en base, botón, banda y hoja; ninguna `transition: all`; `touch-action: manipulation`, `-webkit-tap-highlight-color` y `overscroll-behavior: contain` en banda, hoja y diálogo; `env(safe-area-inset-*)` en maquetación, pestañas, banda y aviso; `color-scheme` por modo; `text-wrap: balance|pretty`; `tabular-nums` en el deslizador; `lang="es"`; viewport sin `user-scalable`; etiquetas en todos los campos y `name` en todos; `autocomplete="off"` y `spellcheck="false"` en los de texto corto, `type="url"` con `inputmode`; `role="status"` y `role="alert"` en los avisos; `aria-hidden` en los iconos; `aria-current` en la pestaña abierta; nada bloquea pegar (los dos `preventDefault` de `cliente/principal.ts` son del envío doble y de la confianza sin declarar); sin `autofocus`; `alt` en los diagramas; `overflow-wrap: anywhere` en los textos largos.
- **Justificado, sin arreglo:**
  - *Sin `:hover`:* la aplicación es de un móvil emparejado (§17) y el aviso al tocar es `:active` con el muelle (`boton.css:65`). Un hover en un puntero fino no cambia el uso.
  - *Sin enlace de salto:* el `<main>` es el primer elemento enfocable; la barra de pestañas va detrás del cuerpo.
  - *`<img>` de los diagramas sin `width` y `height`:* son SVG de tamaño desconocido; el CSS da `width: 100%` y `height: auto` (`fuente.css`). Sin tamaño, `loading="lazy"` movería el diseño.
  - *`<textarea>` sin `autocomplete="off"`:* el navegador no autocompleta un texto libre y el cambio tocaría varios tests sin efecto práctico.
- **Ya anotado en la deuda (D-PANT-7), no se paga aquí:** sin `<meta name="theme-color">` (el fondo cambia con el tema y los personales; un valor fijo no coincidiría) y «Borrar» un tema personal sin confirmación (`features/pantallas.feature:410` lo da por inmediato: es una duda de spec).

## Con los programas reales (06-12-2026, CLI 2.1.337, LibreOffice real)

- **Límite de uso:** el texto real es «You've hit your 5-hour limit · resets 10pm»; la expresión vieja no lo reconocía y ya sí (PR #174).
- **LibreOffice:** `crearLibreOfficeEnPc().convertirAPdf` da un PDF válido (16 280 B, 0,4-0,5 s) e `instalado()` es verdadero.
- **`claude auth status --json`** da `loggedIn: true`; `claude auth login --help` tiene `--claudeai`, así que la orden del adaptador vale.
- **`PIDE_CODIGO`** (`/(paste|enter)[^\n]*code|code[^\n]*(paste|here)/i`): el binario trae «Paste code here if prompted > » y «Paste code here > », y la expresión los reconoce. No se ha contrastado en vivo porque no se ejecutó `auth login` (es del dueño).
- **Comprobación a mano para el dueño** (no se puede hacer desde una conversación sin cerrar la sesión): en una terminal, `claude auth login --claudeai`. Mirar (a) si aparece una línea con «Paste code here» y (b) si, tras el navegador, la CLI se completa sola o hace falta pegar el código. La CLI imprime «if prompted» aunque el navegador complete el inicio de sesión, así que la entrada del código puede salir siempre y la aplicación enseñaría el campo del código sin que haga falta. Si pasa eso, es un ajuste de texto de Ajustes y va a un ticket nuevo.

## Medidas de la redacción real (06-12-2026)

Mismo documento y misma entrada en las cinco: `mitocondria.pdf` (un párrafo de tres frases, 16 KB; un PDF real será mucho más largo, así que los tiempos y los costes de aquí son un suelo), esquema ya endurecido, `claude -p` real a través del adaptador (`--model` y `--effort` como se pidió), CLI 2.1.337, una llamada por configuración, una detrás de otra. Reloj = del lanzamiento a la entrega revisada; tokens de entrada = `cache_creation` y `cache_read`; pensamiento = `output_tokens_details.thinking_tokens`. Los borradores de cada configuración, en texto legible, están en `/tmp/probe-pant/comparacion.md` (fuera del repositorio; lo envía el orquestador).

| Configuración | Reloj | duration_api_ms | USD | Entrada (creación caché) | Entrada (lectura caché) | Salida | Pensamiento | Aceptadas | Apartadas por `revisarEntrega` |
|---|---|---|---|---|---|---|---|---|---|
| Opus por defecto, esquema viejo (llamada de la mañana) | 6 min 30 s | 387 478 | 1,77 | 104 390 | 45 286 | 46 267 | 34 242 | 8 de 24 | 16 de 24 (3 objetivos, 11 ítems, 2 tareas) |
| Opus · low | 0 min 19 s | 15 776 | 0,22 | 23 019 | 5 538 | 1 895 | 340 | 6 de 6 | ninguna |
| Opus · medium | 0 min 36 s | 32 765 | 0,86 | 97 574 | 9 258 | 3 694 | 1 209 | 7 de 7 | ninguna |
| Opus · high | 1 min 05 s | 62 366 | 1,08 | 111 984 | 148 721 | 7 664 | 2 556 | 7 de 7 | ninguna |
| Sonnet · medium | 0 min 24 s | 21 207 | 0,43 | 100 509 | 12 459 | 2 939 | 919 | 7 de 7 | ninguna |
| Sonnet · high | 0 min 30 s | 26 607 | 0,43 | 96 602 | 23 137 | 3 689 | 1 797 | 7 de 7 | ninguna |

Lo que se ve:
- **El esquema exacto arregla el formato:** las cinco entregas pasan `revisarEntrega` sin apartar ninguna pieza (ni objetivos, ni ítems, ni tareas), frente a 16 de 24 de la mañana.
- **Pero entregan mucho menos:** 1 objetivo y 5-6 ítems en cada configuración; ninguna entrega categorías, tareas ni ejemplos aparte, y la de la mañana entregó 3 objetivos, 17 ítems y 2 tareas. No se ha separado si es por el esquema o por el esfuerzo (con el documento de un párrafo, tampoco hay material para más); con un PDF real habrá que volver a mirarlo.
- **Tiempo y coste:** de 19 s (Opus `low`, 0,22 USD) a 1 min 05 s (Opus `high`, 1,08 USD); Sonnet `medium` y `high` cuestan lo mismo (0,43 USD) y tardan 24 y 30 s. El tiempo y el coste de la mañana (6 min 30 s, 1,77 USD) eran sobre todo pensamiento (34 242 tokens) y salida (46 267).
- **El contexto de entrada pesa más que el documento:** unos 100 000 tokens de creación de caché en cuatro de las cinco (Opus `low` creó 23 019, y no se ha averiguado por qué), con un PDF de un párrafo: la mayor parte no es el documento sino el contexto de Claude Code (herramientas, conectores, skills, memoria), que es lo que el ticket de aceleración del dueño (decisión 7) querría probar a quitar.

## Dudas

**¿Con qué modelo y qué esfuerzo redacta la IA el borrador del material?** Respuesta (dueño, 06-12-2026): Opus con esfuerzo bajo (decisión 9), con las medidas y los borradores delante; no se adopta la propuesta de Sonnet `medium`.
- **Hallazgo.** Con el esquema exacto las cinco configuraciones medidas entregan un borrador que pasa `revisarEntrega` sin apartar nada («## Medidas de la redacción real (06-12-2026)»). Cuestan de 0,22 USD y 19 s (Opus `low`) a 1,08 USD y 1 min 05 s (Opus `high`); Sonnet `medium` y `high` cuestan lo mismo (0,43 USD) y tardan 24 y 30 s. Las cinco entregan lo mismo en esencia: 1 objetivo y 5-6 ítems, sin categorías ni tareas, con un documento de un párrafo (no había material para más). Los borradores legibles están en `/tmp/probe-pant/comparacion.md`. Hoy el adaptador no pasa `--model` ni `--effort`: usa lo que tenga la cuenta.
- **Propuesta (recomendada).** Sonnet con esfuerzo `medium`, es decir `crearClaudeCodeEnPc({ modelo: 'sonnet', esfuerzo: 'medium' })`: 24 s y 0,43 USD, la mitad que Opus `medium` (36 s, 0,86 USD) con la misma entrega medida. `high` en Sonnet no compensa: cuesta igual y tarda 6 s más, y no entregó más. La medida es de un documento de un párrafo y de una sola llamada por configuración, así que no separa la calidad de las cinco: la diferencia que cuente la ve el dueño leyendo los borradores.
- **Alternativa.** Opus `high` (1 min 05 s, 1,08 USD) si al leer los borradores el dueño ve peor calidad en los de Sonnet. Opus `low` (19 s, 0,22 USD) es lo más barato y rápido, con un borrador de 6 piezas igual de válido a la vista de `revisarEntrega`. Dejar el modelo de la cuenta es lo que hacía la llamada de la mañana: 6 min 30 s y 1,77 USD, con 16 de 24 piezas apartadas, aunque con el esquema viejo.

**¿Qué plazo tiene el adaptador para que `claude -p` conteste?** Respuesta (dueño, 06-12-2026): se queda en 600 000 ms (decisión 10), como proponía el carril.
- **Hallazgo.** Hoy son 600 000 ms (10 min). El documento de un párrafo tardó entre 19 s y 1 min 05 s según la configuración, y la llamada de la mañana, con Opus por defecto y el esquema viejo, 6 min 30 s. Un PDF real es mucho más largo y su tiempo no está medido: las cinco medidas son un suelo.
- **Propuesta (recomendada).** Dejar 600 000 ms con Sonnet `medium`: es más de 1,5 veces la llamada más larga que se ha visto (6 min 30 s, con Opus por defecto) y esa llamada ya era más lenta que cualquiera de las cinco medidas. Bajarlo cortaría una redacción larga que el dueño pagaría igual. Cuando el dueño pase un PDF real, se mide su tiempo y se ajusta.
- **Alternativa.** Un plazo que dependa del tamaño del documento, o uno más corto (300 000 ms) si el dueño prefiere un fallo rápido a esperar; cualquiera de los dos cambia el adaptador y pide tests nuevos, y el ticket de aceleración (decisión 7) puede cambiar los tiempos de todos modos.

La elección se aplicó en el último PR del ticket (`crearClaudeCodeEnPc` con `opus` y `low` por defecto, y su test), que le pone `estado: hecho`.
