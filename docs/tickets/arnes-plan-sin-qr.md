---
fase: impl
area: ARNES
depende: [specs-web-sin-practica]
toca: [docs/plan.md, docs/tickets/arnes-plan-sin-qr.md]
estado: hecho
---
# ARNES: el plan deja de contar el emparejamiento por QR

**Qué:** quita de `docs/plan.md` el emparejamiento por QR, que `specs-web-sin-practica` retiró de la spec: el §17.5, «Emparejamiento por QR», desde `docs/plan.md:1105` (sus viñetas del QR y de «sin emparejar, nadie más en la wifi puede entrar»; lo que siga valiendo de la instalación y el nombre de la app, que viven en la misma sección, se conserva con su título nuevo), y lo que diga lo mismo en otros sitios: la fila de «Interfaz» de `docs/plan.md:55`, la mención de la fila de `PANT` de `docs/plan.md:52`, y el punto 1 del §17.8, «Cómo se genera el QR» (`docs/plan.md:1204`). Cambia solo texto del plan.

**Hecho cuando:** `git grep -n -i -E "\bqr\b|empareja" -- docs/plan.md` no devuelve nada que cuente el emparejamiento como vigente (una mención histórica, con su fecha, puede quedar); ninguna referencia al §17.5 queda colgada (`git grep -n "17\.5" -- docs/ scripts/ .claude/`); y `make check` en verde.

**Leer primero:** `docs/plan.md:52`, `:55`, `:1105-1111` y `:1204`, sin leer el plan entero; `docs/tickets/specs-web-sin-practica.md`, «Decisiones del dueño» (decisión 1) y la duda sobre el plan; `docs/areas/MOVI.md`, «Dónde vive cada cosa», que cuenta cómo entra el móvil ahora (Firestore).

## Por qué

El dueño decidió el 11-12-2026 que la web solo se abre en el propio PC, y el 12-12-2026 (respuesta a la duda de `specs-web-sin-practica`) que el plan se pone al día en un ticket `ARNES` aparte, pequeño, que solo cambia texto. `docs/plan.md:55` y el §17.5 dicen lo contrario de la spec. Solo un carril `ARNES` escribe `docs/plan.md`.

## Decisiones del dueño (12-12-2026)

1. **Es un ticket aparte, pequeño, que solo cambia texto del plan.** No toca `docs/areas/PANT.md`, que pone al día `pant-impl-web-sin-practica`, ni `docs/areas/MOVI.md`.

## Dudas

**¿Cómo instala un carril el `node_modules` de `movil/`, si el hook de dependencias niega la instalación limpia (`ci`) también dentro de `movil/`?** Respuesta (dueño, 13-12-2026): opción 1 (recomendada): se mantiene lo decidido el 08-12-2026, cada carril instala su `movil/node_modules` con la instalación limpia (`ci`) y `--prefix movil`. El dueño ya la ha ejecutado en este carril (13-12-2026). Se crea con la receta «Ticket nuevo» un ticket `ARNES` que reproduzca la orden negada y arregle la guardia.
- **Comprobación del carril (13-12-2026).** Al reproducirlo con `motivoDeLasDependencias` (`scripts/arnes/comun/dependencias-npm.ts`), la guardia deja pasar la orden sola (`--prefix movil`) y `cd movil && …` con la ruta relativa. Las dos órdenes negadas eran otras: una con la instalación y un subshell `( … )` en la misma línea, y una con `cd <ruta absoluta del carril>/movil && …`. El ticket nuevo, `arnes-guardia-ruta-movil`, trata la segunda; la primera es el comportamiento previsto (los subshells cambian dónde corre una orden).
- **Hallazgo.** `docs/plan.md` está hecho y `make check` pasa todo salvo el paso «movil-tipos» («movil/ no tiene node_modules»). El hook de dependencias niega la instalación limpia con `--prefix movil` y con `cd movil` («Ci … rehacen el node_modules compartido»), aunque `CLAUDE.md` (Dependencias) dice que se hace al abrir el carril, y el hook del envío a GitHub exige `make check` en verde. El cambio de este ticket es solo texto del plan y no afecta a `movil/`.
- **Propuesta (recomendada).** Que el dueño instale `movil/node_modules` en este carril (la instalación limpia con `--prefix movil`, desde `/home/florin/aprendizaje-experto-arnes-plan-sin-qr`) y reanude el carril, que entonces abre el PR; y un ticket `ARNES` que haga que el hook deje esa instalación dentro de `movil/`, como dice `CLAUDE.md`.
- **Alternativa.** Que `make abrir` instale `movil/node_modules` al abrir el carril.
