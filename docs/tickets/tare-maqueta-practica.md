---
fase: impl
area: TARE
depende: [tare-correccion-tareas]
toca: [docs/areas/TARE/maquetas/practica/, docs/tickets/tare-maqueta-practica.md, docs/tickets/tare-practica-pantallas.md, docs/tickets/tare-examen-cierre.md]
estado: hecho
---
# TARE: la maqueta de las tareas de práctica, para que el dueño la apruebe antes de las pantallas

**Qué:** las maquetas estáticas, en `docs/areas/TARE/maquetas/practica/`, de lo que va a pintar `tare-practica-pantallas`, con el estilo y los componentes de `docs/areas/PANT/maquetas/` y de `docs/areas/TARE/maquetas/` (enlazados, sin copiarlos si se puede) y un `index.html` que las lista. Hay una página por pantalla y estado: en Hoy, el botón «Tarea de práctica» en la fase avanzada, junto al del «Examen final» (TARE-1.1); la tarea con su enunciado, el texto profesional que nombra y su rúbrica (TARE-1.1, 1.4); entregar el trabajo, sin pedir a la persona que lo puntúe (TARE-1.2); «corrigiendo» mientras la IA corrige; la corrección criterio a criterio, con el nivel y su justificación, la referencia, «nota dudosa» sin ningún nivel, el aviso «La nota de la IA puede tener errores.» y sin nota global (TARE-1.7 a 1.10); las tareas practicadas; y «no quedan tareas» (TARE-1.6). Todas las páginas van en claro y en oscuro, a 412 px, con las fichas de AYUD (`src/interfaz/render/fichas.ts`) tal como son. Ningún texto nombra una aplicación, una marca ni un producto. Lo que la maqueta suponga y no digan los escenarios va en «## Notas». En el mismo PR sube `docs/tickets/tare-practica-pantallas.md` (el borrador va en la petición) y añade `tare-practica-pantallas` al `depende` de `docs/tickets/tare-examen-cierre.md`.

**Hecho cuando:** las maquetas están en `docs/areas/TARE/maquetas/practica/` y cada estado de la lista tiene su página; se ven con `agent-browser` a 412 px, en claro y en oscuro, con las capturas en `docs/areas/TARE/maquetas/practica/capturas/` y en el PR; `npm run tickets` y `make check` dan verde; y el PR no lleva la fusión automática: se fusiona cuando el dueño apruebe la maqueta.

**Leer primero:** `features/tareas.feature:34-125` (TARE-1); `docs/tickets/tare-maqueta-examen.md` y su «## Notas», el modelo de esta maqueta; `docs/areas/TARE/maquetas/index.html`, `examen.css`, `correccion-criterio-1.html` y `correccion-dudosa.html`; `docs/areas/PANT/maquetas/index.html` y `estilo.css`; `src/aplicacion/tare/practica.ts` y `src/aplicacion/tare/corregir-tarea.ts`, lo que las pantallas tendrán que enseñar.

## Por qué

Las tareas de práctica ya funcionan por dentro (`tare-practica`, `tare-correccion-tareas`), pero ninguna pantalla las usa: `git grep -n -E "pedirTarea|entregarTrabajoDeTarea" -- src/interfaz` no da nada. `tare-pantallas`, que las pintaba, se descartó el 06-12-2026 con las evaluaciones externas, y `tare-examen-pantallas` solo pintó el Examen final.

## Decisiones del dueño (08-12-2026)

1. **Pantallas antes del cierre.** Las tareas de práctica tienen pantallas antes de cerrar TARE: `tare-examen-cierre` espera a `tare-practica-pantallas`.
2. **Maqueta antes**, como con el examen (decisión 1 de `docs/tickets/tare-maqueta-examen.md`, 06-12-2026): el dueño aprueba la maqueta antes de que se construya ninguna pantalla, y aprueba con ella los supuestos de «## Notas».
3. **La tarea se pide desde Hoy**, con un botón «Tarea de práctica» en la fase avanzada, como el del «Examen final».

## Notas

Suposiciones de la maqueta, para que el dueño las vea al aprobar:
- (a) El botón «Tarea de práctica» sale en la fase avanzada aunque no estén dominados todos los objetivos (tras un examen suspendido la fase no retrocede), y no sale en la intermedia. Sale siempre, aunque ya no queden tareas: el «no quedan tareas» se ve al pulsarlo, porque `pedirTarea` no se consulta antes.
- (b) Hoy lleva un bloque nuevo, «Tareas de práctica», con «Has practicado 2 de 5 tareas» y «Ver las tareas practicadas» (`consultarTareas`). Los escenarios no lo piden: es la entrada a la lista.
- (c) La tarea se titula «Tarea T3», con «tarea 3 de 5» encima: una tarea solo tiene id, enunciado y rúbrica, sin título, y el «de 5» sale de `consultarTareas`.
- (d) El texto profesional va en su bloque, con el nombre del documento, el lugar y el fragmento citado (la `fuente` de la tarea), y sin abrir el documento. Una tarea sin texto profesional (T1) no lleva ese bloque.
- (e) La rúbrica se enseña entera antes de entregar, con todos los niveles de cada criterio. El verde marca solo el nivel más alto: una tarea no tiene «nivel que basta», así que ningún nivel es «acertado» ni «fallado», y el nivel de la persona no va en rojo como en el examen.
- (f) El trabajo se escribe en un campo de texto largo de la misma pantalla de la tarea, con un solo botón, «Entregar mi trabajo», y la frase «No tienes que ponerte nota: la corrige la IA, criterio a criterio.» (TARE-1.2). Sin recuento de palabras ni borrador guardado.
- (g) El trabajo en blanco enseña «Escribe tu trabajo antes de entregarlo.» (el rechazo `trabajo_en_blanco`). El texto es inventado.
- (h) «Corrigiendo» es una barra sin cifra, sin número de correcciones ni tiempo, mientras dura `entregarTrabajoDeTarea`. Enseña el trabajo entregado y avisa de que no habrá nota en conjunto.
- (i) La corrección es una ficha por criterio, en el orden de la rúbrica, con el enunciado, el trabajo y el aviso «La nota de la IA puede tener errores.» encima, y «Tu nivel», «El nivel más alto» y «Por qué», como en la del examen. No lleva «Para acertar basta el nivel N» (la tarea no lo tiene). Si el nivel de la persona es el más alto, se repite en «El nivel más alto», como en el examen.
- (j) En la «nota dudosa» sale «Nota dudosa» sin «Nivel N», sin justificación y sin las tres notas. Sí sale lo que pide el nivel más alto, pero sin su marca «Nivel 2», para que no parezca el nivel de la persona.
- (k) La respuesta de referencia va solo en la última ficha, tras ver todos los criterios, y esa página dice que la corrección no tiene nota en conjunto y no cuenta para el dominio, la ayuda ni la fase (TARE-1.10). Los dos textos son inventados.
- (l) La lista de tareas practicadas enseña solo «Tarea T1…», «Practicada» o «Por practicar», porque `consultarTareas` no da más. «Ver la corrección» sale solo si hay una corrección guardada; una practicada sin entregar dice «Sin entregar».
- (m) No se hizo la pantalla de la IA que no pudo corregir (una corrección sin criterios), porque el ticket no la listaba: es la duda 2.
- (n) La maqueta enseña solo T3 y T1 (con y sin texto profesional); las demás tareas usan las mismas pantallas, y los enlaces «Ver la corrección» llevan siempre a la de T3.
- (o) `practica.css` añade a las hojas de PANT dos reglas que `tare-practica-pantallas` tendrá que llevar a `src/interfaz/publico/estilo/componentes/`: el borde de error de un `textarea` (`.campo--error textarea`; PANT solo lo tiene para `input`) y las filas de los niveles de la rúbrica (`.lista--niveles`).

## Dudas

**¿Cómo se vuelve a una tarea practicada que no se entregó, o cuya corrección se perdió al reiniciar?** Respuesta (dueño, 08-12-2026): en «Tareas practicadas», una tarea practicada sin entregar se abre otra vez, con su enunciado, su texto profesional y su rúbrica, para entregar su trabajo. `entregarTrabajoDeTarea` ya acepta cualquier tarea practicada (`src/aplicacion/tare/corregir-tarea.ts:33`): no se cambia la lógica de la aplicación salvo una consulta de lectura si falta. Que las correcciones vivan solo en memoria (`src/aplicacion/tare/estado-tareas.ts:12`) y se pierdan al reiniciar se queda así, apuntado como partida en `docs/deuda-diseno.md`.
- **Hallazgo.** `pedirTarea` solo presenta la siguiente no practicada y la marca (`src/aplicacion/tare/practica.ts:20`); `consultarTareas` solo da el id y si está practicada (`:53`); y la corrección vive solo en memoria (`src/aplicacion/tare/estado-tareas.ts`, «solo en memoria»), mientras que «practicada» sí va a `progreso.json`. Si la persona sale sin entregar, o reinicia, esa tarea sigue practicada pero ya no hay forma de ver su enunciado, entregarla ni ver su corrección.
- **Propuesta (recomendada).** Un ticket nuevo, antes de `tare-practica-pantallas`, con un caso de uso que devuelva una tarea ya practicada (su enunciado, su texto profesional y su rúbrica) para reabrirla y entregarla. La maqueta lo supone así: la lista enseña «Sin entregar» sin enlace y la pantalla de la tarea es la misma. La corrección seguiría solo en memoria (TARE-1.10).
- **Alternativa.** Dejarlo como está y que «Sin entregar» sea definitivo, y que reiniciar borre las correcciones: es lo que hace el código hoy, y la persona pierde la tarea si se va sin entregar.
- **Alternativa.** Además de reabrirla, guardar la corrección en `progreso.json`, para verla tras reiniciar. Cambia lo que TARE-1.10 dice de lo que se guarda.

**¿Qué enseña la pantalla si la IA no pudo corregir el trabajo?** Respuesta (dueño, 08-12-2026): aviso y reintentar. «La IA no pudo corregir tu trabajo ahora.», con el trabajo conservado y un botón «Entregar otra vez», con el estilo de la maqueta (como `corrigiendo.html`). Si es el límite de uso de la IA, el mismo texto que da el examen en ese caso.
- **Hallazgo.** `entregarTrabajoDeTarea` nunca rechaza por la IA: sin IA configurada o sin ninguna pasada legible devuelve una corrección sin criterios (`src/aplicacion/tare/corregir-tarea.ts`, comentario de interfaz), y ni la maqueta ni los escenarios tienen ese estado.
- **Propuesta (recomendada).** Una pantalla «La IA no pudo corregir tu trabajo ahora» que conserva el trabajo en el campo y ofrece «Entregar otra vez» (la nueva corrección sustituye a la anterior), sin enseñar ninguna corrección vacía. Si no hay IA configurada, que lo diga y lleve a Ajustes.
- **Alternativa.** Enseñar la corrección vacía tal cual, con solo el aviso y la respuesta de referencia: más simple, pero la persona no sabe qué ha pasado.
