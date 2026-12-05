---
fase: impl
area: PANT
depende: [pant-pasos, MAST, plan, mate-num-borrador, mate-primer-release]
toca: [src/dominio/comun/unidades.ts, src/aplicacion/pant/emparejamiento.ts, src/aplicacion/pant/casos-de-emparejamiento.ts, src/aplicacion/pant/preferencias.ts, src/aplicacion/pant/casos-de-preferencias.ts, src/aplicacion/pant/pantallas.ts, src/aplicacion/pant/casos-de-pantallas.ts, tests/unidad/aplicacion/pant/, docs/tickets/pant-emparejamiento.md, docs/deuda-diseno.md]
estado: hecho
---
# PANT: emparejar el móvil y guardar las preferencias (PANT-1 y PANT-3)

**Qué:** los casos de uso de PANT que no tocan el estado de la persona, según «Las capas» del «Mecanismo» de `docs/areas/PANT.md`: `abrirEmparejamiento` y `emparejar` (clave de 128 bits, una sola viva, comparada en tiempo constante y gastada; token de 256 bits, con solo su hash SHA-256 en `dispositivos.json`); `consultarPreferencias` y `cambiarPreferencias` sobre `preferencias.json`, con un valor por defecto por campo; y `abrirPantalla` como puerta, que rechaza sin dispositivo emparejado y arma el modelo de Ajustes. Los modelos de Hoy y de Sesión de práctica son de `pant-pantallas`. Sale del ticket `pant` (dividido el 30-11-2026) y hereda sus dependencias. Va en paralelo con `pant`, `pant-adaptadores` y `pant-cliente`.

**Hecho cuando:** PANT-1.1 a PANT-1.5 y PANT-3.1 dan verde; PANT-3.2 también si `pant-persistencia` ya está en `main` (si no, falla solo en el reinicio, que es `abrirAplicacion`); las pruebas unitarias cubren la clave gastada, la sustituida y un `preferencias.json` con un campo no válido, y `make check` da verde.

**Leer primero:** «Las capas» en `docs/areas/PANT.md`; `features/pantallas.feature`, reglas PANT-1 y PANT-3; `src/aplicacion/pant/emparejamiento.ts`, `preferencias.ts` y `pantallas.ts`, con sus firmas; `tests/aceptacion/pasos/pantallas.ts`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). Estos casos de uso viven en ficheros propios, que ni la deuda de `pant` ni la persistencia tocan, así que pueden ir a la vez.

## Cómo quedó

- Constantes nuevas en `src/dominio/comun/unidades.ts` (`BYTES_DE_LA_CLAVE_DE_EMPAREJAMIENTO`, `BYTES_DEL_TOKEN_DE_DISPOSITIVO`), porque `src/` no admite números sueltos; por eso entra en el `toca`.
- `dispositivoEmparejado` (en `emparejamiento.ts`) y `leerPreferencias` (en `preferencias.ts`) leen su fichero en cada llamada; los usa `abrirPantalla`, y los usará el servidor. Un `dispositivos.json` o un `preferencias.json` ilegible no tumba nada: vale como vacío, o por defecto.
- Los escenarios de PANT-1 y PANT-3.1 siguen en rojo en este carril con «Sin implementar», aunque sus casos de uso ya funcionan: el `Before` de `@PANT` pone `persistente`, y entonces la persona 0 sale de `abrirAplicacion`, que es de `pant-persistencia`. Con `abrirAplicacion` sustituida a mano por `crearAplicacion` (sin commitear), dan verde PANT-1.1 a 1.5, PANT-3.1 y PANT-3.2; solo fallan PANT-2.1 y PANT-2.2. Quien cierre `pant-persistencia` debe comprobar que esos escenarios dan verde.
