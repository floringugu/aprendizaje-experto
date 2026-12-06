---
fase: impl
area: INTE
depende: [PANT, mast-pasos-fase-avanzada, inte-pasos, inte-regla, ayud-autoexplicacion, recu-pasos-intercalada]
toca: [src/aplicacion/comun/sesiones.ts, src/aplicacion/recu/respuestas.ts, src/aplicacion/recu/practica.ts, src/aplicacion/inte/intercalado.ts, src/dominio/inte/, src/interfaz/pantallas/inte-*.ts, tests/unidad/interfaz/pantallas/inte-*.test.ts, tests/unidad/aplicacion/inte/intercalado*.test.ts, tests/unidad/aplicacion/recu/, tests/unidad/dominio/inte/, config/cerradas/INTE, config/en-rojo/INTE-*, docs/areas/INTE.md, docs/tickets/inte.md, docs/deuda-diseno.md]
estado: abierto
---
# INTE: conectar la regla del intercalado a la sesión y cerrar el área

**Qué:** estrechado el 06-12-2026 (tabla «Cómo se dividió» abajo). La sesión usa la regla de `inte-regla` (`src/dominio/inte/intercalado.ts`) en lugar de `sesionIntercalada` (`src/aplicacion/recu/practica.ts:70-95`, «lo mínimo para MAST»). Así salen del rojo INTE-1.1, 1.2, 2.1, 2.2, 4.1 y 5.1, y se borran sus ficheros de `config/en-rojo/`. Si alguna pantalla tiene que enseñar algo del intercalado, va en su propio fichero de `src/interfaz/pantallas/` (PANT, «Una pantalla por fichero»). Después, los pasos de cierre del plan §16 para INTE: `revisor-codigo`, `revisor-evidencia`, `make mutacion`, `docs/areas/INTE.md` con la plantilla de áreas (juntando la sección «## Diseño» de `inte-regla` y la suya), las partidas de INTE de `docs/deuda-diseno.md`, `make cerrar-area A=INTE` y `config/cerradas/INTE`.

**Hecho cuando:** no queda ningún fichero `INTE-*` en `config/en-rojo/`; `make cerrar-area A=INTE` y `make check` dan verde; `docs/areas/INTE.md` está escrito; y el PR que crea `config/cerradas/INTE` está fusionado por el dueño, porque esa carpeta tiene dueño (`.github/CODEOWNERS`).

**Leer primero:** `features/intercalado.feature`; la fila «Lo que entra del informe» del plan §0 (`docs/plan.md:70`, «Intercalado de un objetivo nuevo»); la sección «## Diseño» de `docs/tickets/inte-regla.md`; `tests/aceptacion/pasos/intercalado.ts`; `src/aplicacion/recu/practica.ts`; `src/dominio/comun/turnos.ts`; `docs/areas/PANT.md`.

## Por qué

`inte` era grueso: su «Qué» pedía dividirlo en la primera conversación (plan §6, «Tickets»). Comparte `sesiones.ts` y `practica.ts` con la cadena de AYUD (`ayud-primera-sesion` y `ayud-autoexplicacion`), así que su montaje espera a que AYUD termine con la sesión. La regla, que no comparte nada, va antes en `inte-regla`.

## Cómo se dividió (06-12-2026)

| Ticket | Qué hace | Espera además a |
|---|---|---|
| `inte-regla` | La regla del intercalado como función pura de `src/dominio/inte/`, con sus tests | nada |
| `inte` (este) | Conecta la regla a la sesión, saca del rojo los seis escenarios y cierra el área | `inte-regla` y `ayud-autoexplicacion` |

`inte-regla` puede tener carril ya. `inte` va después.

## Decisiones del dueño (06-12-2026)

1. **La regla ya, el montaje luego.** `inte-regla` escribe la regla ahora; este ticket la conecta cuando `ayud-autoexplicacion` deje de tocar la sesión.
2. **El último PR de este ticket cierra INTE**, y lo fusiona el dueño.
3. **Un grupo pedido fuera de la fase se rechaza.** Si se pide una sesión de un grupo de parecidas y la regla no da mezcla (fuera de la fase de intercalado o sin objetivos dominados), la aplicación la rechaza con un motivo claro. El paso de RECU-6.8 que pide el grupo en novato lo arregla `recu-pasos-intercalada`.

## Dudas

**¿Qué debe hacer la sesión cuando la persona pide un grupo de parecidas fuera de la fase de intercalado, o con objetivos sin dominar?** Respuesta (dueño, 06-12-2026): rechazar la petición fuera de la fase; el paso de RECU-6.8 lo arregla `recu-pasos-intercalada`.
- **Hallazgo.** Los escenarios RECU-6.8 (`features/recuperacion.feature:349`, pasos en `tests/aceptacion/pasos/reintentos.ts:278-284`) piden una sesión del grupo G1 con la persona en novato y sin ningún objetivo dominado, y esperan que se acepte. La regla de `inte-regla` devuelve la lista vacía en esa situación (INTE-1.1 y INTE-4.1), así que rechazar la petición rompe esos dos escenarios, que pasan hoy. Los pasos de aceptación no se tocan en este carril.
- **Propuesta (recomendada, ya aplicada en `src/aplicacion/recu/practica.ts`).** Si la regla no da mezcla, el grupo pedido se presenta por bloques de categoría, sin mezclar, con los reservados sin responder al final, y la sesión sale con `intercalada: false`. La práctica sin petición concreta (INTE-1.1, INTE-1.2) usa la regla tal cual. Es lo más cercano al comportamiento de antes que no finge una mezcla fuera de la fase.
- **Alternativa.** Rechazar el grupo fuera de la fase («aún no toca intercalar»). Es más fiel a INTE-1, pero obliga a cambiar los pasos de RECU-6.8 (carril de aceptación) para que dominen un objetivo y pongan la fase antes de pedir el grupo.
