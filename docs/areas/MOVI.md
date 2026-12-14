# MOVI: la app del móvil, la nube, la cola de la IA y los avisos

Archivo del área: qué se decidió al implementarla y cómo fue. Se crea en la primera conversación del área copiando esta plantilla a `docs/areas/<ÁREA>.md`, y se completa al cerrarla (docs/plan.md §16, etapa 4).

El relevo de una conversación del área no va en este fichero: va en `reports/relevo.md` de su checkout, fuera de git (docs/plan.md §5, «Relevo»).

## Mecanismo

**Borrador de `specs-movil` (11-12-2026), pendiente de la aprobación del dueño antes de escribir `src/`.** Las reglas son las de `features/movil.feature` (MOVI-1 a MOVI-10) y las decisiones de `docs/tickets/arnes-movil.md` (08-12-2026) y de `docs/tickets/specs-movil.md` (08-12-2026 y 11-12-2026), con las respuestas a sus dudas. La versión 1 es practicar sin conexión, sincronizar, corregir las preguntas abiertas, y redactar material de un PDF y revisarlo en el móvil por la cola, y los avisos locales de los repasos y del bucle; las tareas, el examen final, el tutor socrático y los avisos al instante («Corrección lista», «Borrador listo») son de la versión 2.

### Dónde vive cada cosa

- **El móvil (`movil/`, app Expo con TypeScript y `@react-native-firebase`, build de desarrollo)** guarda el progreso, los ajustes, el material recogido y los PDF que la persona sube, en su almacenamiento local. Practica con la lógica de `src/dominio/` y `src/aplicacion/`, importada y no copiada (respuesta a la duda 4 de `specs-movil`). El progreso del móvil es el que manda, y solo el móvil lo escribe (decisión 2 de `arnes-movil`).
- **La nube (Firebase Firestore, plan Spark, ubicación `eur3`)** guarda, todo bajo `usuarios/{uid}` del dueño: la copia del progreso, el material aprobado que publicó el PC y la cola de peticiones a la IA con sus resultados y, de paso, los trozos de un PDF. No ejecuta código propio: Spark no deja desplegar Cloud Functions, y Cloud Storage dejó de estar en Spark el 03-02-2026 ([preguntas de Firebase sobre Storage](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)). Las cuotas gratis del día son 1 GiB guardado, 50 000 lecturas y 20 000 escrituras ([precios de Firebase](https://firebase.google.com/pricing)), y un documento cabe hasta 1 MiB.
- **El servicio del PC (en `src/`, con `firebase-admin` y una cuenta de servicio)** abre él la conexión con Firestore y no escucha en ningún puerto (MOVI-2.9). Lee la ruta de la clave de la configuración (por defecto `~/.config/aprendizaje-experto/firebase-servicio.json`, con permisos 600), así que puede pasar a otro PC o a un servidor sin tocar la app (decisión 6 del 11-12-2026). Hace las peticiones con el adaptador de la IA de siempre (`claude -p` con la suscripción del dueño) y publica el material aprobado.
- **El PC** guarda en la carpeta de datos el material aprobado (`contenido/<dominio>.json`), los borradores y el texto de los PDF. Su web queda para añadir y revisar material (MATE); la práctica en la web se retira en `specs-web-sin-practica`.
- **Los avisos** los programa el móvil con la API de notificaciones locales del sistema. No hay servidor de avisos hasta la versión 2.

### La app base: dónde vive cada cosa en `movil/` (`movil-base`)

La app es Expo (SDK 57) con TypeScript y Expo Router; sus paquetes son los de `movil/package.json`, y cada carril instala el suyo dentro de `movil/` (la guardia de dependencias solo deja allí). `npm run web` la arranca en Expo web; `npm start`, en el móvil con el build de desarrollo (no Expo Go) que compila el dueño. `make check` pasa sus tipos (`npm run tipos`, `tsc --noEmit`) y sus tests (`npm test`, Vitest).

- **`app/`**: las pantallas, por rutas de Expo Router. `_layout.tsx` carga Inter, pone el tema y la zona segura; `(pestanas)/` es la barra de abajo, Hoy · Material · Ajustes, con las tres pantallas vacías. Las pantallas de verdad las hacen `movil-maquetas` y los tickets de la práctica.
- **`src/tema/`**: la identidad de la web. `paletas.ts` da los colores de los cuatro temas (Base, Mar, Arcilla y Prado) en claro y en oscuro, sacados de `coloresDeFabrica` de `src/dominio/pant/temas-de-fabrica.ts` (una sola copia: el dominio ya vigila que coincida con `tokens.css` y que se lea bien); `tests/unidad/interfaz/medidas-movil.test.ts` falla si las medidas de `medidas.ts` se separan de `medidas.css`. `medidas.ts`, `escala-de-texto.ts` y `tipografia.ts` son la escala de `medidas.css` y de `DESIGN.md` («Tipografía»): Inter en pesos sueltos (la variable de la web no vale en el móvil) y sin las variantes `cv11` y `ss03`. `resolver.ts` decide el modo (automático, claro u oscuro) sin React Native, y `tema.tsx` lo da a las pantallas con `useTema()`. La paleta y la preferencia de modo que elija la persona las guardará Ajustes; hoy salen Base y automático.
- **`src/componentes/`**: `Pantalla` (papel, columna de 30 rem centrada y `h1`), `Bloque` y `Cuerpo`. Los demás componentes de `DESIGN.md` van llegando con las pantallas.
- **`src/logica/prueba-de-importacion.ts`**: el import de prueba de `src/dominio/` y de `src/aplicacion/`, por ruta relativa. `metro.config.js` vigila esas dos carpetas y `tsc` solo comprueba lo que la app importa de ellas. La regla `movil-solo-dominio-y-aplicacion` de `.dependency-cruiser.cjs` impide importar el resto de `src/`, y `movil-sin-modulos-de-node`, lo que use `node:`.
- **`src/nube/`**: el puerto por el que entrará Firebase (`puerto.ts`, hoy solo la identidad) y su doble en memoria (`doble.ts`), que `crear.ts` da en Expo web y en las pruebas. `@react-native-firebase` es nativo y no carga en web: `movil-practica` instala la dependencia y escribe `crear.native.ts`, que Expo elige en Android e iOS por la extensión.
- **Capturas**: `base-claro.png` y `base-oscuro.png` de `docs/areas/MOVI/` son la app en Expo web a 412 px (Hoy, tema Base).

`src/tema/medidas.ts` lleva solo las medidas que la app usa hoy, y cada ticket de pantallas añade las que necesite (un test compara con `medidas.css` los radios, el borde, el alto de las pestañas, la columna y los dos `clamp()`; los rellenos y los huecos salen de `bloque.css` y `maquetacion.css` y no los vigila ningún test). Pendiente de un ticket posterior: los iconos de trazo de las pestañas (piden una librería de iconos, y `movil-base` no instala más de lo que usa), la persistencia de la paleta y del modo, y las animaciones de muelle.

### Entrar en la nube y las reglas de seguridad (MOVI-1)

La app entra con la cuenta de Google del dueño (Firebase Authentication); la sesión dura hasta que se cierra en la app. Las reglas de seguridad viven en `firebase/firestore.rules`, con dueño en CODEOWNERS, y son la única puerta de la nube: todo cuelga de `usuarios/{uid}` y solo pasa si `request.auth.uid` es el uid del dueño, escrito en las reglas, porque cualquiera con una cuenta de Google puede entrar en Authentication. Dentro, la app puede escribir su copia del progreso, crear una petición con estado «pendiente» y un tipo conocido, y crear los trozos del PDF de una petición de redactar; no puede tocar el material, los resultados ni una petición ya creada. El servicio escribe con `firebase-admin`, que no pasa por las reglas. Se prueban con el emulador de Firestore y `@firebase/rules-unit-testing` (`movil-pasos`), y el dueño las despliega con `npx firebase-tools deploy --only firestore:rules`.

### Sincronizar (MOVI-5)

La copia del progreso es el progreso entero cada vez (el contenido de `progreso.json`, con su `version`): es lo más simple con un solo escritor. Como un documento cabe hasta 1 MiB, la copia se parte en trozos de menos de 1 MiB, que se escriben en un solo lote atómico (`batch`) junto con un manifiesto (la versión de la copia, cuántos trozos y su huella). O queda la copia nueva entera o queda la vieja, nunca media (MOVI-5.5); mandar la misma copia dos veces deja la nube igual (MOVI-5.2). La app recoge el material comparando la huella de cada dominio publicado con la que ya tiene, y sustituye el suyo solo cuando ha leído el dominio entero. Anota la fecha y el resultado para la pantalla de sincronizar (MOVI-5.12). Sincroniza sola al abrirse si hay conexión (MOVI-5.6); sin conexión, deja la copia pendiente y la sube al volver (MOVI-5.7 y 5.8).

Un móvil sin progreso (recién instalado, o tras cerrar la sesión) lee primero el manifiesto: si la nube tiene copia, la baja y la hace suya antes de subir nada (MOVI-5.13).

No hay un dato del tamaño que alcanza `progreso.json` tras meses de uso; si un lote de trozos pasa de los límites de Firestore, es un ticket aparte con ese dato.

### El material (MOVI-5.4, 5.10 y 5.11)

El servicio publica cada `contenido/<dominio>.json` aprobado al arrancar, si su huella no es la publicada, y cada vez que se aprueba algo, en trozos de menos de 1 MiB con su manifiesto, como la copia del progreso. Solo lee `contenido/<dominio>.json`, así que los borradores no entran nunca en el material (MOVI-5.4).

### La cola de la IA (MOVI-2)

Cada petición es un documento de la cola con su tipo, sus datos, la fecha y un estado: «pendiente» → «en curso» → «hecha» o «error». La app la crea con un id que genera ella, así que una petición hecha sin conexión, que Firestore guarda y manda al volver, llega una sola vez (MOVI-2.4). El servicio oye la cola en tiempo real; al arrancar, lee las pendientes por fecha, de la más antigua a la más nueva (MOVI-2.2). Antes de hacer una, la reclama con una transacción que la pasa de «pendiente» a «en curso»; al terminar, escribe el resultado y el estado en otra, y una petición «hecha» no se hace otra vez (MOVI-2.6). Hay un solo servicio, así que al arrancar rehace las que quedaron «en curso» (MOVI-2.5). Un error de la IA deja el estado «error» con su motivo (MOVI-2.7). Un tipo que no conoce queda en «error» sin llegar a la IA (MOVI-2.8). Las peticiones hechas y sus resultados se quedan en la nube: en la versión 1 no se borran (respuesta a la duda de `specs-movil`), porque con 1 GiB gratis hacen falta cientos de miles para llenarlo; si el dato de uso muestra que crecen, un ticket aparte con ese dato.

Los tipos de la versión 1 son corregir una pregunta abierta, redactar material de un PDF y revisar un borrador, que no pasa por la IA; el tutor socrático no tiene feature y queda para después. Lo que escribe la persona (su respuesta, el PDF) entra como dato en la petición a la IA de siempre (`config/peticion-ia.md`), nunca como instrucción: el servicio no ejecuta nada que venga de la cola.

### Corregir una pregunta abierta (MOVI-3)

La petición lleva el ítem, la respuesta y la fecha en que la persona respondió. El servicio pide a la IA las `correcciones_por_pregunta_abierta` correcciones de RECU-7 y devuelve los niveles y las justificaciones de cada una, no el intento. La app, el único escritor del progreso, aplica RECU-7.5 y RECU-7.6 al recibirlas y registra el intento con la fecha de la respuesta (MOVI-3.2). Al abrirse, la app revisa las peticiones hechas que aún no ha aplicado (MOVI-3.4). Un reintento en la misma sesión es una petición nueva (MOVI-3.6).

### Redactar material de un PDF (MOVI-9)

El PDF se queda en el almacenamiento del móvil. Antes de subir nada, la app comprueba el trozo de páginas con las reglas de MATE-2.21 (MOVI-9.7). La petición de redactar lleva el dominio, el nombre del documento, las páginas, la huella SHA-256 del PDF y cuántos trozos tiene; los trozos (de menos de 1 MiB, como datos binarios) son documentos aparte que cuelgan de la petición, porque un lote de Firestore no puede pasar de 10 MiB y la app los escribe uno a uno. El libro de prueba, de 5,4 MB, son unos 8 trozos: unas 10 escrituras con la petición y su resultado, de las 20 000 del día.

El servicio no reclama una petición de redactar hasta que tiene todos sus trozos y su huella coincide (MOVI-9.4). Los junta en un temporal del PC y llama a `anadirMaterial` de `src/aplicacion/mate/material.ts`, como la web: convierte si hace falta, saca el texto con `pdftotext` (`src/aplicacion/mate/texto-pdf.ts`) y guarda el documento y su texto en `material/<dominio>/` (MATE-1). Después borra los trozos en un lote, también si no pudo añadirlo, y redacta con `redactarBorrador`, que deja las piezas en `contenido/borradores/<dominio>.json` (MATE-2). El resultado de la petición lleva el borrador, o el motivo del error con el mismo texto que la web (MOVI-9.5). La nube nunca tiene un documento con el PDF entero, y tras cada petición no le queda ningún trozo.

Para el trozo siguiente, la petición nombra un documento que el PC ya tiene y no lleva trozos (MOVI-9.6): volver a subirlo lo añadiría otra vez y vaciaría lo redactado (MATE-2.29). La app sabe qué documentos tiene el PC por los resultados de sus peticiones.

### Revisar en el móvil (MOVI-10)

El resultado de una petición de redactar no lleva solo las piezas: lleva lo que da `abrirRevision` de `src/aplicacion/mate/revision-del-material.ts` para las piezas de ese borrador (los grupos por objetivo, con sus marcas, y los avisos de los problemas reservados) y, para «Ver fuente», el texto de cada página que citan (`FuenteAbierta.texto`). Son unos pocos kB por página, lejos de 1 MiB con 20 páginas como mucho. La app guarda esa revisión y la enseña con el PC apagado (MOVI-10.1 y 10.2). Solo vuelven las piezas que pidió el móvil: las que se redactan en el PC se revisan en la web.

Cada decisión es una petición de tipo «revisar» con el dominio, la pieza y la acción (`aprobar`, `descartar`, `corregir` con la pieza corregida, o `deshacer`). El servicio la aplica, sin la IA, con los casos de la revisión de la web (`aprobarPieza`, `descartarPieza`, `corregirPieza` y `deshacer`, que llaman a `aplicar` de `src/aplicacion/mate/revision.ts`), y si cambia `contenido/<dominio>.json` lo publica como al aprobar en el PC (MOVI-5.10). El resultado lleva cómo quedó la pieza, con las marcas y los avisos de los problemas reservados otra vez calculados (MOVI-10.12), o el rechazo de `aplicar` con el texto de la web (`pieza_no_encontrada` cuando ya se revisó en el PC, MOVI-10.9; `objetivo_pendiente`; `nada_que_deshacer`). Como el servicio hace las peticiones de la más antigua a la más nueva, aplica las decisiones en el orden en que la persona las tomó, y «Deshacer» deshace la última aplicada del dominio (MOVI-10.8). El hueco de deshacer vive en la memoria del servicio: si el servicio se reinicia entre las dos, el resultado dice que no hay nada que deshacer.

Aplicar una decisión escribe ficheros del PC y después el resultado en la nube, y las dos escrituras no pueden ser una sola. Por eso, al aplicarla, el servicio guarda en el PC el id de la petición y su resultado; al rehacer una petición «en curso» (MOVI-2.5) cuyo id ya está ahí, solo escribe ese resultado en la nube, sin volver a aplicarla (MOVI-10.13). Sin eso, la aprobación rehecha diría que la pieza ya no está en el borrador.

Tras aprobar o descartar una pieza, la app no ofrece otra decisión sobre ella, salvo «Deshacer» (MOVI-10.14), y no ofrece «Deshacer» de una aprobación cuya pieza ya está en el material del móvil (MOVI-10.15): la persona puede haberla practicado, y quitarla dejaría intentos de un ítem que no está en el material. Decisiones del autor.

Antes de mandar una corrección, la app comprueba su formato con la misma lógica que el PC (`falloDeLaPiezaSuelta` de `src/aplicacion/comun/formato-contenido.ts`, lo primero que mira `primerRechazoDeLaCorreccion` de `src/aplicacion/mate/revision-rechazos.ts`), y la que no tiene el formato del contenido no sale del móvil (MOVI-10.7). Lo demás que mira el PC (los ids, el nombre y el icono, el objetivo, la categoría y el `antes_de`) necesita el borrador y el aprobado enteros, así que lo comprueba el servicio y su rechazo vuelve en el resultado. Mientras una decisión espera en la cola, la app la enseña sobre su pieza con «Se aplicará cuando el PC esté encendido.» (MOVI-10.3).

### Avisos locales (MOVI-6 a MOVI-8)

Una función pura de `src/dominio/`, que `movil-servidor` o `movil-practica` colocarán en su sitio, recibe el estado (los repasos programados, el último bucle), los ajustes de avisos (encendidos y hora), la fecha y la hora de ahora y los parámetros (`dias_con_avisos_programados`, `periodicidad_bucle_dias`), y devuelve la lista completa de avisos que debe haber: la fecha y hora de cada uno y su texto. Las reglas (los repasos atrasados en el primer día, ningún aviso de hoy si la hora ya pasó, un solo aviso del bucle atrasado, el texto solo con el número de repasos) son de esa función y se prueban en Cucumber con la lógica, sin el móvil. La app llama a esa función al abrirse, al sincronizar y al terminar una sesión; cancela todos los avisos pendientes y programa los de la lista. Con eso, hacer los repasos, apagar los avisos o hacer el bucle quitan sus avisos sin código aparte (MOVI-6.4, 7.6 y 8.3). Encender los avisos pide el permiso del sistema en ese momento y no al abrir la app (MOVI-6.1 a 6.3).

### Lo que queda abierto

Las dudas pendientes de `docs/tickets/specs-movil.md`, «## Dudas».

## Interfaces descartadas y por qué

- **Dónde viven la copia y la cola. Elegida:** Firebase Firestore en Spark, con un servicio del PC que abre él la conexión. **Descartadas:** publicar el servidor del PC con Tailscale Funnel (la primera versión de esta área: dirección pública, emparejar la app con un token `Bearer` y un límite de intentos); un servidor alquilado (Hetzner, 5,49–5,99 € al mes) o Fly.io; los runners de GitHub, cuyos términos vetan Actions como parte de una aplicación; Supabase, que pausa el proyecto tras 1 semana sin actividad; Turso, sin tiempo real; y Amplify, 6 meses de créditos y luego pago. Motivo: decisión 4 del 11-12-2026 de `specs-movil`; sin puertos abiertos ni dirección pública, y gratis.
- **Sincronizar. Elegida:** la copia entera del progreso, que sustituye a la de la nube, y el material por huellas. **Descartada:** un registro de cambios con merge (los intentos con un id, que cada lado manda y se unen). Motivo: con el móvil como único escritor del progreso no hay nada que unir, y el merge añade ids, orden, borrados y conflictos. Si algún día escriben dos dispositivos, se reabre.
- **Quién registra el intento de una pregunta abierta. Elegida:** el móvil, con las correcciones que devuelve el servicio. **Descartada:** que el servicio escriba el intento en la copia del progreso. Motivo: serían dos escritores del progreso, y la copia del móvil, que manda, lo pisaría al sincronizar.
- **Dónde se aprueban los borradores que vuelven al móvil. Elegida:** en el móvil, con cada decisión como una petición «revisar» que aplica el servicio del PC. **Descartadas:** solo en la web del PC, con el móvil enseñando el borrador para leerlo (aprobar pediría estar en el PC); y que la app apruebe y escriba ella el material en la nube (el material tendría dos escritores, en contra de MOVI-1.3, y `contenido/<dominio>.json` del PC dejaría de ser el que manda). Motivo: respuesta del dueño del 11-12-2026 a la duda de `specs-movil`.
- **Borrar las peticiones hechas. Elegida:** no se borran en la versión 1. **Descartada:** un acuse de la app al aplicar el resultado, tras el que el servicio borra la petición y su resultado (un documento y una regla de seguridad más por petición, sin un dato de que hagan falta). Motivo: respuesta del dueño del 11-12-2026 y plan §1, principio 7.
- **Avisos. Elegida:** una función pura que da la lista completa de avisos, y la app cancela todo y reprograma. **Descartada:** programar y cancelar cada aviso según el evento (practicar, sincronizar, apagar). Motivo: es estado que puede desfasarse del plan de repasos, y no se prueba sin el móvil.

## Deuda pagada

- `D-MOVI-12` (`movil-servidor`, 14-12-2026): completados los comentarios de `PeticionDeLaNube` (`src/aplicacion/movil/rutas.ts`) y `pedirBorradorEnElMovil` (`src/aplicacion/movil/redactar.ts`) con los campos `trozos` y `huella` y los rechazos de MATE-2.21. También la parte de `src/` de `D-MOVI-25` (`huellaDelMaterial`) y `D-MOVI-26` (`compararPeticiones`).

## Mutación

Se rellena al cerrar el área.

- **Puntuación:** pendiente.
- **Supervivientes aceptados:** pendiente.

## Bloqueos de los hooks

Se rellena al cerrar el área.

```text
pendiente
```
