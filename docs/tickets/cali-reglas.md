---
fase: impl
area: CALI
depende: [RECU, cali-pasos]
toca: [src/dominio/cali/, tests/unidad/dominio/cali/, docs/tickets/cali-reglas.md, docs/deuda-diseno.md]
estado: hecho
---
# CALI: los cálculos de la calibración que enseña el bucle, como funciones puras

**Qué:** las reglas 2, 4, 5 y 6 de `features/calibracion.feature`, que el paso 2 del bucle semanal enseña. Cada una es una función pura de `src/dominio/cali/`, con los parámetros como argumentos: la diferencia media entre confianza y acierto de la última semana (CALI-2, línea 65); la silueta de cada objetivo y de cada grupo de ítems, practicados o reservados, con su aviso de datos insuficientes (CALI-4, línea 156); las tarjetas de la prueba de retención y su recuento (CALI-5, línea 280); y qué pantalla enseña cada bucle, con sus textos (CALI-6, línea 400). Las funciones reciben los intentos ya leídos: ítem, objetivo, confianza, si fue correcto y sin ayuda, si es reservado, si fue exploración, prepregunta o reintento, y su fecha. No leen el estado ni el reloj. El bucle aún no existe: las conecta `bucl-cierre`, así que aquí ningún escenario sale del rojo. Cada escenario de esas cuatro reglas (30, todos en `config/en-rojo/`) tiene al menos un test unitario con sus mismos datos y su resultado. Antes de escribir el código, escribe en este ticket una sección «## Diseño» con la interfaz elegida y otra radicalmente distinta que descartas, con su motivo (plan §0, «Diseño de módulos»). Los tipos que el bucle ya expone (`Silueta`, `Tarjeta` y `Calibracion`, `src/aplicacion/bucl/bucle.ts`) dicen qué tiene que salir. El dominio no importa de `src/aplicacion/`: el bucle traduce.

**Hecho cuando:** las funciones existen y sus tests unitarios cubren los 30 escenarios de las reglas 2, 4, 5 y 6; la sección «## Diseño» está escrita; `make check` da verde con esos escenarios aún en rojo; y el PR está fusionado.

**Leer primero:** `features/calibracion.feature:63-133` (CALI-2), `:154-278` (CALI-4), `:280-399` (CALI-5) y `:398-458` (CALI-6), por trozos; `src/aplicacion/bucl/bucle.ts:1-80` (los tipos de la calibración); los pasos de esas reglas en `tests/aceptacion/pasos/` (`git grep -n "CALI-[2456]" -- tests/aceptacion/`); `src/dominio/ayud/ajuste.ts` (una regla pura del mismo estilo, que el bucle también llama); `config/parametros/escala_confianza.json`, `minimo_items_calibracion_visual.json`, `retencion_diferida_semanas.json` y `confianza_alta_minima.json`.

## Por qué

El paso 2 del bucle enseña la calibración (BUCL-2.6 pide la confianza media, el acierto y la diferencia de CALI-2.1, y las tarjetas de CALI-6.1). Escribir esos cálculos aparte, sin esperar al bucle, deja que este ticket y `bucl` tengan carril a la vez, con `toca` disjuntos. Es el mismo patrón que `ayud-ajuste` (`src/dominio/ayud/ajuste.ts`, PR #181).

## Decisiones del dueño (06-12-2026)

1. **CALI calcula antes y el bucle solo enseña.** Las reglas de la calibración son de CALI. El bucle las llama en su paso 2 cuando se conecta, en `bucl-cierre`.
2. **El resto de CALI se divide más adelante**: las reglas 1 y 3, y el experimento de releer frente a recuperar (reglas 7 a 13). `docs/tickets/cali.md` sigue abierto hasta entonces.

## Diseño

**Interfaz elegida: cuatro funciones puras, una por regla, sobre una lista plana de intentos.** Todas en `src/dominio/cali/`; ninguna importa de `src/aplicacion/` ni lee el reloj o `config/parametros/`.

- `intentos.ts`: el tipo `IntentoDeCalibracion` (ítem, objetivo, `correcta`, `sinAyuda`, `reservado`, `fecha` y `origen`: `'intento' | 'exploracion' | 'prepregunta' | 'reintento'`; la confianza solo falta en el reintento) y `ultimoIntentoDeCadaItem`: entre los intentos que cuentan (`origen: 'intento'`) el más reciente de cada ítem, que es el primero de su última sesión porque el reintento no cuenta. Con la misma fecha gana el primero de la lista.
- `diferencia.ts`, CALI-2: `diferenciaDeLaSemana(intentos, semana: { desde, hasta })` devuelve `{ confianzaMedia, acierto, diferencia }` en puntos, o `undefined` sin respuestas que cuenten. La semana es `(desde, hasta]`: lo posterior al bucle anterior hasta el actual, como la de la exportación de INST-3.
- `siluetas.ts`, CALI-4: `siluetasDeCalibracion(intentos, minimoItems)` devuelve una `SiluetaDeCalibracion` por objetivo y grupo con algún ítem respondido, objetivos en el orden en que aparecen, practicados antes que reservados. Con menos ítems que el mínimo no lleva `dibujo` y su `texto` es «Aún no hay datos suficientes: 4 de 5 ítems». Los porcentajes son enteros y la frase se calcula con ellos.
- `tarjetas.ts`, CALI-5: `tarjetasDeRetencion({ objetivo, semana, semanasDeRetencion, prueba, previos, confianzaAltaMinima, minimoItems })` devuelve las tarjetas con su recuento, o `undefined` si la prueba no es la de la última semana configurada o hay menos tarjetas que el mínimo. `prueba` son los intentos de la prueba (ítem, `correcta`, `reservado`, `fecha`); `previos`, los intentos anteriores del objetivo, de los que cuenta el último de cada ítem antes de la prueba. Cada tarjeta lleva la confianza declarada, para que abrirla (CALI-5.6) no necesite otro dato que el enunciado, que es del contenido.
- `pantalla.ts`, CALI-6: `pantallaDeCalibracion({ tarjetasPendientes, siluetas })` elige la pantalla del bucle: las tarjetas del primer objetivo pendiente, o si no hay, las siluetas; y devuelve sus `textos`. Quien llama pasa solo las tarjetas que no se han enseñado y apunta cuáles enseñó: «una sola vez» y «un objetivo por bucle» salen de eso, sin que el dominio guarde estado.

**Interfaz descartada: una sola función `calibrar(todo) → Calibracion`**, que reciba los intentos, la ventana de la semana, las pruebas de retención hechas, los tres parámetros y lo ya enseñado, y devuelva la pantalla entera del paso 2. Tiene la interfaz más estrecha y esconde el reparto en reglas. Se descarta porque:
1. cada regla usa una parte distinta de la entrada (la ventana, solo CALI-2; el último intento por ítem, solo CALI-4; la prueba y la confianza alta, solo CALI-5), así que cada test unitario tendría que armar una entrada entera para ejercitar una regla;
2. su salida sería el tipo `Calibracion` del bucle, que el dominio no puede importar, y habría que duplicarlo;
3. la regla 2 y la 4 miran ventanas distintas (la semana, y el último intento de cada ítem), y lo ya enseñado es estado del bucle: una función grande lo escondería dentro de una caja negra que `bucl-cierre` tendría que alimentar a ciegas.
Con cuatro funciones, `bucl-cierre` llama a las que necesita y traduce a su tipo, como con `ajustarPasosRetirados`.

## Dudas

**¿La frase de la silueta dice «en 1 puntos» cuando la diferencia es de un punto?** Respuesta (dueño, 06-12-2026): plural por ahora, hasta que `bucl-cierre` o un ticket de textos decida el singular.
- **Hallazgo.** La plantilla de CALI-4.2 es «La confianza supera al acierto en 30 puntos», y `fraseDeLaSilueta` (`src/dominio/cali/siluetas.ts`) la rellena siempre en plural; ningún escenario tiene una diferencia de 1.
- **Propuesta (recomendada).** Dejarlo en plural hasta que `bucl-cierre` o un ticket de textos decida el singular, porque los textos de la pantalla son decisión del autor (CALI-6) y un escenario nuevo fijaría el dato.
- **Alternativa.** Escribir «en 1 punto» ya, con un escenario nuevo en `features/` (esto es de la fase specs).
