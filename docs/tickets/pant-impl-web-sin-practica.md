---
fase: impl
area: PANT
depende: [pant-impl-sin-emparejamiento]
toca: [src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, src/dominio/comun/unidades.ts, src/interfaz/, tests/unidad/aplicacion/pant/, tests/unidad/interfaz/, config/en-rojo/PANT-*, docs/areas/PANT.md, docs/deuda-diseno.md, docs/tickets/pant-impl-web-sin-practica.md]
estado: abierto
---
# PANT: la web del PC no deja practicar

**Qué:** implementa PANT-1.3, PANT-1.5 y PANT-2 como los deja `specs-web-sin-practica`; PANT-1.1, PANT-1.2 y PANT-1.4, y el emparejamiento, los quitó `pant-impl-sin-emparejamiento`. La web no ofrece sesión de práctica, repasos, diagnóstico, bucle semanal, exploración, tareas, examen ni el experimento de releer; y no guarda una respuesta que no venga de la copia que sube el móvil. Pone al día el resto de `docs/areas/PANT.md`, que sigue contando la práctica en la web, y cierra la mini área con `make cerrar-area A=PANT`. `docs/areas/MOVI.md` ya lo puso al día `specs-movil-2`.

**Hecho cuando:** los escenarios de PANT-1.3, PANT-1.5 y PANT-2 pasan y salen de `config/en-rojo/`, sin ningún `PANT-*` allí; `make cerrar-area A=PANT` da verde; `docs/areas/PANT.md` ya no describe la práctica en la web, y la deuda y la mutación de la mini área están anotadas; con `make check` en verde.

**Leer primero:** `features/pantallas.feature`, PANT-1.3, PANT-1.5 y PANT-2; `docs/areas/PANT.md`, secciones de las pantallas y de «Mecanismo» (`git grep -n -i -E "practica|sesión" -- docs/areas/PANT.md`); `src/interfaz/pantallas/pant-practica.ts`, `bucl-bucle.ts` y `tare-examen.ts`; `src/aplicacion/pant/pantallas.ts`.

## Por qué

`specs-web-sin-practica` retiró la práctica de la web, porque la copia que sube el móvil sustituye a la del PC (MOVI-5.1) y lo que se practicara en el PC entre dos sincronizaciones se perdería. El plan §6, «Pendientes de un área cerrada», pide un ticket impl por cada área cerrada que cambia un ticket specs.

## Decisiones del dueño (12-12-2026)

- **Se divide en dos.** El ticket único tenía 11 rutas (13 con `uqr`). Del 22-10 al 11-12-2026, el 54 % de los tickets de 11 a 15 rutas acabaron en relevo. Este quita la práctica; `pant-impl-sin-emparejamiento`, que va antes, quita el emparejamiento.
- **Esperan a `movil-practica`.** El dueño practica hoy en esta web, también desde el móvil. Sin el emparejamiento no podría entrar desde el móvil, y sin la práctica de la web tampoco en el PC. Así no se queda sin practicar mientras la app del móvil no practica. Este ticket la espera porque depende de `pant-impl-sin-emparejamiento`, que depende de `movil-practica`.
- **`uqr` la quita el dueño** con el comando de desinstalar de npm en el carril de `pant-impl-sin-emparejamiento`, como hizo con `firebase-admin`. Quien haga este ticket no cambia dependencias.
