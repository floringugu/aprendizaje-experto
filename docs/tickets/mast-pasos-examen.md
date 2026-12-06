---
fase: aceptacion
area: MAST
depende: [tare-pasos-examen]
toca: [tests/aceptacion/pasos/dominio.ts, config/en-rojo/MAST-6.5, docs/tickets/mast-pasos-examen.md]
estado: abierto
---
# Paso de MAST-6.5: el nivel experto lo dan los exámenes finales

**Qué:** el paso nuevo de MAST-6.5, «la aplicación indica que el nivel experto lo dan los exámenes finales», en `tests/aceptacion/pasos/dominio.ts`. Comprueba que el nivel que devuelve `evaluarNivelExperto` lleva el aviso `nivel_experto_lo_dan_examenes_finales`, que deja `tare-pasos-examen` en `src/aplicacion/tare/tareas.ts` y `nivel-experto.ts`. Los demás pasos del escenario ya existen. Con el código de hoy, MAST-6.5 debería pasar: si pasa, borra `config/en-rojo/MAST-6.5`, y MAST se queda sin pendientes. Si no pasa, deja el fichero y explica en el PR qué falta, para un ticket impl de MAST.

**Hecho cuando:** MAST-6.5 tiene todos sus pasos; pasa y `config/en-rojo/MAST-6.5` está borrado, o falla por el código y el PR dice por qué; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/dominio.feature`, el escenario MAST-6.5 (`grep -n "@MAST-6.5" features/dominio.feature`); `tests/aceptacion/pasos/dominio.ts`; `tests/aceptacion/pasos/nivel-experto.ts` tal como lo deja `tare-pasos-examen`; `src/aplicacion/tare/nivel-experto.ts`.

## Por qué

`specs-examen-final` cambió el último paso de MAST-6.5, que remitía a las evaluaciones externas, y lo dejó como pendiente de MAST, que está cerrada (plan §6, «Pendientes de un área cerrada»). Depende de `tare-pasos-examen`, que cambia el código del aviso y quita el paso viejo.
