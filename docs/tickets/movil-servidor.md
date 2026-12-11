---
fase: impl
area: MOVI
depende: [specs-movil, movil-pasos]
toca: [src/, tests/unidad/, config/en-rojo/MOVI-*, docs/areas/MOVI.md, docs/areas/PANT.md, docs/deuda-diseno.md, docs/tickets/movil-servidor.md]
estado: abierto
---
# MOVI: el servidor del PC para la app (sincronizar, emparejar y entrar desde internet)

**Qué:** lo que el PC necesita para la app: recibir y guardar la copia del progreso que manda el móvil; mandarle el material nuevo; emparejar la app con el QR de siempre; aceptar la dirección pública de Tailscale Funnel en la lista de direcciones (`docs/areas/PANT.md:29`); y limitar los intentos de emparejar. Revisa qué rutas se ven desde internet y lo escribe en `docs/areas/MOVI.md`. Los comandos de Funnel los lanza el dueño: el ticket se los deja en un bloque `sh`, y primero se prueba que Funnel funciona en modo usuario, sin sudo.

**Hecho cuando:** los escenarios MOVI del servidor salen de `config/en-rojo/`; hay tests unitarios de lo nuevo; `make check` da verde; y el PR solo toca la lista blanca y se fusiona solo. Si Funnel no funciona sin sudo, se dice en «## Dudas» con los comandos que el dueño lanzaría.

**Leer primero:** `features/movil.feature`; `docs/areas/MOVI.md`; `docs/areas/PANT.md:18-32` (el emparejamiento, la lista de direcciones y `/emparejar`); `src/interfaz/servidor.ts`; y la memoria del servicio: `docs/plan.md:1078`.

## Por qué

La app guarda el progreso en el móvil y sincroniza con el PC (decisión 2 de `docs/tickets/arnes-movil.md`), y hoy el servidor solo acepta la wifi de casa y Tailscale (`docs/areas/PANT.md:29`).

## Decisiones del dueño (08-12-2026)

1. **Tailscale Funnel**, que ya está instalado; si no funciona sin sudo, Cloudflare Tunnel con dominio. Los comandos con sudo los lanza el dueño.
2. **El emparejamiento de siempre más una revisión**, sin contraseña.
