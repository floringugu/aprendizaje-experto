---
fase: impl
area: TARE
depende: [tare-examen-correccion, tare-maqueta-examen]
toca: [src/interfaz/pantallas/tare-*.ts, src/interfaz/pantallas/tare/, src/aplicacion/pant/pantalla-examen*.ts, src/interfaz/cliente/principal.ts, src/interfaz/publico/estilo/componentes/examen.css, tests/unidad/interfaz/pantallas/tare-*.test.ts, tests/unidad/interfaz/pantallas/tare/, tests/unidad/aplicacion/pant/pantalla-examen*.test.ts, docs/areas/TARE/maquetas/, src/interfaz/pantallas/pant-hoy.ts, src/aplicacion/pant/pantalla-hoy.ts, src/aplicacion/pant/pantallas.ts, tests/unidad/interfaz/pantallas/pant-hoy.test.ts, tests/unidad/aplicacion/pant/pantallas.test.ts, docs/tickets/tare-examen-pantallas.md, docs/deuda-diseno.md]
estado: abierto
---
# TARE: las pantallas del examen final y del nivel experto

**Qué:** las pantallas de lo que ya hacen `tare-examen` y `tare-examen-correccion`, siguiendo la maqueta que apruebe el dueño («## Maqueta aprobada», abajo). En el dominio, el botón «Examen final» o, si falta dominar algún objetivo, el texto de que aparece al dominarlos todos (TARE-2.1, 2.2). Al empezar, el examen o lo que le falta, con la opción de pedirlo otra vez (TARE-2.5, 2.7, 3.3); sus modelos citados y su duración, con su origen (TARE-2.8, 2.9). El examen, con el tiempo que queda. El resultado, con el acierto y si está aprobado, y la corrección de cada pregunta abierta: criterio a criterio, el nivel con su descriptor, el del nivel más alto, la justificación, «Nota dudosa: no cuenta para el aprobado» y el aviso «La nota de la IA puede tener errores.» (TARE-4.3, 4.5). El nivel experto, con el aviso de que no es un título (TARE-3.1). Al abrir la aplicación, la pantalla llama a `corregirExamenFinalPendiente` del dominio: corrige con la IA las abiertas de un examen que se entregó solo al acabarse el tiempo (TARE-2.10); mientras, el examen y su resultado salen como «corrigiendo» (`corrigiendo` en `EstadoDelExamen` y `ResultadoDelExamen`, y en cada abierta que espera), sin aprobado ni acierto definitivos (respuesta del dueño del 07-12-2026 en `docs/tickets/tare-examen-correccion.md`). Mientras `entregarExamenFinal` espera a la IA, la pantalla no deja cambiar respuestas: si cambian, esa entrega no se aplica y el examen sigue en curso. Cada pantalla va en su propio fichero de `src/interfaz/pantallas/` (PANT, «Una pantalla por fichero»), con las fichas de AYUD (`src/interfaz/render/fichas.ts`), sin cambiarlas. Ningún escenario sale del rojo aquí: los de TARE pasan por los casos de uso.

**Hecho cuando:** la maqueta está aprobada y enlazada en «## Maqueta aprobada»; cada pantalla tiene sus pruebas de `render` y las de accesibilidad de PANT; vista con `agent-browser` a 412 px, en claro y en oscuro, sigue la maqueta, con las capturas enlazadas en el PR; los escenarios de TARE siguen pasando; `make check` da verde; y el PR está fusionado.

**Leer primero:** la maqueta aprobada («## Maqueta aprobada», abajo); `docs/areas/PANT.md` (pantallas, render y cliente); `docs/tickets/bucl-pantallas.md`, el modelo de unas pantallas con maqueta; `src/aplicacion/tare/examen-final.ts`; el aviso de títulos de `pant-aviso`.

## Por qué

El dueño juzga la aplicación por cómo se ve y, para TARE, decidió el 06-12-2026 ver la maqueta antes de construir las pantallas («Maqueta antes», como en `docs/tickets/bucl-pantallas.md`). Sustituye a `tare-pantallas` (descartado), que pintaba las evaluaciones externas.

## Decisiones del dueño (06-12-2026)

1. **Maqueta antes.** Este ticket no se lanza hasta que el dueño apruebe la maqueta del examen final que hace el orquestador. La maqueta de TARE que vio el dueño el 06-12-2026 tenía las evaluaciones externas y no sirve.
2. **En pantalla se llama «Examen final»** (decisión 2 de `docs/tickets/specs-examen-final.md`).

## Maqueta aprobada

- Aprobada por el dueño el 07-12-2026, sin cambios. Está en `docs/areas/TARE/maquetas/` (empieza en `index.html`; capturas en `docs/areas/TARE/maquetas/capturas/`), y el dueño la vio publicada en https://claude.ai/artifact/VhigtbJD7GuKspFomYnsZC.
- Con ella aprobó los supuestos de «## Notas» de `docs/tickets/tare-maqueta-examen.md`: (a) la pantalla «Empezar el examen» antes de que corra el reloj; (b) las siete causas de TARE-2.7 en una página de lista; (d) una página de corrección por pregunta abierta, igual que las de P4 y P8; (e) «Para acertar basta el nivel N» y «Tu respuesta» en la corrección.
- Dos arreglos al construir, que el orquestador vio y el dueño dejó a este ticket: los temas de P7 y P8 son los mismos en «corrigiendo» y en «resultado aprobado» (en la maqueta no coinciden), y el examen en curso con una pregunta abierta tiene su botón «Entregar», como el de las cerradas. Se arreglan también en la maqueta.
- (c) TARE-3.7 no tiene pantalla en la maqueta; no se inventa. Si necesita algo en pantalla, va a «## Dudas».

## Diseño

**Interfaz elegida: una ruta por vista, con el estado en el servidor.** Cada pantalla es un fichero de `src/interfaz/pantallas/`, y el cuerpo de cada vista, una función de `src/interfaz/pantallas/tare/` (como `bucl/`):
- `tare-examen.ts`, `GET /examen?dominio=<d>`: elige la vista con `consultarExamenFinal` y `consultarOfertaExamenFinal`: examen en curso (la pregunta `?n=<k>`, por defecto la primera sin responder), «corrigiendo», o, sin examen en curso, «Empezar» (lo que dice `empezarExamenFinal`). `POST /examen/empezar` (pide el examen a la IA; si no cumple, guarda las faltas en memoria por dispositivo y dominio, como `INTENCIONES` de `bucl-bucle.ts`, y la vista las enseña), `POST /examen/responder` (guarda la respuesta y pasa a la anterior o la siguiente) y `POST /examen/entregar`. Mientras `entregarExamenFinal` espera a la IA, la página de espera no tiene campos; si la persona cambia una respuesta en otra pestaña, esa entrega no se aplica y el examen sigue en curso (lo decide el dominio).
- `tare-examen-resultado.ts`, `GET /examen/resultado?dominio=<d>` (acierto, aprobado, lista de preguntas, suspendido) y `GET /examen/correccion?dominio=<d>&pregunta=<id>&criterio=<k>` (una ficha por criterio, con `fichas__*` de AYUD tal cual).
- `tare-nivel-experto.ts`, `GET /nivel-experto?dominio=<d>`.
- Hoy (`pant-hoy.ts`, `pantalla-hoy.ts` y `pantallas.ts`) gana, en un dominio en curso, el texto «El examen final aparece al dominar todos los objetivos.» o el botón «Examen final», que es un enlace a `/examen?dominio=<d>`. Estos tres ficheros no estaban en el `toca` y los añado: ningún otro carril abierto los toca.
- El modelo (datos con las cuentas hechas, sin HTML) vive en `src/aplicacion/pant/pantalla-examen.ts`: preguntas numeradas P1…Pn, tiempo que queda, causas en texto. El reloj del examen lo cuenta el navegador (`data-termina` en `<time>`, `src/interfaz/cliente/principal.ts`) y el servidor pinta el valor del momento de la página.

**Descartada: el examen entero en una sola página con el estado en el navegador** (todas las preguntas en un formulario largo, o una aplicación de cliente que guarda las respuestas en local y las manda al entregar). Se descarta porque el dominio guarda cada respuesta (`responderPreguntaDelExamen`) y el tiempo corre con la aplicación cerrada (TARE-2.10): con el estado en el navegador, salir o recargar perdería respuestas; y en PANT el servidor pinta y el cliente solo añade lo mínimo.

## Dudas

1. **El reloj empieza al pedir el examen, no en «Empezar el examen».** La maqueta aprobada (supuesto (a)) pone la pantalla «Empezar el examen» antes de que corra el reloj, pero `empezarExamenFinal` ya fija `empezadoEn` al escribir el examen: cuando se ve el resumen de modelos y duración, el tiempo ya cuenta. Propuesta: construir la pantalla como en la maqueta, con el texto «El tiempo ya cuenta desde que pediste el examen, aunque salgas de la aplicación. Al acabarse, se entrega lo que haya.», y abrir un ticket TARE que separe «preparar» el examen de «empezarlo» en el dominio. Respuesta (dueño, 07-12-2026): la propuesta. La pantalla «Empezar el examen» se hace como en la maqueta, con el texto «El tiempo ya cuenta desde que pediste el examen, aunque salgas de la aplicación. Al acabarse, se entrega lo que haya.». El ticket TARE que separe «preparar» el examen de «empezarlo» lo diseña el orquestador con el dueño aparte; este carril no lo crea.
2. **TARE-3.7 en pantalla.** `NivelExperto.otroAprobadoDesde` (AAAA-MM-DD) no tiene pantalla en la maqueta. Propuesta: en el nivel experto, si no es `undefined`, una línea «Otro examen final aprobado te dará el nivel desde el <fecha>.» bajo el aviso de que no es un título. Respuesta (dueño, 07-12-2026): la propuesta. La línea «Otro examen final aprobado te dará el nivel desde el <fecha>.» va en el nivel experto, bajo el aviso de que no es un título, solo si `otroAprobadoDesde` no es `undefined`.
3. **El tiempo que queda sin reloj en la aplicación.** `Aplicacion` no expone `ahora` (`src/aplicacion/comun/aplicacion.ts` es de `mast-rangos`), y `ExamenPresentado` solo trae `empezadoEn` y los minutos. Propuesta: la pantalla toma `new Date()` para el valor inicial y el navegador cuenta; si el dueño prefiere el reloj del dominio, un ticket que añada `quedan` a `ExamenPresentado`. Respuesta (dueño, 07-12-2026): la propuesta. La pantalla toma `new Date()` al pintarse para el valor inicial y el navegador cuenta hacia atrás. Sin ticket nuevo por ahora.
