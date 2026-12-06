---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos]
toca: [src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/, src/dominio/recu/, tests/unidad/aplicacion/recu/, tests/unidad/dominio/recu/, tests/unidad/aplicacion/pant/pantallas-practica.test.ts, config/en-rojo/AYUD-1.1, config/en-rojo/AYUD-3.1, config/en-rojo/AYUD-7.2, docs/tickets/ayud.md, docs/deuda-diseno.md]
estado: hecho
---
# AYUD: los ejemplos resueltos se alternan con los problemas y se estudian

**Qué:** la primera parte de AYUD, que se dividió el 06-12-2026 (abajo, «Cómo se dividió»). Implementa `estudiarEjemplo`, hoy `sinImplementar` (`src/aplicacion/recu/casos-de-sesiones.ts:18`), y que la sesión de un objetivo con ayuda alterne ejemplo resuelto y problema (AYUD-1.1), con solo los pasos no retirados y sin pedir autoexplicación por defecto (AYUD-3.1), y con el diagrama del ejemplo (AYUD-7.2). Paga D37 antes, en su propio commit: los ejemplos entran en la cola de la sesión (`docs/deuda-diseno.md:46`); y revisa D13 (`instruccionesAutoexplicacion` fijo a `[]`, `docs/deuda-diseno.md:29`) con lo que pide AYUD-6.6. Añade la fuente de la pieza (`Fuente` de `src/aplicacion/comun/contenido.ts:10`: documento, lugar y frase, `features/material.feature:11-13`), opcional porque el contenido escrito a mano no la lleva, a `EjemploPresentado`, que rellena aquí, y a `InstruccionPresentada`, que rellenará `ayud-primera-sesion`: así `ayud-pantallas` puede hacer «Ver en tu documento» a la vez que esa parte.

**Hecho cuando:** AYUD-1.1, AYUD-3.1 y AYUD-7.2 pasan y sus ficheros de `config/en-rojo/` están borrados; `estudiarEjemplo` tiene sus pruebas unitarias; D37 está pagada o anotada con su porqué; el diseño elegido y el descartado están en «## Diseño» de este ticket, para `ayud-cierre`; y `make check` da verde.

**Leer primero:** `features/ayuda.feature:37-62` (la regla 1) y `:136-146` (la regla 3); las filas «Ayuda adaptativa» y «Reintroducir la ayuda» del plan §0 (`docs/plan.md:27` y `:38`); `src/aplicacion/comun/sesiones.ts:73-140` (los tipos que se presentan); `src/aplicacion/recu/practica.ts`; `tests/aceptacion/pasos/ayuda.ts`; D37 y D13 en `docs/deuda-diseno.md`; el apartado «Una pantalla por fichero» de `docs/areas/PANT.md:36-42`.

## Por qué

AYUD tiene 43 escenarios en rojo (`ls config/en-rojo/ | grep -c ^AYUD`) y era un ticket grueso, que se divide en su primera conversación (plan §6, «Tickets»). Todas las reglas que montan la sesión cambian `src/aplicacion/recu/practica.ts`, así que van en cadena, y esta es la primera porque D37 dice que se pague al implementar `estudiarEjemplo`.

## Cómo se dividió (06-12-2026)

| Ticket | Qué | Depende de (además de lo heredado) |
|---|---|---|
| `ayud` | Ejemplos resueltos: alternar ejemplo y problema, `estudiarEjemplo`, D37, y la fuente en lo que se presenta. AYUD-1.1, 3.1 y 7.2. | — |
| `ayud-ajuste` | La regla del ajuste semanal de los pasos retirados, en el dominio y con sus pruebas. No saca escenarios del rojo: los usa el bucle de BUCL. | — |
| `ayud-primera-sesion` | La primera sesión de un objetivo: intento de exploración, prepreguntas y la instrucción con su diagrama y su fuente. AYUD-4, 5, 7.1, 7.5 y 8. | `ayud` |
| `ayud-pantallas` | Las fichas de la Sesión de práctica: la instrucción, una ficha por frase; el ejemplo, un paso por ficha; el diagrama al lado y «Ver en tu documento». | `ayud` |
| `ayud-autoexplicacion` | La autoexplicación tras la instrucción, con su pantalla. AYUD-6. | `ayud-primera-sesion`, `ayud-pantallas` |
| `ayud-cierre` | Cerrar el área, con los 12 escenarios que necesitan el bucle semanal. | todos los anteriores, `BUCL` |

`ayud` y `ayud-ajuste` pueden tener carril a la vez, y después `ayud-primera-sesion` y `ayud-pantallas`: sus `toca` no se solapan. Cada parte escribe su diseño en su propio ticket, y `ayud-cierre` lo junta en `docs/areas/AYUD.md`, para que ningún carril comparta ese fichero.

## Decisiones del dueño (06-12-2026)

1. **AYUD se divide en seis tickets**, los de la tabla de arriba, con tres partes en cadena sobre el fichero que monta la sesión (ejemplos, primera sesión y autoexplicación) y la regla semanal y las pantallas en paralelo.
2. **De la maqueta del 06-12-2026 entra lo que ya se puede:** la instrucción en una ficha por frase, el diagrama al lado y el desplegable «Ver en tu documento». El aro animado sobre la zona del diagrama de la que habla cada ficha, y su interruptor, van a un ticket aparte que se diseña con el de acelerar la redacción: el material no guarda qué zona del dibujo va con cada frase.
3. **AYUD hace la regla del ajuste semanal y BUCL la usa.** `ayud-ajuste` la escribe en el dominio con sus pruebas; la parte de BUCL que implementa `ejecutarBucle` la llama. Los 12 escenarios que necesitan el bucle (AYUD-1.2, 1.3, 2.1 a 2.7, 5.6, 7.3 y 8.12) salen del rojo en `ayud-cierre`, con BUCL cerrada.
4. **Una ficha por frase en la instrucción**, partida por la app sin IA, como en la maqueta. Si con material real salen demasiadas, se cambia luego.
5. **Un paso por ficha en los ejemplos resueltos:** el enunciado y el diagrama arriba, y los pasos retirados no salen.

## Diseño

Lo recoge `ayud-cierre` en `docs/areas/AYUD.md`.

**Interfaz elegida: los ejemplos son elementos de la sesión, en su sitio, y entran en la misma cola que los ítems.**

- `iniciarSesion` de un objetivo pone un ejemplo resuelto delante de cada problema (`alternarEjemplosYProblemas`, `src/dominio/recu/alternancia.ts`, una función pura que no sabe qué es un ejemplo ni un ítem). Los ejemplos se reparten por turnos, en el orden del contenido, y vuelven a empezar si hay más problemas que ejemplos: con un solo ejemplo, sale delante de cada problema. Los hechos no llevan ejemplo, porque el ejemplo enseña a resolver un problema. Sin pasos a la vista, ningún ejemplo (AYUD-1.3).
- `src/aplicacion/recu/ejemplos.ts` es el único sitio que dice qué ve la persona de un ejemplo: los pasos que no se han retirado, el diagrama solo si no se ha retirado ninguno (AYUD-7.3, que se cumple ya aunque su escenario espera al bucle), la fuente si el contenido la lleva, y ninguna instrucción de autoexplicación (AYUD-3.1). `practica.ts` y `estudiarEjemplo` lo usan, así que lo que muestra la sesión y lo que devuelve estudiarlo no se pueden separar.
- `estudiarEjemplo({ dominio, objetivo, ejemplo })` devuelve el ejemplo y, si la sesión en curso lo tiene por presentar, saca de la cola el primero que quede. Funciona sin sesión en curso. Rechaza un objetivo que no existe o aún cerrado, un ejemplo que no es suyo y uno sin pasos a la vista.
- En la cola (`Pendiente`, `src/dominio/recu/reintentos.ts`) un ejemplo no cuenta como ítem para separar un reintento: RECU-6.1 habla de ítems. Es D37 pagada.
- `fuente?: Fuente` está en `EjemploPresentado`, rellenada aquí, y en `InstruccionPresentada`, que la rellenará `ayud-primera-sesion`.

Por qué: la interfaz es pequeña (una función que alterna y una que estudia), la pantalla solo consume `elementos` y la regla de qué se ve de un ejemplo está en un solo módulo.

**Descartada: el ejemplo pegado al problema** (`ItemPresentado.ejemploPrevio?: EjemploPresentado`, y `estudiarEjemplo` marcaría el ejemplo del ítem como estudiado, sin cola de ejemplos ni elementos de tipo ejemplo). Tiene la ventaja de que la alternancia sale sola y no hay nada que ordenar. Se descarta porque el ítem presentado llevaría los pasos del ejemplo: AYUD-1.1 pide que mientras responde un problema no vea el ejemplo, y esa separación pasaría a depender de que cada pantalla se acuerde de ocultarlo. Además los pasos de aceptación y la pantalla de PANT ya leen los elementos de tipo `ejemplo` de la sesión, y un ejemplo repetido ante cada problema se copiaría en cada ítem.

**Lo que queda fuera, y dónde**

- AYUD-1.2, 1.3 y 7.3 tienen la regla hecha y probada aquí, pero sus escenarios necesitan retirar pasos con el bucle semanal: salen del rojo en `ayud-cierre`.
- Que el siguiente ítem tras estudiar un ejemplo cuente «tras ejemplo» en `respuestas.csv` es de INST: `estudiarEjemplo` no lo registra.
- D13 (`instruccionesAutoexplicacion`) queda anotada para `ayud-autoexplicacion`, con su porqué, en `docs/deuda-diseno.md`.
- Se añade a `toca` `tests/unidad/aplicacion/pant/pantallas-practica.test.ts`: leía `cola.pendientes` suponiendo solo ítems, y ahora hay ejemplos. No lo toca ningún otro carril abierto.

- AYUD-1.1 y AYUD-7.2 pasan con la alternancia solo con los problemas (los hechos van sin ejemplo): no hizo falta alternar con todos los ítems no reservados. Salen del rojo en este PR. AYUD-3.1 sigue en rojo, por lo de abajo.
- En los tests de `sesion-en-curso` y de `pantallas-practica` los ítems de la sesión pasaron de `hecho` a `problema`, porque ahora solo un problema lleva ejemplo delante. Un ejemplo que se deja sin estudiar no se quita al responder el ítem: solo `estudiarEjemplo` lo saca de la cola (AYUD-1.1).

## Dudas

**¿Cómo se arregla la contradicción entre los dos pasos finales de AYUD-3.1?** Respuesta (dueño, 06-12-2026): se arregla la prueba, no el código. El escenario pide que la persona no vea ninguna instrucción de autoexplicación, y eso se comprueba en los textos que ve, no en los nombres internos de los campos. Lo hace `ayud-pasos-ayud31`.
- **Hallazgo.** `tests/aceptacion/pasos/ayuda.ts:208-210` exige que `instruccionesAutoexplicacion` del ejemplo estudiado sea `[]` (con `deepEqual`, así que no vale que falte el campo), y `:212-214` exige que el JSON del mismo ejemplo no case con `/explic/i`, y el nombre del campo, `instruccionesAutoexplicacion`, lo casa. Con un campo normal es imposible cumplir los dos; solo se cumpliría con una propiedad no enumerable o con un `toJSON`, que sería un truco en el código de producción para contentar a un test. Los otros pasos de AYUD-3.1 pasan, y AYUD-1.1 y 7.2 también.
- **Propuesta (recomendada).** Un ticket `aceptacion` que cambie el segundo paso para mirar solo los textos que ve la persona (los pasos, y las instrucciones si las hubiera), no los nombres de los campos: `assert.doesNotMatch(JSON.stringify(ejemplo.pasos), /explic/i)`. Después, un PR de `ayud` que borre `config/en-rojo/AYUD-3.1` y ponga `estado: hecho`; no hay que cambiar `src/`.
- **Alternativa.** Hacer opcional `instruccionesAutoexplicacion` (y omitirlo mientras `combinar_ejemplos_resueltos_y_autoexplicacion` esté desactivada), con el primer paso cambiado a `undefined` o `[]`. Cambia la interfaz que `ayud-autoexplicacion` ya espera y tampoco evita tocar `tests/aceptacion/`.
