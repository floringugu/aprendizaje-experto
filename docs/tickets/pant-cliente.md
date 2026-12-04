---
fase: impl
area: PANT
depende: [pant-pasos, MAST, plan, mate-num-borrador, mate-primer-release]
toca: [src/interfaz/cliente/, tests/unidad/interfaz/cliente/, tsconfig.json, knip.json, .dependency-cruiser.cjs, eslint.config.js, stryker.config.json, package.json, docs/tickets/pant-cliente.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: el código del navegador en TypeScript, con su lint, `knip`, capas y mutación

**Qué:** la decisión 2 del «Mecanismo» de `docs/areas/PANT.md`: `src/interfaz/cliente/` con su `tsconfig.json` (biblioteca `dom`), que el `tsconfig.json` raíz excluye y el script `tipos` de `package.json` también pasa; `src/interfaz/cliente/principal.ts` como entrada de `knip`; la regla `cliente-aislado` en `.dependency-cruiser.cjs`; `src/interfaz/cliente/constantes.ts` con las constantes de §17.3 y §17.4 y la misma excepción de ESLint que `src/dominio/comun/unidades.ts`; `stryker.config.json` muta `src/interfaz`, salvo `servidor.ts` y `principal.ts`. La lógica del cliente va en funciones puras sin DOM: el gesto de la hoja (§17.3) y la elección del tema. Sale del ticket `pant` (dividido el 30-11-2026) y hereda sus dependencias. Toca configuración con dueño, así que su PR espera tu visto bueno.

**Hecho cuando:** las funciones puras tienen sus pruebas en `tests/unidad/interfaz/cliente/`; un import del cliente a `node:` o a otra capa lo niega `dependency-cruiser` (comprobado a mano con un fichero que luego se borra); un número suelto fuera de `constantes.ts` lo niega ESLint, y `make check` da verde.

**Leer primero:** «Decisiones que pide §17.8», punto 2, en `docs/areas/PANT.md`; el plan §17.3 y §17.4 (`git grep -n "^### 17.3" -- docs/plan.md`); `tsconfig.json`, `knip.json`, `.dependency-cruiser.cjs`, `eslint.config.js` y `stryker.config.json`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). La configuración de la decisión 2 no depende de la deuda ni del servidor, y conviene que esté antes de `pant-servidor`, que sirve estos módulos quitándoles los tipos, y de `pant-pantallas`, cuyo código entra en la mutación. Lleva `package.json`, igual que `pant-servidor`: por eso ese va después.
