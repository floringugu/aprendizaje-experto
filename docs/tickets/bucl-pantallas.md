---
fase: impl
area: BUCL
depende: [bucl, ayud-pantallas]
toca: [src/interfaz/pantallas/bucl-*.ts, src/interfaz/pantallas/bucl/, src/aplicacion/pant/pantalla-bucle.ts, src/interfaz/cliente/principal.ts, src/interfaz/publico/estilo/componentes/bucle*.css, tests/unidad/interfaz/pantallas/bucl-*, tests/unidad/interfaz/pantallas/bucl/, tests/unidad/aplicacion/pant/pantalla-bucle*.test.ts, src/interfaz/pantallas/pant-practica.ts, tests/unidad/interfaz/pantallas/pant-practica*.test.ts, tests/unidad/interfaz/pantallas/peticion-de-prueba.ts, src/interfaz/cliente/bucle.ts, src/interfaz/cliente/intencion.ts, stryker.config.json, tests/unidad/interfaz/cliente/bucle.test.ts, src/interfaz/publico/estilo/estilo.css, docs/areas/PANT/maquetas/componentes/bucle*.css, docs/areas/PANT/maquetas/estilo.css, docs/areas/BUCL/capturas/, docs/tickets/bucl-pantallas.md, docs/deuda-diseno.md]
estado: hecho
---
# BUCL: las pantallas del bucle semanal, un paso por ficha

**Qué:** las pantallas del bucle semanal sobre las de PANT, con las fichas que deja `ayud-pantallas` (`src/interfaz/render/fichas.ts` y `src/interfaz/cliente/fichas.ts`), sin cambiarlas. Cada uno de los cinco pasos es una ficha, en el orden de `ResultadoBucle.pasos`: resultados, calibración, ajuste de la ayuda, repasos y revisión del plan. La última ficha no deja terminar el bucle sin la intención (BUCL-3.1), y deja confirmar la anterior (BUCL-3.2). El bucle sale antes de la práctica, y si la persona lo deja a medias, vuelve a la ficha en que iba. La forma de cada ficha sale de la maqueta del bucle que aprobó el dueño. El orquestador la pasa en la petición del carril, y queda enlazada en «## Maqueta aprobada» de este ticket. La ficha de la calibración enseña lo que dé el paso 2. Hasta `bucl-cierre` solo tiene `hayRespuestas`, así que la ficha tiene que funcionar con y sin siluetas o tarjetas. Cada pantalla va en su fichero (`docs/areas/PANT.md`, «Una pantalla por fichero»).

**Hecho cuando:** los cinco pasos se ven como fichas en la aplicación, con un test unitario por pantalla; las capturas de cada ficha, en móvil y en escritorio, están enlazadas en el PR; los 14 escenarios de `bucl` siguen pasando; y `make check` da verde.

**Leer primero:** la maqueta aprobada («## Maqueta aprobada», abajo); `docs/areas/PANT.md` (pantallas, render y cliente); las pantallas de AYUD de `ayud-pantallas` (`src/interfaz/pantallas/practica/instruccion.ts` y `ejemplo.ts`); `src/aplicacion/bucl/bucle.ts`; la sección «## Diseño» de `docs/tickets/bucl.md`.

## Por qué

`bucl` deja la lógica del bucle sin pantallas (tabla «Cómo se dividió (06-12-2026)» de `docs/tickets/bucl.md`). El dueño juzga la aplicación por cómo se ve (fichas, desplegables y diagramas) y pidió ver la maqueta antes de construir las pantallas.

## Decisiones del dueño (06-12-2026)

1. **Maqueta antes.** Este ticket no se lanza hasta que el dueño aprueba la maqueta del bucle que hace el orquestador.
2. **Un paso por ficha**, con las mismas fichas que AYUD, para que la aplicación se vea igual en todas partes.
3. El bucle sigue saliendo antes de practicar cuando toca (dueño, 06-12-2026: «Como hoy»). `POST /practica/empezar` llama a `abrirSesion` y, con `bucleEnCurso`, redirige a `/bucle?dominio=<d>&entrada=1` sin iniciar la sesión.

## Maqueta aprobada

Aprobada por el dueño el 06-12-2026 («Aprobada»). Está en `docs/areas/BUCL/maquetas/` (léela en `Main.dc.html`; el `README.md` dice qué es cada cosa). Copia en Claude: https://claude.ai/artifact/Gc2WbMZYeRuEqbGLqMotQQ (versión 1796560188-708b), privada del dueño.

Lo que decidió el dueño sobre el paso 3, «Ajuste de la ayuda»:

1. **Una frase llana por objetivo**, sin enseñar el ejemplo.
2. **La explicación sale solo en el primer bucle.** Después queda plegada en «Cómo se decide».
3. **Solo lo que cambia.** Cada semana nombra solo los objetivos cuya ayuda cambió («Menos ayuda» o «Más ayuda»), más una línea con los que siguen igual.
4. **Si no cambia nada**, dice: «Esta semana tu ayuda no cambia en ningún objetivo.»

## Diseño

**Interfaz elegida: una sola ruta, `/bucle?dominio=<d>`, que enseña siempre el paso que guarda el servidor, y un `POST` por cada cosa que cambia el estado.** El paso en curso es de `estado.bucle` (`ResultadoBucle.pasoActual`), no de la página: así «vuelve a la ficha en que iba» (decisión 2 de `bucl`) no depende del navegador ni de JavaScript.

```
GET  /bucle?dominio=<d>[&entrada=1][&ver=<paso>][&aviso=intencion|hecha]   la ficha del paso en curso
POST /bucle/avanzar    { dominio }            avanzarPaso; 303 a /bucle?dominio=<d>
POST /bucle/terminar   { dominio, intencion=mantener|otra, si, entonces }   terminarBucle; 303 a la ficha «Revisión hecha»
```

- **Una función por ficha, un fichero por ficha** (`src/interfaz/pantallas/bucl/<paso>.ts`: `resultados`, `calibracion`, `ajuste`, `repasos`, `plan`, más `entrada` y `hecha`), cada una con `cuerpoDe…(modelo): string` y su test (`tests/unidad/interfaz/pantallas/bucl/<paso>.test.ts`). `bucl-bucle.ts` solo elige la ficha y pone el marco común (cabecera con «×», progreso de cinco segmentos, pie con «Anterior» y «Siguiente»), con las clases de `fichas.css` (`.ficha`, `.fichas__progreso`, `.fichas__segmento--lleno`, `.etiqueta`, `.desplegable`) y las que añade `componentes/bucle.css` (barras, cifras, chips, la intención). `render/fichas.ts` y `cliente/fichas.ts` no cambian: su `fichas()` solo lleva texto, diagrama y fuente, y estas fichas llevan barras, formularios y desplegables.
- **El modelo es `modeloDelBucle(ResultadoBucle)`** (`src/aplicacion/pant/pantalla-bucle.ts`, puro): redondea los porcentajes del paso 1, separa en el paso 3 los objetivos que dan «Menos ayuda» (más pasos retirados) de los de «Más ayuda», y decide si es el primer bucle y qué objetivos siguen igual. La pantalla llama a `abrirSesion` y `ejecutarBucle` de la aplicación; no hace falta tocar `abrirPantalla`.
- **El bucle sale antes de la práctica** desde `POST /practica/empezar`: llama a `abrirSesion` y, si hay un bucle en curso (nuevo o de otra sesión), redirige a `/bucle?dominio=<d>&entrada=1` en lugar de iniciar la sesión. La ficha «Revisión hecha» lleva el mismo botón «Empezar la práctica», que ya no encuentra bucle y empieza la sesión. El diagnóstico no pasa por aquí: antes de terminarlo no hay base para la cuenta (BUCL-1.3).
- **`GET /bucle` no empieza ningún bucle que no toque:** llama a `abrirSesion` (que lo empieza solo si toca) y, sin bucle en curso, da 404; `ejecutarBucle` empezaría uno aunque no tocara.
- **«Entrada», paso 0 de la maqueta,** es la ficha «Toca la revisión de la semana» que sale con `entrada=1` cuando el bucle va en el paso 1; con `entrada=1` y un paso posterior, un aviso «Sigues donde lo dejaste: paso N de 5». «Anterior» es solo mirar (`ver=<paso>`, nunca uno posterior al guardado): lo que ya has visto no se repite ni se deshace.
- **Terminar.** El paso 5 lleva un formulario sin JavaScript: «Mantenerla» o «Escribir otra» (`intencion`), y el «si…» y el «…entonces» (`si`, `entonces`). El servidor arma `Si <si>, entonces <entonces>.` y llama a `terminarBucle`; si lo rechaza (sin elegir, o un campo en blanco), vuelve al paso con `aviso=intencion` y el texto de la maqueta. Con JavaScript (`cliente/bucle.ts`), «Terminar la revisión» queda con `aria-disabled` hasta que la intención está lista, como en la maqueta; sin él, el servidor es quien lo exige (BUCL-3.1).
- **«Revisión hecha»** (`aviso=hecha`) lee la fecha de `abrirSesion().proximoBucle` y la intención de la memoria del módulo, por dispositivo y dominio, como el feedback de la práctica: tras terminar, `ejecutarBucle` empezaría otro bucle, así que la aplicación no la devuelve. Un reinicio del servidor la pierde, y entonces la ficha sale sin esa línea.
- **Paso 3** (decisiones del dueño del 06-12-2026): una frase llana por objetivo con su chip; la explicación a la vista mientras no haya intención anterior (`puedeConfirmarAnterior` falso, o sea, mientras no se ha terminado ningún bucle), después plegada en «Cómo se decide»; los que siguen igual, en una línea (los objetivos con intentos sin ayuda esta semana que no cambian); y, si no cambia ninguno, «Esta semana tu ayuda no cambia en ningún objetivo.».
- **Paso 2** enseña lo que dé `ejecutarBucle`: las tres cifras si las hay, las siluetas (barra de relleno con el contorno discontinuo) o la lista de tarjetas con su etiqueta; con `hayRespuestas` y nada de eso, «Aún no hay datos suficientes para enseñar tu calibración.»; sin respuestas, que esa semana no hubo confianza declarada.

**Alternativa descartada: todo el bucle en una página, con las cinco fichas en el cliente y un solo `POST` al final** (el patrón de la instrucción y el ejemplo de AYUD, con `fichas()`). Sería más ligera (una petición y el deslizamiento ya hecho) y no repetiría marco, pero (1) con las fichas solo en el cliente, «vuelve a la ficha en que iba» no tiene dónde guardarse: `avanzarPaso` existe para eso, y sin JavaScript no se llamaría; (2) la intención del paso 5 es lo único que cambia el estado, y con un solo `POST` el servidor no podría distinguir «dejó a medias en el paso 3» de «no empezó»; (3) `fichas()` solo lleva texto, así que habría que cambiarla o escribir las fichas aparte de todos modos, y el ticket pide no cambiarla.

## Dudas

**¿Se enseña el recuento «18 de 20» del paso 1?** Respuesta: pendiente.
- **Hallazgo.** La maqueta lo enseña bajo cada porcentaje, pero `ResultadoBucle.resultados` solo trae la fracción por objetivo (`src/aplicacion/bucl/bucle.ts`, `aciertoSinAyudaPorObjetivo`), y `src/aplicacion/bucl/` no está en el `toca` de este ticket (lo toca `bucl-cierre`).
- **Propuesta (recomendada).** La ficha enseña el porcentaje y la barra sin el recuento, y un ticket nuevo añade `intentosPorObjetivo` a `ResultadoBucle` y la línea «N de M problemas sin ayuda».
- **Alternativa.** Añadirlo aquí y ampliar el `toca` a `src/aplicacion/bucl/`: cambia la forma de `ResultadoBucle` en un ticket de pantallas.

**¿Se abre una tarjeta de la prueba de retención desde la ficha de calibración?** Respuesta: pendiente.
- **Hallazgo.** La maqueta deja tocar una tarjeta para ver su ítem, pero `abrirTarjeta` no está conectado hasta `bucl-cierre` (`sinImplementar`).
- **Propuesta (recomendada).** La ficha enseña la lista de tarjetas con su etiqueta, sin abrirlas, y `bucl-cierre` añade la apertura al conectar `abrirTarjeta`.
- **Alternativa.** Una ficha aparte `/bucle/tarjeta` ya, con el caso de uso sustituido por un doble: se probaría sin poder verla en la aplicación.
