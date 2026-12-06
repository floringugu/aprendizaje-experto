---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos, ayud]
toca: [src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/, src/dominio/recu/, src/dominio/ayud/primera-sesion.ts, tests/unidad/aplicacion/recu/, tests/unidad/dominio/recu/, tests/unidad/dominio/ayud/primera-sesion.test.ts, config/en-rojo/AYUD-4.*, config/en-rojo/AYUD-5.*, config/en-rojo/AYUD-7.1, config/en-rojo/AYUD-7.5, config/en-rojo/AYUD-8.*, tests/unidad/aplicacion/comun/que-hace-cada-contexto.test.ts, tests/unidad/aplicacion/pant/pantallas-practica.test.ts, docs/tickets/ayud-primera-sesion.md, docs/deuda-diseno.md]
estado: hecho
---
# AYUD: la primera sesión de un objetivo, con exploración, prepreguntas e instrucción

**Qué:** la segunda parte de la cadena de AYUD (`docs/tickets/ayud.md`, «Cómo se dividió»). La primera sesión de un objetivo no dominado muestra su instrucción, con su diagrama y su fuente, antes de cualquier ejemplo o problema (reglas 4 y 7); en las fases intermedia y avanzada empieza antes con un intento de exploración (regla 5), y en la intermedia, con las prepreguntas tras la exploración (regla 8). Cada uno se registra con su propio contexto y pide la confianza y da feedback como cualquier ítem. Rellena la `fuente` de `InstruccionPresentada`, que añadió `ayud`, para el «Ver en tu documento» de `ayud-pantallas`. El orden de la primera sesión es una regla del dominio (`src/dominio/ayud/primera-sesion.ts`); la sesión solo la aplica.

**Hecho cuando:** pasan AYUD-4.2, 5.3, 5.5, 5.7, 5.8, 7.5, 8.3, 8.4, 8.6, 8.8, 8.9 y 8.11, y sus ficheros (7.5 no tiene fichero) de `config/en-rojo/` están borrados (AYUD-5.6 y 8.12 siguen en rojo: necesitan el bucle semanal, decisión 3 de `ayud`; AYUD-4.1, 4.4, 5.1, 5.2, 7.1, 8.1, 8.5 y 8.13 siguen en rojo porque sus pasos tienen mal el número de argumentos, y AYUD-8.7 va a `ayud-autoexplicacion`: ver «## Dudas»); la interfaz elegida y la descartada están en «## Diseño» de este ticket; y `make check` da verde.

**Leer primero:** `features/ayuda.feature:148-316` (reglas 4 y 5), `:421-474` (regla 7) y `:476-632` (regla 8); la fila «Lo que entra del informe» del plan §0 (`docs/plan.md:71`); `config/parametros/numero_prepreguntas.json`; `src/aplicacion/comun/sesiones.ts:105-140`; `tests/aceptacion/pasos/ayuda-instruccion.ts`, `ayuda-exploracion.ts` y `ayuda-prepreguntas.ts`; «## Diseño» de `docs/tickets/ayud.md`.

## Por qué

Son 21 de los 43 escenarios en rojo de AYUD (`config/en-rojo/`), y todos cambian el orden en que `src/aplicacion/recu/practica.ts` monta la sesión, igual que `ayud`: por eso va después de ella (decisión 1 de `ayud`, 06-12-2026).

## Decisiones del dueño (06-12-2026)

1. **Va en cadena tras `ayud` y antes de `ayud-autoexplicacion`**, porque las tres cambian el fichero que monta la sesión (decisión 1 de `docs/tickets/ayud.md`).
2. **AYUD-5.6 y AYUD-8.12 no son de esta parte:** dicen que la exploración y las prepreguntas no cuentan para el ajuste semanal, y se comprueban con el bucle; salen del rojo en `ayud-cierre` (decisión 3 de `ayud`).

## Diseño

Lo recoge `ayud-cierre` en `docs/areas/AYUD.md`.

**Interfaz elegida: el orden de la primera sesión es una función pura del dominio, y la sesión solo la aplica.**

- `ordenarPrimeraSesion` (`src/dominio/ayud/primera-sesion.ts`) recibe la fase, si es la primera sesión del objetivo (no dominado y nunca practicado), `numeroPrepreguntas`, los ítems del objetivo en su orden y dos predicados (`esProblema`, `esHechoConOpciones`). No sabe qué es un ítem de contenido ni un elemento de sesión, como `alternarEjemplosYProblemas`. Devuelve `{ exploracion?, prepreguntas, instruccion, resto }`: el problema de exploración (el primer problema, en las fases intermedia y avanzada), las prepreguntas (los primeros hechos con opciones, hasta `numeroPrepreguntas`, solo en la intermedia), si va la instrucción, y los ítems que quedan para alternar con los ejemplos.
- `src/aplicacion/recu/primera-sesion.ts` pone los datos (la fase, `dominados`, los intentos de `practica` y `reintento` del objetivo, el parámetro), llama a la regla y monta los elementos: exploración y prepreguntas como ítems con `previo`, la instrucción con su diagrama y su fuente, y el resto alternado con los ejemplos como antes (`practica.ts` solo elige el objetivo).
- Un ítem que sale como exploración o prepregunta no vuelve a salir en el resto de esa sesión: ningún ítem hace dos cosas (regla 8) y la persona no ve dos veces el mismo problema tras su feedback. Vuelve en la sesión siguiente, como cualquier ítem.
- La cola (`src/dominio/recu/reintentos.ts`) guarda la instrucción como entrada propia, que no cuenta como ítem para separar un reintento, y responder una exploración o una prepregunta (clase `previa`) la saca de la cola, acierte o falle, sin que vuelva (AYUD-8.9). `consultarSesion` devuelve los ítems con su `previo`.

Por qué: toda la regla (qué va, en qué orden y cuántos) se prueba sin sesión ni estado, con los parámetros como argumentos, y un cambio de fase o de número de prepreguntas no toca la sesión.

**Descartada: una sesión distinta para cada fase** (`sesionNovato`, `sesionIntermedia` y `sesionAvanzada`, cada una con su orden escrito en `practica.ts`). Tiene la ventaja de que cada una se lee de arriba abajo, sin condiciones. Se descarta porque las tres comparten la instrucción, la alternancia y el cálculo de la primera sesión, y las diferencias (exploración y prepreguntas) son dos piezas que se suman: con tres sesiones, un cambio de la regla 5 o de la 8 hay que repetirlo en dos sitios, y los parámetros quedarían leídos dentro de la sesión, lejos de la regla.

**Lo que queda fuera, y dónde**

- AYUD-5.6 y 8.12 siguen en rojo (decisión 2): necesitan el bucle semanal.
- AYUD-8.7 no pasa aquí: su mesa pide la petición de autoexplicación tras la instrucción, que pone `ayud-autoexplicacion`. Ver «## Dudas».
- La instrucción se queda en lo que queda por presentar de la sesión hasta que acabe. Ver «## Dudas».

## Dudas


**(a) ¿Qué hacemos con los escenarios cuyos pasos tienen mal el número de argumentos?** Respuesta (dueño, 06-12-2026): un ticket de pruebas aparte, `ayud-pasos-argumentos`, corrige las cuatro definiciones y saca del rojo los escenarios que pasen; `ayud-cierre` comprueba los que queden.
- **Hallazgo.** Fallan con «function has 0 arguments, should have N» antes de llegar al código de producto: AYUD-4.1 (`features/ayuda.feature:157`, paso en `:161`), 4.4 (`:189`, paso en `:193`), 5.1 (`:241`, paso en `:244`), 7.1 (`:435`, paso en `:437`) y 8.1 (`:516`, paso en `:519`) por `tests/aceptacion/pasos/ayuda.ts:80` («que la persona nunca ha practicado {objetivo}», cuerpo `() =>`); AYUD-5.2 (`:259` y `:260`) por `tests/aceptacion/pasos/ayuda-exploracion.ts:80` («antes de ese problema no se le ha mostrado la instrucción de {objetivo} ni el ejemplo resuelto {item}», 2 parámetros); AYUD-8.5 (`:547`) por `tests/aceptacion/pasos/ayuda-prepreguntas.ts:84` (5 parámetros, la firma declara una tupla con el resto); AYUD-8.13 (`:627`) por `tests/aceptacion/pasos/ayuda-prepreguntas.ts:200` («no ve si ha acertado ni el feedback de {item}…», 1 parámetro). Es de la fase aceptación: este carril no los toca.
- **Propuesta (recomendada).** Un ticket de aceptación aparte que corrija esas cuatro definiciones. Aquí esos escenarios se quedan en `config/en-rojo/` y el «Hecho cuando» se estrecha a los que sí pasan. Cuando el ticket de aceptación se fusione, otro carril impl comprueba los ocho contra este código y borra sus ficheros; no se ha podido comprobar aquí si pasarían.
- **Alternativa.** Esperar a esa corrección antes de fusionar este ticket: retrasa la cadena `ayud-autoexplicacion` y `ayud-pantallas` sin ganar nada, porque el código ya está.

**(b) ¿Cuándo sale la instrucción de lo que queda por presentar?** Respuesta (dueño, 06-12-2026, en el ticket `ayud-pantallas`): por ahora la pantalla da la instrucción por vista sin guardar nada (`?instruccion=vista`), y la acción que la guarda (`estudiarInstruccion`) va en un ticket posterior.
- **Hallazgo.** `consultarSesion` sigue devolviendo la instrucción hasta que acaba la sesión (`src/aplicacion/recu/sesion-en-curso.ts`), porque nada la marca como leída, al contrario que `estudiarEjemplo` con los ejemplos.
- **Propuesta (recomendada).** Seguir la respuesta del dueño: no se hace aquí. `estudiarInstruccion` va en un ticket posterior, que lo creará quien lo necesite.
- **Alternativa.** Hacerla aquí: toca `casos-de-sesion` y la interfaz, que son de otros carriles.

**(c) ¿Qué muestra la primera sesión de un objetivo con un solo problema en las fases intermedia y avanzada?** Respuesta (dueño, 06-12-2026): sin exploración si el objetivo tiene un solo problema; ese problema queda para el ejemplo y la práctica. Lo escribe `specs-exploracion-un-problema` en la regla 5 (AYUD-5.9) y lo programa `ayud-exploracion-un-problema`, que paga D-AYUD-1.
- **Hallazgo.** La exploración se lleva el único problema y, como un ítem no sale dos veces en la misma sesión (decisión de «## Diseño», regla 8), la sesión muestra la instrucción sin ejemplo ni problema después. Anotada como D-AYUD-1.
- **Propuesta (recomendada).** Dejarlo así: es un caso raro y no rompe ninguna regla escrita. D-AYUD-1 recoge decidirlo con el dueño en `specs`.
- **Alternativa.** Omitir la exploración si el objetivo no tiene más de un problema: es un cambio de la regla 5 y es de `specs`.

**(d) ¿Dónde va AYUD-8.7?** Respuesta (dueño, 06-12-2026): en `ayud-autoexplicacion`, que añade `config/en-rojo/AYUD-8.7` a su `toca` y AYUD-8.7 a su «Hecho cuando».
- **Hallazgo.** Su mesa (`tests/aceptacion/soporte/ayuda-orden.ts:100-160`) pide el elemento `autoexplicacion` tras la instrucción, y falla con «El elemento 6 de la sesión no es de tipo «autoexplicacion»». Ese elemento es de `ayud-autoexplicacion`; añadirlo aquí rompería AYUD-4.3, 5.4 y 8.10, que llaman a `escribirAutoexplicacion`, hoy `sinImplementar`.
- **Propuesta (recomendada).** Pasar AYUD-8.7 a `ayud-autoexplicacion`, que pone ese elemento: su ticket debe añadir `config/en-rojo/AYUD-8.7` a su `toca` y 8.7 a su «Hecho cuando» (no se hace aquí porque el ticket es de otro carril).
- **Alternativa.** Hacerlo aquí con un elemento provisional: obliga a retocar tres escenarios que ya pasan.
