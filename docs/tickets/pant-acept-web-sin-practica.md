---
fase: aceptacion
area: PANT
depende: [specs-web-sin-practica]
toca: [tests/aceptacion/pasos/pantallas.ts, tests/aceptacion/soporte/pantalla-abierta.ts, tests/aceptacion/soporte/escenario-pantallas.ts, tests/aceptacion/soporte/acciones-de-temas.ts, src/aplicacion/pant/casos-de-pantallas.ts, src/aplicacion/pant/casos-de-la-web.ts, src/aplicacion/pant/la-web.ts, src/aplicacion/pant/pantallas.ts, src/aplicacion/pant/emparejamiento.ts, src/aplicacion/comun/aplicacion.ts, tests/aceptacion/pasos/pantallas-web.ts, tests/aceptacion/pasos/rangos-pant.ts, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/soporte/comprobar.ts, tests/aceptacion/soporte/externos.ts, tests/aceptacion/pasos/pantallas-aviso.ts, docs/tickets/pant-acept-web-sin-practica.md]
estado: hecho
---
# PANT: pasos de «la web del PC no deja practicar» (PANT-1.1 a 1.5 y PANT-2.1 a 2.3)

**Qué:** deja con pasos los escenarios que `specs-web-sin-practica` cambió en `features/pantallas.feature`: PANT-1.1 a 1.5 (la web solo se abre en el propio PC, un dispositivo que no es el PC no ve nada, la web no ofrece ninguna forma de practicar, abrir las pantallas no cambia el progreso y el servidor no guarda una respuesta que le llegue) y PANT-2.1 a 2.3 (la copia del progreso que sube el móvil). Quita o reescribe los pasos del emparejamiento por QR de `tests/aceptacion/pasos/pantallas.ts` y sus soportes, y añade las firmas que hagan falta en `Aplicacion`, con `sinImplementar`. Los escenarios fallan en rojo y siguen en `config/en-rojo/`.

**Hecho cuando:** PANT-1.1 a 1.5 y PANT-2.1 a 2.3 tienen todos sus pasos y fallan en rojo (`estado-aceptacion`), ninguna regresión de las áreas cerradas, y la comprobación de la fase aceptacion en verde.

**Leer primero:** `features/pantallas.feature`, PANT-1 y PANT-2; `tests/aceptacion/pasos/pantallas.ts` (los pasos del QR, `:44` y siguientes); `tests/aceptacion/soporte/pantalla-abierta.ts`; `docs/tickets/specs-web-sin-practica.md`.

## Por qué

`specs-web-sin-practica` reutiliza los IDs PANT-1.1 a 1.5 con contenido nuevo y los escenarios de PANT-1 y PANT-2 están en `config/en-rojo/`: sus pasos de hoy hablan del QR y de la clave de un solo uso, que ya no existen en la spec. El plan §6, «Pendientes de un área cerrada», pide un ticket de aceptación por cada área que cambia un ticket specs.

## Dudas

**¿Cómo se modela en los pasos «un dispositivo que no es el propio PC» y «la web no ofrece práctica»?** Respuesta (dueño, 12-12-2026): se deja así; `pant-impl-sin-emparejamiento` y `pant-impl-web-sin-practica` lo implementan tal cual y, si la interfaz HTTP pide otra forma, lo cambian con su propio ticket de aceptación.
- **Hallazgo.** La spec (`features/pantallas.feature`, PANT-1.2 y PANT-1.3) no dice por qué interfaz se pide algo al servidor. Este ticket lo inventó: `abrirPantalla` recibe `desde: 'propio_pc' | 'otro_dispositivo'` (`src/aplicacion/pant/pantallas.ts`, provisional junto a `dispositivo`) y se rechaza con la causa `otro_dispositivo`; y `CasosDeLaWeb` (`src/aplicacion/pant/la-web.ts`) tiene `pedirPracticaEnLaWeb` y `recibirRespuestaEnLaWeb`, que solo rechazan con la causa `practica_en_la_app` y no escriben nada.
- **Propuesta (recomendada).** Dejarlo así: `pant-impl-sin-emparejamiento` y `pant-impl-web-sin-practica` lo implementan tal cual y, si la interfaz real (HTTP) pide otra forma, lo cambian entonces con su propio ticket de aceptación.
- **Alternativa.** Que el impl quite `dispositivo` y deje `desde` como único modo de distinguir el origen; la propuesta ya lo supone, solo cambia el orden de los tickets.

**¿Cómo se modela la copia del progreso que sube el móvil y la app del móvil en PANT-2?** Respuesta (dueño, 12-12-2026): se mantiene; un ticket specs de MOVI dirá cómo llega la copia al PC (lo diseña el orquestador con el dueño más adelante), y los impl de PANT y de MOVI lo confirman o lo cambian al implementarlo.
- **Hallazgo.** La copia es el texto de `progreso.json` de la persona 0 (`subirCopiaDelProgreso`, `src/aplicacion/pant/la-web.ts`), y «la app» de PANT-2.2 y PANT-2.3 es `abrirAplicacionDelMovil` (`src/aplicacion/comun/aplicacion.ts`) sobre los mismos ficheros de prueba. `movil-pasos` prueba contra la lógica, no contra la app, así que no hay otro modelo con el que contrastarlo. Además, MOVI-5 y MOVI-5.1 (`features/movil.feature`) solo hablan de la copia en la nube: ningún escenario hace que el PC reciba la copia del móvil ni que esta sustituya a la del PC, que es lo que suponen PANT-2.1 a 2.3.
- **Propuesta (recomendada).** Mantenerlo (y que un ticket specs de MOVI diga cómo llega la copia al PC) y que los impl de PANT y de MOVI (`movil-servidor`, `movil-practica`) lo confirmen o lo cambien al implementarlo.
- **Alternativa.** Esperar a `movil-pasos` y rehacer estos pasos con su modelo de la app; retrasa el ticket sin cambiar los escenarios en rojo.
