---
fase: aceptacion
area: MAST
depende: [specs-rangos]
toca: [tests/aceptacion/pasos/rangos-mast.ts, tests/aceptacion/pasos/configuracion.ts, tests/aceptacion/pasos/dominio.ts, tests/aceptacion/pasos/contenido.ts, tests/aceptacion/soporte/escenario-maestria.ts, tests/aceptacion/soporte/rangos.ts, tests/aceptacion/soporte/mundo.ts, src/aplicacion/comun/aplicacion.ts, src/aplicacion/mast/, config/en-rojo/MAST-*, docs/areas/MAST.md, docs/tickets/mast-pasos-rangos.md]
estado: hecho
---
# Los escenarios de los rangos de MAST (MAST-9 a MAST-12) tienen pasos y fallan en rojo

**Qué:** escribe los pasos de las reglas MAST-9 a MAST-12 de `features/dominio.feature:495-709`: calcular el rango de un objetivo y del dominio en una fecha, dejar un objetivo dominado en una fecha con unas pruebas de retención hechas, bajarlo de Bronce II a Bronce III con el acierto, fallar un repaso o una prueba, dominarlo otra vez, y reiniciar el servidor. Los parámetros nuevos `corte_bronce_ii` y `corte_bronce_iii` entran en `pasos/configuracion.ts`. Si los pasos necesitan un caso de uso nuevo (el rango de un objetivo, el del dominio), añade su firma a `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`) con `sinImplementar` (`src/aplicacion/comun/sin-implementar.ts`) y adapta `mundo.ts`. Los pasos que ya existen (dominar, fallar un repaso, el nivel experto) se reutilizan. MAST-9.7 comprueba que calcular el rango no cambia ningún fichero de datos: el soporte lee los ficheros antes y después.

**Hecho cuando:** los 16 escenarios MAST-9.1 a 9.7, 10.1 a 10.3, 11.1 a 11.3 y 12.1 a 12.3 fallan por una comprobación y no por un paso sin definir; el resto de MAST sigue como estaba; cada uno de los 16 tiene su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde.

**Leer primero:** `features/dominio.feature:495-709`; `tests/aceptacion/pasos/dominio.ts` y `tests/aceptacion/soporte/escenario-maestria.ts`; `tests/aceptacion/pasos/nivel-experto.ts` (el paso de «alcanza el nivel experto»); `docs/areas/MAST.md`; `docs/tickets/pant-pasos-aviso.md`, un ticket igual de otra área cerrada; el plan §6, «Pendientes de un área cerrada».

## Por qué

`specs-rangos` añadió 16 escenarios a MAST, un área cerrada: sus ficheros de `config/en-rojo/` son sus pendientes (plan §6) y `estado-aceptacion` exige que fallen todos en rojo antes de que impl los implemente. Este ticket comparte `tests/aceptacion/soporte/mundo.ts` y `src/aplicacion/comun/aplicacion.ts` con `pant-pasos-rangos` y `bucl-pasos-rangos`: conviene abrirlos de uno en uno.

## Notas

Para `pant-pasos-rangos` y `bucl-pasos-rangos`, que comparten `mundo.ts`, `configuracion.ts` y `aplicacion.ts`:

- Las firmas nuevas están en `CasosDeDominio` (`src/aplicacion/mast/dominio.ts`: `consultarRangoDeObjetivo` y `consultarRangoDeDominio`, con `RangoDeObjetivo` y `RangoDeDominio`), no en `aplicacion.ts`: ese fichero no se tocó. Los tipos `NombreDeRango`, `NivelDeBronce` y `NombreDeRangoDeDominio` no se exportan (knip); expórtalos si un paso nuevo los necesita.
- El rango se calcula con el reloj (`reloj.ahora()`), sin parámetro de fecha: para calcularlo otro día, `irAlDia`.
- No se tocó `mundo.ts`: el estado de los pasos va en `EscenarioMaestria` (`rangoDeObjetivo`, `rangoDeDominio`, `pruebasHechas`, `ficherosAntes`).
- Soporte reutilizable en `tests/aceptacion/soporte/rangos.ts`: `irAlDia`, `dominarEl`, `dominarTodoEl`, `hacerPruebaDeRetencion`, `fallarUnAcertado`, `calcularRango`, `calcularRangoDelDominio`, `describirRango` y `fotoDeLosFicheros` (lee `externos.ficheros.escritos`).
- `pasos/configuracion.ts` tiene los pasos de `corte_bronce_ii` y `corte_bronce_iii`.
- `pasos/contenido.ts`: `ponerEnFase('diagnostico')` deja el dominio abierto sin terminar el diagnóstico (MAST-12.2). Antes `llegarAFase` lo habría dominado todo.
- Los «Entonces» de `pasos/rangos-mast.ts` recalculan el rango: valen tras un «Cuando» que no lo calcula (MAST-11.1). Los 34 escenarios (16, con las filas de los esquemas) caen por «Sin implementar»; el MAST-12.3 cae antes, por la duda de abajo.

## Dudas

**¿Cambia `specs` el «Dado» de MAST-12.3 para que un solo fallo quite el dominio de O1?** Respuesta (dueño, 07-12-2026): Ticket specs (recomendado): `specs-dominio-perdido` cambia el «Dado» de MAST-12.3 para que O1 empiece dominado con un acierto sin ayuda del 85 %.
- **Hallazgo.** `features/dominio.feature:705-709`: «Dado que la persona está en la fase «intermedio» con O1, O2 y O3 dominados» deja a O1 con el 100 % (`llegarAFase` → `dominarObjetivo`, `tests/aceptacion/soporte/acciones.ts:126`). «Falla un repaso de un ítem de O1 que había acertado» baja a O1 al 95 % (19 de 20), que sigue sobre el umbral, así que «O1 deja de estar dominado» no se cumple y no se cumplirá aunque impl lo implemente todo. Hoy cae en ese paso con `O1 está «dominado»`, no por «Sin implementar».
- **Propuesta (recomendada).** Un ticket `specs` que cambie el «Dado» de 12.3 a «con O1 dominado con un acierto sin ayuda del 85 %» (como MAST-4.1, `features/dominio.feature:156`) más «y O2 y O3 dominados». Después, este carril o uno de aceptación revisa el paso. Mientras tanto MAST-12.3 sigue en `config/en-rojo/` y falla, que es lo que pide `estado-aceptacion`.
- **Alternativa.** Un paso nuevo en `pasos/` que, para este escenario, deje a O1 al 85 %: haría falta una frase distinta en el «Dado», es decir, tocar la spec igualmente.
