---
fase: impl
area: PANT
depende: [pant-pasos, MAST, plan, mate-num-borrador, mate-primer-release]
toca: [src/dominio/sin-indefinidos.ts, src/dominio/acierto.ts, src/dominio/ruta.ts, src/dominio/diagnostico.ts, src/dominio/transferencia.ts, src/aplicacion/regla-del-diagnostico.ts, src/aplicacion/estado.ts, src/aplicacion/respuestas.ts, src/aplicacion/practica.ts, src/aplicacion/diagnostico.ts, src/aplicacion/criterio-dominio.ts, src/aplicacion/sesion-en-curso.ts, src/aplicacion/progreso.ts, src/aplicacion/inicio-sesion.ts, src/aplicacion/material.ts, src/aplicacion/material-guardado.ts, src/aplicacion/revision.ts, src/aplicacion/redaccion.ts, src/aplicacion/orden-de-las-tareas.ts, src/infraestructura/planificador-fsrs.ts, tests/unidad/sin-indefinidos.test.ts, tests/unidad/regla-del-diagnostico.test.ts, docs/tickets/pant.md, docs/deuda-diseno.md]
estado: hecho
---
# PANT: pagar D21 y D9 antes del área

**Qué:** las partidas de deuda que el dueño eligió para PANT el 31-10-2026 («Partidas de deuda que se pagan con PANT» en `docs/areas/PANT.md`), en un cambio que solo refactoriza. D21: una función del dominio, `sinIndefinidos`, omite los campos opcionales sin valor y sustituye los ternarios repetidos, con su porqué escrito una vez. D9: `src/aplicacion/regla-del-diagnostico.ts` es el único sitio que comprueba la regla del diagnóstico (DIAG-1.1) y que dice por qué rechaza, y `estado.ts` deja de guardar frases de rechazo. D18, la tercera elegida, ya la pagó RECU el 14-11-2026. Hasta el 30-11-2026 este ticket era todo PANT; la primera conversación lo dividió en `pant-adaptadores`, `pant-persistencia`, `pant-emparejamiento`, `pant-cliente`, `pant-servidor`, `pant-pantallas`, `pant-pantallas-material` y `pant-cierre`, que heredan sus dependencias.

**Hecho cuando:** ya no queda en `src/` ningún ternario que omita un campo sin valor fuera de `sinIndefinidos`, ni ningún caso de uso que compruebe la regla del diagnóstico por su cuenta; D21 y D9 salen de la tabla de `docs/deuda-diseno.md` y la línea de PANT de «Por área» lo dice; los escenarios dan el mismo resultado que antes, y `make check` da verde.

**Leer primero:** las filas D9 y D21 de `docs/deuda-diseno.md`; «Partidas de deuda que se pagan con PANT» en `docs/areas/PANT.md`; `src/aplicacion/estado.ts`.

## Por qué

El ticket era grueso: su «Qué» pedía que la primera conversación lo dividiera. La deuda va primero porque `pant-persistencia` reescribe `estado.ts` y `pant-pantallas` sería otro sitio que tendría que acordarse de la regla del diagnóstico (D9).

## Una pantalla por fichero (15-11-2026)

`src/interfaz/` aún no existe, y 7 tickets abiertos llevan la carpeta entera en `toca`: `ayud`, `inte`, `hora`, `tare`, `bucl`, `cali` e `inst`. Lo resuelve `pant-pantallas`: fija en el «Mecanismo» de `docs/areas/PANT.md` un fichero por pantalla y un sitio donde se registran sin editar línea a línea, y cambia `src/interfaz/` por el fichero de cada uno en esos tickets.

## Cómo se dividió (30-11-2026)

| Ticket | Qué | Depende de (además de lo heredado) |
|---|---|---|
| `pant` | Pagar D21 y D9. | — |
| `pant-adaptadores` | Los adaptadores de `src/infraestructura/` y qué devuelve `leerIa` sin sesión. | — |
| `pant-emparejamiento` | PANT-1 y PANT-3: el emparejamiento, las preferencias y la puerta `abrirPantalla`. | — |
| `pant-cliente` | La decisión 2: el cliente en TypeScript con su configuración. | — |
| `pant-persistencia` | PANT-2: `abrirAplicacion` y `progreso.json`. | `pant` |
| `pant-servidor` | `node:http`, el QR, la seguridad y la composición. | `pant-adaptadores`, `pant-persistencia`, `pant-emparejamiento`, `pant-cliente` |
| `pant-pantallas` | El registro de pantallas, Hoy, Sesión de práctica y Ajustes. | `pant`, `pant-servidor` |
| `pant-pantallas-material` | Las pantallas de MATE y el inicio de sesión de Claude Code. | `pant-pantallas`, `pant-adaptadores` |
| `pant-cierre` | Cerrar el área (el «Hecho cuando» de antes de dividirlo). | todos los anteriores |

Los cuatro primeros pueden tener carril a la vez: sus `toca` no se solapan. `D21` y `D9` se pagan con `sinIndefinidos` y no declarando los campos como `?: T | undefined`, porque eso cambiaría los objetos que devuelven los casos de uso, y los pasos de aceptación que los comparan con `toStrictEqual` no se tocan en impl.
