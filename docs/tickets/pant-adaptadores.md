---
fase: impl
area: PANT
depende: [pant-pasos, MAST, plan, mate-num-borrador, mate-primer-release]
toca: [src/infraestructura/comun/ficheros-en-disco.ts, src/infraestructura/comun/reloj-del-sistema.ts, src/infraestructura/mate/temporizador-del-sistema.ts, src/infraestructura/mate/libreoffice-en-pc.ts, src/infraestructura/mate/web-con-fetch.ts, src/infraestructura/mate/claude-code-en-pc.ts, src/infraestructura/comun/parametros-en-disco.ts, src/dominio/comun/unidades.ts, tests/unidad/infraestructura/comun/, tests/unidad/infraestructura/mate/, docs/tickets/pant-adaptadores.md, docs/deuda-diseno.md]
estado: hecho
---
# PANT: los adaptadores de los puertos en `src/infraestructura/`

**Qué:** los adaptadores del apartado «Adaptadores» del «Mecanismo» de `docs/areas/PANT.md`: `Ficheros` en disco sobre la carpeta de datos (escribe a un temporal y renombra, y **rechaza las rutas que salen de la carpeta**: `..`, absolutas y enlaces simbólicos, la defensa que `mate-mesa-y-dominio` dejó a PANT), el reloj y el temporizador del sistema, LibreOffice (`soffice --headless --convert-to pdf`), la web con `fetch` (solo `http` y `https`, con plazo, tamaño máximo y redirecciones limitadas), Claude Code (`claude auth login`, `claude auth status --json` y el `RedactorIa` con `claude -p` en las condiciones de MATE) y el lector de `config/parametros/`, que lee en cada llamada. Decide qué devuelve `leerIa` sin sesión de Claude Code (abajo). Sale del ticket `pant`, que se dividió el 30-11-2026, y hereda sus dependencias. No toca `src/aplicacion/`: los adaptadores los compone `pant-servidor`.

**Hecho cuando:** cada adaptador tiene sus pruebas en `tests/unidad/infraestructura/<área>/`, con carpetas temporales y, para `soffice` y `claude`, un ejecutable de pega en el `PATH`; la decisión sobre `leerIa` está escrita en «## Decisiones del dueño (05-12-2026)» de este ticket, y `make check` da verde.

**Leer primero:** «Adaptadores» y «Cómo se prueban las pantallas», punto 3, en `docs/areas/PANT.md`; `src/aplicacion/comun/puertos.ts` y `src/aplicacion/comun/dependencias.ts`; `redactarBorrador` en `src/aplicacion/mate/material.ts` (el comentario de `leerIa`, hacia la línea 314); `docs/tickets/mate-mesa-y-dominio.md`, «Las opciones descartadas»; `src/infraestructura/plan/planificador-fsrs.ts`, el primer adaptador, como modelo.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). Los adaptadores no dependen de la deuda que paga `pant` ni de las pantallas, y `knip` ya los ve por sus pruebas, como a `planificador-fsrs.ts`, así que este carril puede ir en paralelo con los demás de PANT.

## `leerIa` sin sesión

`Dependencias.leerIa` es síncrono, y `ClaudeCode.estado()` no. La propuesta, que el dueño aceptó (abajo): el adaptador de Claude Code guarda en memoria si hay sesión, al arrancar y después de cada inicio de sesión o consulta del estado, y da una lectura síncrona; la composición (`pant-servidor`) pone `leerIa: () => (haySesion() ? redactor : undefined)`. Así sale el aviso de MATE-2.4 y `src/aplicacion/` no cambia.

## Decisiones del dueño (05-12-2026)

1. **`leerIa` sin sesión de Claude Code: estado en memoria, la propuesta del ticket.** `crearClaudeCodeEnPc` (`src/infraestructura/mate/claude-code-en-pc.ts`) devuelve un `ClaudeCode` con dos cosas más: `haySesion(): boolean`, síncrono, y `redactor: RedactorIa`. `haySesion()` empieza en `false` y cambia con cada `estado()` (también cuando falla o no encuentra el programa: entonces es `false`) y cuando un inicio de sesión termina con éxito, justo antes del evento `terminado`. La composición (`pant-servidor`) llama a `estado()` una vez al arrancar y pone `leerIa: () => (claude.haySesion() ? claude.redactor : undefined)`. *Por qué:* `leerIa` es síncrono y `estado()` no; así sale el aviso de MATE-2.4 (`sin_ia`) cuando no hay sesión, y `src/aplicacion/` no cambia, ni `redactarBorrador`, que está en el `toca` de `pant`. *Descartado:* que `redactarBorrador` traduzca un fallo de `redactar` a un rechazo; si hiciera falta, iría a un ticket nuevo que dependa de `pant`. Decidido por el dueño el 05-12-2026.

## Lo que hay que saber de la implementación

- **A mano al cerrar el área** (`pant-cierre`): la expresión que detecta que `claude auth login` pide el código (`PIDE_CODIGO`, en `claude-code-en-pc.ts`) está escrita de la documentación y no contrastada con la CLI real, y `claude -p` con `--json-schema` y `Read` solo se probó con un texto pequeño (devuelve `structured_output`). LibreOffice y Claude Code reales se prueban entonces.
- Las constantes técnicas (plazos, 50 MiB, 5 redirecciones) están en `src/dominio/comun/unidades.ts`, por eso entra en el `toca`.
- La deuda nueva, D-PANT-2: dos formas de lanzar y cortar procesos.
