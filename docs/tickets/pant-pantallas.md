---
fase: impl
area: PANT
depende: [pant, pant-servidor, pant-maquetas, arnes-diseno, arnes-interfaz, arnes-temas-base]
toca: [src/interfaz/render/, src/interfaz/pantallas/, src/interfaz/servidor.ts, src/interfaz/servidor-http.ts, src/interfaz/paginas.ts, src/interfaz/registro-de-pantallas.ts, src/interfaz/cliente/, src/interfaz/publico/, src/interfaz/estaticos.ts, docs/areas/PANT/maquetas/, docs/areas/PANT/DESIGN.md, docs/areas/PANT/prototipo-interfaz.md, src/aplicacion/mate/mesa-guardada.ts, src/aplicacion/mate/indice-de-dominios.ts, tests/unidad/aplicacion/mate/indice-de-dominios.test.ts, src/aplicacion/pant/pantallas.ts, src/aplicacion/pant/casos-de-pantallas.ts, src/aplicacion/pant/pantalla-*.ts, tests/unidad/interfaz/, tests/unidad/aplicacion/pant/pantallas*.test.ts, tests/unidad/aplicacion/pant/emparejamiento.test.ts, docs/areas/PANT.md, docs/tickets/ayud.md, docs/tickets/inte.md, docs/tickets/hora.md, docs/tickets/tare.md, docs/tickets/bucl.md, docs/tickets/cali.md, docs/tickets/inst.md, docs/tickets/pant-pantallas-material.md, docs/tickets/pant-pantallas.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: las pantallas Hoy, Sesión de práctica y Ajustes, cada una en su fichero

**Qué:** primero, el registro de pantallas: fija en el «Mecanismo» de `docs/areas/PANT.md` un fichero por pantalla en `src/interfaz/` y un sitio donde se registran sin editar línea a línea (como `src/aplicacion/<área>/casos-de-<grupo>.ts`, que pagó D39), y cambia `src/interfaz/` por el fichero de cada uno en el `toca` de `ayud`, `inte`, `hora`, `tare`, `bucl`, `cali`, `inst` y `pant-pantallas-material`. Después, las pantallas de DIAG, RECU, MAST y PLAN: Hoy (los dominios, el diagnóstico pendiente, los repasos y la fase), Sesión de práctica (presentar, responder, la confianza antes del feedback y el feedback) y Ajustes (tema y vibración); sus modelos en `abrirPantalla`, que respeta la regla del diagnóstico con la función que deja `pant` (D9); sus acciones `POST`, la barra de pestañas Hoy · Material · Ajustes, que Sesión de práctica esconde, y el CSS con las variables por tema de `docs/areas/PANT/DESIGN.md`. «Qué dominios hay» lo decidió el dueño (decisión 7). Sale del ticket `pant` (dividido el 30-11-2026).

**Hecho cuando:** cada pantalla está en su fichero y los ocho tickets nombran el suyo; las pruebas de `render/` cubren los textos, que Sesión de práctica no pone la respuesta antes de responder y que ninguna lleva elogios, plazos ni fechas de fin (§17.7); las de accesibilidad, el contraste de 4,5:1 de cada tema con la fórmula de WCAG, la zona táctil de 44 px y las tres consultas `prefers-*` (§17.1); `revisor-evidencia` ha revisado los textos; `web-design-guidelines` no deja ningún hallazgo sin arreglar o sin justificar en el PR (si choca con el §17, manda el §17); las tres pantallas, vistas con `agent-browser` a 412 px en claro y en oscuro, coinciden con sus maquetas de `docs/areas/PANT/maquetas/`, y `make check` da verde, con la mutación de `src/interfaz` por encima del umbral.

**Leer primero:** `docs/areas/PANT.md` entero (139 líneas); el plan §17.1, §17.3 y §17.7 (`git grep -n "^### 17" -- docs/plan.md`); `src/aplicacion/pant/pantallas.ts`; `src/aplicacion/comun/aplicacion.ts` y un `casos-de-<grupo>.ts`, como modelo del registro; `docs/areas/PANT/DESIGN.md` y las maquetas de Hoy, Sesión de práctica y Ajustes en `docs/areas/PANT/maquetas/`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). Su sección «Una pantalla por fichero» pide que, al dividirlo, las áreas siguientes dejen de llevar `src/interfaz/` entero en su `toca`: con eso, AYUD, INTE y HORA, que solo esperan a PANT, pueden tener carril a la vez.

## Qué dominios hay

`Hoy` necesita listar los dominios, y `Ficheros` no sabe listar carpetas. Añadir `listar(carpeta)` al puerto, como proponía el «Mecanismo», cambia el doble de `Ficheros` de `tests/aceptacion/soporte/externos.ts`, que es de la fase aceptacion: haría falta antes un ticket de esa fase. La otra salida es un índice en la carpeta de datos, como el de `src/aplicacion/mate/material-guardado.ts`, que queda dentro de impl. Lo decidió el dueño: decisión 7, y el «Mecanismo» de `docs/areas/PANT.md`.

## Decisiones del dueño (05-12-2026)

1. **Las maquetas de `pant-maquetas` son la referencia.** El estilo, la fuente Inter y los colores salen de `docs/areas/PANT/DESIGN.md`, no del Frutiger Aero ni de la Selawik del §17.1 y el §17.2, que actualiza `arnes-diseno`.
2. **`web-design-guidelines` revisa las pantallas.** Cada hallazgo se arregla o se justifica en el PR. Si choca con el §17, manda el §17.
3. **Resuelta: sin framework ni compilación** (`arnes-interfaz`, 05-12-2026; plan §2, «Interfaz web local»). Este ticket no se reescribe. Los datos y las técnicas, en `docs/areas/PANT/prototipo-interfaz.md`.
4. **Las técnicas del prototipo de la Sesión de práctica** (`docs/areas/PANT/prototipo-interfaz.md`, que dice qué hace falta para cada una):
   - View Transitions entre documentos con `@view-transition { navigation: auto }` en el CSS de base; funcionan también tras `POST` → 303;
   - precarga de la pregunta siguiente con la cabecera `Speculation-Rules` en la fase de feedback, con la regla servida como `application/speculationrules+json` (con otro tipo, Chrome la ignora sin avisar);
   - muelles `linear()` como tokens (`--muelle-banda`, `--muelle`, `--muelle-hoja`), con los parámetros que se decidan para las pantallas;
   - el deslizador de confianza declara también en `pointerup`, porque un toque en el valor de partida no dispara `input`, y el cliente pone el `aria-disabled` de «Comprobar la respuesta».
5. **La compresión y la caché de los estáticos sin compilar las mide este ticket** (`docs/areas/PANT/prototipo-interfaz.md`, «Lo que A paga»), con sus pantallas reales en el móvil. Si compensa, abre un ticket PANT para ello.
6. **Los cuatro temas base van en el CSS y la app empieza en Base** (`arnes-temas-base`, 05-12-2026). Copia de `docs/areas/PANT/maquetas/tokens.css` los cuatro temas (Base, Mar, Arcilla y Prado, en claro y en oscuro) y sus tokens nuevos. Sin selector: el selector de tema base va en Ajustes con los temas personales (`specs-temas` y `pant-temas`).
7. **Qué dominios hay: un índice de dominios en la carpeta de datos.** Un fichero con la lista de dominios, que se actualiza cuando entra uno nuevo, como el índice del material de MATE (`src/aplicacion/mate/material-guardado.ts:8`). `Ficheros` no gana `listar`, así que no hace falta un ticket de aceptación antes. Hoy lista también los dominios que aún no se han abierto, que empiezan por el diagnóstico (DIAG-1.1).
8. **Los muelles de la pulsación y de la banda son los del prototipo.** La banda: amortiguamiento 0,85 y respuesta 0,35 s (unos 488 ms). La pulsación: 0,6 y 0,3 s (unos 486 ms). La hoja sigue con los del plan §17.3 (0,8 y 0,3 s). Los tres se calculan igual, con el oscilador amortiguado de `docs/areas/PANT/prototipo-interfaz.md:77-90`, y sus duraciones sustituyen a las de `docs/areas/PANT/DESIGN.md`.
9. **Sin JavaScript no se declara la confianza.** El deslizador empieza vacío (plan §17.7), y sin JavaScript el servidor vuelve al paso de la confianza. No hay respaldo en `<noscript>`: así no se envía un valor que la persona no eligió.

## Hecho y lo que falta (05-12-2026)

**Hecho (primer PR):** el registro de pantallas por carpeta (`src/interfaz/registro-de-pantallas.ts`, `src/interfaz/render/pantalla-web.ts`) y los `toca` de los ocho tickets; el índice de dominios (`src/aplicacion/mate/indice-de-dominios.ts`, que `escribirPar` alimenta); el modelo de Hoy (`src/aplicacion/pant/pantalla-hoy.ts`) y sus pantallas Hoy y Ajustes (`src/interfaz/pantallas/pant-hoy.ts`, `pant-ajustes.ts`, con la acción `POST /ajustes`); el documento y la barra de pestañas (`src/interfaz/render/documento.ts`); el servidor sin `renderizar` ni `acciones`, que sirve lo que carga la carpeta; y el CSS de las maquetas copiado en `src/interfaz/publico/estilo/` con los cuatro temas (decisión 6), que `tests/unidad/interfaz/estilo.test.ts` mantiene igual al de las maquetas, así que el contraste, los 44 px y las `prefers-*` de `maquetas.test.ts` valen para la hoja servida. `revisor-evidencia` ha revisado los textos de Hoy y Ajustes.

**Falta (siguientes PR de este ticket):**

- La Sesión de práctica entera: hoy `src/interfaz/pantallas/pant-practica.ts` solo pone la cabecera. Falta su modelo en `abrirPantalla` (con el `dominio` de `/practica?dominio=…`), presentar, responder, la confianza antes del feedback y el feedback, y dónde vive el feedback entre el `POST` y el `GET` que le sigue; las pruebas de que no pone la respuesta antes de responder. «Empezar el diagnóstico» de Hoy enlaza también a `/practica?dominio=…`: con el diagnóstico pendiente, la pantalla lo presenta con su propia cabecera y no como «Sesión de práctica» (DIAG-1.1; observación de `revisor-evidencia`).
- La decisión 4: View Transitions, `Speculation-Rules` en la fase de feedback, los muelles `linear()` como tokens y el deslizador con `pointerup` y el `aria-disabled` del cliente.
- Ajustes guarda con el botón «Guardar los ajustes»: falta que el cliente envíe el formulario al cambiar, y entonces quitar el botón.
- `web-design-guidelines` sobre las tres pantallas, con cada hallazgo arreglado o justificado en el PR (decisión 2).
- La comparación con `agent-browser` a 412 px, en claro y en oscuro, con `docs/areas/PANT/maquetas/`.
- La medida de la compresión y la caché de los estáticos con las pantallas reales en el móvil (decisión 5).
- La mutación de `src/interfaz` por encima del umbral: solo corre en la CI; mirarla en la de este PR y subirla en el siguiente si queda por debajo.
