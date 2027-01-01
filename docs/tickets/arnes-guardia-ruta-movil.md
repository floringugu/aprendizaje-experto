---
fase: impl
area: ARNES
depende: []
toca: [scripts/arnes/comun/dependencias-npm.ts, tests/arnes/guardia-dependencias.test.ts, docs/tickets/arnes-guardia-ruta-movil.md]
estado: hecho
---
# ARNES: la guardia de dependencias deja instalar en `movil/` con `cd` a su ruta absoluta

**Qué:** `motivoDeLasDependencias` (`scripts/arnes/comun/dependencias-npm.ts`) solo reconoce `cd movil`, `cd ./movil` y `cd movil/` (`CD_A_MOVIL`, `:41`), así que niega `cd /home/florin/aprendizaje-experto-<carril>/movil && npm ci`, una orden que `CLAUDE.md` (Dependencias) permite. Que `CD_A_MOVIL` acepte también la ruta absoluta de `movil/` del checkout que recibe la función (`checkout` + `/movil`), con o sin barra final y con comillas. Cualquier otra ruta, también la de `movil/` de otro carril o de la carpeta principal, sigue negada. El texto de `MOTIVO` (`:71`) dice, además, cuáles son las órdenes que pasan, con `npm ci --prefix movil` entre ellas. Los subshells, como `npm ci --prefix movil && (make check)`, se siguen negando: es el comportamiento previsto de `ALTERA_EL_DIRECTORIO`.

**Hecho cuando:** `tests/arnes/guardia.test.ts` prueba que pasa `cd <checkout>/movil && npm ci` (con y sin barra final, entre comillas), y que se niegan `cd <otro checkout>/movil && npm ci` y `cd <checkout>/movil/../ && npm ci`; el test de `npm ci --prefix movil` sigue en verde; y `make check` en verde. Es un cambio del arnés: el PR espera el visto bueno del dueño.

**Leer primero:** `scripts/arnes/comun/dependencias-npm.ts:39-45` y `:83-113` (`CD_A_MOVIL`, `ES_MOVIL` y `motivoDeLasDependencias`); en `tests/arnes/guardia.test.ts`, los casos de `movil/` (`git grep -n "movil" -- tests/arnes/guardia.test.ts`).

## Por qué

El 13-12-2026, en el carril `arnes-plan-sin-qr`, `make check` falló en «movil-tipos» («movil/ no tiene node_modules»). La guardia negó dos órdenes: `npm ci --prefix movil 2>&1 | tail -3 && (make check 2>&1 | tail -8)` (el subshell `( … )`, previsto) y `cd /home/florin/aprendizaje-experto-arnes-plan-sin-qr/movil && npm ci 2>&1 | tail -3` (la ruta absoluta, que `CD_A_MOVIL` no reconoce). Con `motivoDeLasDependencias(<orden>, <checkout>)` se comprobó que `npm ci --prefix movil` sola y `cd movil && npm ci` pasan. El mensaje de la guardia no dice qué forma pasa, y el carril dio por negada la orden que `CLAUDE.md` le manda. El dueño decidió el 13-12-2026, en la duda de `arnes-plan-sin-qr`, mantener la decisión del 08-12-2026: cada carril instala su `movil/node_modules`.
