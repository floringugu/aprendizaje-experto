---
fase: specs
area: MAST
depende: []
toca: [features/dominio.feature, config/en-rojo/MAST-*, docs/cobertura-investigacion.md, docs/tickets/specs-rangos-casos.md, docs/tickets/mast-pasos-rangos-casos.md]
estado: hecho
---
# MAST-9 y MAST-10 dicen tres casos de los rangos que hoy no cubren, y sus citas, lo que dice el informe

**Qué:** escribe en la especificación lo que `mast-rangos` hizo en tres casos que la spec no decía, sin cambiar el comportamiento: (1) una prueba de retención hecha tarde, saltándose la primera, o con una sola semana en `retencion_diferida_semanas`, ya da Diamante, con cualquier intento de contexto `retencion`, completo o no, como en el paso 2 del bucle (MAST-8.6); (2) un objetivo con intentos pero sin acierto medido tiene Bronce I, y tras suspender un examen final (TARE-5) un objetivo no dominado cuyos intentos son todos anteriores se queda sin rango. Son escenarios nuevos en MAST-9 y MAST-10 de `features/dominio.feature`. Si sus pasos no existen, van a `config/en-rojo/` y este ticket crea el ticket aceptacion `mast-pasos-rangos-casos` que los escribe. (3) Rebaja la redacción de las citas a lo que dicen las líneas del informe: «premiarían esperar o practicar» de MAST-10 (`docs/investigacion.md:162`, una correlación de r = −0,06) y «señala qué repasar» de MAST-11 (`docs/investigacion.md:111`, que trata del feedback rico). Añade la advertencia de `docs/investigacion.md:113` (Kluger y DeNisi) sobre el feedback centrado en el yo, que un rango puede ser.

**Hecho cuando:** los dos casos tienen sus escenarios en MAST-9 y MAST-10 con su etiqueta de evidencia o `@extrapolacion`; las citas de MAST-10 y MAST-11 dicen solo lo que dicen sus líneas y recogen la 113; `docs/cobertura-investigacion.md` sigue al día; `mast-pasos-rangos-casos` existe si hace falta; `npm run tickets` y `make check-specs` dan verde; y el dueño ha fusionado el PR, porque `features/` tiene dueño.

**Leer primero:** `features/dominio.feature:495-676` (MAST-9 a MAST-11); `docs/investigacion.md:109-115` y `:160-164`; la sección «## Dudas» de `docs/tickets/mast-rangos.md`, con las respuestas del dueño; `docs/tickets/specs-rangos.md`, «Decisiones del dueño», que no se reabren; `src/dominio/mast/rangos.ts:55-90` y `src/aplicacion/mast/rangos.ts:50-65`, para escribir los casos como funcionan.

## Por qué

`mast-rangos` encontró tres huecos y los dejó en sus dudas 1 a 3 (`docs/tickets/mast-rangos.md`, «## Dudas», 07-12-2026). Los dos primeros son casos que el código ya resuelve, pero la spec no dice cómo (`src/dominio/mast/rangos.ts:60-68` y `:75-86`; `src/aplicacion/mast/rangos.ts:57-59`). El tercero: las citas de MAST-10 y MAST-11 afirman más de lo que respaldan las líneas 162 y 111 del informe.

## Decisiones del dueño (07-12-2026)

1. **El código se queda; la spec lo dice:** los casos 1 y 2 se escriben como funcionan hoy. Se descartó exigir una prueba en cada ventana para llegar a Diamante y conservar Bronce I tras un examen suspendido, porque reabría decisiones de `specs-rangos` (06-12-2026).
2. **Las citas se rebajan:** MAST-10 y MAST-11 dicen solo lo que dicen sus líneas, y recogen la advertencia de la 113.
3. **Los cortes mal ordenados no se validan por ahora** (duda 4 de `mast-rangos`): si pasa, un ticket aparte validará todas las cifras al leer la configuración. No es de este ticket.

## Notas

- Escenarios nuevos: MAST-9.8 (saltándose la primera prueba), 9.9 (prueba tarde), 9.10 (una sola semana), 9.11 (intento de retención incompleto), 9.12 (examen final suspendido, sin rango) y MAST-10.4 (Bronce I sin acierto medido). Con los pasos que ya hay y el código de `main` pasan todos menos el 9.11.
- MAST-9.11 no tiene paso (ninguno responde una parte de la prueba de retención): está en `config/en-rojo/MAST-9.11` y lo cierra el ticket `mast-pasos-rangos-casos`. Con un paso temporal, que no se ha guardado, el escenario pasó con el código de `main`.
- MAST-9.10 fija la semana única con «las semanas de retención diferida configuradas son 2», no con «se cambia el parámetro … a 2»: este último paso escribe un número suelto, y `parametroListaNumerica` lo rechaza (`src/aplicacion/comun/parametros.ts:20`). Es un límite del paso `cambio`, no del código de los rangos.
- Citas: MAST-10 deja de atribuir al informe que los días o los intentos «premiarían esperar o practicar»; dice que es decisión del autor y recoge lo que trae la línea 162 (r = −0,06, correlación). MAST-11 deja de atribuirle «señala qué repasar» y recoge la línea 111 (feedback rico) y la 113 (Kluger y DeNisi). La fila 5 de `docs/cobertura-investigacion.md` sigue lo mismo. Ningún valor de `config/parametros/` cambia.
