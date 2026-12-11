---
fase: specs
area: PANT
depende: []
toca: [features/movil.feature, docs/areas/MOVI.md, config/parametros/, docs/tickets/specs-movil.md, docs/tickets/arnes-movil.md, docs/tickets/movil-pasos.md, docs/tickets/movil-base.md, docs/tickets/movil-maquetas.md, docs/tickets/movil-servidor.md, docs/tickets/movil-practica.md, docs/tickets/arnes-version-movil.md]
estado: abierto
---
# PANT y MOVI: las reglas de la app del móvil, de la nube, de la cola de la IA y de los avisos

**Qué:** abre el área MOVI con `features/movil.feature` y `docs/areas/MOVI.md` (con `docs/areas/plantilla.md`). El primer PR (#311) escribió la versión con el servidor del PC publicado por Tailscale Funnel. El segundo la reescribe con la arquitectura que decidió el dueño el 11-12-2026 (abajo): la app y el servicio del PC entran en Firebase Firestore, la copia del progreso y el material pasan por la nube, las peticiones a la IA esperan en una cola de la nube hasta que el servicio del PC las hace, y la práctica sin conexión y los avisos locales siguen como estaban. Quita los escenarios y los parámetros de la dirección pública y del límite de intentos, y pone al día los tickets MOVI y ARNES que hablaban de Funnel o del servidor del PC. Con las respuestas del dueño del 11-12-2026 a sus dudas, añade redactar material desde el móvil: el PDF pasa por la nube en trozos y los borradores vuelven al móvil (MOVI-9). Queda abierto hasta que el dueño responda dónde se revisan y se aprueban esos borradores y la feature lo diga. El ticket va en el área PANT porque MOVI no existía hasta el primer PR (`problemaDeArea`, `scripts/arnes/comun/alcance.ts:198`).

**Hecho cuando:** `features/movil.feature` tiene sus escenarios con IDs `MOVI-n.m` y ninguno habla de Funnel, de la dirección pública ni del límite de intentos; MOVI-9 dice cómo se redacta desde el móvil, también dónde se aprueba lo que vuelve, según la respuesta del dueño; `docs/areas/MOVI.md` dice el mecanismo con Firestore y las interfaces descartadas; los tickets `arnes-movil`, `movil-*` y `arnes-version-movil` siguen la arquitectura nueva; `npm run tickets` y la comprobación de la fase specs dan verde; y el PR espera al dueño, porque `features/` tiene dueño.

**Leer primero:** «## Decisiones del dueño (11-12-2026)» de este ticket; `docs/tickets/arnes-movil.md`; `features/recuperacion.feature`, la regla RECU-7 (`git grep -n "RECU-7" -- features/recuperacion.feature`); y `docs/areas/plantilla.md`.

## Por qué

El dueño pidió el 08-12-2026 una app nativa que funcione sin conexión, desde cualquier red y con avisos en el móvil (`docs/tickets/arnes-movil.md`). Ninguna feature decía cómo se sincroniza ni cómo llega el móvil a la IA del PC: `git grep -n -i -E "sincroniz|sin conexión" -- features/` no daba reglas de esto. El 11-12-2026 el dueño cambió Funnel por la nube (abajo), y la feature del primer PR dejó de valer en MOVI-1 a MOVI-3.

## Decisiones del dueño (08-12-2026)

1. **Versión 1: practicar y sincronizar.** Hoy, la sesión de práctica, el bucle semanal, Ajustes, sincronizar y los avisos locales de repasos y bucle. Las tareas, el examen final y los avisos al instante de «Corrección lista» y «Borrador listo» quedan para la versión 2, con el servicio de avisos de Expo y Firebase.
2. **El progreso vive en el móvil**: el PC guarda una copia y no practica, y su web queda para añadir y revisar material.
3. **Para entrar desde internet, el emparejamiento de siempre más una revisión**: la dirección pública en la lista, un límite de intentos y una revisión de qué rutas se ven desde fuera. Sin contraseña. _(Sustituida el 11-12-2026 por las decisiones 1 a 3 de abajo: no hay dirección pública.)_
4. **Un área MOVI para todo**: la sincronización, el trabajo sin conexión y los avisos, tanto del servicio del PC como de la app.
5. Las decisiones 1 a 8 de `docs/tickets/arnes-movil.md`.

## Decisiones del dueño (11-12-2026)

1. **Nube gratis + IA en el PC del dueño.** La copia del progreso y la cola de peticiones de IA van en Firebase Firestore (plan Spark, sin tarjeta, ubicación en la UE). La nube no ejecuta código propio: Spark no deja desplegar Cloud Functions.
2. **El móvil escribe en Firestore la copia del progreso y las peticiones de IA** (redactar material, tutor socrático, corregir). Un servicio del PC abre él la conexión con Firestore, oye las peticiones en tiempo real, las hace con Claude Code con la suscripción del dueño y deja el resultado en Firestore. Con el PC apagado, las peticiones esperan en la cola. Practicar sigue funcionando sin conexión, porque el progreso vive en el móvil.
3. **Sin Tailscale Funnel, sin puertos abiertos y sin dirección pública.** Fuera los escenarios de la dirección pública y lo que solo existía por Funnel.
4. **Los datos que vio el dueño.** Generar ítems tarda unos 20 s con la IA en su PC: 3,2 s en arrancar Claude Code y 15,8 s en Anthropic (medido el 06-12-2026 en `pant-cierre`, con un PDF de un párrafo). La ida y vuelta por la nube, menos de 1 s. Descartados:
   - todo en un servidor (Hetzner, 5,49–5,99 € al mes) o en Fly.io;
   - los runners de GitHub, porque sus términos vetan Actions como parte de una aplicación;
   - Supabase, porque pausa el proyecto tras 1 semana sin actividad;
   - Turso, porque no tiene tiempo real;
   - Amplify, porque son 6 meses de créditos y luego pago.
5. **`@react-native-firebase` necesita build de desarrollo, no Expo Go.** Compila el dueño en su PC.
6. **El servicio del PC podrá pasar más adelante a un servidor sin tocar la app.** Cada persona necesitaría su propio PC con su suscripción. La versión 1 es para el dueño.

## Cómo queda la feature (11-12-2026)

- **MOVI-1**, quién lee y escribe en la nube: solo la cuenta del dueño, y el material y los resultados, solo el servicio del PC. Sustituye al emparejamiento de la app con el QR.
- **MOVI-2**, la cola de la IA: espera con el PC apagado, orden de llegada al arrancar, una sola vez cada petición, el error de la IA, los tipos desconocidos y ningún puerto abierto. Sustituye a la dirección pública de Funnel.
- **MOVI-3**, las preguntas abiertas de RECU-7 en el móvil: la corrección llega por la cola y el intento cuenta cuando llega. Sustituye al límite de intentos de emparejar.
- **MOVI-4 y MOVI-5**, practicar sin conexión y sincronizar, con la nube donde ponía el servidor del PC; MOVI-5 gana la publicación del material por el servicio del PC (5.10 y 5.11), sincronizar con el PC apagado (5.9) y recuperar la copia en un móvil sin progreso (5.13).
- **MOVI-6 a MOVI-8**, los avisos, sin cambios de reglas; MOVI-6 y MOVI-7 corrigen lo que citan del informe (sección 2.7, rachas y puntos) y llevan las etiquetas de lo que citan.
- **MOVI-9**, redactar desde el móvil (respuesta a la duda «¿Qué peticiones de IA entran en la versión 1?»): el PDF se queda en el móvil y sube en trozos de menos de 1 MiB con la petición (9.1); el servicio los junta, añade el documento como MATE-1 y borra los trozos (9.2); el borrador vuelve al móvil sin entrar en el material (9.3); un PDF a medio subir espera (9.4); los errores dejan la nube sin trozos (9.5); el trozo siguiente y el reintento no vuelven a subir el PDF (9.6 y 9.8); el máximo de páginas se comprueba en el móvil (9.7); y el aviso de las páginas sin texto vuelve al móvil (9.9). MOVI-1.1 gana el trozo del PDF, MOVI-2 nombra los dos tipos, MOVI-3.6 dice el reintento de RECU-7.10, y MOVI-5.4 pasa a «los borradores sin aprobar no entran en el material».
- Se borran `config/parametros/intentos_maximos_emparejar.json` y `bloqueo_emparejar_minutos.json`, que solo existían por Funnel. Los IDs MOVI-2 y MOVI-3 cambian de significado: ningún paso, código ni `config/en-rojo/` los citaba aún.
- La práctica de la web del PC se retira en un ticket specs aparte, `specs-web-sin-practica` (respuesta a la duda 1).

## Dudas

**¿La web del PC deja de dejar practicar, ahora o en la versión 2?** Respuesta (dueño, 11-12-2026): retirarla ya. Antes quiso comparar Amplify, Firebase y Vercel + Supabase, y esa comparación acabó en las decisiones del 11-12-2026.
- **Cómo se aplica.** En el ticket specs `specs-web-sin-practica`, porque cambia escenarios de áreas cerradas.
- **Hallazgo.** La decisión 2 dice que el PC guarda una copia y no practica, y MOVI-5.1 hace que la copia del móvil sustituya a la del PC. Pero la web del PC sigue dejando practicar (PANT, RECU, AYUD…, áreas cerradas) y guarda en el mismo `progreso.json`: lo que se practique en el PC entre dos sincronizaciones se pierde al sincronizar.
- **Propuesta (recomendada).** Dejar la web como está en esta versión y avisar en Ajustes y en la documentación de que, desde que se usa la app, se practica solo en el móvil. Un ticket specs aparte retira la práctica de la web cuando el dueño lo decida, porque cambia escenarios de áreas cerradas.
- **Alternativa.** Retirar ya la práctica de la web en este mismo carril: cambia `features/pantallas.feature` y otras, y reabre áreas cerradas.

**¿Con la dirección pública de Funnel, las direcciones de siempre dejan de dar datos?** Respuesta (dueño, 11-12-2026): ya no aplica, porque no hay Funnel.
- **Hallazgo.** El ticket dice «solo se responde a la dirección pública de Funnel y a las de siempre». Pero la dirección pública es el `ORIGEN` que ya existe (`docs/areas/PANT.md`, «Pantalla completa e HTTPS»), y con él la de casa y la de Tailscale mandan a la pública (301, sin datos): una sola dirección y un solo emparejamiento (plan §17.5, decisión del 08-12-2026).
- **Propuesta (recomendada).** MOVI-2 sigue lo que hay: con dirección pública, solo ella y el propio PC dan datos; sin ella, todo es como en PANT. No hace falta código nuevo para la dirección.
- **Alternativa.** Que la dirección de casa y la de Tailscale sigan dando datos además de la pública. Cada emparejamiento valdría para una sola dirección (la cookie es del `Host`), y el servidor tendría que dejar de redirigir.

**¿Los avisos nacen apagados y la persona elige la hora?** Respuesta (dueño, 11-12-2026): nacen apagados. La persona los enciende y elige la hora en Ajustes, y el permiso del sistema se pide entonces.
- **Cómo se aplica.** Ya lo decían MOVI-6.1 a MOVI-6.3, que no cambian.
- **Hallazgo.** El ticket pide avisos locales de los repasos y del bucle, sin decir con qué hora ni si están encendidos al principio. El informe respalda el disparador fijo de inicio de sesión (sección 2.4), no una hora concreta.
- **Propuesta (recomendada).** MOVI-6: apagados al principio, y la persona los enciende y elige la hora en Ajustes; el permiso del sistema se pide entonces. Así no hay una hora por defecto sin respaldo ni un permiso que se pide al abrir.
- **Alternativa.** Encendidos desde el primer uso a una hora fija (por ejemplo, las 08:00), con el permiso pedido al abrir. Más avisos al principio y un número más sin evidencia.

**¿Cómo reutiliza la app los casos de uso de `src/aplicacion/` si `movil/` solo puede importar de `src/dominio/`?** Respuesta (dueño, 11-12-2026): abrir `src/aplicacion/` para que `movil/` importe de él.
- **Cómo se aplica.** `arnes-movil` cambia la regla de `.dependency-cruiser.cjs` (su punto 5), y MOVI-4 dice que la app usa `src/dominio/` y `src/aplicacion/`.
- **Hallazgo.** La regla de capas de `docs/tickets/arnes-movil.md` (punto 5) deja a `movil/` importar solo `src/dominio/`. Los repasos del día, presentar un ítem y guardar al declarar la confianza (PANT-2.2) viven hoy en `src/aplicacion/` (por ejemplo `src/aplicacion/pant/pantalla-practica.ts` y `casos-de-pantallas.ts`). Copiarlos rompe «una sola copia de las reglas» (decisión 2 de `movil-base`).
- **Propuesta (recomendada).** Que `movil/` pueda importar también de `src/aplicacion/`, sin la parte que usa `node:fs` ni `node:http` (que ya entra por puertos), ajustando la regla de `arnes-movil` antes de `movil-practica`.
- **Alternativa.** Bajar a `src/dominio/` la parte pura de esos casos de uso, en un ticket impl previo a `movil-practica`. Mantiene la regla, pero toca áreas cerradas.

**¿Cómo entran el móvil y el PC en Firebase?** Respuesta (dueño, 11-12-2026): la propuesta. El móvil entra con la cuenta de Google del dueño; el PC, con una cuenta de servicio y su clave fuera del repositorio.
- **Cómo se aplica.** MOVI-1 lo dice en su descripción. `movil-practica` hace la entrada con Google, `movil-servidor` lee la ruta de la clave de la configuración, y `arnes-version-movil` deja la clave fuera de la copia limpia.
- **Hallazgo.** MOVI-1 exige que solo la cuenta del dueño lea y escriba, y que solo el servicio del PC escriba el material y los resultados. La nube no ejecuta código propio (decisión 1), así que quién es quién lo dicen Firebase Authentication y las reglas de seguridad. El emparejamiento con el QR de PANT-1 necesitaba que el móvil llegara al PC, y ya no llega (decisión 3).
- **Propuesta (recomendada).** El móvil entra con la cuenta de Google del dueño (Firebase Authentication, gratis en Spark); la sesión dura hasta que se cierra en la app, y un móvil nuevo recupera la copia al entrar (MOVI-5.13). El PC entra con una cuenta de servicio de Firebase y `firebase-admin`; su clave es un fichero fuera del repositorio, en `~/.config/aprendizaje-experto/firebase-servicio.json`, con permisos 600. Sin contraseña nueva que recordar, y es lo estándar.
- **Alternativa A.** El QR del PC: el servicio crea un token personalizado de Firebase y la web del PC lo enseña en `/emparejar`, solo en el propio PC. Conserva el gesto de PANT-1, pero hace falta el PC encendido para estrenar un móvil, y el token vale una hora, no un solo uso.
- **Alternativa B.** Correo y contraseña de Firebase. Lo más simple de programar, pero añade una contraseña, que el 08-12-2026 el dueño no quería.

**¿Qué reglas de seguridad lleva Firestore, dónde viven y cómo se prueban?** Respuesta (dueño, 11-12-2026): la propuesta. Todo cuelga de `usuarios/{uid}` y solo pasa el uid del dueño, escrito en las reglas; se prueban con el emulador.
- **Cómo se aplica.** `movil-servidor` escribe `firebase/firestore.rules`, `movil-pasos` prueba MOVI-1 con el emulador y `@firebase/rules-unit-testing`, y `arnes-movil` pone `/firebase/` en CODEOWNERS e instala `firebase-tools` y `@firebase/rules-unit-testing` con el mismo bloque `sh` que `firebase-admin`. Con la respuesta a la duda «¿Qué peticiones de IA entran en la versión 1?», la app también puede crear los trozos del PDF de una petición de redactar suya, y solo el servicio los borra.
- **Hallazgo.** Las reglas son la única puerta de la nube (MOVI-1.1 a 1.3). Con Google, cualquiera con una cuenta de Google puede entrar en Firebase Authentication: si las reglas solo piden `request.auth != null`, cualquiera lee el progreso. Probarlas de verdad pide el emulador de Firestore, que necesita Java, y Java ya lo instala el dueño para el SDK de Android (decisión 7 de `arnes-movil`).
- **Propuesta (recomendada).** Todo cuelga de `usuarios/{uid}` y solo pasa si `request.auth.uid` es el del dueño, escrito en las reglas. La app puede escribir su copia del progreso y crear peticiones con estado «pendiente» y un tipo conocido; no puede tocar el material, ni los resultados, ni una petición ya creada. El servicio del PC escribe con `firebase-admin`, que no pasa por las reglas. Las reglas viven en `firebase/firestore.rules`, con dueño en CODEOWNERS (lo añade `arnes-movil`); las escribe `movil-servidor`, los pasos de `movil-pasos` las prueban con el emulador y `@firebase/rules-unit-testing`, y el dueño las despliega con `npx firebase-tools deploy --only firestore:rules`.
- **Alternativa.** Reglas por `request.auth != null` y una lista de uid en un documento que solo escribe el servicio. Vale para varias personas, pero en la versión 1 solo hay una y es una pieza más.

**¿Quién instala `firebase-admin` en el `package.json` de la raíz, que tiene dueño?** Respuesta (dueño, 11-12-2026): la propuesta. Lo instala el dueño desde el carril `arnes-movil` con el bloque `sh`, y el carril commitea `package.json` y el lock en su PR.
- **Cómo se aplica.** Punto 7 de `arnes-movil`, con `firebase-tools` y `@firebase/rules-unit-testing` como dependencias de desarrollo en el mismo bloque.
- **Hallazgo.** El servicio del PC vive en `src/` y necesita `firebase-admin`. La guardia niega cambiar dependencias fuera de `movil/` (`scripts/arnes/comun/guardia.ts:82`), y `package.json` y su lock tienen dueño en CODEOWNERS.
- **Propuesta (recomendada).** `arnes-movil`: su carril le da al dueño el bloque `sh` con `cd /home/florin/aprendizaje-experto-arnes-movil && npm install --save-exact firebase-admin@<versión>`, lo lanza el dueño y el carril commitea `package.json` y el lock en su PR, que ya espera su visto bueno. Lo mismo con `firebase-tools` y `@firebase/rules-unit-testing` como dependencias de desarrollo, si se aprueba la duda de las reglas.
- **Alternativa A.** El servicio en su propia carpeta, `servicio/`, con su `package.json`, y la excepción de la guardia ampliada a ella. Aísla la dependencia, pero el servicio ya no importaría `src/` sin la misma regla de capas que `movil/`.
- **Alternativa B.** Que lo instale el carril `movil-servidor` con el mismo bloque `sh`. Retrasa la dependencia al primer carril que la usa.

**¿Qué pasos hace el dueño en la consola de Firebase, y dónde se le dan?** Respuesta (dueño, 11-12-2026): la propuesta, en «## Pasos del dueño» de `movil-servidor`.
- **Cómo se aplica.** `movil-servidor` lleva la lista de seis pasos de la propuesta en esa sección, y su carril la escribe con los comandos en un bloque `sh` antes de empezar.
- **Hallazgo.** Crear el proyecto, la base y las credenciales solo se hace con la cuenta del dueño, y ningún carril puede hacerlo (`CLAUDE.md`, «Comandos para el dueño»).
- **Propuesta (recomendada).** Una lista en «## Pasos del dueño» de `movil-servidor`, que el carril le enseña antes de empezar: (1) crear el proyecto en la consola, sin Google Analytics, y dejarlo en Spark; (2) crear Firestore, edición Standard, en modo producción y en `eur3` (varias regiones de la UE); (3) activar Google en Authentication; (4) registrar la app Android con su nombre de paquete y la huella SHA-1 de la clave de depuración y de la de firma, y dejar `google-services.json` en `movil/`; (5) generar la clave de la cuenta de servicio y guardarla en `~/.config/aprendizaje-experto/firebase-servicio.json` con `chmod 600`; (6) desplegar las reglas con el bloque `sh` del carril. La ubicación no se cambia después.
- **Alternativa.** La lista en `arnes-movil`, antes de que exista ningún carril MOVI. Adelanta los pasos, pero `arnes-movil` no usa la nube y los pasos 4 y 6 piden cosas que aún no existen.

**¿Qué peticiones de IA entran en la versión 1?** Respuesta (dueño, 11-12-2026): no la propuesta. Entran corregir las preguntas abiertas y redactar material desde el móvil; el tutor socrático queda para después, porque no tiene feature. El PDF se queda guardado en el móvil y la nube solo hace de paso: el móvil lo parte en trozos de menos de 1 MiB y los sube por la cola; el servicio del PC los junta, extrae el texto con lo que ya existe en MATE, lo guarda en local y borra los trozos de la nube. La nube nunca guarda el PDF entero.
- **Cómo se aplica.** MOVI-2 tiene dos tipos de petición, corregir y redactar, y una regla nueva, MOVI-9, dice cómo sube el PDF, cómo vuelven los borradores y que la nube queda limpia. MOVI-5.4 pasa a decir que los borradores no entran en el material. `movil-servidor` hace el tipo redactar, `movil-practica` sube el PDF y enseña los borradores, y `movil-maquetas` añade sus pantallas. Dónde se revisan y se aprueban los borradores que vuelven, en la duda nueva de abajo.
- **Dato.** El libro de prueba pesa 5,4 MB en PDF (unos 8 trozos) y 2,6 MB en texto. Firestore gratis da 1 GiB guardado y 20 000 escrituras al día: un libro son unas 8 escrituras de trozos, más la petición y su resultado, y al borrarlos no ocupa nada. El texto se queda en el PC y no sube.
- **Hallazgo.** La decisión 2 nombra tres: redactar material, tutor socrático y corregir. La versión 1 es practicar (decisión 1 del 08-12-2026), y en la práctica la IA solo corrige las preguntas abiertas (RECU-7). El tutor socrático no tiene ninguna feature (`git grep -n -i "socr" -- features/` no da nada). Redactar material desde el móvil pide subir el PDF a la nube: un documento de Firestore cabe hasta 1 MiB, y Cloud Storage dejó de estar en Spark el 03-02-2026 ([preguntas de Firebase sobre Storage](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)).
- **Propuesta (recomendada).** En la versión 1, solo corregir las preguntas abiertas (MOVI-3). La cola es la misma para todos los tipos (MOVI-2), así que los otros dos entran en la versión 2 sin cambiar el mecanismo. Mientras, el material se sigue añadiendo y revisando en la web del PC, que llama a la IA en local, sin cola.
- **Alternativa.** Redactar material desde el móvil ya en la versión 1, partiendo el PDF en documentos de menos de 1 MiB. Cuenta contra el GiB gratis de Firestore y contra las escrituras del día.

**¿Qué pasa al entrar en un móvil sin progreso, y con qué fecha cuenta una corrección que llega tarde?** Respuesta (dueño, 11-12-2026): la propuesta. Cuenta la fecha en que la persona respondió, y un móvil sin progreso recupera la copia antes de subir nada.
- **Cómo se aplica.** Ya lo decían MOVI-3.2, MOVI-3.4 y MOVI-5.13, que no cambian.
- **Hallazgo.** Con «el progreso del móvil es el que manda» (MOVI-5.1), un móvil recién instalado subiría un progreso vacío y borraría la copia de la nube. Y con el PC apagado, la corrección de una pregunta abierta puede llegar días después de responderla (MOVI-2.1).
- **Propuesta (recomendada).** Un móvil que entra sin progreso recupera la copia de la nube antes de subir nada (MOVI-5.13). El intento de una pregunta abierta cuenta con la fecha en que la persona respondió, no con la del día en que llega la corrección (MOVI-3.2), porque es cuando recordó, y los repasos salen de esa fecha. Así está escrita la feature.
- **Alternativa.** Contar el intento con la fecha en que llega la corrección: los repasos se retrasan los días que el PC estuvo apagado.

**¿Dónde revisa y aprueba la persona los borradores que vuelven al móvil?** Respuesta: pendiente.
- **Hallazgo.** Con la respuesta a la duda de las peticiones de la versión 1, el borrador redactado desde el móvil vuelve al móvil (MOVI-9.3). Hoy se revisa en la web del PC, pieza a pieza y por objetivo, con aprobar, corregir y descartar (MATE-4 y MATE-5, `features/material.feature:669` y `:789`), y con las marcas de MATE-3, que se calculan contra el texto del documento, que se queda en el PC. El material solo lo escribe el servicio del PC (MOVI-1.3), y aprobar lo hace `aplicar` de `src/aplicacion/mate/revision.ts:152`.
- **Propuesta (recomendada).** En el móvil, con las reglas de MATE-4 y MATE-5. El servicio devuelve el borrador con sus marcas ya calculadas, y cada decisión de la persona (aprobar, corregir o descartar una pieza) viaja como una petición de un tercer tipo, «revisar», que el servicio aplica con `aplicar` y que publica el material (MOVI-5.10). Con el PC apagado, la decisión espera en la cola, y la pieza aprobada entra en la práctica cuando el PC la aplica. Así se redacta y se aprueba sin el PC delante, y el material sigue teniendo un solo escritor. Añade escenarios a MOVI-9 y una pantalla a `movil-maquetas`.
- **Alternativa A.** Solo en la web del PC: el móvil enseña el borrador para leerlo, sin decidir nada. Menos trabajo, pero aprobar pide estar en el PC.
- **Alternativa B.** Que la app apruebe y escriba ella el material en la nube. Rompe MOVI-1.3: el material tendría dos escritores, y `contenido/<dominio>.json` del PC dejaría de ser el que manda.

**¿Se borran de la nube las peticiones hechas y sus resultados?** Respuesta: pendiente.
- **Hallazgo.** MOVI-9 deja la nube sin trozos del PDF, pero cada petición hecha se queda con su resultado: unos pocos kB por corrección y algo más por borrador. Con 1 GiB gratis, hacen falta cientos de miles de peticiones para llenarlo, y no hay un dato de cuántas hace el dueño al día. Borrarlas pide una pieza más: las reglas no dejan a la app tocar una petición ya creada (respuesta a la duda de las reglas).
- **Propuesta (recomendada).** No borrarlas en la versión 1. Si un día el dato de uso muestra que crecen, un ticket aparte con ese dato (plan §1, principio 7).
- **Alternativa.** Que la app deje un acuse al aplicar un resultado y que el servicio borre entonces la petición y su resultado. La nube queda limpia del todo, pero es un documento más por petición y una regla de seguridad más.
