---
fase: impl
area: PANT
depende: [pant-acept-web-sin-practica, specs-web-sin-practica]
toca: [src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, src/dominio/comun/unidades.ts, src/interfaz/, tests/unidad/aplicacion/pant/, tests/unidad/interfaz/, config/en-rojo/PANT-*, config/alcance.json, docs/areas/PANT.md, docs/deuda-diseno.md, docs/tickets/pant-impl-web-sin-practica.md]
estado: abierto
---
# PANT: la web del PC solo se abre en el propio PC y no deja practicar

**Qué:** implementa PANT-1 y PANT-2 como los deja `specs-web-sin-practica`. Quita `src/aplicacion/pant/emparejamiento.ts` y `casos-de-emparejamiento.ts`, la ruta `GET /emparejar` y `GET /entrar`, la cookie `dispositivo`, la página y los estilos del QR (`src/interfaz/qr.ts`, `publico/estilo/componentes/qr.css`) y los dos parámetros borrados (`bloqueo_emparejar_minutos`, `intentos_maximos_emparejar`) con lo que los lea. El servidor solo responde desde el propio PC; la web no ofrece sesión de práctica, repasos, diagnóstico, bucle semanal, exploración, tareas, examen ni el experimento de releer; y no guarda una respuesta que no venga de la copia que sube el móvil. Pone al día `docs/areas/PANT.md`, que sigue contando el QR, la cookie y `/emparejar`. `docs/areas/MOVI.md` ya lo puso al día `specs-movil-2`.

**Hecho cuando:** los escenarios de PANT-1 y PANT-2 pasan y salen de `config/en-rojo/`; `make cerrar-area A=PANT` da verde; `docs/areas/PANT.md` ya no describe el emparejamiento por QR, y la deuda y la mutación de la mini área están anotadas; con `make check` en verde.

**Leer primero:** `features/pantallas.feature`, PANT-1 y PANT-2; `docs/areas/PANT.md`, secciones del servidor y de las pantallas (`git grep -n -i "emparej" -- docs/areas/PANT.md`); `src/aplicacion/pant/emparejamiento.ts`; `src/interfaz/servidor-http.ts` y `src/interfaz/filtro.ts`.

## Por qué

`specs-web-sin-practica` retiró el emparejamiento por QR y la práctica de la web, porque el móvil entra en Firebase y su copia sustituye a la del PC (MOVI-5.1). El plan §6, «Pendientes de un área cerrada», pide un ticket impl por cada área cerrada que cambia un ticket specs.

## Dudas

**¿Se quita también la dependencia `uqr`, que solo servía para dibujar el QR?** Respuesta: pendiente.
- **Hallazgo.** `docs/areas/PANT.md:85` la eligió para el QR de `/emparejar`; sin emparejamiento no la usa nada. Quitarla cambia `package.json` y `package-lock.json`.
- **Propuesta (recomendada).** Quitarla en el mismo PR, que ya espera al dueño por tocar `package.json`.
- **Alternativa.** Dejarla hasta un ticket de dependencias.
