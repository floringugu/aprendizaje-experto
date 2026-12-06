---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos, ayud-primera-sesion, ayud-pantallas]
toca: [src/aplicacion/ayud/, src/aplicacion/comun/sesiones.ts, src/aplicacion/comun/estado-partes.ts, src/aplicacion/comun/persistencia.ts, src/aplicacion/comun/persistencia-autoexplicaciones.ts, src/aplicacion/comun/persistencia-lectura.ts, src/aplicacion/inst/csv.ts, src/aplicacion/recu/, src/aplicacion/pant/pantalla-practica.ts, src/aplicacion/pant/pantallas.ts, src/dominio/ayud/primera-sesion.ts, src/dominio/recu/reintentos.ts, src/interfaz/pantallas/pant-practica.ts, src/interfaz/pantallas/practica/autoexplicacion.ts, src/interfaz/pantallas/practica/estudio.ts, src/interfaz/pantallas/practica/fallo-numerico.ts, tests/unidad/aplicacion/ayud/, tests/unidad/aplicacion/comun/persistencia*.test.ts, tests/unidad/aplicacion/inst/, tests/unidad/aplicacion/recu/, tests/unidad/aplicacion/pant/pantalla-practica*.test.ts, tests/unidad/dominio/ayud/, tests/unidad/dominio/recu/, tests/unidad/aplicacion/pant/pantallas-practica.test.ts, tests/unidad/interfaz/pantallas/practica/ayudantes.ts, tests/unidad/interfaz/pantallas/practica/instruccion.test.ts, tests/unidad/interfaz/pantallas/pant-practica*.test.ts, tests/unidad/interfaz/pantallas/practica/autoexplicacion.test.ts, config/en-rojo/AYUD-6.*, config/en-rojo/AYUD-8.7, docs/tickets/ayud-autoexplicacion.md, docs/deuda-diseno.md]
estado: hecho
---
# AYUD: la autoexplicación tras la instrucción, con su pantalla

**Qué:** la última parte de la cadena de AYUD (`docs/tickets/ayud.md`, «Cómo se dividió»). En las fases intermedia y avanzada, tras la instrucción de un objetivo nuevo se pide una autoexplicación, que se escribe y no se corrige (regla 6). Implementa `escribirAutoexplicacion`, hoy `sinImplementar` (`src/aplicacion/ayud/casos-de-autoexplicaciones.ts`), la pone en la sesión tras la instrucción y antes del ejemplo, nunca sobre él (AYUD-6.6), y la pinta en `src/interfaz/pantallas/practica/autoexplicacion.ts` con el mismo estilo de fichas de `ayud-pantallas`: la instrucción a la vista, un campo de texto y un botón para seguir. También saca del rojo AYUD-8.7, cuya tabla (`tests/aceptacion/soporte/ayuda-orden.ts:100-160`) pide el elemento `autoexplicacion` tras la instrucción (duda (d) de `docs/tickets/ayud-primera-sesion.md`).

**Hecho cuando:** pasan AYUD-6.1, 6.2, 6.3, 6.4, 6.6, 6.7 y 6.8, y AYUD-8.7, y sus ficheros de `config/en-rojo/` están borrados; la pantalla tiene sus pruebas de `render` y las de accesibilidad de PANT (§17.1 y §17.7), y vista con `agent-browser` a 412 px en claro y en oscuro sigue el estilo de las fichas; D13 queda pagada si `ayud` la dejó para aquí; la interfaz elegida y la descartada están en «## Diseño» de este ticket; y `make check` da verde.

**Leer primero:** `features/ayuda.feature:318-419` (la regla 6) y `:20-30` (por qué va sobre la instrucción); `src/aplicacion/ayud/autoexplicaciones.ts` y `casos-de-autoexplicaciones.ts`; `tests/aceptacion/pasos/ayuda-autoexplicacion.ts`; D13 en `docs/deuda-diseno.md`; «## Diseño» de `docs/tickets/ayud.md`, `ayud-primera-sesion.md` y `ayud-pantallas.md`.

## Por qué

Son 7 de los 43 escenarios en rojo de AYUD (`config/en-rojo/`). Cambian el fichero que monta la sesión, como `ayud` y `ayud-primera-sesion`, y el modelo de la Sesión de práctica, como `ayud-pantallas`: por eso va después de las dos (decisión 1 de `ayud`, 06-12-2026).

## Decisiones del dueño (06-12-2026)

1. **Va al final de la cadena**, tras `ayud-primera-sesion` y `ayud-pantallas`, porque comparte con ellas el fichero que monta la sesión y el modelo de la pantalla (decisión 1 de `docs/tickets/ayud.md`).
2. **AYUD-8.7 va aquí**, porque pide el elemento de autoexplicación que pone este ticket. Añadirlo en `ayud-primera-sesion` habría roto AYUD-4.3, 5.4 y 8.10.

## Diseño

Lo recoge `ayud-cierre` en `docs/areas/AYUD.md`.

**Interfaz elegida: la autoexplicación es un paso propio de la Sesión de práctica, con su pantalla y su formulario, justo detrás de la instrucción.**

- **Sesión.** `ordenarPrimeraSesion` (dominio) gana `autoexplicacion: boolean`: solo en la primera sesión, tras la instrucción y en las fases intermedia y avanzada (AYUD-6.1, 6.2). `elementosDePractica` pone `{ tipo: 'autoexplicacion', objetivo }` detrás de la instrucción y antes de los ejemplos y problemas alternados (AYUD-6.6, 6.7, 8.7); el tipo de elemento ya existía en `sesiones.ts`. La cola gana la entrada `{ autoexplicacion: objetivo }` y `colaTrasAutoexplicar` la saca; `consultarSesion` la devuelve mientras no se acepte una (AYUD-6.8).
- **Caso de uso.** `escribirAutoexplicacion` rechaza con `campo` `texto` el texto vacío o de solo espacios (AYUD-6.8) y, si no, apunta fecha, objetivo y texto tal cual en el estado `autoexplicaciones` del dominio y saca de la cola la petición de ese objetivo, si la sesión la tiene. Funciona también sin sesión (INST-1.5 la llama así). No toca `respuestas`, `avance` ni `ayuda`: no cuenta para el dominio, la ayuda ni la fase, y devuelve `null`, sin feedback (AYUD-6.4). El estado se guarda en `progreso.json` y `autoexplicaciones.csv` sale de él (`src/aplicacion/inst/csv.ts`): hace falta para AYUD-6.3 y para que un reinicio no pierda el registro.
- **Pantalla.** El modelo de la práctica gana el paso `autoexplicacion` (con la `InstruccionPresentada` del objetivo, que ya está en la sesión). `practica/autoexplicacion.ts` pinta, bajo la cabecera de la sesión, las mismas fichas de `ayud-pantallas` en una sola pieza: la etiqueta «Autoexplicación», el nombre del objetivo, la instrucción entera en una ficha de solo lectura (con su diagrama y su «Ver en tu documento» si los tiene) y debajo el formulario: un `<textarea>` con su `<label>` «Explica con tus palabras por qué es así» y la ayuda «No se corrige: es para que lo pienses», y el botón «Seguir». Sin elogios, plazos ni feedback (§17.7).
- **Sin JavaScript.** Es un `POST /practica/autoexplicacion` con `dominio`, `objetivo` y `texto`, que solo actúa si el paso en curso es el de ese objetivo (como `/practica/responder`). Si el caso de uso rechaza, redirige a `/practica?dominio=&instruccion=vista&aviso=en-blanco` y la página repite el paso con un aviso `role="alert"` («Escribe algo con tus palabras para seguir.»), sin sugerir ninguna respuesta; si lo acepta, redirige a `/practica?dominio=&instruccion=vista`, que ya sigue por el ejemplo o el problema. El `textarea` lleva `required` y conserva el texto escrito si la página se repite.

Por qué: la sesión ya es una cola de elementos con un paso de pantalla cada uno, así que la autoexplicación es el cuarto (`instruccion`, `ejemplo`, `autoexplicacion`, ítem) y reutiliza el mismo mecanismo de `ayud-pantallas`: el modelo dice el paso, la pantalla lo pinta y una acción lo consume. Es lo que pide la tabla de AYUD-8.7 (un elemento propio tras la instrucción) y es la única forma de que AYUD-6.8 impida pasar al ejemplo.

**Descartada: el campo dentro de la última ficha de la instrucción** (una sola pantalla, un solo formulario, sin paso ni elemento nuevos). Es lo más corto de hacer, pero deja a la persona pasar de largo con el enlace «Seguir con la práctica» que ya tiene la instrucción, así que la sesión no puede esperar a una autoexplicación aceptada (AYUD-6.8); no deja un elemento `autoexplicacion` en la sesión que AYUD-8.7 pueda ver; y mezcla en una ficha de lectura un formulario que no se corrige, con otro ritmo.

**Lo que queda fuera, y dónde**

- D13: el campo `instruccionesAutoexplicacion` del ejemplo sigue siendo `[]`. `combinar_ejemplos_resueltos_y_autoexplicacion` no está en `config/parametros/` (solo lo fija un paso de `tests/aceptacion/pasos/configuracion.ts`) y quitar el campo obliga a tocar `tests/aceptacion/pasos/ayuda.ts:209,215`, de `ayud-pasos-argumentos`. Se apunta en la deuda con una fila nueva; ver «## Dudas».
- Entrecomillar un texto con comas o saltos de línea en `autoexplicaciones.csv` (INST-1.6): es de INST, no de este ticket.

## Dudas

**¿Se quita el campo `instruccionesAutoexplicacion` del ejemplo (D13)?** Respuesta: pendiente.
- **Hallazgo.** Con AYUD-6.6 y el diseño de arriba el ejemplo nunca lleva instrucciones de autoexplicación, y la combinación no existe en la configuración, así que el campo y el paso «la aplicación no le pide que explique ningún paso» (`tests/aceptacion/pasos/ayuda.ts:209`) comprueban una constante.
- **Propuesta (recomendada).** Un ticket nuevo, cuando `ayud-pasos-argumentos` haya terminado, que quite el campo de `EjemploPresentado` y sus dos pasos en `tests/aceptacion/pasos/ayuda.ts`. Este ticket deja D13 en la deuda con su nota.
- **Alternativa.** Una decisión specs de que la combinación activada exista (con su parámetro y un texto): sería trabajo de specs y de la IA, no de este carril.
