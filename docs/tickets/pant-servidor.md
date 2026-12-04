---
fase: impl
area: PANT
depende: [pant-adaptadores, pant-persistencia, pant-emparejamiento, pant-cliente]
toca: [src/interfaz/*.ts, src/interfaz/publico/, tests/unidad/interfaz/*.test.ts, package.json, package-lock.json, docs/tickets/pant-servidor.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: el servidor `node:http`, con el QR y su seguridad

**Qué:** «El servidor» del «Mecanismo» de `docs/areas/PANT.md`. `src/interfaz/servidor.ts` es la raíz de composición: lee `DATOS`, `PUERTO` y `DIRECCION`, compone las `Dependencias` con los adaptadores, llama a `abrirAplicacion` (si `progreso.json` está mal, no arranca y dice qué fichero revisar) y escucha en `::`. Lleva el filtro de direcciones (función pura, también para `::ffff:…`), el `Host` permitido (421), `GET /emparejar` solo desde loopback con el QR en SVG (`src/interfaz/qr.ts`, con `uqr` 0.1.3 fijada exacta en `dependencies`), `GET /entrar` con la cookie `dispositivo` (`HttpOnly`, `SameSite=Lax`, un año) o el 403, los ficheros estáticos sin emparejar (Selawik con su `LICENSE.txt` en `src/interfaz/publico/fuentes/` y los módulos del cliente sin tipos, con `module.stripTypeScriptTypes`), las cabeceras, `Origin` en cada `POST` y el enlace de `/emparejar` en la terminal al arrancar. Las páginas pasan por `abrirPantalla`; su HTML es de `pant-pantallas`. Sale del ticket `pant` (dividido el 30-11-2026). Lleva `package.json`, así que su PR espera tu visto bueno.

**Hecho cuando:** las pruebas del servidor real en un puerto libre, con `fetch`, cubren la lista de «Cómo se prueban las pantallas», punto 2, salvo el HTML y la accesibilidad (cookie `Lax`, 303, 403 sin datos, `/emparejar` solo desde loopback, el filtro, el 421, `Origin`, cabeceras, estáticos sin emparejar y un módulo del cliente que sale sin tipos); hay un script de `package.json` que arranca el servidor, y `make check` da verde.

**Leer primero:** «Cómo funciona por dentro» y «Cómo se prueban las pantallas» en `docs/areas/PANT.md`; el plan §17.5 (`git grep -n "^### 17.5" -- docs/plan.md`); la decisión sobre `leerIa` en `docs/tickets/pant-adaptadores.md`; `src/aplicacion/comun/aplicacion.ts`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). El servidor compone lo que hacen los otros cuatro tickets de los que depende, así que va después de ellos.
