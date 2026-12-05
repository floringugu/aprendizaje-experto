---
fase: impl
area: PANT
depende: [pant-adaptadores, pant-persistencia, pant-emparejamiento, pant-cliente]
toca: [src/interfaz/*.ts, src/interfaz/publico/, tests/unidad/interfaz/*.ts, package.json, package-lock.json, docs/tickets/pant-servidor.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: el servidor `node:http`, con el QR y su seguridad

**Qué:** «El servidor» del «Mecanismo» de `docs/areas/PANT.md`. `src/interfaz/servidor.ts` es la raíz de composición: lee `DATOS`, `PUERTO` y `DIRECCION`, compone las `Dependencias` con los adaptadores, llama a `abrirAplicacion` (si `progreso.json` está mal, no arranca y dice qué fichero revisar) y escucha en `::`. Lleva el filtro de direcciones (función pura, también para `::ffff:…`), el `Host` permitido (421), `GET /emparejar` solo desde loopback con el QR en SVG (`src/interfaz/qr.ts`, con `uqr` 0.1.3 fijada exacta en `dependencies`), `GET /entrar` con la cookie `dispositivo` (`HttpOnly`, `SameSite=Lax`, un año) o el 403, los ficheros estáticos sin emparejar (Selawik con su `LICENSE.txt` en `src/interfaz/publico/fuentes/` y los módulos del cliente sin tipos, con `module.stripTypeScriptTypes`), las cabeceras, `Origin` en cada `POST` y el enlace de `/emparejar` en la terminal al arrancar. Las páginas pasan por `abrirPantalla`; su HTML es de `pant-pantallas`. Sale del ticket `pant` (dividido el 30-11-2026). Lleva `package.json`, así que su PR espera tu visto bueno.

**Hecho cuando:** las pruebas del servidor real en un puerto libre, con `fetch`, cubren la lista de «Cómo se prueban las pantallas», punto 2, salvo el HTML y la accesibilidad (cookie `Lax`, 303, 403 sin datos, `/emparejar` solo desde loopback, el filtro, el 421, `Origin`, cabeceras, estáticos sin emparejar y un módulo del cliente que sale sin tipos); hay un script de `package.json` que arranca el servidor, y `make check` da verde.

**Leer primero:** «Cómo funciona por dentro» y «Cómo se prueban las pantallas» en `docs/areas/PANT.md`; el plan §17.5 (`git grep -n "^### 17.5" -- docs/plan.md`); la decisión sobre `leerIa` en `docs/tickets/pant-adaptadores.md`; `src/aplicacion/comun/aplicacion.ts`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). El servidor compone lo que hacen los otros cuatro tickets de los que depende, así que va después de ellos.

## Dudas

**¿Quién instala `uqr` 0.1.3 en este carril?** Respuesta (dueño, 05-12-2026): la instaló el dueño en el carril con el bloque del relevo.

- **Hallazgo.** El hook de Bash (`scripts/arnes/comun/guardia.ts`, «Las dependencias las cambia el dueño») niega las órdenes de instalar de `npm`, también con `--save-exact` y `uqr@0.1.3`, aunque el Mecanismo de `docs/areas/PANT.md` (decisión 1, aprobada el 31-10-2026) ya la elige. Sin ella `qr.ts` no compila (`tsc`, `lint`, `knip` y `depcruise` fallan solo por eso) y el PR no puede abrirse. El carril no edita `package.json` a mano para rodear el hook.
- **Propuesta (recomendada).** El dueño ejecuta en el carril el bloque `sh` del relevo (quitar el enlace `node_modules`, `npm ci` y la instalación exacta de `uqr@0.1.3`); después, `make check` y el PR salen del carril sin más cambios. `qr.ts` y `qr.test.ts` ya se comprobaron contra el paquete real de `uqr` 0.1.3 desde `/tmp` (7 pruebas en verde).
- **Alternativa.** Que el hook deje pasar la instalación exacta de un paquete y versión que estén en el «Mecanismo» del área: es un cambio del arnés y va a un ticket nuevo `ARNES`.
