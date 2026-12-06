# INTE: intercalado de categorías parecidas

Archivo del área: qué se decidió al implementarla y cómo fue. Se completó al cerrarla (docs/plan.md §16, etapa 4).

## Mecanismo

Dominio puro: sin paso de mecanismo. El área no añade pantallas ni dependencias: es una regla pura (`src/dominio/inte/intercalado.ts`), un adaptador que le da los datos ya leídos (`src/aplicacion/inte/intercalado.ts`) y su conexión a la sesión de práctica (`src/aplicacion/recu/practica.ts`).

Cómo funciona por dentro:

- **La regla.** `problemasDeLaMezcla(entrada)` devuelve los ids de los problemas que entran en una sesión intercalada de un grupo de parecidas, ya en el orden en que se presentan. La lista vacía quiere decir «esta sesión no se intercala»: la persona no está en la fase configurada (INTE-1) o no hay nada que mezclar. La entrada trae todo ya leído y no accede al estado:
  - `fase`, `faseIntercalado` (`fase_intercalado` de `config/parametros/`) y `grupo`.
  - `categorias` (`{ id, grupo? }`): una categoría sin grupo o de otro grupo no entra (INTE-2.1, 2.2).
  - `objetivos` (`{ id, dominado }`): un problema de un objetivo sin dominar no entra (INTE-4.1). El grupo es de la categoría, no del objetivo.
  - `problemas` (`{ id, categoria, objetivo, reservado, borrador, intentoIntercalado, respondido }`): los del borrador no entran (INTE-6.1).
- **El orden.** Los no reservados se mezclan por turnos entre las categorías del grupo (`intercalarPorTurnos`), para que dos seguidos casi nunca sean de la misma categoría. Los reservados (casos nuevos de transferencia) van al final, y solo cuando todos los no reservados que entran ya tienen un intento intercalado; los ya respondidos no vuelven (INTE-5.1, 5.3). El tope cuenta solo los problemas que entran: uno de un objetivo sin dominar nunca tendrá intento intercalado y bloquearía los reservados.
- **El adaptador.** `mezclaDelGrupo(entorno, situacion, grupo)` junta lo que la regla pide: la fase del avance, `fase_intercalado` (se lee en cada sesión: un cambio de configuración vale en la siguiente), las categorías, los objetivos dominados según el recorrido de la ruta y los problemas con sus intentos intercalados y respondidos. `primerGrupoConMezcla` da el primer grupo, en el orden del contenido, que tiene algo que mezclar.
- **La sesión.** La práctica sin petición concreta usa el primer grupo con mezcla (INTE-1.1) y, si no lo hay, practica por bloques el objetivo actual o, con todo dominado, por categoría. Un grupo pedido explícitamente se rechaza con un motivo si la regla no da mezcla (decisión 3 del dueño, 06-12-2026): quien pide un grupo concreto no quiere otra cosa, y presentarlo por bloques fingiría una mezcla. El contexto del intento (`intercalado` o `transferencia`) lo sigue poniendo `respuestas.ts`.
- **Qué queda guardado.** Nada nuevo: la regla lee los intentos que ya guarda el estado de la persona.

## Interfaces descartadas y por qué

- **Elegida:** una función que decide la mezcla entera, `problemasDeLaMezcla(entrada): readonly string[]`, con la lista vacía como «no se intercala».
- **Descartada:** un predicado por problema, `entraEnLaMezcla(problema, contexto): boolean`, con el orden en otra función. Motivo: la regla de los reservados depende de todo el grupo (INTE-5.1), así que el contexto de cada llamada llevaría igualmente la lista entera, y el orden (reservados al final, por turnos) lo tendría que repetir cada quien que llama: dos funciones con la misma entrada y un orden de llamada que se puede equivocar.
- **Para el grupo pedido sin mezcla, elegida:** rechazar con un motivo (decisión 3 del dueño). **Descartada:** presentarlo por bloques de categoría con `intercalada: false`, la propuesta de la primera sesión: era lo más cercano al comportamiento de antes, pero fingía una mezcla fuera de la fase. El paso de RECU-6.8 que pedía el grupo en novato lo arregló `recu-pasos-intercalada` (#203), que prepara la fase intermedia con los objetivos dominados.

## Deuda pagada

Ninguna: el trabajo del área no cerró partidas de `docs/deuda-diseno.md` (D13 sigue vigente: `ItemPresentado.objetivo` y `categoria` siguen sin rellenar porque INTE-3.1 está pendiente de la presentación; D8 cubre el texto fijo del rechazo).

## Deuda nueva (pendiente de pasar a `docs/deuda-diseno.md`)

La revisión de código de `revisor-codigo` dejó estas partidas. No están aún en `docs/deuda-diseno.md` porque el carril `bucl-pantallas` lo estaba editando a la vez y este carril no debía tocarlo: las filas, con sus ids, esperan a un PR que las copie al final de la tabla y la línea del área a «Por área».

| Id | Señal de alarma | Dónde | Qué | Tamaño |
|---|---|---|---|---|
| D-INTE-1 | Fuga de información | `src/dominio/inte/intercalado.ts:67`, `src/aplicacion/recu/practica.ts:44-48`, `src/aplicacion/recu/respuestas.ts:54` | La regla «un reservado respondido no vuelve» (@MAST-8.5, @INTE-5.3) está escrita tres veces con formas distintas; unificarla en un predicado de `src/dominio/mast/transferencia.ts` | pequeña |
| D-INTE-2 | Descomposición temporal | `src/aplicacion/recu/practica.ts:62-101`, `src/aplicacion/inte/intercalado.ts:66-69` | La mezcla se calcula por grupo, se descarta y se recalcula; el camino por defecto pasa por un rechazo que no puede darse. `primerGrupoConMezcla` devolvería `{ grupo, ids }` y `sesionIntercalada` se partiría en montar y rechazar | pequeña |
| D-INTE-3 | Código especulativo | `src/dominio/inte/intercalado.ts:26`, `src/aplicacion/inte/intercalado.ts:34` | `borrador` vale siempre `false` en producción (el adaptador solo lee contenido aprobado); quitarlo y cubrir @INTE-6.1 en el adaptador. Lo pidió el ticket: decide el dueño | pequeña |
| D-INTE-4 | Caso especial evitable | `src/aplicacion/inte/intercalado.ts:25-40, 54-56, 65-69` | Pasar al dominio la ausencia de categoría y de grupo (`string \| undefined`) y simplificar `primerGrupoConMezcla` con `filter().find()`; elimina los tres mutantes equivalentes | pequeña |
| D-INTE-5 | Error evitable | `src/aplicacion/inte/intercalado.ts:12-18` | `fase_intercalado` no se valida contra las fases conocidas: una errata nunca intercala y no avisa | pequeña |
| D-INTE-6 | Tests débiles | `tests/unidad/aplicacion/recu/practica-intercalada.test.ts:101-147`, `tests/unidad/dominio/inte/intercalado.test.ts:123`, `tests/unidad/aplicacion/inte/intercalado.test.ts:161` | Cuatro rechazos sin comprobar el motivo, un test de @INTE-3 casi vacío, tests sin @ID y uno que junta @INTE-2.2 y @INTE-2.3 | pequeña |

Además, del código de áreas anteriores: la regla de `respuestas.ts:54` (va con D-INTE-1) y `problemasIntercalables` en `src/dominio/diag/diagnostico.ts:53-62`, que repite «un problema de una categoría con grupo» y es de la familia de D10 y D2. El motivo del rechazo de `sesionIntercalada` sirve para tres causas (fase, grupo inexistente, nada dominado): va junto a D8.

## Pendientes de la revisión de evidencia

`revisor-evidencia` no encontró nada grave: el valor por defecto de `fase_intercalado` («intermedio») tiene respaldo en el informe y lo que va más allá está marcado como extrapolación. Cuatro hallazgos leves caen fuera de impl (`features/`, `config/parametros/`, `docs/cobertura-investigacion.md`) y esperan a un ticket specs:

- `config/parametros/fase_intercalado.json:5`: `nivel_evidencia` dice «bien establecido»; el informe (§2.2 y §3) dice «bien establecido con límites; sobre todo laboratorio».
- `features/intercalado.feature:4-5`: la cabecera no dice que la evidencia es sobre todo de laboratorio.
- `features/intercalado.feature:49-62`: la Regla INTE-2 es `@extrapolacion`, pero INTE-2.1 y 2.2 no, y no explican qué parte lo es («una sesión, un solo grupo»; «sin grupo, por bloques»).
- `docs/cobertura-investigacion.md:104` (O12) dice «Incluir en INTE-1.1»; la regla del objetivo nuevo está hoy en INTE-4.

## Mutación

Puntuación de `make mutacion` al cerrar el área (06-12-2026, tras el rebase sobre `main` con #203): global **96,59 %** (umbral de rotura 95). `src/dominio/inte/intercalado.ts`, 100 %; `src/aplicacion/inte/intercalado.ts`, 93,18 %.

- **Puntuación:** 96,59 %.
- **Supervivientes aceptados:** tres, todos en `src/aplicacion/inte/intercalado.ts`, equivalentes porque la regla del dominio ya ignora lo que no tiene categoría en el grupo: la línea 26 (`item.categoria !== undefined` → `true`, que solo estrecha el tipo), la 39 (`: []` → `["Stryker was here"]`) y la 67 (`?? []` → `?? ["Stryker was here"]`, un grupo inexistente que no tiene mezcla). Se intentó una reescritura para eliminarlos y no sirvió: `find` devuelve `undefined` tanto si no encuentra grupo como si «encuentra» el grupo `undefined`. La forma que sí los elimina (pasar la ausencia al dominio) es D-INTE-4.

## Bloqueos de los hooks

Salida de `make bloqueos A=INTE` al cerrar el área:

```text
INTE: 16 anotaciones en 3 conversaciones, desde 2026-12-06T11:54:28.813Z.
  - Carriles: inte, inte-regla.
  - Push: 6 en verde y 2 bloqueos (aceptacion 1, tickets 1); la comprobación tarda 47 s de mediana.
  - Implementador: 0 bloqueos.
  - Paradas del hook Stop: 0 con [DECISIÓN PENDIENTE], 0 con [RELEVO], 2 esperando a subagentes, 6 sin cambios y 0 con cambios sin commitear.
```

Ningún bloqueo costó más de la cuenta. Un dato del cierre, no de los hooks: con otro carril ejecutando Stryker a la vez (carga 19 en 12 núcleos), la pasada inicial de `make mutacion` agotó los 5 s de un test de PANT (`pant-temas`) tres veces seguidas, también con menos procesos; con la máquina libre pasó.
