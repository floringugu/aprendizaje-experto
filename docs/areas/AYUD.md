# AYUD: Ayuda con ejemplos y autoexplicación

Archivo del área: qué se decidió al implementarla y cómo fue (docs/plan.md §16, etapa 4). Junta el «## Diseño» de cada parte (`ayud`, `ayud-ajuste`, `ayud-primera-sesion`, `ayud-pantallas` y `ayud-autoexplicacion`) y lo que añadió `ayud-cierre`.

El relevo de una conversación del área no va en este fichero: va en `reports/relevo.md` de su checkout, fuera de git (docs/plan.md §5, «Relevo»).

## Mecanismo

### Los ejemplos son elementos de la sesión (`ayud`)

- `iniciarSesion` de un objetivo pone un ejemplo resuelto delante de cada problema (`alternarEjemplosYProblemas`, `src/dominio/recu/alternancia.ts`, una función pura que no sabe qué es un ejemplo ni un ítem). Los ejemplos se reparten por turnos, en el orden del contenido, y vuelven a empezar si hay más problemas que ejemplos. Los hechos no llevan ejemplo, porque el ejemplo enseña a resolver un problema. Sin pasos a la vista, ningún ejemplo (AYUD-1.3).
- `src/aplicacion/recu/ejemplos.ts` es el único sitio que dice qué ve la persona de un ejemplo: los pasos que no se han retirado, el diagrama solo si no se ha retirado ninguno (AYUD-7.3), la fuente si el contenido la lleva y ninguna instrucción de autoexplicación (AYUD-3.1). `practica.ts` y `estudiarEjemplo` lo usan, así que lo que muestra la sesión y lo que devuelve estudiarlo no se pueden separar.
- `estudiarEjemplo({ dominio, objetivo, ejemplo })` devuelve el ejemplo y, si la sesión en curso lo tiene por presentar, saca de la cola el primero que quede. Rechaza un objetivo que no existe o aún cerrado, un ejemplo que no es suyo y uno sin pasos a la vista.
- En la cola (`Pendiente`, `src/dominio/recu/reintentos.ts`) un ejemplo no cuenta como ítem para separar un reintento (D37 pagada).

### El ajuste semanal de la ayuda (`ayud-ajuste`)

- `ajustarPasosRetirados` (`src/dominio/ayud/ajuste.ts`) es una función pura que devuelve el número nuevo de pasos retirados de un objetivo. El bucle semanal (BUCL) la llama una vez por objetivo en el paso 3, con todas las respuestas de la semana a ítems de ese objetivo, cada una con su origen (`problema`, `exploracion` o `prepregunta`); la función se queda con las de origen `problema` (AYUD-5.6, 8.12). Un acierto igual o mayor que `umbral_retirada_ayuda` retira `pasos_retirados_por_ajuste` pasos, empezando por el último; por debajo, devuelve el mismo número de pasos; sin problemas, no cambia. Nunca sale de 0 a `pasosTotales`.
- Los dos parámetros entran como argumentos: el dominio no lee `config/parametros/`.
- Cada cambio se apunta en `cambios_ayuda.csv` (AYUD-2.1, 5.6, 8.12). `empezarBucle` lee el instante de inicio una vez y lo pasa a `guardarAjustes`; `PasosRetirados` (`src/aplicacion/ayud/estado-ayuda.ts`) lleva el registro de lo que cambió y `PasosRetirados.restaurar` lo recompone al cargar `progreso.json`. Un cambio de los que carga el bucle desde `progreso.json` no cuenta como cambio de ayuda (`2fe49c0`).

### La primera sesión de un objetivo (`ayud-primera-sesion`)

- `ordenarPrimeraSesion` (`src/dominio/ayud/primera-sesion.ts`) recibe la fase, si es la primera sesión del objetivo, `numeroPrepreguntas`, los ítems en su orden y dos predicados (`esProblema`, `esHechoConOpciones`). No sabe qué es un ítem de contenido ni un elemento de sesión. Devuelve `{ exploracion?, prepreguntas, instruccion, autoexplicacion, resto }`: el problema de exploración (el primer problema, en las fases intermedia y avanzada, y solo si el objetivo tiene al menos dos), las prepreguntas (los primeros hechos con opciones, solo en la intermedia), la instrucción, la autoexplicación (intermedia y avanzada) y los ítems que quedan para alternar con los ejemplos.
- `src/aplicacion/recu/primera-sesion.ts` pone los datos, llama a la regla y monta los elementos: exploración y prepreguntas como ítems con `previo`, la instrucción con su diagrama y su fuente, y el resto alternado con los ejemplos.
- Un ítem que sale como exploración o prepregunta no vuelve a salir en esa sesión. La cola guarda la instrucción como entrada propia, que no cuenta como ítem para separar un reintento, y responder una exploración o una prepregunta la saca de la cola, acierte o falle (AYUD-8.9).

### Las fichas de la instrucción y del ejemplo (`ayud-pantallas`)

- El modelo de la Sesión de práctica gana los pasos `instruccion` y `ejemplo`. `src/interfaz/render/fichas.ts` es el módulo profundo: `partirEnFrases` (con `Intl.Segmenter`, sin IA) y `fichas`, que recibe el contenido de cada ficha y devuelve la pila con sus segmentos de progreso y el formulario final. `practica/instruccion.ts` y `practica/ejemplo.ts` solo dicen qué lleva cada ficha.
- **Sin JavaScript** se ven todas las fichas seguidas y, debajo, el botón del formulario que sigue. **Con él**, `src/interfaz/cliente/fichas.ts` (funciones puras) deja una ficha a la vista, enseña «Anterior» y «Siguiente», pasa con un deslizamiento de más de 50 px y cambia el «Siguiente» de la última ficha por el botón del formulario. Con `prefers-reduced-motion`, la ficha no se anima.
- El diagrama es un `<img>` que da `GET /practica/diagrama?dominio=&pieza=instruccion|ejemplo`; «Ver en tu documento» enseña la `fuente.fragmento` entre comillas y, debajo, «documento · lugar».
- Acabar el ejemplo es un `POST /practica/ejemplo-estudiado` que llama a `estudiarEjemplo`. Acabar la instrucción es, de forma provisional, un enlace con `&instruccion=vista` (D-AYUD-2; ver «Capturas y pantallas»).

### La autoexplicación (`ayud-autoexplicacion`)

- La autoexplicación es un paso propio de la sesión, justo detrás de la instrucción, solo en la primera sesión y en las fases intermedia y avanzada (AYUD-6.1, 6.2, 6.6, 6.7, 8.7). La cola gana la entrada `{ autoexplicacion: objetivo }` y `consultarSesion` la devuelve mientras no se acepte una (AYUD-6.8).
- `escribirAutoexplicacion` rechaza con `campo` `texto` el texto vacío o de solo espacios y, si no, apunta fecha, objetivo y texto tal cual en el estado `autoexplicaciones` y saca de la cola la petición del objetivo. No toca `respuestas`, `avance` ni `ayuda`: no cuenta para el dominio, la ayuda ni la fase, y no da feedback (AYUD-6.4). `autoexplicaciones.csv` sale de ese estado (`src/aplicacion/inst/csv.ts`).
- La pantalla (`practica/autoexplicacion.ts`) enseña la instrucción entera en una ficha de solo lectura y debajo un `<textarea>` («Explica con tus palabras por qué es así», «No se corrige: es para que lo pienses») con el botón «Seguir». Es un `POST /practica/autoexplicacion`; si se rechaza, redirige con `aviso=en-blanco` y la página repite el paso con un `role="alert"`.

## Interfaces descartadas y por qué

- **Elegida:** los ejemplos son elementos de la sesión, en su sitio, y entran en la misma cola que los ítems (`ayud`). **Descartada:** el ejemplo pegado al problema (`ItemPresentado.ejemploPrevio`). Motivo: el ítem presentado llevaría los pasos del ejemplo, y AYUD-1.1 (mientras responde no ve el ejemplo) pasaría a depender de que cada pantalla se acuerde de ocultarlo; además un ejemplo repetido ante cada problema se copiaría en cada ítem.
- **Elegida:** una función pura que devuelve los pasos retirados nuevos (`ayud-ajuste`). **Descartada:** un acumulador con estado (`AjusteSemanal.registrar` y `cerrarSemana`). Motivo: duplica lo que ya guardan las respuestas (dos fuentes de verdad del acierto de la semana), invita a que la ayuda cambie fuera del bucle semanal (AYUD-2.6) y hay que reiniciarlo y persistirlo.
- **Elegida:** el orden de la primera sesión es una función pura del dominio y la sesión solo la aplica (`ayud-primera-sesion`). **Descartada:** una sesión distinta para cada fase (`sesionNovato`, `sesionIntermedia`, `sesionAvanzada`). Motivo: comparten la instrucción, la alternancia y el cálculo de la primera sesión, y un cambio de una regla habría que repetirlo en dos sitios.
- **Elegida:** las fichas son un apilado de `<article>` que la página trae entero y el cliente enseña de una en una (`ayud-pantallas`). **Descartada:** la lectura continua (un solo bloque de texto y un solo botón «Seguir»). Motivo: es el texto plano que el dueño juzgó «no se entiende nada» (06-12-2026), sin el diagrama junto a lo que explica ni la cita a un toque.
- **Elegida:** la autoexplicación es un paso propio con su pantalla y su formulario (`ayud-autoexplicacion`). **Descartada:** el campo dentro de la última ficha de la instrucción. Motivo: deja pasar de largo con «Seguir con la práctica», así que la sesión no puede esperar a una autoexplicación aceptada (AYUD-6.8), y no deja un elemento `autoexplicacion` que AYUD-8.7 pueda ver.
- **Elegida (`ayud-cierre`):** `cambios_ayuda.csv` sale de un registro que lleva `PasosRetirados`, sin tocar `AjusteAyuda`. **Descartada:** guardar `aciertoSemana` dentro de `AjusteAyuda`. Motivo: cambiaba el formato guardado del bucle (`progreso.json`). Queda anotado el coste: el ajuste se guarda dos veces (D-AYUD-18).

## Deuda pagada

- **Pagadas:** D37 (`ayud`, 06-12-2026), D-AYUD-1 con `ayud-exploracion-un-problema` (un objetivo con un solo problema no se explora) y D-AYUD-6 con `ayud-cierre` (`PasosRetirados.restaurar`, que `cargarAyuda` usa).
- **Se dejan, con su porqué, en `docs/deuda-diseno.md`:** D-AYUD-1 a D-AYUD-5, D-AYUD-7 y D-AYUD-8 (anotadas al implementar: la mayoría piden tocar la spec o ficheros de otras áreas), y D13, que D-AYUD-8 explica.
- **Anotadas al cerrar** (`revisor-codigo`, `revisor-evidencia` y las capturas): D-AYUD-9 a D-AYUD-19. D-AYUD-9 la remite a `tare-examen-correccion` (entrecomillar `autoexplicaciones.csv`); D-AYUD-2 y D-AYUD-19 las paga el ticket `ayud-instruccion-estudiada` (PR #228); D-AYUD-17 es la de D-BUCL-15 y D-AYUD-12 se solapa con D-BUCL-13.

## Mutación

Puntuación de `make mutacion` al cerrar el área (`npx stryker run --force`, 07-12-2026).

- **Puntuación:** 95,53 % sobre 761 mutantes: 727 eliminados, 32 supervivientes y 2 sin cobertura. El umbral que rompe es 95 %. Por fichero: `ejecucion.ts` 92,86 %, `estudio.ts` 87,64 %, `autoexplicacion.ts` 92,11 %, `ejemplo.ts` 90,48 % e `instruccion.ts` 92,59 %.
- **Supervivientes aceptados:** casi todos son `ConditionalExpression` y `StringLiteral` de la interfaz (textos y clases del HTML que ningún test mira con tanto detalle). No cambian ninguna regla de AYUD.

## Revisiones y capturas

- **`revisor-evidencia`:** 8 hallazgos, que van al ticket `specs-ayud-evidencia` (PR #227), porque tocan `features/` o la configuración de specs.
- **`revisor-codigo`:** la deuda D-AYUD-9 a D-AYUD-19 de la tabla.
- **Capturas a 412 px, en claro y en oscuro** (`instruccion`, `instruccion` con «Ver en tu documento», `ejemplo` en los pasos 1 y 3, `autoexplicacion` vacía y escrita), comparadas con `docs/areas/AYUD/maquetas/Main.dc.html`: la misma tarjeta (etiqueta «Idea n de m», texto grande, diagrama, desplegable «Ver en tu documento» con cita y lugar, segmentos de progreso, Anterior y Siguiente). Diferencias menores: la cabecera es «Sesión de práctica» (de PANT) y no el nombre del objetivo, y la maqueta pone un subtítulo tras «Idea 1 de 3 ·».
- **Hallazgo de las capturas (D-AYUD-19):** en las fases intermedia y avanzada, la primera sesión nunca enseña la pantalla de la instrucción: cada acción redirige con `&instruccion=vista` (`src/interfaz/pantallas/pant-practica.ts:243-247`) y de la exploración se pasa a la autoexplicación, que enseña la instrucción en una ficha de solo lectura. AYUD se cierra con ese fallo anotado; lo arregla `ayud-instruccion-estudiada` (`estudiarInstruccion`), que se lanza a la vez.

## Bloqueos de los hooks

Salida de `make bloqueos A=AYUD` al cerrar el área (07-12-2026), desde el carril `ayud-cierre`. No hubo un bloqueo que costara especialmente.

```text
AYUD: el registro no tiene anotaciones con esta área en curso.
```
