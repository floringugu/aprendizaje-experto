---
fase: impl
area: MOVI
depende: [specs-movil, movil-pasos, arnes-movil, movil-contrato-deuda]
toca: [src/, tests/unidad/, firebase/, config/en-rojo/MOVI-*, docs/areas/MOVI.md, docs/deuda-diseno.md, docs/tickets/movil-servidor.md]
estado: abierto
---
# MOVI: el servicio del PC, que oye la cola de la IA en Firestore, corrige, redacta de los PDF que suben del móvil, aplica lo que se revisa en el móvil y publica el material

**Qué:** el servicio que corre en el PC del dueño y abre él la conexión con Firebase Firestore, con `firebase-admin` y la cuenta de servicio, sin escuchar en ningún puerto. Oye en tiempo real la cola de peticiones a la IA; al arrancar, hace las que esperaban, de la más antigua a la más nueva; reclama cada una antes de hacerla, para que tenga un solo resultado, y rehace al arrancar las que dejó a medias. Hace cada petición con el adaptador de la IA de siempre (`claude -p`, plan §17.8) y deja en la nube el resultado o el error; un tipo que no conoce no llega a la IA. En la versión 1 hay tres tipos (respuestas a las dudas «¿Qué peticiones de IA entran en la versión 1?» y «¿Dónde revisa y aprueba la persona los borradores que vuelven al móvil?» de `specs-movil`): corregir una pregunta abierta, que devuelve las correcciones de RECU-7, no el intento; y redactar material de un PDF (MOVI-9), que espera a tener todos los trozos que subió el móvil, los junta, añade el documento con lo de MATE (`anadirMaterial` de `src/aplicacion/mate/material.ts`, que saca y guarda el texto en el PC), borra los trozos de la nube, redacta con `redactarBorrador` y devuelve en el resultado la revisión de ese borrador (sus piezas por objetivo, con las marcas y los avisos de `abrirRevision`) y el texto de las páginas que citan, para «Ver fuente»; el trozo siguiente de un documento que ya tiene no lleva PDF; y revisar (MOVI-10), que no pasa por la IA: aplica cada decisión del móvil (aprobar, descartar, corregir o deshacer) con los casos de `src/aplicacion/mate/revision-del-material.ts`, que llaman a `aplicar`, y devuelve cómo quedó la pieza, con las marcas otra vez calculadas, o el rechazo. Las peticiones hechas no se borran (respuesta a la duda de `specs-movil`). Publica en la nube el material aprobado (`contenido/<dominio>.json`) al arrancar y al aprobarse algo, también desde el móvil, nunca los borradores. Todo lo de Firestore entra por un puerto, para probar la lógica con un doble en memoria. Entra con la cuenta de servicio, cuya clave lee de la ruta de la configuración, fuera del repositorio. Escribe también las reglas de seguridad de Firestore en `firebase/firestore.rules`: todo bajo `usuarios/{uid}` y solo el uid del dueño, escrito en las reglas (respuesta a la duda de las reglas de `specs-movil`). Antes de empezar, el carril le enseña al dueño «## Pasos del dueño» y espera a que los haga.

**Hecho cuando:** los escenarios de MOVI-1, MOVI-2, MOVI-5.4, MOVI-5.11 y los del servicio en MOVI-9 y MOVI-10 salen de `config/en-rojo/` (MOVI-5.10 pasa a `movil-vigilar-contenido`, decisión 6); hay tests unitarios de lo nuevo; el servicio arranca en el PC del dueño contra su proyecto de Firebase y corrige una pregunta abierta pedida desde la consola de Firebase; y `make check` da verde. Si `firebase/` tiene dueño en CODEOWNERS (lo decide `arnes-movil`), el PR espera su visto bueno y no lleva la fusión automática; si no, se fusiona solo.

**Leer primero:** «## Decisiones del dueño (11-12-2026)» y «## Dudas» de `docs/tickets/specs-movil.md`; `features/movil.feature`, MOVI-1, MOVI-2 y MOVI-5; `docs/areas/MOVI.md`, «La cola de la IA», «El material» y «Redactar material de un PDF»; `features/material.feature`, MATE-1 a MATE-5; `docs/areas/MOVI.md`, «Revisar en el móvil (MOVI-10)»; `features/recuperacion.feature`, RECU-7; y el adaptador de la IA de MATE y RECU (`git grep -n "claude" -- src/infraestructura/`).

## Por qué

Con la arquitectura del 11-12-2026, el móvil no llega al PC: deja sus peticiones en la nube, y alguien tiene que hacerlas con la suscripción del dueño (decisión 2 de `docs/tickets/specs-movil.md`). Spark no deja desplegar Cloud Functions (decisión 1), así que ese alguien es el PC.

## Decisiones del dueño (08-12-2026)

1. **Tailscale Funnel**, que ya está instalado; si no funciona sin sudo, Cloudflare Tunnel con dominio. Los comandos con sudo los lanza el dueño. _(Sustituida el 11-12-2026: sin Funnel ni puertos abiertos.)_
2. **El emparejamiento de siempre más una revisión**, sin contraseña. _(Sustituida el 11-12-2026: la app entra en Firebase con la cuenta de Google del dueño, y el PC con una cuenta de servicio; respuesta a la duda «¿Cómo entran el móvil y el PC en Firebase?» de `specs-movil`.)_

## Decisiones del dueño (11-12-2026)

Las de `docs/tickets/specs-movil.md`. Aquí cuentan sobre todo la 2 (el servicio abre la conexión, oye la cola y deja el resultado), la 3 (ningún puerto abierto) y la 6 (el servicio podrá pasar a un servidor sin tocar la app: no da por hecho que corre en el mismo PC que la web, y lee la ruta de la cuenta de servicio de la configuración).

## Decisiones del dueño (13-12-2026)

Entrevista del orquestador con `/grill-tickets`, tras la revisión de `movil-pasos` (PR #353).

1. **Espera a `movil-contrato-deuda`**, que deja el contrato de `src/aplicacion/movil/` sin las fugas ni los tipos repetidos de D-MOVI-5, 6, 7 y 15, para que el servicio se escriba sobre el contrato limpio.
2. **Paga D-MOVI-12**, como propone su fila de `docs/deuda-diseno.md`: completa el comentario de `PeticionDeLaNube` y de `ResultadoDePedirBorrador` en `src/aplicacion/movil/redactar.ts` (cómo vuelven los rechazos de MATE-2.21, y los campos de la huella SHA-256 y del número de trozos de una petición de redactar), y D-MOVI-12 sale de la tabla.

## Decisiones del dueño (14-12-2026)

1. **El uid real llega con `movil-practica`; hasta entonces, `dueno-de-prueba`.** El uid en Firebase Authentication solo existe cuando el dueño entra una vez con Google desde la app, y eso llega con `movil-practica` (la app aún no tiene login y el paso 3, Google en Authentication, sigue sin activar). Hasta entonces, `firebase/firestore.rules` y `UID_DEL_DUENO` de `src/aplicacion/movil/rutas.ts` siguen con `dueno-de-prueba`.
2. **Respuesta en blanco (RECU-7.2).** El servicio también la rechaza: `error` con `respuesta_en_blanco` y el texto de `EN_BLANCO` (RECU-7.2), sin llamar a la IA.
3. **Aviso de páginas sin texto.** Tanto al añadir el documento como en el reintento sin trozos, avisa de las páginas sin texto del tramo pedido (en el reintento, leídas del texto guardado del documento); el resultado de error no cambia.
4. **Fallo al publicar tras revisar.** La revisión queda `hecha`; el fallo va a `alError` y se reintenta al arrancar y en la siguiente revisión que cambie el aprobado.
5. **Rúbrica al móvil.** Se publican la rúbrica (con el nivel que basta de cada criterio) y la respuesta de referencia de las preguntas abiertas; los `ejemplos` por nivel, no.
6. **`alCambiarElMaterial` (MOVI-5.10): no se implementa aquí; es un ticket aparte con su spec: `movil-vigilar-contenido`.** El servicio vigila `contenido/` (el fichero aprobado de cada dominio, `rutaDelAprobado`) y, al cambiar, llama a `alCambiarElMaterial` para subir el material aprobado (solo los dominios cuya huella difiere de la publicada); así solo un programa escribe en la nube y la web del PC no cambia. Se prueba con un test unitario con ficheros en memoria que emiten el cambio y una nube en memoria que recibe la publicación, y un escenario de MOVI-5.10 en `config/en-rojo/` hasta entonces.
7. **Tipo de `MaterialPublicado.contenido` (D-MOVI-32): un ticket nuevo de la fase aceptacion, área MOVI: `movil-pasos-contenido`.** En un solo PR: cambia el tipo en `src/aplicacion/movil/rutas.ts` a uno que declare las preguntas abiertas con `rubrica` (con `nivel_que_basta`) y `referencia` pero sin `ejemplos`, quita el `as` y el round-trip `JSON.parse(JSON.stringify)` de `src/aplicacion/movil/publicar-material.ts`, y adapta `tests/aceptacion/soporte/movil-nube.ts` (`documentoDelMaterial` y `materialDeLaNube`) al tipo nuevo. No hay que esperar a `movil-pasos-deuda` (fusionado en el PR #367). Este PR deja D-MOVI-32 anotada en `docs/deuda-diseno.md`.
8. **La app no enseña la rúbrica ni la referencia antes de responder (RECU-7.1 en el móvil): un ticket nuevo de la fase specs, área MOVI: `specs-movil-rubrica`.** El material publicado lleva, en las preguntas abiertas, la rúbrica (con `nivel_que_basta`) y la respuesta de referencia, sin `ejemplos`; la app las tiene en el dispositivo desde el principio. El escenario que añade el ticket dice: dada una pregunta abierta que aún no se ha respondido en el móvil, la pantalla de la pregunta no muestra la rúbrica, ni sus descriptores ni su nivel que basta, ni la respuesta de referencia; solo las muestra después de que la persona envíe su respuesta (y, con la corrección del PC, junto a ella). Es la contrapartida móvil de RECU-7.1; no pide cambiar lo que el servicio publica. Lleva las etiquetas `@evidencia-2.2` y `@extrapolacion`, como RECU-7.1.

## Pasos del dueño

Respuesta del dueño del 11-12-2026 a la duda «¿Qué pasos hace el dueño en la consola de Firebase…?» de `docs/tickets/specs-movil.md`. El carril se los enseña antes de empezar, con los comandos en un bloque `sh`, y espera a que los haga:

1. Crear el proyecto en la consola de Firebase, sin Google Analytics, y dejarlo en el plan Spark.
2. Crear Firestore, edición Standard, en modo producción y en `eur3` (varias regiones de la UE). La ubicación no se cambia después.
3. Activar Google en Authentication.
4. Registrar la app Android con su nombre de paquete y la huella SHA-1 de la clave de depuración y de la de firma, y dejar `google-services.json` en `movil/` (no se commitea).
5. Generar la clave de la cuenta de servicio y guardarla en `~/.config/aprendizaje-experto/firebase-servicio.json` con `chmod 600`.
6. Desplegar las reglas con `npx firebase-tools deploy --only firestore:rules`, con el bloque `sh` del carril.

## Bloqueos del carril

- **Pasos del dueño en Firebase (actualizado el 14-12-2026):** ya están creados el proyecto `Periciapp` (id `periciapp-72c99`) y Firestore `(default)` en edición Standard y en `eur3`, con las reglas cerradas a todo (una lectura sin cuenta da `403`); la clave de la cuenta de servicio está en `~/.config/aprendizaje-experto/firebase-servicio.json`, ya probada (token ok y Firestore `200`); y la app Android `com.periciapp.app` está registrada, con su `google-services.json` en `~/.config/aprendizaje-experto/google-services.json` (ninguno de los dos ficheros se commitea ni se imprime). El paso 3 (activar Google en Authentication y obtener el uid real tras entrar con Google desde la app) llega con `movil-practica`; el paso 6 (desplegar `firebase/firestore.rules`) lo hace el orquestador cuando el PR #366 llegue a `main`.
- **Falta la lista en rojo de MOVI (`movil-en-rojo`).** `config/en-rojo/` aún no tiene los ficheros `MOVI-*`, y la fase impl solo puede borrar ficheros de allí: sacar de `config/en-rojo/` los escenarios del ticket espera a que `movil-en-rojo` llegue a `main` (y los escenarios que también pasan por la app esperan además a `movil-practica`).
- **MOVI-1 espera a `arnes-emulador-firestore`.** Sus escenarios abren el emulador de Firestore, que pide Java y el `.jar` en la CI y en `make check`; ese ticket sigue abierto. Los escenarios de MOVI-1 quedan abiertos en «Hecho cuando» hasta entonces, aunque `firebase/firestore.rules` ya está escrito.
- **Arrancar el servicio contra `periciapp-72c99`** (y corregir una pregunta abierta pedida desde la consola de Firebase) queda abierto en «Hecho cuando» hasta que estén desplegadas las reglas tras llegar el PR #366 a `main`.

## Dudas

**¿Cuál es el uid de tu cuenta de Google en Firebase Authentication?** Respuesta (dueño, 14-12-2026): el uid real lo da el dueño tras su primera entrada con Google, que llega con movil-practica; hasta entonces, dueno-de-prueba.

- **Hallazgo.** Las reglas de `firebase/firestore.rules` y el servicio (que escribe bajo `usuarios/{uid}`) necesitan el uid real del dueño. Hoy `UID_DEL_DUENO` de `src/aplicacion/movil/rutas.ts` vale `dueno-de-prueba`.
- **Propuesta (recomendada).** Tras el paso 3 de «Pasos del dueño», el dueño copia su uid de la consola de Firebase (Authentication → Usuarios, tras entrar una vez con Google) y lo da aquí; el carril lo escribe en `rutas.ts` y en las reglas.
- **Alternativa.** Reglas por correo (`request.auth.token.email == '<correo>'`) y un uid leído de la configuración del servicio: más flexible si el servicio pasa a un servidor, pero el correo queda escrito en el repositorio.

**¿El servicio debe filtrar una respuesta en blanco al corregir una pregunta abierta (RECU-7.2)?** Respuesta (dueño, 14-12-2026): opción 1, delegada en el orquestador: el servicio también rechaza una respuesta en blanco: `hacerCorregir` devuelve `error` con el motivo nuevo `respuesta_en_blanco` (`MOTIVO_RESPUESTA_EN_BLANCO`, con el texto de `EN_BLANCO`) sin llamar a la IA. Hecho en este PR.

- **Hallazgo.** `src/aplicacion/movil/hacer-corregir.ts` lee la `respuesta` con `textoDe`, que da `''` si no es texto, y la pasa a `corregirPregunta`: una respuesta vacía llega a la IA, que puede devolver un fallo que cuenta para el dominio. RECU-7.2 dice que una respuesta en blanco no se envía ni se corrige.
- **Propuesta (recomendada).** Dejar el filtro en la app (que ya no envía respuestas en blanco) y que el servicio no haga nada más: una sola regla en un solo sitio.
- **Alternativa.** El servicio devuelve un `error` sin llamar a la IA si la respuesta está en blanco: defensa doble, con un motivo nuevo en `rutas.ts`.

**¿Qué pasa con el aviso de páginas sin texto si la IA falla después de añadir el documento?** Respuesta (dueño, 14-12-2026): opción 1, delegada en el orquestador: el reintento sin trozos, con el documento ya en el PC, avisa de las páginas sin texto del tramo pedido (las lee de su texto guardado). El resultado de error no cambia ni `ResultadoDeRedactarEnLaNube` ni su spec. Hecho en este PR.

- **Hallazgo.** En `hacer-redactar.ts` (`prepararElDocumento` y `redactarEnElPc`), si el documento se añade con páginas sin texto pero la IA falla, el resultado de error no lleva `paginasSinTexto`; el reintento ya tiene el documento y devuelve `[]`, así que el aviso (MATE-1.7) se pierde. MOVI-9.9 solo prueba el caso con éxito.
- **Propuesta (recomendada).** Darlo por perdido: el error ya dice `documentoEnElPc` y quien lo necesite lo ve al reabrir el material.
- **Alternativa.** Añadir `paginasSinTexto` al resultado de error de redactar (cambia `ResultadoDeRedactarEnLaNube` y su spec).

**¿Un fallo al publicar el material debe cambiar el resultado de una revisión ya aplicada?** Respuesta (dueño, 14-12-2026): opción 1, delegada en el orquestador: no: la revisión queda `hecha` y el fallo de publicar va a `alError` (`ContextoDelServicio.alError`); se reintenta al arrancar (compara la huella) y en la siguiente revisión que cambie el aprobado. Hecho en este PR.

- **Hallazgo.** En `hacer-revisar.ts` con `servicio.ts` (`ejecutarHacedor`), si `publicarElMaterial()` lanza (sin red) después de aplicar y guardar la decisión, la petición queda en `error` con `ia_no_pudo`, aunque revisar no usa la IA; reintentar daría `pieza_no_encontrada`. MOVI-10.13 pide un solo resultado, que diga que I7 quedó aprobada.
- **Propuesta (recomendada).** Que la publicación falle aparte del resultado: la revisión queda `hecha` y la publicación se reintenta en el siguiente `alCambiarElMaterial`.
- **Alternativa.** Dejar el `error` actual y cambiar su motivo a uno propio (`publicacion_fallida`), con el texto que lo explique.

**¿Se publica al móvil la rúbrica y el nivel que basta de las preguntas abiertas?** Respuesta (dueño, 14-12-2026): opción 1, delegada en el orquestador (lo decidido es publicarlas, que en esta duda es la «Alternativa»): se publican la rúbrica (con el nivel que basta de cada criterio) y la respuesta de referencia; los `ejemplos` por nivel no. Hecho en este PR en `publicar-material.ts`. Falta declararlo en el tipo (ver «Dudas» más abajo, «¿Quién cambia `MaterialPublicado.contenido`…?»).

- **Hallazgo.** `src/aplicacion/movil/publicar-material.ts` publica el contenido aprobado entero, también con `rubrica`, `referencia`, `ejemplos` y `nivel_que_basta` de las abiertas; `MaterialPublicado.contenido` no las declara. RECU-7.1: no se enseñan antes de responder. MOVI-3 corrige en el PC, así que el móvil no las necesita.
- **Propuesta (recomendada).** Publicar solo el enunciado de las abiertas (quitar los cuatro campos y ajustar el tipo): la rúbrica no sale del PC.
- **Alternativa.** Publicarlas, si la app va a corregir sin el PC alguna vez (cambia MOVI-3).

**¿Quién llama a `alCambiarElMaterial` cuando el dueño aprueba desde la web del PC (MOVI-5.10)?** Respuesta (dueño, 14-12-2026): opción 1, delegada en el orquestador: no se implementa aquí; va a un ticket aparte con su spec (ver «Decisiones del dueño (14-12-2026)», punto 6). MOVI-5.10 sigue en `config/en-rojo/`.

- **Hallazgo.** `ServicioDelPc.alCambiarElMaterial` no tiene ningún llamador de producción: solo lo usan tests. El servicio (`src/interfaz/servicio-movil.ts`) y la web del PC son procesos distintos, así que aprobar en la web no publica nada en la nube hasta el siguiente arranque o una petición `revisar`.
- **Propuesta (recomendada).** El servicio vigila `contenido/` con `fs.watch` y publica solo cuando cambia el aprobado; es un ticket aparte, con su spec.
- **Alternativa.** Dejarlo sin cablear, anotarlo en MOVI-5.10 y quitar el método del puerto hasta que haya llamador.

**¿Quién cambia `MaterialPublicado.contenido` a un tipo que declare las abiertas sin `ejemplos`?** Respuesta (dueño, 14-12-2026): opción 1, la recomendada, delegada en el orquestador: un ticket nuevo de la fase aceptacion, área MOVI, que en un solo PR cambie el tipo en `rutas.ts`, quite el `as` y el round-trip de `publicar-material.ts` y adapte `tests/aceptacion/soporte/movil-nube.ts`. `movil-pasos-deuda` ya está fusionado (PR #367), no hay que esperarlo. Este PR deja D-MOVI-32 anotada; el detalle está en «Decisiones del dueño (14-12-2026)», punto 7. El orquestador crea ese ticket.

- **Hallazgo.** Publicar la rúbrica y la referencia sin los `ejemplos` (decisión del 14-12-2026, punto 5) pide que `MaterialPublicado.contenido` (`src/aplicacion/movil/rutas.ts`) deje de ser un `ContenidoDominio` y declare las abiertas sin `ejemplos`, y quitar así el `as` de `publicar-material.ts` (parte de D-MOVI-32). Ese cambio de tipo rompe `tests/aceptacion/soporte/movil-nube.ts` (`documentoDelMaterial` y `materialDeLaNube` usan `MaterialPublicado['contenido']` como `ContenidoDominio`), y un carril impl no toca `tests/aceptacion/`. Por eso este PR deja el tipo como estaba, quita los `ejemplos` al publicar y mantiene el `as`.
- **Propuesta (recomendada).** Un ticket de aceptación que adapte `tests/aceptacion/soporte/movil-nube.ts` al tipo nuevo, y después un impl que cambie el tipo y quite el `as`.
- **Alternativa.** Dejar el tipo y el `as` como están y bajar la prioridad de D-MOVI-32.

**¿Debe la app tener la rúbrica y la respuesta de referencia de las abiertas en el dispositivo antes de que la persona responda?** Respuesta (dueño, 14-12-2026): opción 1, la recomendada, delegada en el orquestador: se mantiene lo decidido, se publican la rúbrica (con el nivel que basta) y la respuesta de referencia, sin los `ejemplos`. Un ticket de specs de MOVI añade un escenario de que la app no las enseña antes de responder (RECU-7.1 en el móvil); el orquestador lo crea y lo que dice el escenario está en «Decisiones del dueño (14-12-2026)», punto 8. Respuesta al revisor: el hallazgo queda atendido con esa decisión, sin cambio de código.

- **Hallazgo** (`revisor-evidencia`, 14-12-2026). Este PR publica la rúbrica y la referencia de las preguntas abiertas en el material (`publicar-material.ts`, decisión 5). RECU-7.1 pide que la persona no vea la rúbrica ni la referencia hasta haber respondido. Ninguna regla de `features/movil.feature` pide que viajen como material: la corrección que devuelve el PC (`correccionDeLaAbierta`) ya lleva la referencia, los descriptores y `nivelQueBasta` después de responder. De MOVI-3 solo se apoya `nivel_que_basta`.
- **Propuesta (recomendada).** Mantener lo decidido (publicarlas) y añadir en el ticket de la spec de MOVI un escenario de que la app no enseña la rúbrica ni la referencia antes de responder (RECU-7.1 en el móvil).
- **Alternativa.** Publicar solo `nivel_que_basta` y quitar la referencia y los descriptores del material.
