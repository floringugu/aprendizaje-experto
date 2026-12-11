---
fase: impl
area: MOVI
depende: [specs-movil, movil-pasos, arnes-movil]
toca: [src/, tests/unidad/, firebase/, config/en-rojo/MOVI-*, docs/areas/MOVI.md, docs/deuda-diseno.md, docs/tickets/movil-servidor.md]
estado: abierto
---
# MOVI: el servicio del PC, que oye la cola de la IA en Firestore, hace las peticiones y publica el material

**Qué:** el servicio que corre en el PC del dueño y abre él la conexión con Firebase Firestore, con `firebase-admin` y la cuenta de servicio, sin escuchar en ningún puerto. Oye en tiempo real la cola de peticiones a la IA; al arrancar, hace las que esperaban, de la más antigua a la más nueva; reclama cada una antes de hacerla, para que tenga un solo resultado, y rehace al arrancar las que dejó a medias. Hace cada petición con el adaptador de la IA de siempre (`claude -p`, plan §17.8) y deja en la nube el resultado o el error; un tipo que no conoce no llega a la IA. En la versión 1 el único tipo es corregir una pregunta abierta, que devuelve las correcciones de RECU-7, no el intento (duda «¿Qué peticiones de IA entran en la versión 1?» de `specs-movil`). Publica en la nube el material aprobado (`contenido/<dominio>.json`) al arrancar y al aprobarse algo, nunca los borradores. Todo lo de Firestore entra por un puerto, para probar la lógica con un doble en memoria. Escribe también las reglas de seguridad de Firestore en `firebase/firestore.rules`, como diga la duda de las reglas de `specs-movil`. Antes de empezar, el carril le enseña al dueño «## Pasos del dueño» y espera a que los haga.

**Hecho cuando:** los escenarios de MOVI-1, MOVI-2, MOVI-5.4, MOVI-5.10 y MOVI-5.11 salen de `config/en-rojo/`; hay tests unitarios de lo nuevo; el servicio arranca en el PC del dueño contra su proyecto de Firebase y corrige una pregunta abierta pedida desde la consola de Firebase; y `make check` da verde. Si `firebase/` tiene dueño en CODEOWNERS (lo decide `arnes-movil`), el PR espera su visto bueno y no lleva la fusión automática; si no, se fusiona solo.

**Leer primero:** «## Decisiones del dueño (11-12-2026)» y «## Dudas» de `docs/tickets/specs-movil.md`; `features/movil.feature`, MOVI-1, MOVI-2 y MOVI-5; `docs/areas/MOVI.md`, «La cola de la IA» y «El material»; `features/recuperacion.feature`, RECU-7; y el adaptador de la IA de MATE y RECU (`git grep -n "claude" -- src/infraestructura/`).

## Por qué

Con la arquitectura del 11-12-2026, el móvil no llega al PC: deja sus peticiones en la nube, y alguien tiene que hacerlas con la suscripción del dueño (decisión 2 de `docs/tickets/specs-movil.md`). Spark no deja desplegar Cloud Functions (decisión 1), así que ese alguien es el PC.

## Decisiones del dueño (08-12-2026)

1. **Tailscale Funnel**, que ya está instalado; si no funciona sin sudo, Cloudflare Tunnel con dominio. Los comandos con sudo los lanza el dueño. _(Sustituida el 11-12-2026: sin Funnel ni puertos abiertos.)_
2. **El emparejamiento de siempre más una revisión**, sin contraseña. _(Sustituida el 11-12-2026: la app y el PC entran en Firebase; cómo, en la primera duda nueva de `specs-movil`.)_

## Decisiones del dueño (11-12-2026)

Las de `docs/tickets/specs-movil.md`. Aquí cuentan sobre todo la 2 (el servicio abre la conexión, oye la cola y deja el resultado), la 3 (ningún puerto abierto) y la 6 (el servicio podrá pasar a un servidor sin tocar la app: no da por hecho que corre en el mismo PC que la web, y lee la ruta de la cuenta de servicio de la configuración).

## Pasos del dueño

Los que salgan de la duda «¿Qué pasos hace el dueño en la consola de Firebase…?» de `docs/tickets/specs-movil.md`. Con la propuesta: crear el proyecto en Spark, Firestore en `eur3`, Google en Authentication, la app Android con su SHA-1 y `google-services.json`, la clave de la cuenta de servicio en `~/.config/aprendizaje-experto/firebase-servicio.json` con `chmod 600`, y desplegar las reglas. El carril los escribe aquí con los comandos en un bloque `sh` antes de empezar.
