---
fase: aceptacion
area: INST
depende: [specs-web-sin-practica, plan-acept-parametros]
toca: [tests/aceptacion/pasos/instrumentacion.ts, tests/aceptacion/pasos/instrumentacion-parametros.ts, tests/aceptacion/pasos/instrumentacion-registros.ts, tests/aceptacion/soporte/instrumentacion.ts, tests/aceptacion/soporte/csv.ts, tests/aceptacion/soporte/instrumentacion-parametros.ts, tests/aceptacion/soporte/escenario-instrumentacion.ts, src/aplicacion/inst/exportacion.ts, src/aplicacion/inst/casos-de-exportacion.ts, src/aplicacion/comun/aplicacion.ts, config/en-rojo/INST-5.*, docs/tickets/inst.md, docs/tickets/inst-acept-exportacion-app.md]
estado: hecho
---
# INST: pasos de la exportación desde la app del móvil (INST-2.3 y INST-2.4) y de los CSV de los parámetros (INST-5)

**Qué:** deja con pasos los dos escenarios que `specs-web-sin-practica` cambió o añadió en `features/instrumentacion.feature`: INST-2.3, que ahora dice «la persona abre la exportación de la app del móvil» (el paso `la persona abre la exportación`, `tests/aceptacion/pasos/instrumentacion.ts` (el paso `la persona abre la exportación de la app del móvil`), tiene que casar con ese texto) e INST-2.4, nuevo: la web del PC, abierta en el propio PC, no ofrece ninguna exportación ni enlace para descargar un CSV. Añade a `Aplicacion` lo que haga falta para preguntar qué ofrece la web, con `sinImplementar`. Los dos escenarios fallan en rojo y siguen en `config/en-rojo/`. Después de que se fusione `plan-acept-parametros`, añade los pasos de INST-5.1 a 5.5 (`asignaciones_parametros.csv`, `cambios_parametros.csv` y `pesos_fsrs.csv`), reusando los «Dado» del estado de los parámetros que escribe ese ticket: sin ellos la comprobación de la fase falla, porque INST no está cerrada y esos cinco escenarios no tienen pasos (ver «Decisiones del dueño»). Un solo PR de INST.

**Hecho cuando:** INST-2.3, INST-2.4 e INST-5.1 a 5.5 tienen todos sus pasos y fallan en rojo (`estado-aceptacion`), y la comprobación de la fase aceptacion en verde. Su impl lo cubrirá un ticket impl de INST que se diseña en la entrevista de los parámetros adaptativos (ver «Dudas»); `docs/tickets/inst.md` depende de este y lleva la decisión del dueño: la exportación es del móvil.

**Leer primero:** `features/instrumentacion.feature`, INST-2.3, 2.4 y 5.1 a 5.5; `tests/aceptacion/pasos/instrumentacion.ts` (el paso `la persona abre la exportación de la app del móvil`); `docs/tickets/inst.md`, «Decisiones del dueño»; `docs/tickets/specs-web-sin-practica.md`; `docs/tickets/plan-acept-parametros.md` y los pasos que deje.

## Por qué

INST está abierta y su aceptación (`inst-pasos`) está hecha, así que los escenarios cambiados y el nuevo de `specs-web-sin-practica` quedan sin pasos hasta que este ticket los escriba (plan §6, «Pendientes de un área cerrada»; el ticket specs crea uno de aceptación por área). El impl de INST-2.3, 2.4 y 5.1 a 5.5 va aparte: `docs/tickets/inst.md` solo nombra `listarExportaciones` y el ticket impl de INST-5 se diseña en la entrevista de los parámetros adaptativos (ver «Dudas»).

## Decisiones del dueño (12-12-2026)

- **PLAN primero, INST espera.** La comprobación de la fase de INST falla porque INST-5.1 a 5.5 no tienen pasos y sus pasos necesitan las firmas de los parámetros adaptativos (PLAN-5 a 9), que no existen. El ticket nuevo `plan-acept-parametros` escribe los pasos de PLAN-5 a 9 y esas firmas; este ticket espera a que se fusione y después añade los pasos de INST-5.1 a 5.5, reusando sus «Dado», y sube un solo PR de INST. Los otros tickets que faltan (la aceptación de AYUD-2.8 y los impl de PLAN-5 a 9, AYUD-2.8 e INST-5) los diseña el dueño en una entrevista.
- **Estado del carril.** Los pasos de INST-2.3 e INST-2.4 ya están commiteados (`0c712923`); el PR se abrió cuando `plan-acept-parametros` estuvo en `main` (PR #342).

## Dudas

**¿Quién escribe los pasos de INST-5.1 a INST-5.5, que dejan la comprobación de la fase en rojo y bloquean el push de este carril?** Respuesta (dueño, 12-12-2026): PLAN primero. Un ticket nuevo, `plan-acept-parametros`, escribe los pasos de PLAN-5 a 9 y las firmas de los parámetros adaptativos. Este ticket espera a que se fusione, y después añade los pasos de INST-5.1 a 5.5, reusando sus «Dado», y sube un solo PR de INST.
- **Hallazgo (resuelto: los pasos de INST-5 ya están escritos).** INST-2.3 y INST-2.4 ya tienen todos sus pasos y fallan por `sinImplementar`. Pero `make check-aceptacion` falla porque «@INST-5.1 a @INST-5.5 tienen pasos sin definir» (`features/instrumentacion.feature:329-358`): INST no está cerrada y esos cinco tienen su fichero en `config/en-rojo/`. Ningún ticket los cubre (`docs/tickets/specs-parametros-adaptativos.md:44`), y el hook del push niega el push y la creación del PR mientras falle la comprobación. Sus pasos dependen de las firmas de los parámetros adaptativos de PLAN-5 a PLAN-9, que no existen en `Aplicacion`.
- **Propuesta (recomendada).** Un ticket nuevo de PLAN con las firmas y los pasos, y este ticket detrás de él.
- **Alternativa.** Ampliar el `toca` de este ticket con los pasos de INST-5, inventando aquí las firmas de PLAN.

**¿Qué ticket impl cubre los tres CSV de INST-5 y `ofrecerDescargasEnLaWeb`?** Respuesta (dueño, 13-12-2026): la propuesta recomendada. En este PR, `docs/tickets/inst.md` pasa a `toca` de este ticket, lleva `inst-acept-exportacion-app` en su `depende` y su «Leer primero» apunta a la sección «Para el impl de INST» de este ticket. El ticket impl de INST-5 (los tres CSV y `ofrecerDescargasEnLaWeb`) no se crea aquí: se diseña en la entrevista de los parámetros adaptativos. `docs/tickets/inst.md` no depende de este ticket y su «Qué» solo nombra `listarExportaciones`; en `src/` no existe ninguno de los tres CSV de los parámetros. Este ticket y `specs-web-sin-practica` dicen que `inst.md` cubre el impl, pero `inst.md` no remite a ellos.
- **Propuesta (recomendada).** Un ticket impl de INST-5 que dependa de los impl de PLAN-6 a 8 y de este ticket, y `inst.md` con `inst-acept-exportacion-app` en `depende` y la sección «Para el impl de INST» en su «Leer primero». Va con la entrevista de los tickets impl que ya está pendiente.
- **Alternativa.** Ampliar `inst.md` con los tres CSV.

## Para el impl de INST (de la revisión de evidencia)

- **`ofrecerDescargasEnLaWeb`** (`src/aplicacion/inst/exportacion.ts`) es la firma que añadió este ticket para INST-2.4 y, por diseño, siempre devuelve la lista vacía. `docs/tickets/inst.md` solo nombra `listarExportaciones`: el ticket impl que se parta de él tiene que nombrarla también, o `make cerrar-area A=INST` se queda en rojo en INST-2.4.
- **`listarExportaciones` desde el PC.** El paso de INST-2.3 la pide con `mundo().listo()` (la `Aplicacion` del servidor del PC), porque `abrirAplicacionDelMovil` aún es `sinImplementar` y el núcleo es el mismo. Si el impl pone la exportación solo detrás de la app del móvil, el paso pasa a `abrirLaApp()`.
- **INST-2.4 no cubre la pantalla de Material.** El paso recorre Hoy, Progreso y Ajustes, las pantallas con modelo (`abrirPantalla` no tiene modelo para Material). Que Material tampoco ofrezca descargas lo ha de comprobar el test de interfaz del impl, en `src/interfaz`.
