---
fase: impl
area: CALI
depende: [PANT, BUCL, RECU, cali-pasos, mate-iconos-datos, pant-pasos-iconos]
toca: [src/aplicacion/recu/respuestas.ts, src/aplicacion/cali/calibracion.ts, src/dominio/cali/calibracion.ts, src/interfaz/pantallas/cali-*.ts, tests/unidad/interfaz/pantallas/cali-*.test.ts, tests/unidad/aplicacion/cali/calibracion*.test.ts, tests/unidad/dominio/cali/calibracion*.test.ts, config/cerradas/CALI, config/en-rojo/CALI-*, docs/areas/CALI.md, docs/deuda-diseno.md]
estado: abierto
---
# CALI: calibración

**Qué:** grueso: la primera conversación lo divide en tickets (plan §6, «Tickets») y este se estrecha o pasa a `descartado`. La calibración de la confianza, y sus pantallas sobre las de PANT. Depende también de BUCL, que la tabla de partida no ponía: la regla CALI-2, «El bucle semanal compara la confianza con el acierto» (`features/calibracion.feature:40`), ejecuta el bucle semanal con `ejecutarBucle` (`tests/aceptacion/soporte/acciones.ts:196-197`), que es `sinImplementar` (`src/aplicacion/bucl/casos-de-bucle.ts:8`) y de BUCL, y `tests/aceptacion/pasos/calibracion.ts:19-21` lee su resultado. La alternativa es que CALI implemente esa parte de `ejecutarBucle` (`src/aplicacion/bucl/bucle.ts`): entonces se quita BUCL de `depende`, `bucl` pasa a depender de CALI y los dos tickets añaden `src/aplicacion/bucl/bucle.ts` y `aplicacion.ts` a `toca`. Lo decide el dueño al abrir este ticket. En los dos casos, al dividir el ticket, la regla CALI-2 va en un ticket aparte, que es el único que depende de BUCL: el resto de CALI no espera a BUCL. Antes va `cali-pasos`, que deja con pasos los escenarios que specs añadió al área después de su etapa 3.

**Hecho cuando:** `make cerrar-area A=CALI` da verde y el área está cerrada (plan §16), con `make check` en verde.

**Leer primero:** `features/calibracion.feature`; `tests/aceptacion/pasos/calibracion.ts`; `tests/aceptacion/soporte/acciones.ts` (`ejecutarBucleSemanal`); `src/aplicacion/bucl/bucle.ts`; `docs/areas/PANT.md`.

## Nombres de los objetivos (dueño, 07-12-2026)

CALI-8.3 y CALI-11.10 nombran el objetivo por su nombre corto. Los pone en verde este ticket, con la respuesta única de `mate-iconos-datos` («con qué nombre y con qué icono se enseña un objetivo») y con los pasos comunes de `tests/aceptacion/pasos/nombres-objetivos.ts` (`pant-pasos-iconos`); por eso depende también de esos dos. El ticket de los nombres en las pantallas, `pant-iconos-nombres`, no toca CALI («El ticket cali (recomendado)», en la entrevista de los tickets de iconos).
