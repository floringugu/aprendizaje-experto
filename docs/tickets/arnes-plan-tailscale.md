---
fase: impl
area: ARNES
depende: [pant-tailscale]
toca: [docs/plan.md, docs/tickets/arnes-plan-tailscale.md]
estado: abierto
---
# El plan dice que el móvil entra también desde fuera de casa, por Tailscale

**Qué:** pone al día las dos líneas de `docs/plan.md` que dicen que la aplicación solo se usa en la wifi de casa: la del servidor en §17 (`git grep -n "el móvil entra por la wifi de casa" -- docs/plan.md`) y el «Límite» de §17.5 (`git grep -n "el servidor no se abre fuera de ella" -- docs/plan.md`). Pasan a decir que el móvil entra por la wifi de casa o, desde fuera, por Tailscale, y que sin HTTPS el tráfico va sin cifrar solo dentro de casa: fuera va por el túnel cifrado de Tailscale, al que solo llegan los dispositivos del dueño. Lo que diga cada línea sale de lo que hizo `pant-tailscale` (su ticket y `docs/areas/PANT.md`, «Usarla fuera de casa»). No cambia ningún otro texto del plan.

**Hecho cuando:** las dos líneas dicen lo de `pant-tailscale`; `git grep -n -i "wifi de casa" -- docs/plan.md` no deja ninguna línea que diga que el servidor no se abre fuera de casa; `make check` da verde; y el dueño ha fusionado el PR, porque `docs/plan.md` tiene dueño.

**Leer primero:** `docs/plan.md`, solo las líneas de las dos búsquedas de «Qué» y el resto de §17.5 (`git grep -n "### 17.5" -- docs/plan.md`); `docs/tickets/pant-tailscale.md`; `docs/areas/PANT.md`, la sección «Usarla fuera de casa».

## Por qué

El §17.5 dice desde el 20-10-2026 que el servidor no se abre fuera de la wifi de casa (`docs/plan.md:1121`, a2c75f0). El dueño reabrió esa decisión el 07-12-2026 para usar la aplicación desde fuera de casa, y `pant-tailscale` la cambia en el código. Un ticket de producto no escribe en el plan (`CLAUDE.md`, «Tickets»): si una línea del plan deja de ser cierta, va a un ticket `ARNES`.

## Decisiones del dueño (07-12-2026)

1. **Se reabre el §17.5:** el servidor se abre a los dispositivos de Tailscale del dueño, además de la wifi de casa.
2. **En un ticket aparte del código:** así `pant-tailscale` se fusiona solo y la aplicación se puede usar fuera de casa sin esperar a este PR, que fusiona el dueño.
