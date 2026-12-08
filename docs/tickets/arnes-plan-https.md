---
fase: impl
area: ARNES
depende: [arnes-plan-tailscale]
toca: [docs/plan.md, docs/tickets/arnes-plan-https.md]
estado: abierto
---
# El plan dice que la app va por HTTPS con Tailscale y se instala a pantalla completa como «Periciapp»

**Qué:** pone al día `docs/plan.md` con las decisiones del dueño del 08-12-2026 de `docs/tickets/pant-pantalla-completa.md`. En §17.5, el «Límite: sin HTTPS…» pasa a decir que la app se sirve por HTTPS con `tailscale serve`, en `https://<nombre>.<red>.ts.net` y con un certificado válido; que la dirección vieja lleva a la nueva; y que el móvil la instala a pantalla completa con el nombre «Periciapp». Cambia también lo que diga lo contrario en otras secciones; búscalo con `git grep -n -i -E "https|instalar|nombre de la app" -- docs/plan.md`. Cada cambio cita el ticket y su fecha, como hizo `arnes-plan-tailscale`. No toca nada más.

**Hecho cuando:** ninguna línea de `docs/plan.md` contradice esas decisiones; `npm run tickets` y `make check` dan verde; y el PR está abierto sin fusión automática, porque `docs/plan.md` tiene dueño y lo fusiona él.

**Leer primero:** `docs/plan.md:1117-1125` (§17.5); el PR #259 (`gh pr diff 259`), que cambió esas mismas líneas el 07-12-2026 y sirve de modelo; «## Decisiones del dueño (08-12-2026)» de `docs/tickets/pant-pantalla-completa.md`.

## Por qué

`docs/plan.md:1121` dice «sin HTTPS», y el dueño lo reabrió el 08-12-2026 (`pant-pantalla-completa`, decisión 1). Si el plan no se cambia, contradice al ticket. Solo un ticket ARNES puede tocar `docs/plan.md` (`docs/tickets/_plantilla.md`).

## Decisiones del dueño (08-12-2026)

1. **El plan se pone al día en este ticket ARNES aparte, y lo fusiona el dueño.** El ticket de la app no espera por este («Ticket ARNES aparte (recomendado)»).
