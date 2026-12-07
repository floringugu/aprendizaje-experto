---
fase: impl
area: AYUD
depende: [PANT, ayud-pantallas, ayud-primera-sesion, ayud-autoexplicacion]
toca: [src/interfaz/pantallas/pant-practica.ts, src/interfaz/pantallas/practica/instruccion.ts, src/interfaz/pantallas/practica/estudio.ts, src/aplicacion/pant/casos-de-pantallas.ts, src/aplicacion/pant/pantallas.ts, src/aplicacion/pant/pantalla-practica.ts, src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/, tests/unidad/aplicacion/pant/, tests/unidad/aplicacion/recu/, tests/unidad/interfaz/, docs/tickets/ayud-instruccion-estudiada.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: guardar la instrucción como estudiada y quitar `instruccionVista`

**Qué:** añade la acción `estudiarInstruccion`, que guarda la instrucción de la sesión como estudiada (como `estudiarEjemplo` hace con el ejemplo: `src/aplicacion/recu/ejemplos.ts:79`), y hace que la pantalla de la instrucción la llame al pulsar «Seguir con la práctica» (`POST`, como `/practica/ejemplo-estudiado`, `src/interfaz/pantallas/pant-practica.ts:460`). Con eso quita `instruccionVista` de `abrirPantalla`, de `modeloDePractica` y de `pasoSinItem`, y quita `&instruccion=vista` de todas las redirecciones y enlaces de la pantalla de práctica. Paga D-AYUD-2 y D-AYUD-19 de `docs/deuda-diseno.md`. Es el arreglo del fallo que `ayud-cierre` dejó anotado al cerrar AYUD: no depende de `ayud-cierre`, para que puedan ir a la vez.

**Hecho cuando:** en las fases intermedia y avanzada, la primera sesión de un objetivo nuevo enseña la pantalla de la instrucción entre el problema de exploración y la autoexplicación (AYUD-6.7), comprobado con `agent-browser` a 412 px, en claro y en oscuro, con exploración, instrucción y autoexplicación en ese orden; al volver a entrar desde Hoy con la instrucción ya estudiada no sale otra vez; `instruccionVista` y `instruccion=vista` ya no están en `src/` ni en `tests/`; todos los `AYUD-*` y `make check` dan verde; y D-AYUD-2 y D-AYUD-19 están pagadas en `docs/deuda-diseno.md`.

**Leer primero:** `src/interfaz/pantallas/pant-practica.ts:243-247` y `:423-470` (los enlaces y las acciones); `src/aplicacion/pant/pantalla-practica.ts:20-40` (`pasoSinItem`); `src/aplicacion/pant/casos-de-pantallas.ts:77-100` y `src/aplicacion/pant/pantallas.ts:118-125`; `src/aplicacion/recu/ejemplos.ts:70-100` y `src/aplicacion/comun/sesiones.ts:195-215` (`estudiarEjemplo`, el modelo a seguir); `docs/tickets/ayud-pantallas.md` y `docs/tickets/ayud-primera-sesion.md`, «## Dudas» (la respuesta del dueño del 06-12-2026 que dejó `estudiarInstruccion` para después); `features/ayuda.feature:405-420` (AYUD-6.7).

## Por qué

Hallazgo de las capturas de `ayud-cierre` (07-12-2026), a 412 px, con la fase `intermedio` y una primera sesión de un objetivo nuevo (exploración y tres prepreguntas): la persona nunca ve la pantalla de la instrucción. Cada acción redirige a `/practica?...&instruccion=vista` (`src/interfaz/pantallas/pant-practica.ts:243-247`, `enlaceDeLaPractica`), y `pasoSinItem` salta la instrucción con `instruccionVista` (`src/aplicacion/pant/pantalla-practica.ts:33`). Tras la exploración se pasa directo a la autoexplicación, que enseña la instrucción entera en una sola ficha de solo lectura (`src/interfaz/pantallas/practica/autoexplicacion.ts`). AYUD-6.7 pide «la instrucción» y después «la petición de autoexplicación». Reproducido dos veces con esa misma preparación (fase `intermedio`, exploración y tres prepreguntas): las dos veces, tras la última prepregunta, la pantalla siguiente fue la autoexplicación y no la instrucción.

Además, por el mismo mecanismo (D-AYUD-2, `docs/deuda-diseno.md`): al volver a entrar desde Hoy sin `instruccion=vista`, la instrucción sale otra vez mientras siga en la cola, porque nada la guarda como estudiada.

Los escenarios AYUD-6.7 pasan hoy; el ticket debe añadir una comprobación de la secuencia de pantallas, que es lo que no se veía.
