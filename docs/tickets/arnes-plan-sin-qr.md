---
fase: impl
area: ARNES
depende: [specs-web-sin-practica]
toca: [docs/plan.md, docs/tickets/arnes-plan-sin-qr.md]
estado: abierto
---
# ARNES: el plan deja de contar el emparejamiento por QR

**Qué:** quita de `docs/plan.md` el emparejamiento por QR, que `specs-web-sin-practica` retiró de la spec: el §17.5, «Emparejamiento por QR», desde `docs/plan.md:1105` (sus viñetas del QR y de «sin emparejar, nadie más en la wifi puede entrar»; lo que siga valiendo de la instalación y el nombre de la app, que viven en la misma sección, se conserva con su título nuevo), y lo que diga lo mismo en otros sitios: la fila de «Interfaz» de `docs/plan.md:55`, la mención de la fila de `PANT` de `docs/plan.md:52`, y el punto 1 del §17.8, «Cómo se genera el QR» (`docs/plan.md:1204`). Cambia solo texto del plan.

**Hecho cuando:** `git grep -n -i -E "\bqr\b|empareja" -- docs/plan.md` no devuelve nada que cuente el emparejamiento como vigente (una mención histórica, con su fecha, puede quedar); ninguna referencia al §17.5 queda colgada (`git grep -n "17\.5" -- docs/ scripts/ .claude/`); y `make check` en verde.

**Leer primero:** `docs/plan.md:52`, `:55`, `:1105-1111` y `:1204`, sin leer el plan entero; `docs/tickets/specs-web-sin-practica.md`, «Decisiones del dueño» (decisión 1) y la duda sobre el plan; `docs/areas/MOVI.md`, «Dónde vive cada cosa», que cuenta cómo entra el móvil ahora (Firestore).

## Por qué

El dueño decidió el 11-12-2026 que la web solo se abre en el propio PC, y el 12-12-2026 (respuesta a la duda de `specs-web-sin-practica`) que el plan se pone al día en un ticket `ARNES` aparte, pequeño, que solo cambia texto. `docs/plan.md:55` y el §17.5 dicen lo contrario de la spec. Solo un carril `ARNES` escribe `docs/plan.md`.

## Decisiones del dueño (12-12-2026)

1. **Es un ticket aparte, pequeño, que solo cambia texto del plan.** No toca `docs/areas/PANT.md`, que pone al día `pant-impl-web-sin-practica`, ni `docs/areas/MOVI.md`.
