---
fase: impl
area: MAST
depende: [mast-pasos-rangos, tare-examen-correccion]
toca: [src/dominio/mast/, src/aplicacion/mast/, src/aplicacion/comun/aplicacion.ts, src/aplicacion/comun/dependencias.ts, src/aplicacion/comun/parametros.ts, tests/unidad/dominio/mast/, tests/unidad/aplicacion/mast/, config/en-rojo/MAST-*, config/cerradas/MAST, docs/areas/MAST.md, docs/deuda-diseno.md, docs/tickets/mast-rangos.md]
estado: abierto
---
# MAST: el rango de cada objetivo, su nivel de Bronce y el rango del dominio

**Qué:** implementa MAST-9 a MAST-12 de `specs-rangos`. Una función de `src/dominio/mast/` da el rango de un objetivo en una fecha a partir de lo que ya se registra, sin guardar nada y sin CSV nuevo: sin intentos (el de exploración y las prepreguntas no cuentan), sin rango; con intentos y sin dominar, Bronce I, II o III según `corte_bronce_ii` y `corte_bronce_iii`; dominado, Plata; Oro tras la primera prueba de retención de `retencion_diferida_semanas` hecha con el objetivo aún dominado, y Diamante tras la última. Si deja de estar dominado vuelve a Bronce, y al dominarlo otra vez cuentan solo las pruebas posteriores (MAST-7.1). Otra da el rango del dominio: su fase, con Avanzado para `avanzado_experto` sin nivel experto y Experto con él (TARE-3), y sin rango en el diagnóstico. La aplicación lo expone para `bucl-rangos` y `pant-rangos`. Los intentos se cuentan como en MAST-1 (reintentos y reservados fuera).

**Hecho cuando:** MAST-9.1 a 9.7, 10.1 a 10.3, 11.1 a 11.3 y 12.1 a 12.3 pasan y sus ficheros salen de `config/en-rojo/`; el cálculo tiene tests unitarios con los bordes de los cortes (49 %, 50 %, 69 %, 70 %, 84 %, 85 %); la sección «## Diseño» de este ticket está escrita; `revisor-codigo` y `revisor-evidencia` han revisado lo de MAST; `make cerrar-area A=MAST` da verde; y `make check` da verde.

**Leer primero:** `features/dominio.feature:495-709`; `docs/tickets/mast-pasos-rangos.md`; `config/parametros/corte_bronce_ii.json` y `corte_bronce_iii.json`; `src/aplicacion/mast/criterio-dominio.ts` y `src/dominio/mast/acierto.ts` (el acierto sin ayuda); `docs/areas/MAST.md`, «Mecanismo»; el plan §6, «Pendientes de un área cerrada».

## Por qué

Decisiones 1 a 6 del dueño del 06-12-2026 (`docs/tickets/specs-rangos.md`). Depende de `tare-examen-correccion` porque el nivel experto (TARE-3.1) se calcula allí y MAST-12.1 lo necesita para dar Experto.
