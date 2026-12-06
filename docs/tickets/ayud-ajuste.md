---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos]
toca: [src/dominio/ayud/ajuste.ts, tests/unidad/dominio/ayud/ajuste.test.ts, docs/tickets/ayud-ajuste.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: la regla del ajuste semanal de los pasos retirados

**Qué:** la regla de la regla 2 de `features/ayuda.feature` como función pura en `src/dominio/ayud/ajuste.ts`: con los problemas de la semana de un objetivo, sus pasos retirados y cuántos pasos tienen sus ejemplos, da los pasos retirados nuevos. Con un acierto en problemas igual o mayor que `umbral_retirada_ayuda` se retiran `pasos_retirados_por_ajuste` pasos más (se ocultan los últimos); por debajo se devuelven; sin problemas respondidos no cambia; la ayuda completa no crece y, retirada toda, no se retira más (AYUD-2.1 a 2.7). El intento de exploración y las prepreguntas no cuentan (AYUD-5.6 y 8.12). Los dos parámetros los recibe como argumentos: leerlos de `config/parametros/` es de quien la llama. No toca `src/aplicacion/`: la llama la parte de BUCL que implementa `ejecutarBucle` (decisión 3 de `ayud`).

**Hecho cuando:** la función tiene pruebas unitarias para cada caso de AYUD-2.1 a 2.7, 5.6 y 8.12, con los números de sus ejemplos; su interfaz, y otra radicalmente distinta que se descarta con su motivo, están en «## Diseño» de este ticket, para que BUCL sepa cómo llamarla; y `make check` da verde, mutación incluida. Ningún escenario sale del rojo: necesitan el bucle semanal, que es de BUCL.

**Leer primero:** `features/ayuda.feature:64-134` (la regla 2), `:290-300` (AYUD-5.6) y `:615-626` (AYUD-8.12); la fila «Ayuda adaptativa» y la de «Reintroducir la ayuda» del plan §0 (`docs/plan.md:27` y `:38`); `config/parametros/umbral_retirada_ayuda.json` y `pasos_retirados_por_ajuste.json`; `src/aplicacion/ayud/estado-ayuda.ts` (`PasosRetirados`); la fila «Acierto sin ayuda de un objetivo» (`docs/plan.md:36`); `features/bucle.feature:48-60` (el paso 3 del bucle).

## Por qué

Los escenarios de la regla 2 se ejecutan con `ejecutarBucle` (`tests/aceptacion/soporte/acciones.ts:240` y `:275`), que es de BUCL y está `sinImplementar` (`src/aplicacion/bucl/casos-de-bucle.ts:8`). Si la regla esperara a BUCL, AYUD y BUCL irían en serie; escrita aquí, en un fichero que nadie más toca, va a la vez que `ayud` (decisión 3 de `ayud`, 06-12-2026).

## Decisiones del dueño (06-12-2026)

1. **AYUD hace la regla y BUCL la usa**: esta parte la escribe y la prueba; sus escenarios salen del rojo en `ayud-cierre`, con BUCL cerrada (decisión 3 de `docs/tickets/ayud.md`).

## Diseño

**Interfaz elegida.** Una función pura que devuelve los pasos retirados nuevos, no un cambio:

```ts
type OrigenDeRespuesta = 'problema' | 'exploracion' | 'prepregunta';
interface RespuestaDeLaSemana { readonly correcta: boolean; readonly origen: OrigenDeRespuesta }
interface EntradaDeAjuste {
  readonly pasosRetirados: number;      // los de ahora, de 0 a pasosTotales
  readonly pasosTotales: number;        // los pasos que tienen los ejemplos del objetivo
  readonly respuestas: readonly RespuestaDeLaSemana[]; // todas las de la semana a ítems del objetivo
  readonly umbralRetiradaAyuda: number;  // `umbral_retirada_ayuda`, ya leído
  readonly pasosRetiradosPorAjuste: number; // `pasos_retirados_por_ajuste`, ya leído
}
function ajustarPasosRetirados(entrada: EntradaDeAjuste): number
```

- BUCL la llama una vez por objetivo en el paso 3 del bucle, con **todas** las respuestas de la semana a ítems de ese objetivo, cada una con su origen. La función se queda con las de origen `'problema'`: el filtro de AYUD-5.6 y 8.12 vive aquí, probado, y no se repite en cada llamador.
- Devuelve el número nuevo de pasos retirados. Si es igual al de entrada, no hay cambio y no se escribe en `cambios_ayuda.csv` (AYUD-2.5 y 5.6); si no, el llamador tiene el antes y el después para la fila. Nunca sale de 0 a `pasosTotales`.
- Los dos parámetros entran como argumentos: el dominio no lee `config/parametros/`.
- Acierto en problemas = correctas ÷ problemas, ≥ umbral retira (un acierto igual al umbral ya cuenta, como en MAST); por debajo, devuelve; sin problemas, no cambia.

**Alternativa descartada: un acumulador con estado.** Un objeto `AjusteSemanal` al que la sesión le va anotando cada respuesta durante la semana (`registrar(respuesta)`) y que en el bucle ofrece `cerrarSemana(): number` y se reinicia. Se descarta porque (1) duplica lo que ya guardan las respuestas de la persona: habría dos fuentes de verdad del acierto de la semana, que pueden divergir, y todo el código de las sesiones tendría que acordarse de avisarle; (2) AYUD-2.6 pide que la ayuda no cambie fuera del bucle semanal, y un objeto que escucha cada respuesta invita a lo contrario; (3) el estado hay que reiniciarlo y persistirlo, y la función pura no necesita nada de eso ni toca `src/aplicacion/`.
