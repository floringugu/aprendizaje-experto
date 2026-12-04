---
fase: impl
area: PANT
depende: [pant-pasos, MAST, plan, mate-num-borrador, mate-primer-release]
toca: [src/infraestructura/comun/ficheros-en-disco.ts, src/infraestructura/comun/reloj-del-sistema.ts, src/infraestructura/mate/temporizador-del-sistema.ts, src/infraestructura/mate/libreoffice-en-pc.ts, src/infraestructura/mate/web-con-fetch.ts, src/infraestructura/mate/claude-code-en-pc.ts, src/infraestructura/comun/parametros-en-disco.ts, tests/unidad/infraestructura/comun/, tests/unidad/infraestructura/mate/, docs/tickets/pant-adaptadores.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: los adaptadores de los puertos en `src/infraestructura/`

**Qué:** los adaptadores del apartado «Adaptadores» del «Mecanismo» de `docs/areas/PANT.md`: `Ficheros` en disco sobre la carpeta de datos (escribe a un temporal y renombra, y **rechaza las rutas que salen de la carpeta**: `..`, absolutas y enlaces simbólicos, la defensa que `mate-mesa-y-dominio` dejó a PANT), el reloj y el temporizador del sistema, LibreOffice (`soffice --headless --convert-to pdf`), la web con `fetch` (solo `http` y `https`, con plazo, tamaño máximo y redirecciones limitadas), Claude Code (`claude auth login`, `claude auth status --json` y el `RedactorIa` con `claude -p` en las condiciones de MATE) y el lector de `config/parametros/`, que lee en cada llamada. Decide qué devuelve `leerIa` sin sesión de Claude Code (abajo). Sale del ticket `pant`, que se dividió el 30-11-2026, y hereda sus dependencias. No toca `src/aplicacion/`: los adaptadores los compone `pant-servidor`.

**Hecho cuando:** cada adaptador tiene sus pruebas en `tests/unidad/infraestructura/<área>/`, con carpetas temporales y, para `soffice` y `claude`, un ejecutable de pega en el `PATH`; la decisión sobre `leerIa` está escrita en «## Decisiones» de este ticket, y `make check` da verde.

**Leer primero:** «Adaptadores» y «Cómo se prueban las pantallas», punto 3, en `docs/areas/PANT.md`; `src/aplicacion/comun/puertos.ts` y `src/aplicacion/comun/dependencias.ts`; `redactarBorrador` en `src/aplicacion/mate/material.ts` (el comentario de `leerIa`, hacia la línea 314); `docs/tickets/mate-mesa-y-dominio.md`, «Las opciones descartadas»; `src/infraestructura/plan/planificador-fsrs.ts`, el primer adaptador, como modelo.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). Los adaptadores no dependen de la deuda que paga `pant` ni de las pantallas, y `knip` ya los ve por sus pruebas, como a `planificador-fsrs.ts`, así que este carril puede ir en paralelo con los demás de PANT.

## `leerIa` sin sesión

`Dependencias.leerIa` es síncrono, y `ClaudeCode.estado()` no. La propuesta: el adaptador de Claude Code guarda en memoria si hay sesión, al arrancar y después de cada inicio de sesión o consulta del estado, y da una lectura síncrona; la composición (`pant-servidor`) pone `leerIa: () => (haySesion() ? redactor : undefined)`. Así sale el aviso de MATE-2.4 y `src/aplicacion/` no cambia. Si al leer `redactarBorrador` hace falta la otra salida (que `redactarBorrador` traduzca un fallo de `redactar` a un rechazo), va a un ticket nuevo que depende de `pant`, porque `material.ts` está en su `toca`.
