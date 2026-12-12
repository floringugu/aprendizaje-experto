---
fase: impl
area: PANT
depende: [pant-acept-web-sin-practica, specs-web-sin-practica, movil-practica]
toca: [src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, src/aplicacion/comun/dependencias.ts, src/dominio/comun/unidades.ts, src/interfaz/, tests/unidad/aplicacion/pant/, tests/unidad/interfaz/, config/en-rojo/PANT-1.[124], package.json, package-lock.json, docs/areas/PANT.md, docs/tickets/pant-impl-sin-emparejamiento.md]
estado: abierto
---
# PANT: la web del PC solo responde desde el propio PC, sin QR ni cookie

**Qué:** implementa PANT-1.1, PANT-1.2 y PANT-1.4 como los deja `specs-web-sin-practica`. Quita `src/aplicacion/pant/emparejamiento.ts` y `casos-de-emparejamiento.ts`, las rutas `GET /emparejar` y `GET /entrar`, la cookie `dispositivo`, la página y los estilos del QR (`src/interfaz/qr.ts`, `publico/estilo/componentes/qr.css`) y los dos parámetros borrados (`bloqueo_emparejar_minutos`, `intentos_maximos_emparejar`) con lo que los lea, también el `dispositivo` que cada pantalla recibía ya comprobado. El servidor solo responde desde el propio PC. Pone al día las partes de `docs/areas/PANT.md` que cuentan el QR, la cookie y `/emparejar` (`git grep -n -i -E "emparej|qr|cookie" -- docs/areas/PANT.md`). No quita la práctica de la web: eso es `pant-impl-web-sin-practica`, que va detrás.

**Hecho cuando:** PANT-1.1, PANT-1.2 y PANT-1.4 pasan y salen de `config/en-rojo/`; `git grep -n -i -E "emparej|uqr|/entrar" -- src tests/unidad` no devuelve nada; `docs/areas/PANT.md` ya no describe el emparejamiento por QR, la cookie ni `/emparejar`; con `make check` en verde. PANT-1.3 y PANT-1.5 piden quitar la práctica de la web y los pasa a verde el ticket siguiente.

**Leer primero:** `features/pantallas.feature`, PANT-1.1, PANT-1.2 y PANT-1.4; `docs/areas/PANT.md` (`git grep -n -i "emparej" -- docs/areas/PANT.md`); `src/aplicacion/pant/emparejamiento.ts`; `src/interfaz/servidor-http.ts`, `src/interfaz/filtro.ts` y `src/interfaz/render/pantalla-web.ts`.

## Por qué

`specs-web-sin-practica` retiró el emparejamiento por QR, porque el móvil entra en Firebase (MOVI-1) y no en el PC. El plan §6, «Pendientes de un área cerrada», pide un ticket impl por cada área cerrada que cambia un ticket specs. Este ticket y `pant-impl-web-sin-practica` salen de dividir el único que había.

## Decisiones del dueño (12-12-2026)

- **Se divide en dos.** El ticket único tenía 11 rutas (13 con `uqr`). Del 22-10 al 11-12-2026, el 54 % de los tickets de 11 a 15 rutas acabaron en relevo. Este quita el emparejamiento; `pant-impl-web-sin-practica` quita la práctica.
- **Esperan a `movil-practica`.** El dueño practica hoy en esta web, también desde el móvil. Sin el emparejamiento no podría entrar desde el móvil, y sin la práctica de la web tampoco en el PC. Así no se queda sin practicar mientras la app del móvil no practica.
- **`uqr` la quita el dueño** con `npm uninstall uqr` en el carril de este ticket, como hizo con `firebase-admin`. Quien haga el ticket no cambia dependencias: si al llegar `uqr` sigue en `package.json`, lo apunta en «## Dudas» y sigue con el resto.

## Dudas

**¿Se quita también la dependencia `uqr`, que solo servía para dibujar el QR?** Respuesta (dueño, 12-12-2026): la quita el dueño en el carril de `pant-impl-sin-emparejamiento`.
- **Hallazgo.** `docs/areas/PANT.md:85` la eligió para el QR de `/emparejar`; sin emparejamiento no la usa nada. Quitarla cambia `package.json` y `package-lock.json`.
- **Propuesta (recomendada).** Quitarla en el mismo PR, que ya espera al dueño por tocar `package.json`.
- **Alternativa.** Dejarla hasta un ticket de dependencias.
