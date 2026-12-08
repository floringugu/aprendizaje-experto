# MATE: Material del dominio y borradores

Archivo del área: qué se decidió al implementarla y cómo fue. Se crea en la primera conversación del área copiando esta plantilla a `docs/areas/<ÁREA>.md`, y se completa al cerrarla (docs/plan.md §16, etapa 4).

El relevo de una conversación del área no va en este fichero: va en `reports/relevo.md` de su checkout, fuera de git (docs/plan.md §5, «Relevo»).

## Mecanismo

**Aprobado por el dueño el 24-10-2026:** las cuatro decisiones de §17.8 como se recomiendan, la interfaz A y las reglas que la feature no cubre (`objetivo_pendiente`, objetivos aprobados en la petición a la IA, ids repetidos los cambia la aplicación, «Ver fuente» busca primero por el fragmento).

### Cómo funciona por dentro

Todo lo que se guarda pasa por el puerto `Ficheros`, con rutas relativas a la carpeta de datos. Lo que sigue usa `material/<dominio>/` (decisión 3, más abajo).

1. **Añadir material** (`anadirMaterial`, asíncrono). El tipo se saca de la extensión del nombre: `.pdf`, `.pptx` y `.docx`; cualquier otra rechaza con `tipo_no_admitido`. Un PPTX o un DOCX pide antes `libreOffice.instalado()` y, si no está, rechaza con `falta_libreoffice`. Se guardan el original y, si lo hay, el PDF convertido. De ese PDF se saca el texto una sola vez, página a página, y se guarda como JSON (`["texto de la página 1", …]`). Las citas y «Ver fuente» leen ese JSON y no vuelven a abrir el PDF: por eso pueden ser síncronas. Una página sin texto es la que, sin espacios ni saltos de línea, queda vacía (`''` en `textoDelPdf`); no hay mínimo de caracteres. Si ninguna página tiene texto, rechaza con `documento_sin_texto` y no guarda nada (MATE-1.6); si solo faltan algunas, guarda el documento y devuelve, con el resultado, la lista de esas páginas para que la persona vea el aviso (MATE-1.7, 1.8). Nada de esto abre un OCR (`ocrmypdf`): si se quiere, es un ticket specs nuevo.
2. **URL.** `web.descargar(url)` da los bytes y el `Content-Type`. Se guarda la copia tal cual (MATE-1.5: después da igual que la página cambie o desaparezca). Si es HTML, el texto se saca con código propio (decisión de la etapa 3): fuera `script`, `style` y `title` (el título de la pestaña no es texto de la página: sin esto, una página de solo imágenes con título no quedaría vacía, MATE-1.9), las etiquetas de bloque pasan a saltos de línea y se decodifican las entidades. Se usa el `charset` del `Content-Type` y, si no hay, UTF-8. Si es `application/pdf`, se trata como un PDF. Cualquier otro tipo, o una URL que no se puede descargar, se rechaza. El texto de una URL es una sola «página», con `lugar` `'página web'`. Si ese texto queda vacío, la página se rechaza con `documento_sin_texto`, como un PDF sin texto en ninguna página (MATE-1.9).
3. **Índice.** `material/<dominio>/indice.json` lista el material en el orden en que se añadió, cada entrada con su nombre o su URL y las rutas de sus ficheros. `listarMaterial` lo lee. El puerto `Ficheros` no sabe listar carpetas, así que el índice hace falta. Si se añade otra vez un fichero con el mismo nombre, sustituye al anterior: las citas apuntan al documento por su nombre.
4. **Redactar** (`redactarBorrador`, asíncrono). Si `leerIa()` da `undefined`, rechaza con `sin_ia` (MATE-2.4). Si hay IA, se le pasa el documento y, ampliando la petición del puerto, los objetivos aprobados con su id y su instrucción, para que pueda colgar ítems de O1. El documento va de una de dos formas, según lo que sea (MATE-2.15 a 2.17): un PDF, el original o el que sacó LibreOffice, como hasta ahora, o, de una página web, su texto, el que se sacó al añadirla y está en su `.texto.json`. La petición lleva `pdf` o `texto`, uno de los dos; `redactarBorrador` y `pedirMasReservados` ya no rechazan con `documento_sin_pdf`. El doble de prueba sigue valiendo: un campo de más en la petición no rompe su firma. Con lo que devuelve la IA:
   - cada pieza se valida con el formato del contenido (`formato-contenido.ts`); las que no lo cumplen se apartan con la propiedad que les falta (MATE-2.3);
   - si un id ya está en el contenido aprobado o en el borrador, la aplicación le da el siguiente libre con el mismo prefijo (MATE-2.2), y no se lo confía a la IA;
   - las piezas válidas se añaden al borrador que ya había, sin sustituirlo. Un ejemplo de un objetivo aprobado va a `ejemplos_resueltos` de la raíz, con `objetivo`; uno de un objetivo nuevo, dentro de él.
5. **Marcas** (dominio puro, `src/dominio/mate/citas.ts`). Nunca se guardan: se calculan cada vez que se abre la revisión a partir del borrador y de los textos guardados. Así MATE-4.7 sale solo. Las reglas:
   - `sin_fuente`: la pieza no trae `fuente`;
   - `cita_no_encontrada`: el documento no está en el material, o el fragmento no aparece en su texto. Para compararlos, cada tramo de espacios, tabuladores y saltos de línea cuenta como un solo espacio, en el fragmento y en el texto, y nada más se normaliza;
   - las páginas se unen con un salto de línea, así que una cita que cruza de una página a otra se encuentra.
6. **Revisión** (el módulo central, `src/aplicacion/mate/revision.ts`). Lee el borrador y el contenido aprobado, agrupa las piezas pendientes por objetivo y aplica aprobar, descartar y corregir (la aprobación en bloque, `aprobar_sin_marca` y `aprobablesEnBloque`, se quitó el 25-10-2026: MATE-5.5 pide aprobar cada pieza al leerla). Escribe los dos ficheros enteros. Hay una regla que la feature no cubre: una pieza que cuelga de un objetivo aún pendiente (un ítem de O4) no se aprueba antes que su objetivo, porque el contenido aprobado quedaría con un objetivo que no existe. Rechaza con `objetivo_pendiente`. Las dos interfaces posibles están más abajo.
   - **Ids únicos y corregir (24-10-2026).** Ningún id se repite dentro del borrador ni entre el borrador y el aprobado, sea cual sea el tipo de pieza; el aprobado escrito a mano no se comprueba. `idRepetido(mesa)` da el primero que se repite, y los casos de uso lo comprueban al leer la mesa. Una corrección que deja un id repetido rechaza con `campo` `id`. Decidido por el dueño en la misma fecha: un ítem corregido que pasa a colgar de un objetivo que no está ni en el borrador ni en el aprobado rechaza con `campo` `objetivo`, porque nunca se podría aprobar.
7. **Ver fuente.** Busca la primera página que contiene el fragmento, con la misma normalización, y la hoja trae el texto entero de esa página; si la cita cruza de una página a otra, trae todas las que abarca, para que una pieza sin marca siempre se pueda abrir. Si no aparece en ninguna, usa la página que dice `lugar` («página 12», «diapositiva 3»), si es un número válido. Si tampoco, rechaza con `cita_no_encontrada`. Se busca por el fragmento antes que por `lugar` porque la IA puede contar las páginas impresas, y en un libro no coinciden con las del PDF. Lo mismo vale para lo aprobado, y en una sesión solo después de responder (MATE-7.1).
8. **Deshacer.** Antes de cada acción de la revisión se guarda en memoria, por dominio, lo que había en los dos ficheros; deshacer los vuelve a escribir. Es un único hueco, así que solo se deshace la última acción (MATE-4.10). No sobrevive a reiniciar el servidor, y no hace falta.
9. **Inicio de sesión de Claude Code** (`src/aplicacion/mate/inicio-sesion.ts`). Es un estado en memoria (en marcha, enlace, pide código) con el proceso y la cancelación del temporizador. De cada evento `salida` solo se saca la primera URL `https://` y el texto se tira (MATE-8.7). El código que escribe la persona va a `proceso.enviar` y no se guarda en ningún sitio (MATE-8.6). Al lanzarlo se programan 5 minutos con `Temporizador`; al vencer, o con «Cancelar», se llama a `cortar()`. Ajustes solo devuelve `estado().iniciada`.

### Decisiones que pide §17.8

1. **Texto de un PDF. Recomiendo `pdftotext -raw -enc UTF-8 - -`, de Poppler.** Es un programa del PC, como LibreOffice, y ya está instalado (26.01). Recibe el PDF por la entrada estándar, separa las páginas con `\f`, y con `-raw` deja el guion de «tam-»/«bién» (MATE-3.4; lo he comprobado con `pdfDePrueba`). En su modo por defecto los junta. El precio es que la aplicación lo llama con `node:child_process`, sin puerto: `Dependencias` no puede crecer sin tocar `tests/aceptacion/soporte/mundo.ts`, que está protegido. Así, los escenarios usan el `pdftotext` de verdad. Si falta, añadir un PDF rechaza con `falta_poppler`, una causa nueva.
   - *Descartado, código propio:* los PDF reales usan flujos comprimidos, fuentes CID con mapas `ToUnicode` y tablas de objetos comprimidas. Sería una librería de PDF en miniatura, y solo la probaría el PDF sencillo de los escenarios.
   - *Descartado, `pdfjs-dist`:* es una dependencia nueva, de varios MB, y da trozos de texto con posiciones, así que los saltos de línea habría que reconstruirlos a mano.
2. **Proveedor de IA por defecto. Recomiendo la suscripción de Claude Code**, con `claude -p`:
   - el PDF se le pasa por su ruta, solo con la herramienta `Read`, con `--json-schema` del formato del contenido y con `--no-session-persistence`;
   - MATE-8 ya construye su inicio de sesión, y no hay ninguna clave que guardar, cosa que la aplicación nunca hace.
   - *Contras:* depende de que la CLI esté instalada y con la sesión iniciada, y gasta del límite de la suscripción.
   - *Descartados:* la API de Claude necesita guardar una clave y se paga por uso; un modelo local lee peor los PDF largos.
3. **Dónde se guarda el material. Recomiendo `material/<dominio>/` en la carpeta de datos, junto a `contenido/`**, con `indice.json`, los originales, los PDF convertidos, las copias de las URL (`web-<n>.html`) y los textos (`<nombre>.texto.json`). Debe quedar fuera de git: son documentos con derechos de autor y apuntes personales. Dónde está la carpeta de datos se decide con el servidor.
4. **Infraestructura. Recomiendo dejar los adaptadores para el área que monte el servidor:** `Ficheros` en disco, `soffice --headless --convert-to pdf`, `fetch`, `claude -p`, `claude auth login` / `claude auth status --json` y `setTimeout`. `knip` solo tiene como entrada `src/interfaz/servidor.ts`, que aún no existe, así que hasta entonces serían código muerto. Esta área haría `src/dominio` y `src/aplicacion`, que es lo que comprueban los escenarios.

### Dos interfaces para la revisión

**A. Una sola entrada: acciones sobre la pareja borrador–aprobado.**

```ts
/** Lo que la revisión lee y escribe de un dominio. */
interface Mesa {
  readonly borrador: BorradorDominio;
  readonly aprobado: ContenidoDominio;
}

type Accion =
  | { readonly tipo: 'aprobar'; readonly pieza: string }
  | { readonly tipo: 'descartar'; readonly pieza: string }
  | { readonly tipo: 'corregir'; readonly pieza: string; readonly corregida: unknown };

/**
 * Aplica la acción y devuelve la mesa nueva, sin tocar la de entrada. Rechaza con
 * `pieza_no_encontrada`, `objetivo_pendiente` o, al corregir, el `campo` que falta.
 */
function aplicar(mesa: Mesa, accion: Accion, marcas: Marcador): Resultado<Mesa>;

/** Las piezas pendientes por objetivo, con sus marcas, filtradas. */
function revisar(mesa: Mesa, marcas: Marcador, filtro: FiltroRevision): Revision;
```

Cada caso de uso lee los dos ficheros, llama a `aplicar`, guarda la mesa anterior en el hueco de deshacer y escribe la nueva.

- *A favor:* todo lo que sabe cómo se mueve cada tipo de pieza está en un sitio: el objetivo con sus ejemplos, el ejemplo suelto que entra en un objetivo aprobado, el ítem, la tarea. Deshacer es igual para todas las acciones, porque solo hay una entrada. Se prueba con datos, sin ficheros.
- *En contra:* `aplicar` lleva dentro un `switch` sobre la acción, y cada acción reescribe los dos ficheros enteros (son pequeños).

**B. Primitivas sobre piezas, que compone cada caso de uso.**

```ts
interface PiezaLocalizada {
  readonly tipo: 'objetivo' | 'ejemplo' | 'item' | 'tarea';
  readonly pieza: Pieza;
  /** De qué objetivo cuelga, si cuelga de alguno. */
  readonly objetivo?: string;
}

function localizar(borrador: BorradorDominio, id: string): PiezaLocalizada | undefined;
function quitar(borrador: BorradorDominio, id: string): BorradorDominio;
function poner(contenido: ContenidoDominio, localizada: PiezaLocalizada): ContenidoDominio;
function sustituir(borrador: BorradorDominio, id: string, pieza: Pieza): BorradorDominio;
```

Así, aprobar es `localizar` + `quitar` + `poner`; descartar, `quitar`; corregir, validar + `sustituir`; aprobar en bloque, un bucle de aprobar.

- *A favor:* son funciones pequeñas y generales, y `redactarBorrador` reutilizaría `poner` para meter en el borrador las piezas de la IA.
- *En contra:* lo que sabe cómo se mueve una pieza queda partido entre `localizar` y `poner`. Los cuatro casos de uso repiten la secuencia leer → componer → guardar para deshacer → escribir, y en uno puede olvidarse lo de deshacer. Hay más interfaz para la misma funcionalidad: es menos profunda.

**Recomendación: A.**

### Datos de partida (etapa 3)

**Lo que fijan los steps** (y el mecanismo debe respetar):

- Las marcas y las causas de rechazo son códigos en snake_case: `sin_fuente`, `cita_no_encontrada`, `falta_libreoffice`, `tipo_no_admitido`. Una corrección rechazada dice qué falta en `campo`.
- En el borrador, los ejemplos resueltos de objetivos ya aprobados van en una lista aparte, `ejemplos_resueltos`, en la raíz y con `objetivo`. Los de objetivos nuevos van dentro de su objetivo.
- El puerto `ClaudeCode.iniciarSesion(alRecibir)` devuelve `{ enviar, cortar }` y emite los eventos `salida`, `pide_codigo` y `terminado`. El corte de los 5 minutos usa el puerto `Temporizador` (MATE-8.3). Ajustes solo devuelve `{ sesionClaudeCode }` (MATE-8.5).
- «Ver fuente» es un único caso de uso, `verFuente`, para el borrador y para lo aprobado. En una URL, el `lugar` de la fuente es `'página web'`, y la hoja sale de la copia guardada al añadirla (MATE-1.5).
- La extracción del texto es síncrona; la web, la IA y el inicio de sesión son asíncronos.

**Hallazgos:**

- **pdftotext y MATE-3.4.** En su modo por defecto, y también con `-nodiag`, junta «tam-»/«bién» en «también». Con `-raw` y con `-layout` el guion se queda. El escenario espera la palabra entera.
- **Todos los escenarios de MATE fallan en los antecedentes**, porque `anadirMaterial` lanza «Sin implementar». Los pasos de detrás no se han ejecutado nunca: algún fallo dentro de un paso puede salir al implementar.
- **MATE-6.3 y tres ejemplos de MATE-6.1 ya no son de MATE.** MATE-6.3 llamaba a `pedirTarea`, de TARE, y pasó a TARE-1.6 (ticket `mate-tarea-a-tare`). Los ejemplos de MATE-6.1 que llamaban a repasos, pruebas de retención y sesiones intercaladas pasaron a PLAN-4.1, MAST-7.4 e INTE-6.1 (ticket `mate-sesiones-a-plan-inte`). MATE cierra con 6.1 (el diagnóstico y la práctica), 6.2, 6.4 y 6.5.

**Decisiones de la etapa 3.** Están en «Mecanismo» (puntos 2 y 4) y en docs/plan.md §0 (filas «Texto de una página web» y «Borradores»):

- el texto de un HTML se saca con código propio, sin dependencia;
- el formato del borrador descrito arriba.

### Reservados (etapa 3)

Lo piden MATE-2.8 a 2.11, 3.6, 3.7 y 4.12 (commit 1625a1c). Tres cosas no existen aún: el campo `reservado` de un ítem, la operación de pedir más reservados y los avisos de la revisión. El campo es un `reservado?: boolean` más en `ItemContenido`; MATE-2.8, 2.9 y 4.12 no piden nada más en la interfaz (la forma «reservado a verdadero» es la del formato de contenido, y lo que haga con él la sesión es de MAST). Lo que sigue es lo que hay que decidir.

**1. Pedir más reservados (MATE-2.10, 2.11).** Dos formas de ofrecerlo:

*A. Una operación aparte, `pedirMasReservados`, con su cuerpo compartido con `redactarBorrador` (recomendada).*

```ts
/**
 * La IA configurada redacta, a partir de un documento del material, ítems reservados de un objetivo (MATE-2.10).
 * A la IA se le piden solo ítems con `reservado: true` y se le pasan los enunciados de los ítems que el
 * objetivo ya tiene, aprobados y pendientes, para que el caso sea otro (I10). Lo que entrega pasa por el
 * mismo formato que `redactarBorrador`; además, un ítem que no trae `reservado: true` se aparta
 * (MATE-2.11), y uno que cuelga de otro objetivo también (regla que la feature no cubre, más abajo).
 * Rechaza con `causa` `sin_ia`, `objetivo_no_encontrado` (no está ni en el contenido aprobado ni en el
 * borrador) y las del documento que ya tiene `redactarBorrador`.
 */
pedirMasReservados(peticion: {
  readonly dominio: string;
  readonly objetivo: string;
  readonly documento: string;
}): Promise<Resultado<BorradorRedactado>>;
```

- Salida: la misma `BorradorRedactado` que `redactarBorrador`, con `apartadas: { falta }[]`. Una pieza que no es reservada, o que trae un `reservado` que no es booleano (MATE-2.9), se aparta con `falta: 'reservado'`: la propiedad del formato que no cumple. Los pasos de «ha apartado 1 pieza porque …» siguen usando `comprobarApartadas`.
- El puerto `RedactorIa.redactar` recibe un campo más, opcional: `reservadosDe?: { objetivo: string; enunciados: readonly string[] }`. Sin él, la petición es la de siempre. Es lo que lee el doble de prueba en MATE-2.10 («pide solo ítems reservados de O1», «incluye los enunciados de I1 e I2»).
- *A favor:* el nombre dice lo que la persona hace y rechaza por lo suyo (`objetivo_no_encontrado`). *En contra:* una operación más en `CasosDeMaterial`.

*B. Un parámetro opcional de `redactarBorrador`: `{ dominio, documento, soloReservadosDe?: string }`.* La misma salida y las mismas causas, sin operación nueva. *En contra:* un modo que cambia qué pieza es válida dentro de una operación que ya valida otra cosa, y `objetivo_no_encontrado` solo vale con el modo puesto. El parámetro opcional esconde dos operaciones en una.

**2. Dónde salen los avisos (MATE-3.6, 3.7).** Se calculan solo con el contenido aprobado (MAST-6.7), cada vez que se abre la revisión, y no se guardan, como las marcas.

*A. `avisos` en la raíz de `Revision`, a la altura de `grupos` (recomendada).*

```ts
interface Revision {
  readonly grupos: readonly GrupoRevision[];
  /** Lo que falta para medir la transferencia; vacío si no falta nada. Solo con el contenido aprobado. */
  readonly avisos: readonly AvisoDeReservados[];
}

type AvisoDeReservados =
  /** `categoria` tiene grupo de parecidas, tiene problemas en `objetivo` y ninguno es reservado (MATE-3.6). */
  | { readonly tipo: 'categoria_sin_reservado'; readonly objetivo: string; readonly categoria: string }
  /** Con `hay` < `hacen_falta` problemas reservados en categorías con grupo (MATE-3.7); no cuelga de un objetivo. */
  | { readonly tipo: 'pocos_reservados'; readonly hay: number; readonly hacen_falta: number };
```

- El texto («C1 no tiene ningún problema reservado», «Hay 3 problemas reservados en categorías con grupo; hacen falta 5») lo compone la interfaz, como los nombres de las marcas; los steps traducen el texto a estos datos. `hacen_falta` sale de `minimo_problemas_reservados`.
- *Por qué en la raíz y no dentro de `GrupoRevision`:* en MATE-3.6 el borrador está vacío (los problemas están en `contenido/ficticio.json`), así que O1 no tiene ninguna pieza pendiente y no hay grupo de O1 donde colgar el aviso. «Bajo O1» es el `objetivo` del aviso, no su posición en `grupos`.
- *B. Dentro de `GrupoRevision`, un `avisos` por grupo, más uno global.* Descartada por lo anterior: en 3.6 no hay grupo, y habría que inventar uno vacío para O1.

**3. Reglas que la feature no cubre (las propongo; el dueño las confirma o las cambia).**

- Un aviso `categoria_sin_reservado` solo sale para una categoría con grupo que tiene al menos un problema en el objetivo. Una categoría con grupo sin ningún problema en el objetivo no lleva aviso (en MATE-3.6, C2 es del grupo G1 y no tiene problemas en O1: no sale «C2 no tiene…»).
- En `pedirMasReservados`, un ítem que cuelga de otro objetivo que el pedido se aparta con `falta: 'objetivo'`, y las piezas que no son ítems (objetivos, categorías, tareas, ejemplos) se ignoran sin entrada en `apartadas`: no se pidieron. Ningún escenario lo prueba.

**4. Dónde ve la persona «Reservado» al revisar (MATE-4.12). Decidido por el dueño el 01-11-2026.** Cada pieza de `grupos[].piezas` (`PiezaPendiente`) trae un `reservado: boolean` propio, separado de `marcas`: «Reservado» no es una marca, porque las marcas las pone la aplicación y «Reservado» lo elige la persona. Las marcas y el filtro de marcas no cambian. Los ítems dicen siempre `true` o `false`; una revisión que no trae el campo no dice nada y el escenario falla, también el de «no tiene la marca». Al corregir, la persona quita o pone «Reservado» y `corregirPieza` recibe el ítem con `reservado: false | true`, que se guarda en el borrador.

**5. Implementado (01-11-2026, carril `mate-reservados`).** Con A en los dos casos. Las reglas enteras están en los comentarios de `redactarConLaIa` (`material.ts`), `incorporarEntrega` (`redaccion.ts`) y `avisosDeReservados` (`avisos-de-reservados.ts`). Lo que la feature no cubre y se decidió al implementar:

- Una página web no se redacta: `redactarBorrador` y `pedirMasReservados` rechazan con `documento_sin_pdf`, porque el puerto solo recibe un PDF (decisión del dueño del 01-11-2026). Ya no: desde el ticket `specs-mate-primer-release` (más abajo), la IA recibe el texto de la página.
- Si `redactar` rechaza la promesa, el rechazo se propaga (decisión del dueño del 01-11-2026). Qué ve la persona lo decide PANT («Qué devuelve `leerIa` sin sesión», en `docs/areas/PANT.md`).
- Lo que entrega la IA se incorpora en la mesa leída otra vez después de la IA. Si la persona aprueba una pieza mientras la IA redacta, la mesa de antes la devolvería al borrador con el id que ya tiene en el aprobado.
- Un ítem de la IA se valida ya con `diagnostico: false`: el diagnóstico lo marca la persona (MATE-2.6), así que un `diagnostico` que falta o que no es booleano no lo aparta.
- Un ejemplo que va aparte y cuelga de un objetivo nuevo de la misma entrega entra dentro de ese objetivo.
- Un `antes_de` de la IA que cita la propia tarea se quita, como el que no lleva a ninguna: `corregirPieza` lo rechaza, y la persona no podría corregir la tarea sin quitarlo.
- `pocos_reservados` sale también cuando no hay ningún problema reservado, ni ninguna categoría con grupo: sin ellos, la fase no pasa a la avanzada (`minimo_problemas_reservados`).

Con esto pasan los 92 escenarios de MATE, también MATE-2.1 a 2.11, 3.6, 3.7 y 4.12, que salen de `escenarios_en_rojo`: la lista de MATE queda vacía.

**Cómo los steps van por delante de la interfaz.** Mientras `reservado`, `avisos` y `pedirMasReservados` no estaban en `src/`, los steps declaraban en `tests/aceptacion/soporte/escenario-material.ts` tipos propios con esos campos opcionales y los comprobaban en tiempo de ejecución, para que un escenario fallara con un mensaje y no con un error de tipos. El carril `mate-reservados` los puso en `src/` como obligatorios, y el ticket `mate-pasos-tipos-de-src` borró esos tipos y sus comprobaciones: los steps usan `Revision`, `AvisoDeReservados` y `Aplicacion` de `src/`, y `escenario-material.ts` reexporta los dos primeros. Los ítems de los pasos reutilizan `ItemDePrueba` (`soporte/contenido.ts`), que ya tiene `reservado?: boolean`.

**Escenarios en rojo (`config/en-rojo/`).** Estaban en rojo MATE-2.1 a 2.11, 3.6, 3.7 y 4.12, hasta el carril `mate-reservados`; MATE-6.1 salió de la lista al mover tres de sus ejemplos (abajo). El dueño creía que eran 2.1, 2.3, 2.5, 2.6, 2.7, 3.5, 4.11 y 5.5; la ejecución del 01-11-2026 dice otra cosa: 3.5, 4.11 y 5.5 pasan, y fallan además 2.2, 2.4, 2.8 a 2.11, 3.6, 3.7, 4.12 y 6.1.

- **MATE-6.1** fallaba en tres de sus cinco ejemplos por falta de aplicación de otras áreas, no por los pasos: los repasos de ítems llegan con el planificador (`consultarRepasos` solo da pruebas de retención), `iniciarSesion` da «Sin implementar» para el tipo `retencion` y la sesión intercalada no existe. El ticket `mate-sesiones-a-plan-inte` (specs) los movió, como MATE-6.3 a TARE-1.6: los repasos del día, a PLAN-4.1; la prueba de retención, a MAST-7.4, porque la sesión de tipo `retencion` la implementa MAST (los pasos de MAST-8.3 la usan y el ticket `mast-transferencia` toca `practica.ts`); y la sesión intercalada, a INTE-6.1. MATE-6.1 se queda con el diagnóstico y la práctica, que pasan, y ya no está en `escenarios_en_rojo`. Los pasos de los tres siguen en `borradores-en-sesiones.ts`; los de MAST-7.4 chocan con los 20 ítems por objetivo de sus antecedentes (ticket `mast-pasos-borrador`).
- **MATE-6.5** fallaba por un fallo del paso: el «Dado» copiaba C1 y C2 al borrador y la revisión rechazaba el id repetido. Arreglado en `borradores-en-sesiones.ts`; ahora pasa.

## Interfaces descartadas y por qué

Las dos interfaces que se compararon («diseñarlo dos veces»): cuál se eligió, cuál se descartó y la razón.

**Validación del contenido** (D16, `src/aplicacion/comun/formato-contenido.ts`):

- **Elegida:** funciones que devuelven el primer fallo, con la pieza y la propiedad.
- **Descartada:** un esquema declarativo y un intérprete genérico. Motivo: sería una librería de validación en miniatura, y el formato quedaría escrito dos veces, en los tipos y en el esquema, sin que el compilador los ate.

**Mecanismo del área:**

- **Elegida:** A, una sola entrada `aplicar(mesa, accion)` sobre la pareja borrador–aprobado.
- **Descartada:** B, primitivas `localizar`, `quitar`, `poner` y `sustituir` que compone cada caso de uso. Motivo: parte entre dos funciones cómo se mueve cada tipo de pieza, y cada caso de uso repite la secuencia que guarda el estado para deshacer.

**Citas** (`src/dominio/mate/citas.ts`):

- **Elegida:** `marcadorDelMaterial(textos)` devuelve el `Marcador` que recibe la revisión, y `contextoDeLaCita(cita, textos)` da el texto de «Ver fuente». Las reglas (sin fuente, documento ausente, fragmento que no aparece, página de `lugar`) y la normalización de los espacios quedan dentro, y el marcador normaliza cada documento una sola vez.
- **Descartada:** un documento indexado, `documentoCitable(paginas)`, con `buscar(fragmento)` que da las páginas donde está. Motivo: es más general, pero deja fuera, en `revision.ts` y en `material.ts`, qué cuenta como marca y cuándo se usa `lugar`, y las dos tendrían que tratar igual el documento que no está en el material.

**Texto de un PDF** (`src/aplicacion/mate/texto-pdf.ts`):

- **Elegida:** una sola función, `textoDelPdf(pdf)`, que da las páginas o rechaza con `falta_poppler` o `pdf_ilegible`.
- **Descartada:** un objeto `Poppler` con `instalado()` y `extraer(pdf)`, como el puerto `LibreOffice`. Motivo: sin puerto no se puede sustituir en los escenarios, así que imitar su forma no aporta nada. Además, serían dos procesos donde basta uno, y quien llama tendría que acordarse de preguntar antes.

**Texto de un HTML** (`src/aplicacion/mate/texto-html.ts`):

- **Elegida:** `textoDelHtml(bytes, tipoContenido)`, que decodifica, quita etiquetas y entidades y da el texto línea a línea.
- **Descartada:** un analizador que da un árbol de nodos (`analizarHtml(texto)`) y una función que saca su texto. Motivo: es un HTML en miniatura, con más interfaz, y aquí solo hace falta el texto.

**Material guardado** (`src/aplicacion/mate/material-guardado.ts`):

- **Elegida:** funciones sobre `(ficheros, dominio)`: `guardarDocumento`, `documentosDelMaterial` y `textosDelMaterial`. Las rutas y el índice no salen del módulo.
- **Descartada:** una clase `MaterialGuardado` que carga el índice en memoria y lo escribe con un `guardar()` explícito. Motivo: quien la usa tiene que acordarse de llamar a `guardar()`, y con dos personas en la misma carpeta de datos el índice en memoria quedaría viejo.

**Lectura del contenido aprobado** (ticket `mate-mesa-y-dominio`, punto 1; `src/aplicacion/mate/mesa-guardada.ts`):

- **Elegida (25-10-2026):** B, un solo sitio para las rutas y los bytes de la mesa, `mesa-guardada.ts`. `leerContenido` pasó a ser `contenidoDeFicheros(ficheros)`, y se lo daba quien arranca la aplicación.
- **Descartada:** A, un solo lector: `enDominio` lee el aprobado por `mesa-guardada.ts` y se quita `leerContenido`. Motivo: cambiaba `Dependencias`, y `tests/aceptacion/soporte/mundo.ts`, de otra fase, ya no podría tener `contenidoEscrito ?? contenidos.get` y escribiría el contenido por `Ficheros`. Se dejó para PANT, y la etapa 3 de PANT lo hizo el 01-11-2026 (aaaef10): `Dependencias` ya no tiene `leerContenido`, y `estado.ts` lee el aprobado con `contenidoDeFicheros(dependencias.ficheros)`.

**Rutas fuera de la carpeta de datos** (ticket `mate-mesa-y-dominio`, punto 2; `src/aplicacion/comun/dominio-valido.ts`):

- **Elegida:** A, `dominioValido(dominio)`, que rechaza con `campo` `dominio` y que llaman los casos de uso que reciben un dominio.
- **Descartada:** B, que el puerto `Ficheros` rechace las rutas que salen de la carpeta de datos. Motivo: el puerto lanzaría un error en vez de rechazar con `campo`, y el doble de `Ficheros` de `mundo.ts`, de otra fase, tendría que imitarlo. Queda como defensa del adaptador real de PANT (ticket `pant`).

**Pedir más reservados** («Reservados», punto 1; `pedirMasReservados`, `src/aplicacion/mate/material.ts`):

- **Elegida:** A, una operación aparte, con el cuerpo compartido con `redactarBorrador`.
- **Descartada:** B, un parámetro opcional `soloReservadosDe` de `redactarBorrador`. Motivo: es un modo que cambia qué pieza es válida dentro de una operación que ya valida otra cosa, y `objetivo_no_encontrado` solo valdría con el modo puesto. Escondería dos operaciones en una.

**Avisos de los reservados** («Reservados», punto 2; `avisos` de `Revision`):

- **Elegida:** A, `avisos` en la raíz de `Revision`, a la altura de `grupos`.
- **Descartada:** B, un `avisos` en cada `GrupoRevision` y otro global. Motivo: en MATE-3.6 el borrador está vacío, así que no hay grupo de O1 donde colgar el aviso, y habría que inventar uno vacío.

**MATE-6.3, que pide una tarea** (ticket `mate-tarea-a-tare`):

- **Elegida:** b, pasar el escenario a `features/tareas.feature` (TARE-1.6) y cerrar MATE sin él.
- **Descartada:** a, implementar `pedirTarea` en MATE. Motivo: TARE-1.1, 1.4 y 1.5 pasarían en verde antes de su área, y en su etapa 3 `estado-aceptacion` exige que los escenarios del área en curso fallen.

## Deuda pagada

Partidas de `docs/deuda-diseno.md` que se pagaron en esta área, con el commit que las cierra. Si no se pagó ninguna, «Ninguna».

- **D16** y **D17** (dd1a24a, «refactor: validate domain content when it is read»). El contenido se valida en `enDominio`, que rechaza la petición si no cumple el formato; `respuestaMostrada` ya no lanza, y `respuestasAceptadas` deja de exportarse.
- Sin partida en la tabla, dos hallazgos del revisor de código del 24-10-2026, en 51ec117 (ticket `mate-mesa-y-dominio`): las rutas y los bytes de la mesa en un solo sitio, y el dominio validado antes de entrar en una ruta.

## Mutación

Puntuación de `make mutacion` al cerrar el área, y los mutantes supervivientes que se aceptaron con su motivo.

- **Puntuación:** 97,74 % en total (2021 mutantes eliminados, 13 por tiempo, 42 supervivientes y 5 sin cobertura), y 97,56 % en los 15 ficheros donde quedan mutantes de MATE; el más bajo es `redaccion-ids.ts`, con 91,67 %. Antes del cierre era 97,31 %: nueve tests nuevos mataron 11 mutantes, en `material-guardado.test.ts`, `material.test.ts`, `mesa-guardada.test.ts` (nuevo), `orden-de-las-tareas.test.ts`, `revision-aplicar-categorias-y-tareas.test.ts`, `revision-aplicar.test.ts` y `texto-html.test.ts`.
- **Con `--force`:** `make mutacion` es incremental y reutilizó 1448 de 2081 resultados. Los cuatro mutantes de constantes del módulo (`material-guardado.ts:134`, `material.ts:148` y `:153`, `texto-html.ts:32`) siguieron vivos aunque ya había tests que los matan. Con `npx stryker run --force`, que vuelve a ejecutarlos todos, murieron.
- **Supervivientes aceptados**, los 44 de MATE (los de `acierto.ts:50`, `diagnostico.ts:60` y `correccion.ts:30` ya están aceptados en DIAG y RECU):
  - **Equivalentes (28).**
    - Guardas que solo están para TypeScript: `material.ts:250:42` (`?? ''` tras un `split`, que siempre da un elemento), `revision.ts:233:89` y `citas.ts:179:42` (`?? []`), y `redaccion-ids.ts:53:22` y `:53:63` (el valor por defecto solo se usa si `exec` da `null`, y entonces no se lee).
    - Lo comprueba otra cosa antes: `formato-contenido.ts:256:24`, `:256:56` y `:257:25` (la regla anterior ya deja las opciones en una lista de textos), `redaccion-formato.ts:138:20` (`listaDe` ya da `[]`), `redaccion.ts:238:19` y `:239:18` (un `antes_de` que no es texto, o que falta, no está en `existentes`), `orden-de-las-tareas.ts:44:27` y `:46:10`, y `revision.ts:328:40` y `:397:20`.
    - Anclas de una expresión regular que no cambian nada: `formato-contenido.ts:339:50` (va tras `startsWith('el ')`) y el `^` de `texto-html.ts:32:29` y `:33:25` (`ENTIDAD` solo deja `#` en la primera posición).
    - Mismo resultado por otro camino: `material.ts:183:25` (añade `pdfConvertido: undefined`, que `guardarDocumento` trata como ausente), `redaccion.ts:245:29` (solo cambia la identidad de la lista), `revision.ts:150:10`, `:151:5` y `:151:10` (caer del `switch` también da `undefined`), `texto-html.ts:138:11` (un `catch {}` vacío también da `undefined`), `revision-del-material.ts:155:80`, `:155:91` y `:155:103` (`buscarPieza` no encuentra un id en un texto) y `citas.ts:117:27` (un texto en `tramos` nunca se usa).
  - **Código defensivo (6).** `mesa-guardada.ts:55:11`, `:55:44`, `:139:9` y `:139:42`: el `throw error` que relanza lo que no es `SyntaxError`, y `JSON.parse` sobre texto ya decodificado solo lanza ese. Se deja porque dice el contrato y no se traga un fallo inesperado. `revision.ts:331:18` y `:331:37`: `dentro` sobra, porque el objetivo de un ejemplo de dentro está en el borrador y `idRepetido` impide que esté también en el aprobado. Se deja porque escribe la regla que cuenta el comentario.
  - **Solo los mata una entrada que el formato o el puerto no dan (10).** No llevan test, para no fijar un comportamiento que nada pide:
    - `avisos-de-reservados.ts:32:20` y `:32:79`: dos categorías del aprobado con el mismo id.
    - `inicio-sesion.ts:107:3` y `:120:3`: un `iniciarSesion` que lanza, que el puerto no prevé; el `?.` es defensivo.
    - `material-guardado.ts:134:26`, sin el `$`: un PDF de la persona que se llame `web-7.texto.json.pdf`.
    - `redaccion-formato.ts:145:10` y `:148:21`: un id que no es texto. Por `incorporarEntrega` no se distingue, y solo se vería en `revisarEntrega(...).ids`, que solo se consulta con ids de texto.
    - `redaccion-ids.ts:31:23`: un id con un salto de línea.
    - `revision.ts:157:21` y `:311:21`: una pieza que no es un ítem y trae de más `reservado` o `categoria`.

## Bloqueos de los hooks

Salida de `make bloqueos A=MATE` al cerrar el área (02-11-2026):

```text
MATE: 191 anotaciones en 87 conversaciones, desde 2026-10-22T23:07:13.581Z.
  - Carriles: cambio2, cambio3, ci, contexto, cuenta, mate-diagrama-al-aprobar, mate-mesa-y-dominio, mate-reservados, mutacion, principal, rutas, solapes, tickets, tickets-specs.
  - Push: 18 en verde y 0 bloqueos; la comprobación tarda 17 s de mediana.
  - Implementador: 4 bloqueos (tipos 2, lint 2).
  - Paradas del hook Stop: 56 con [DECISIÓN PENDIENTE], 41 con [RELEVO], 9 esperando a subagentes, 57 sin cambios y 0 con cambios sin commitear.
  - Comprobación en el Stop, ya retirada: 5 en verde y 1 bloqueos (cobertura-ids 1).
```

Los cuatro bloqueos del implementador fueron en el carril `mate-reservados`, el 01-11-2026: dos de `tipos` en una conversación y dos de `lint` en la siguiente, y los arregló cada encargo antes de volver. El push no se bloqueó nunca. Las 87 conversaciones incluyen las de los carriles del arnés que se abrieron mientras MATE era el área en curso de la carpeta principal.

## Ítem numérico en el borrador (MATE-2.12 y 2.13, ticket `mate-num-borrador`, 15-11-2026)

Mini área con MATE ya cerrada. Sin paso de mecanismo y sin interfaces descartadas: no cambia código.

- **Qué hace falta:** nada nuevo en `src/`. `incorporarEntrega` valida cada ítem con `falloDeLaPiezaSuelta`, y las reglas de la respuesta numérica que dejó `recu-impl-item-numerico` en `formato-contenido.ts` (`REGLAS_DE_LA_NUMERICA`) ya dan el `falta` que fijan los pasos: `valor`, `unidades` o `tolerancia`. Los 14 ejemplos de los dos escenarios pasaban antes de tocar nada. El borrador no exige nada de más: el motivo de cada rechazo es ese `falta`.
- **Qué cambia:** los comentarios de interfaz de `incorporarEntrega` y `revisarEntrega` citan los dos escenarios, y `tests/unidad/aplicacion/mate/redaccion-numerico.test.ts` (nuevo) prueba que la regla llega a `apartadas` con los 8 casos de MATE-2.12 y que el ítem entra tal cual, con su `fuente`, en los 6 de MATE-2.13. Las reglas mismas las prueba `formato-contenido-respuesta.test.ts`.
- **Cierre:** `escenarios_en_rojo.MATE` queda vacío y `make cerrar-area A=MATE` da verde.

### Mutación

- **Puntuación** (`npx stryker run --force`): 97,92 % en total (2205 eliminados, 13 por tiempo, 42 supervivientes, 5 sin cobertura). `formato-contenido.ts`, 98,79 %; `redaccion-formato.ts`, 96,84 %; `redaccion.ts`, 97,39 %; `redaccion-ids.ts`, 91,67 %.
- Ningún superviviente nuevo, y ninguno en las reglas de la respuesta numérica. Los de estos cuatro ficheros son los ya aceptados en «Mutación», con la línea movida: `formato-contenido.ts:261:24`, `:261:56`, `:262:25` y `:380:50`; `redaccion-formato.ts:138:20`, `:145:10` y `:148:21`; `redaccion.ts:240:19`, `:241:18` y `:247:29`; y `redaccion-ids.ts:31:23`, `:53:22` y `:53:63`.

### Deuda

- Anotada: D35 (el comentario de interfaz de `incorporarEntrega` cuenta el cómo), y D22 agravada: `falta` suma `valor`, `unidades` y `tolerancia` (`docs/deuda-diseno.md`). No paga ninguna.
- Del revisor de código, arreglado en el mismo PR: el test nuevo se queda con los casos de la feature (las filas que repetían `formato-contenido-respuesta.test.ts` con un `@ID` que no era el suyo se quitaron), y se borra una frase repetida del comentario de `faltaDeLaRespuesta`.

## Unidad que se lee (MATE-2.14, ticket `mate-unidad-que-se-lee`, 15-11-2026 y 28-11-2026)

Mini área con MATE ya cerrada. Sin paso de mecanismo: es una regla más de la validación del contenido.

- **Qué cambia:** `seLeeComoUnidad` (`src/dominio/recu/numero-escrito.ts:127`) dice si una unidad se lee detrás de un número: lo que `leerNumero` deja detrás de «1 <unidad>» es la unidad entera, sin espacios, y no está vacío. En `formato-contenido.ts`, `unidades` vale si es una lista no vacía de textos no vacíos y cada uno `seLeeComoUnidad` (`esListaDeUnidades`). Como es la validación de siempre (`REGLAS_DE_LA_NUMERICA`), un contenido aprobado con esa unidad también se rechaza, y el borrador aparta el ítem con `falta: 'unidades'`. El comentario de `incorporarEntrega` cita MATE-2.14 (`redaccion.ts` entra en el `toca`).
- **Lo que rechaza además de lo que nombra la regla de MATE-2:** una unidad que empieza como un exponente («×10³ m», «· 10^-3 m»), que se leería como parte del número, y una hecha solo de espacios, que deja la respuesta sin unidad. La regla de la feature solo nombra la que empieza por un dígito, una coma o un punto: va al ticket specs `specs-unidad-exponente`. Siguen valiendo «%», «m/s²», «m / s» (los espacios de dentro no cuentan), «eV» y «x».
- **Tests:** `numero-escrito.test.ts` prueba `seLeeComoUnidad` unidad a unidad, con las unidades del escenario, «%» y «m/s²»; `formato-contenido-respuesta.test.ts`, que `unidades` la usa con cada unidad de la lista (la lista «m/s» y «1/s»), y que «%» y «m/s²» siguen valiendo; `redaccion-numerico.test.ts`, que las cuatro listas llegan a `apartadas`, como los casos de MATE-2.12. Las reglas que la feature no cubre se titulan así, sin `@ID`.
- **Cierre:** MATE-2.14 pasa, `escenarios_en_rojo.MATE` queda vacía y `make cerrar-area A=MATE` da verde con 250 escenarios.

### Interfaces descartadas y por qué

- **Elegida:** `seLeeComoUnidad(unidad): boolean` en `numero-escrito.ts`, junto a `leerNumero`, que es el único módulo que sabe cómo se lee un número.
- **Descartada:** la misma función, privada, en `formato-contenido.ts`. Motivo, según `revisor-codigo`: la aplicación volvía a contar en sus comentarios qué formas de un número se leen (D32) y usaba `sinEspacios` por su cuenta. Fue la primera versión y se movió en el mismo PR.

### Mutación

- **Puntuación** (`npx stryker run --force`, 28-11-2026): 97,97 % en total (2348 eliminados, 15 por tiempo, 44 supervivientes, 5 sin cobertura). `numero-escrito.ts`, 100 %; `formato-contenido.ts`, 98,81 %; `redaccion.ts`, 97,39 %.
- Ningún superviviente nuevo. Los de estos ficheros son los ya aceptados, con la línea movida: `formato-contenido.ts:273:24`, `:273:56`, `:274:25` y `:392:50`; `redaccion.ts:241:19`, `:242:18` y `:248:29`.

### Deuda

- No paga ninguna. Anota D40: la regla «el resto es la unidad si es igual a la unidad sin espacios» está en `seLeeComoUnidad` y también en `falloDeLaUnidad` (`correccion.ts`, fuera del `toca`). Pone al día las líneas de D10, D31 y D35 (`docs/deuda-diseno.md`).
- Del revisor de código, arreglado en el mismo PR (15-11): la regla pasa al dominio (arriba), y el comentario de `incorporarEntrega` cita el escenario.
- Del revisor de código, arreglado en el mismo PR (28-11): los tests de reglas que la feature no cubre (exponentes, solo espacios, «m / s», «eV», «x», y `unidades` antes que `tolerancia`) dejan de citar `@RECU-5` y `@RECU-5.6` y dicen «regla que la feature no cubre», como pide D29; `formato-contenido-respuesta.test.ts` deja una sola lista del escenario, porque las cuatro ya están en `numero-escrito.test.ts` y `redaccion-numerico.test.ts`; la interfaz de `validarContenido` dice qué se pide a la unidad y no cómo se llama la función, y el comentario de dentro de `seLeeComoUnidad` se queda con lo que el código no dice.
- No se aplica su propuesta de dejar una sola fila en `redaccion-numerico.test.ts`: ese fichero prueba con todos los casos de la feature que llegan a `apartadas`, como decidió `mate-num-borrador`.

## Páginas sin texto y redactar desde una página web (ticket `specs-mate-primer-release`, 29-11-2026)

Cambio de specs de MATE ya cerrada, para que el área se reabra una vez antes de PANT. Lo implementará un ticket impl nuevo (apartado «Para el impl», abajo). Las tres decisiones de «Páginas sin texto» y la de la página web las toma el carril como decisión del autor, porque el dueño solo fijó la forma mínima (15-11-2026: aviso o rechazo, sin OCR) y no estaba delante; el dueño las confirma o las cambia al fusionar.

### Páginas sin texto (MATE-1.6 a 1.9)

- **Qué es «sin texto».** Una página que, sin espacios ni saltos de línea, queda vacía. *Descartado, un mínimo de caracteres (un número de página, una cabecera):* sería un parámetro nuevo en `config/parametros/` sin dato que lo fije, y una página escaneada con solo un número ya deja casi todo sin citar de todos modos. Si los registros de uso muestran PDF escaneados que se cuelan por un número de página, se abre un ticket specs con el dato.
- **Aviso o rechazo.** Con todas las páginas vacías, rechazo: el documento no aportaría ninguna cita comprobable y, añadido, fallaría después en silencio (MATE-1.6). Con algunas, aviso con la lista y se añade igual, porque lo demás sí se puede citar (MATE-1.7). Una página web es una sola página, así que sin texto se rechaza (MATE-1.9). El caso que ya preocupaba, un PPTX de imágenes, entra por MATE-1.6: LibreOffice lo convierte a un PDF sin capa de texto.
- **Qué recibe la IA.** De un PDF, el PDF entero, con sus imágenes. Se permite que redacte de una página sin texto leyendo su imagen: su cita no estará en el texto guardado y saldrá con «Cita no encontrada» (MATE-3.2, ya cubierto), que es el aviso que la persona ve al revisar. *Descartado, pasarle solo el texto:* perdería los diagramas y las fórmulas de los PDF con texto, que sí sirven para redactar.

### Redactar desde una página web (MATE-2.15 a 2.17)

- **Qué recibe la IA: el texto ya sacado al añadirla.** *Descartada, la copia HTML:* la IA citaría un fragmento del HTML con etiquetas o entidades (`&amp;`) y la comprobación de MATE-3 lo compararía con el texto sin ellas, así que citas buenas saldrían «Cita no encontrada». Con el texto, lo que la IA cita es lo mismo con lo que se comprueba. *Descartado, también el texto para los PDF:* ver arriba.
- **Qué cambia en el puerto.** `PeticionDeRedaccion` lleva `pdf` o `texto` (uno de los dos), el `documento` y lo demás como hasta ahora. `pdfDelDocumento` pasa a dar el PDF o el texto, y la entrada del índice no cambia: el texto ya está en `<nombre>.texto.json`. El adaptador `claude-code-en-pc.ts` de PANT, que pasa el PDF a `claude -p` con `Read`, pasa el texto como un fichero de texto temporal con la misma herramienta. Por eso este cambio entra antes de PANT.
- **Piezas de una página web.** Citan `lugar` `'página web'`, como hasta ahora.

### Hallazgos de evidencia (`revisor-evidencia`, al cerrar MATE)

- **Medio, «caso nuevo».** La Regla MATE-4 lo escribe: un reservado es un caso nuevo si la persona no lo ha practicado, aunque lo haya visto en la revisión (MATE-4.12). El §4 del informe dice «casos nuevos no vistos» (y I9 lo cita); esta lectura es decisión del autor, del dueño el 02-11-2026. No cambia el comportamiento. Iba al §0 («Transferencia») y a la cita de I9 en el §17.6 del plan; desde el 28-11-2026 un ticket de producto no escribe `docs/plan.md`, así que queda aquí y en la fila 39 de `docs/cobertura-investigacion.md`. I9, en `config/peticion-ia.md`, ya pide medir «un caso que no ha practicado» y no cambia.
- **Leve, etiquetas.** `@evidencia-3` sale de la Regla MATE-3 y se queda en MATE-3.5, la única que se apoya en el §3; `@evidencia-2.2` y `@evidencia-3` salen de la Regla MATE-7 y se quedan en MATE-7.1, la que se apoya en ellas. MATE-7.2 y 7.3 son decisión del autor.
- **Leve, O1.** El §2.3 del informe dice que más ayuda instruccional beneficia a quien sabe poco (Tetzlaff et al., 2025, d = 0,505): esa es la base de O1 para novatos, y el plan ya la da por «Respaldada para novatos». Las filas 24 y O1 de la cobertura la citan. La extrapolación sigue siendo la regla de AYUD-4 (en todas las fases, y «solo la primera vez»), por el (†) de Kirschner. No hace falta un ticket `ARNES`: el plan cita el §4, Fase 1, y la cobertura añade el §2.3 sin contradecirlo.

### Para el impl

- `anadirMaterial`: rechazo `documento_sin_texto` (todas las páginas vacías, de un PDF o de una página web) y la lista de páginas sin texto en el resultado cuando solo faltan algunas. Cómo llega el aviso a la pantalla lo decide PANT.
- `PeticionDeRedaccion` con `pdf` o `texto`; `lecturaDelDocumento` (`material-guardado.ts`, antes `pdfDelDocumento`) y `redactarConLaIa` (`material.ts`); el adaptador del `RedactorIa` en PANT.
- Pasos de aceptación nuevos para MATE-1.6 a 1.9 y 2.15 a 2.17: en rojo en `config/en-rojo/`.

### Implementación (ticket `mate-primer-release`, 29-11-2026)

- **Hecho:** MATE-1.6 a 1.9 y 2.15 a 2.17 pasan y sus siete ficheros de `config/en-rojo/` se borran. `make cerrar-area A=MATE` da verde.
- **Páginas sin texto.** `paginasSinTexto` (`texto-pdf.ts`) da los números de las páginas que, con `trim`, quedan vacías. `anadirMaterial` devuelve `{ paginasSinTexto }` y rechaza con `documento_sin_texto`, antes de guardar nada, si ninguna página tiene texto. El motivo de un PDF o un PPTX dice que la aplicación no lee texto de imágenes; el de una página web, que no tiene texto.
- **Redactar desde una página web.** `PeticionDeRedaccion` lleva `pdf` o `texto` (`LecturaDelDocumento`, en `puertos.ts`). `lecturaDelDocumento` sustituye a `pdfDelDocumento`: da el PDF, o, de una página HTML, su `.texto.json` unido con `\n`. `redactarBorrador` y `pedirMasReservados` ya no rechazan con `documento_sin_pdf`. El adaptador de Claude Code de PANT se escribe contra este puerto.
- **Decisión del carril, a confirmar por el dueño: `<title>` no es texto de la página.** El doble de MATE-1.9 («solo imágenes») lleva `<title>Tema 3</title>`, y `textoDelHtml` lo daba como línea de texto, así que la página no quedaba vacía. `textoDelHtml` quita ahora el elemento `title` con lo que lleva dentro, como `script` y `style`. *Descartado, cambiar el doble de `tests/aceptacion`:* un carril impl no lo toca, y el título de la pestaña no es lo que la persona lee en la página. Efecto: un fragmento citado que solo esté en el título saldrá «Cita no encontrada». Si el dueño prefiere lo contrario, se abre un ticket aceptación que quite el título del doble y se revierte el cambio de `texto-html.ts`.

### Mutación

- **Puntuación** (`npx stryker run --force`, 29-11-2026): 96,55 % en total (2589 eliminados, 14 por tiempo, 88 supervivientes y 5 sin cobertura), por encima del umbral de 95. `material-guardado.ts`, 99,15 %; `material.ts`, 98,77 %; `texto-html.ts`, 97,78 %. El total baja desde el 97,97 % del 28-11-2026 por los 41 supervivientes de los ficheros `casos-de-*.ts` (0 % en cada uno), que este ticket no toca.
- **Supervivientes nuevos de este ticket:** cinco, en el texto del motivo de `material-guardado.ts` (`ficheroPerdido`): los tests solo miraban la `causa`. Murieron con dos aserciones sobre el motivo del PDF y del texto que faltan.
- **Los que quedan en estos ficheros son los ya aceptados en «Mutación», con la línea movida:** `material-guardado.ts:137:26` (el `$` de `TEXTO_DE_UNA_URL`), `material.ts:224:25` (`pdfConvertido: undefined` da lo mismo que no escribirlo) y `:297:42` (el `?? ''` tras un `split`), y `texto-html.ts:34:29`, `:35:25` y `:140:11`.

### Deuda

- Paga D25 en parte (`lecturaDelDocumento` ya no rechaza una página web), agrava D22 y D23, y anota D-MATE-1 a D-MATE-3 (`docs/deuda-diseno.md`). Los de D-MATE-1 y D-MATE-2 salen de `revisor-codigo`.
- Del revisor de código, arreglado en el mismo PR: los comentarios de `material.ts` que contaban la historia (`documento_sin_pdf`) o un `pdf` que ya es `pdf` o `texto`; los nombres `aceptarSiHayTexto` y `quitarLoQueNoSeLee`; `lecturaDelDocumento` decide una sola vez entre PDF y texto; y dos aserciones de test que repetían un `toStrictEqual`.

## La descarga de lo aprobado (MATE-9, ticket `mate-descarga`, 06-12-2026)

- **Caso de uso** (`descarga-de-contenido.ts`): `descargarParaLeer` y `descargarParaAnki` dan lo aprobado de un dominio, sin borrador ni reservados, y rechazan con `diagnostico_pendiente` («Se puede descargar después del diagnóstico») mientras el diagnóstico no esté hecho. Del documento salen la fuente (`documento` y `lugar`, sin el fragmento), las preguntas numeradas desde 1 y, al final, el solucionario con todas las respuestas aceptadas y las rúbricas.
- **Interfaz** (`pantallas/mate-descarga.ts`, `pantallas/material/`): junto a cada dominio de Material, «Descargar para leer» y «Descargar para Anki», o el texto «Se puede descargar después del diagnóstico»; si el contenido del dominio no se pudo leer, nada. `GET /material/descargar?dominio=` es una página de lectura sin pestañas, con su CSS de impresión y el botón «Guardar como PDF», que el cliente conecta con `window.print()`; en la impresión no salen los botones, los colores son claros aunque el tema sea oscuro y el solucionario empieza hoja nueva. El diagrama va como `<img>` en `/material/descargar/diagrama`. El fichero de Anki es un recurso adjunto, `<dominio>-anki.txt` (`Recurso.adjunto`, `enviarRecurso`).

### Interfaces descartadas y por qué

**La descarga para leer:**

- **Elegida:** una página del servidor que se imprime con `window.print()`. El navegador del móvil guarda el PDF desde su diálogo y no hace falta ninguna dependencia.
- **Descartada:** (a) un `.html` descargable como adjunto: obliga a abrirlo en el PC para sacar el PDF y a incrustar cada SVG en base64; (b) generar el PDF en el servidor: pide una dependencia nueva (un navegador sin cabeza o una biblioteca de PDF) y otra cosa que instalar en el PC.

**El fichero de Anki:**

- **Elegida:** texto con tabuladores y las cabeceras `#separator:tab`, `#html:true` y `#tags column:3`. Los campos son HTML, así que se escapan; un tabulador pasa a `&#9;`, un salto de línea a `<br>` y un `#` inicial a `&#35;`, para que ni una cabecera ni un campo partan la línea.
- **Descartada:** un paquete `.apkg`, que pide una dependencia (SQLite y un ZIP) para dar lo mismo que importa el texto.

## Los pasos del nombre y el icono de los objetivos (MATE-10, ticket `mate-pasos-iconos`, 07-12-2026)

Los 20 escenarios MATE-10.1 a 10.20 tienen pasos y fallan en rojo, por una comprobación o por «Sin implementar». Los pasos están en `tests/aceptacion/pasos/material-nombres-iconos.ts` (IA, aprobado, abrir pantallas y lo que se pide), `material-nombres-iconos-borrador.ts` («Dado» y propuestas de la IA) y `material-nombres-iconos-revision.ts` (revisión, rejilla, «Ver todos», «Progreso» y Material); el estado y los ayudantes, en `tests/aceptacion/soporte/escenario-nombres-iconos.ts` y `nombres-iconos.ts`. Los formatos son provisionales: `mate-iconos-datos` y `mate-iconos-revision` los fijan, y si cambian, cambian en el soporte y no en los pasos.

- **Antecedentes:** la longitud máxima y el catálogo son los parámetros `longitud_maxima_nombre_objetivo` y `catalogo_iconos_objetivo`; el catálogo de la tabla da a cada icono el tema «Tema de <id>».
- **Contenido:** el objetivo lleva `nombre`, `icono` e `iconos_sugeridos`; el borrador lleva `propuestas_de_nombre`, una lista de `{objetivo, nombre, icono, iconos_sugeridos?}` para los objetivos ya aprobados. Los objetivos que no son los del «Dado» llevan un nombre, para que la aplicación no los pida.
- **La IA:** la petición de O3 lleva `nombresDe` (`{objetivo, instruccion}` de cada uno) y `catalogoDeIconos`, y ni `documento`, ni `pdf`, ni `texto`; la respuesta es `{objetivos: [{id, nombre, icono, iconos_sugeridos}]}`. La petición de redactar (O2) también lleva `catalogoDeIconos`.
- **Lo que aparta la aplicación:** cada pieza apartada lleva un `motivo` («le falta el nombre», «su nombre pasa de 30 caracteres», «su icono no está en el catálogo»…); un rechazo al corregir con un nombre que no vale lleva `campo: 'nombre'` y, si pasa del máximo, un `motivo` con el máximo.
- **Casos de uso:** `CasosDeNombresEIconos`, en `src/aplicacion/comun/aplicacion.ts`, con siete métodos que lanzan «Sin implementar». `PropuestaDeNombre` lleva el `objetivo` (el id, que no se enseña), la `instruccion` con la que la persona reconoce el objetivo sin nombre, la `marca` «Propuesto por la IA», el nombre, el icono y la rejilla de 12.
- **Un paso por ahora lleva el catálogo:** «tiene ese objetivo con el icono … y los iconos sugeridos …, en ese orden» comprueba también que la petición a la IA llevó el catálogo, porque MATE-10.15 pasaba sola (la aplicación ya guarda lo que entrega la IA) y la etapa 3 pide que cada escenario en rojo falle.
- **Pasos con más de 3 parámetros:** `soporte/aridad.ts` da a un paso con resto de parámetros la aridad de su frase, que Cucumber compara y la regla `max-params` no deja declarar.

## El nombre y el icono de los objetivos en los datos (MATE-10, ticket `mate-iconos-datos`, 08-12-2026)

La parte de datos de MATE-10, sin pantallas: la revisión «Nombres e iconos», «Ver todos» y el aviso de Material son de `mate-iconos-revision`, y la llamada al caso de uso al abrirse una pantalla del dominio la pone `pant-iconos-nombres`.

- **Formato y reglas:** `ObjetivoContenido` lleva `nombre?`, `icono?` e `iconos_sugeridos?` (sin ellos se enseña la instrucción y `tema-general`). Las reglas son puras y están en `src/dominio/mate/nombre-e-icono.ts` (`nombreLimpio`, `fallaNombreEIcono`, `iconosSugeridos`), con el máximo de `longitud_maxima_nombre_objetivo` y el catálogo de `catalogo_iconos_objetivo`. Los 11 sugeridos son la constante `ICONOS_SUGERIDOS_POR_OBJETIVO` de `src/dominio/comun/unidades.ts`, por decisión del dueño (duda 1 del ticket): no es un parámetro.
- **Redactar (O2):** un objetivo de la IA tiene que traer nombre e icono que valgan; si no, se aparta con `falta` y, si estaba pero no valía, con el `motivo` (`redaccion-formato.ts`). Los que entran llevan el nombre sin espacios en los extremos y sus sugeridos ya completados. La petición lleva `catalogoDeIconos`.
- **Pedir los nombres (O3):** `crearCasosDeNombresEIconos` (`src/aplicacion/mate/nombres-e-iconos.ts`) pide solo a los objetivos aprobados sin nombre y sin propuesta, con `PeticionDeNombres` (la instrucción de cada uno y el catálogo, sin material). La respuesta se valida con `propuestasDeLaIa`; las propuestas que valen van a `propuestas_de_nombre` del borrador y las que no, a `apartadas` con su motivo. Sin IA configurada no se pide nada. Los objetivos ya pedidos se recuerdan en memoria, por dominio, para no repetir la petición.
- **Revisar, corregir, aprobar:** `abrirRevisionDeNombres` da una fila por objetivo (también sin nombre ni propuesta: nombre vacío, `tema-general` y rejilla vacía, para que 10.14 vea el catálogo entero); `corregirNombreEIcono` y la acción `corregir` de `revision.ts` comprueban el nombre y el icono con las mismas reglas (`revision-rechazos.ts`); aprobar guarda nombre e icono en el objetivo y quita `iconos_sugeridos`.
- **Un solo nombre por objetivo:** `nombresDeLosObjetivos` es la respuesta única a «con qué nombre y con qué icono se enseña»: el nombre aprobado, o la instrucción recortada al máximo, y el icono aprobado o `tema-general`.
- **Escenarios:** pasan MATE-10.1, 10.2, 10.3, 10.5, 10.6, 10.15, 10.16 y 10.20. Se quedan en rojo 10.4, 10.7 a 10.14, 10.17, 10.18 y 10.19: abren una pantalla (`abrirPantalla`) o piden los apartados de Material (`apartadosDeMaterial`), que son de `mate-iconos-revision` y de `pant-iconos-nombres`; sus casos de uso ya están hechos.

## Un dominio sin nada aprobado (MATE-2.1, ticket `mate-dominio-nuevo`, 08-12-2026)

El dueño no podía redactar el primer borrador de un dominio con material y sin `contenido/<dominio>.json`: `leerMesa` rechazaba con «No existe el dominio». Los escenarios no lo vieron porque todos parten de un dominio con aprobado; el escenario que falta lo añade `specs-dominio-nuevo`, y sus pasos `mate-pasos-dominio-nuevo`.

- **Elegida:** `leerAprobadoConBytes` (`src/aplicacion/mate/mesa-guardada.ts`) da, sin fichero, un `ContenidoValidado` vacío con los bytes de `codificarJson`, como `leerBorrador` con el borrador que falta. Los cinco llamadores de `leerMesa` no cambian y «Deshacer» sigue comparando bytes. Un aprobado que existe y no cumple el formato rechaza como siempre (D16).
- **Descartada:** crear un `contenido/<dominio>.json` vacío al añadir el primer material. Deja en disco un aprobado que nadie aprobó, y el índice y Hoy tendrían que distinguir «vacío porque es nuevo» de «vacío porque se deshizo».
- **El índice:** `escribirPar` apunta el dominio en `dominios.json` solo si el aprobado que escribe tiene al menos un objetivo (un ítem y una tarea cuelgan de un objetivo; sin ellos no hay ruta ni diagnóstico). Descartar piezas de un dominio nuevo escribe el par, vacío, y no lo apunta. Un dominio ya apuntado no se quita del índice si «Deshacer» le deja el aprobado sin objetivos.
- **Estudiar y Hoy:** `enDominio` (`src/aplicacion/comun/estado.ts`) rechaza un dominio sin aprobado, o con el aprobado sin objetivos, con la causa `sin_nada_aprobado` y el motivo «El dominio «X» aún no tiene nada aprobado: revisa su borrador en Material.». `modeloDeHoy` salta los dominios del índice que rechazan con esa causa. Un dominio que no existe en absoluto da el mismo motivo: `enDominio` no puede distinguirlo de uno con solo material.
- **Cambia un contrato:** un contenido aprobado con `objetivos: []` ya no se abre para estudiar ni sale en Hoy; antes salía sin nada que practicar.

## Las pantallas del nombre y el icono (MATE-10, ticket `mate-iconos-revision`, 08-12-2026)

- **Rutas:** la revisión «Nombres e iconos» está en `/material/nombres` (`mate-nombres.ts`; `POST` corrige un objetivo y `POST /material/nombres/aprobar` aprueba todas las propuestas) y «Ver todos» en `/material/iconos` (`mate-iconos.ts`; el `POST` guarda el icono escogido). Los dos cuerpos los pintan `material/cuerpo-de-nombres.ts` y `material/cuerpo-de-ver-todos.ts`, con la rejilla compartida de `material/rejilla-de-iconos.ts`, que también usa «Corregir una pieza» (`cuerpo-de-corregir.ts`: nombre e icono de cada objetivo pendiente).
- **El aviso de Material:** `apartadoDeLosNombres(mesa, hayIa)` (`propuestas-de-nombre.ts`) es la única condición de la fila «Nombres e iconos de los objetivos». Con propuestas, sale con la marca «Por revisar». Sin propuestas, sale sin marca solo si no hay IA configurada y algún objetivo aprobado no tiene nombre o icono (decisión del dueño, 08-12-2026: sin IA no llegan propuestas y la persona los escribe a mano). Con IA y sin propuestas no sale: la aplicación pide a la IA los nombres que faltan al abrir. El escenario de la fila sin IA falta en `features/material.feature` (`D-MATE-16`).
- **Pedir al abrir (MATE-10.7):** Material, Progreso y Practicar llaman a `pedirNombresEIconos` al abrirse (`render/pedir-nombres.ts`); Hoy no lista los objetivos y no la llama.
- **Revisado en pantalla:** a 412 px, en claro y oscuro, sobre el render con un modelo de ejemplo (sin móvil emparejado).

## Redactar un PDF largo por trozos de páginas (MATE-2.19 a 2.36, ticket `mate-paginas-redactar`, 08-12-2026)

- **El trozo.** `trozoARedactar` (`trozos-de-paginas.ts`) comprueba «desde» y «hasta» contra las páginas del documento y contra `maximo_paginas_por_borrador` (20), por este orden: fuera del documento, al revés, demasiado largo. Sin páginas elegidas vale el documento entero si cabe en el máximo; si no, rechaza con `campo` `desde`. Una página web no lleva trozo. `redactarBorrador` acepta `desde` y `hasta` y rechaza el trozo antes de llamar a la IA.
- **El corte.** `cortarPdf` (`paginas-pdf.ts`) saca las páginas con `pdfseparate` y `pdfunite` de Poppler, sin puerto, como `pdftotext`. El trozo que es el documento entero devuelve el PDF tal cual. Rechaza con `falta_poppler` o `pdf_ilegible`. `lecturaParaRedactar` (`paginas-a-redactar.ts`) junta el trozo, el PDF cortado y el texto de esas páginas con «--- Página N ---» (N es la página del documento entero); `LecturaParaRedactar` lleva `pdf`, `texto` y `paginas`.
- **El adaptador** (`claude-code-en-pc.ts`) solo escribe lo que recibe: `documento.pdf` y `documento.txt`, y añade `fichero`, `texto` y `paginas` al bloque JSON de la entrada.
- **Lo redactado** va en la entrada del documento de `material/<dominio>/indice.json` (`redactado`, trozos juntos y en orden). `apuntarRedactado` lo apunta cuando el borrador llega, aunque luego se descarten sus piezas; un fallo de la IA no apunta nada; `pedirMasReservados` acepta el mismo trozo y no apunta lo redactado (decisión 10). Volver a añadir el documento sustituye su entrada y lo vacía.
- **El trozo propuesto** (`trozoPropuesto`): empieza en la primera página sin redactar, llega hasta el máximo y se corta donde empieza lo ya redactado (con 1–20 y 31–50, propone 21–30); con todo redactado vuelve a proponer 1 a 20 (decisiones del dueño del 08-12-2026).
- **Material.** `documentosDeMaterial` da, de cada documento, su nombre y, solo en un PDF de más de 20 páginas, `paginas`, `redactado` («1–20, 41–50») y `propuesto`. `material/lista-de-documentos.ts` pinta un formulario «Redactar un borrador» por documento, sin desplegable y sin JavaScript, con los campos «Desde» y «Hasta» solo en esos PDF. El rechazo del trozo sale como el `fallo` del borrador con su motivo. El HTML lo cubren tests de `src/interfaz/` (MATE-2.30 a 2.33; decisión del dueño 3).
- **Aceptación:** salen de `config/en-rojo/` MATE-2.19 a 2.23, 2.27, 2.30 y 2.32 a 2.36. Siguen en rojo MATE-2.25, 2.26, 2.28, 2.29 y 2.31 por los pasos y la spec, no por el código: los pasos piden trozos de 40 páginas y no atrapan el rechazo de la IA, y una fila de 2.26 contradice la respuesta del dueño. Los tickets `mate-pasos-trozos` y `specs-trozo-propuesto` los ponen en verde.
