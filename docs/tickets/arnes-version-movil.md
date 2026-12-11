---
fase: impl
area: ARNES
depende: [movil-practica]
toca: [Makefile, scripts/arnes/version-movil.ts, scripts/arnes/comun/, tests/arnes/, .gitignore, CLAUDE.md, docs/plan.md, docs/tickets/arnes-version-movil.md]
estado: abierto
---
# ARNES: `make version` compila el APK en el PC y copia el código limpio a `aprendizaje-experto-app`

**Qué:** `make version V=<x.y.z>`, que lanza el dueño: compila y firma el APK de Android en su PC, con la clave de firma fuera del repositorio; etiqueta la versión; copia el código limpio al repositorio `aprendizaje-experto-app` (la app, la web y el servicio del PC, la lógica, las reglas de Firestore, sus tests y un README con los pasos para crear el propio proyecto de Firebase; sin tickets, documentación interna, `CLAUDE.md`, el arnés, `google-services.json` ni la clave de la cuenta de servicio); y sube el APK a las Releases de ese repositorio. El ticket deja escritos los comandos que instala el dueño (Java y el SDK de Android) y cómo hacer la copia de seguridad de la clave.

**Hecho cuando:** un test del script prueba qué entra y qué no en la copia limpia, con un árbol de prueba que lleva un `google-services.json` y una clave de cuenta de servicio de mentira que no deben salir; `make version` en seco (sin subir nada) da el árbol limpio y el APK firmado; `make check` da verde; y el PR espera al dueño, porque toca rutas con dueño.

**Leer primero:** `docs/tickets/arnes-movil.md`, decisiones 5 y 7; el `Makefile`; y `docs/areas/MOVI.md`.

## Por qué

El dueño quiere seguir trabajando en este repositorio y publicar en GitHub, para quien quiera, una copia limpia con el APK (decisión 5 de `docs/tickets/arnes-movil.md`).

## Decisiones del dueño (08-12-2026)

1. **Un script en cada versión**: se trabaja siempre aquí, y cada versión etiquetada copia el código limpio al repositorio nuevo, con el APK en sus Releases.
2. **El repositorio limpio lleva la app y el servidor**, todo lo necesario para usarla: la app, la web del PC, la lógica, los tests y un README. _(11-12-2026: «el servidor» es la web y el servicio del PC que oye la cola de Firestore. Cada persona necesita su propio proyecto de Firebase, su PC y su suscripción: decisión 6 de `docs/tickets/specs-movil.md`.)_
3. **Se compila en el PC del dueño**, no en la nube de Expo. El dueño instala Java y el SDK de Android.
4. **El repositorio limpio se llama `aprendizaje-experto-app`.**
