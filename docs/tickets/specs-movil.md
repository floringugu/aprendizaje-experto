---
fase: specs
area: PANT
depende: []
toca: [features/movil.feature, docs/areas/MOVI.md, config/parametros/, docs/tickets/specs-movil.md, docs/tickets/movil-pasos.md, docs/tickets/movil-base.md, docs/tickets/movil-maquetas.md, docs/tickets/movil-servidor.md, docs/tickets/movil-practica.md, docs/tickets/arnes-version-movil.md]
estado: hecho
---
# PANT y MOVI: las reglas de la app del móvil, de la sincronización y de la entrada desde internet

**Qué:** abre el área MOVI con `features/movil.feature` y `docs/areas/MOVI.md` (con `docs/areas/plantilla.md`). Las reglas de la versión 1: emparejar la app con el QR del PC; practicar sin conexión con la lógica de siempre; mandar al PC una copia del progreso y recoger el material nuevo cuando lo ve; avisos locales de los repasos de hoy y del bucle semanal, programados en el móvil; y la entrada desde internet: solo se responde a la dirección pública de Funnel y a las de siempre, y se limitan los intentos de emparejar. Los números nuevos, como el límite de intentos, van a `config/parametros/` con su nivel de evidencia. El mismo PR sube los tickets MOVI que esperaban a que existiera el área: `movil-pasos`, `movil-base`, `movil-maquetas`, `movil-servidor`, `movil-practica` y `arnes-version-movil`, copiados del orquestador. El ticket va en el área PANT porque MOVI no existe hasta que este PR cree `features/movil.feature` (`problemaDeArea`, `scripts/arnes/comun/alcance.ts:198`), y PANT ya tiene el emparejamiento y la lista de direcciones.

**Hecho cuando:** `features/movil.feature` tiene sus escenarios con IDs `MOVI-n.m`; `docs/areas/MOVI.md` dice el mecanismo y las interfaces descartadas; `npm run tickets` da verde con los siete tickets; la comprobación de la fase specs da verde; y el PR espera al dueño, porque `features/` tiene dueño.

**Leer primero:** `docs/tickets/arnes-movil.md`, «## Decisiones del dueño»; `docs/areas/PANT.md:18-30` (el emparejamiento y la lista de direcciones); `features/pantallas.feature`, las reglas del emparejamiento (`git grep -n -i "emparej" -- features/pantallas.feature`); `docs/plan.md:1078`; y `docs/areas/plantilla.md`.

## Por qué

El dueño pidió el 08-12-2026 una app nativa que funcione sin conexión, desde cualquier red y con avisos en el móvil (`docs/tickets/arnes-movil.md`). Ninguna feature dice hoy cómo se sincroniza ni cómo se entra desde internet: `git grep -n -i -E "sincroniz|sin conexión" -- features/` no da reglas de esto.

## Decisiones del dueño (08-12-2026)

1. **Versión 1: practicar y sincronizar.** Hoy, la sesión de práctica, el bucle semanal, Ajustes, sincronizar y los avisos locales de repasos y bucle. Las tareas, el examen final y los avisos al instante de «Corrección lista» y «Borrador listo» quedan para la versión 2, con el servicio de avisos de Expo y Firebase.
2. **El progreso vive en el móvil**: el PC guarda una copia y no practica, y su web queda para añadir y revisar material.
3. **Para entrar desde internet, el emparejamiento de siempre más una revisión**: la dirección pública en la lista, un límite de intentos y una revisión de qué rutas se ven desde fuera. Sin contraseña.
4. **Un área MOVI para todo**: la sincronización, el trabajo sin conexión y los avisos, tanto del servidor como de la app.
5. Las decisiones 1 a 8 de `docs/tickets/arnes-movil.md`.

## Dudas

**¿La web del PC deja de dejar practicar, ahora o en la versión 2?** Respuesta: pendiente.
- **Hallazgo.** La decisión 2 dice que el PC guarda una copia y no practica, y MOVI-5.1 hace que la copia del móvil sustituya a la del PC. Pero la web del PC sigue dejando practicar (PANT, RECU, AYUD…, áreas cerradas) y guarda en el mismo `progreso.json`: lo que se practique en el PC entre dos sincronizaciones se pierde al sincronizar.
- **Propuesta (recomendada).** Dejar la web como está en esta versión y avisar en Ajustes y en la documentación de que, desde que se usa la app, se practica solo en el móvil. Un ticket specs aparte retira la práctica de la web cuando el dueño lo decida, porque cambia escenarios de áreas cerradas.
- **Alternativa.** Retirar ya la práctica de la web en este mismo carril: cambia `features/pantallas.feature` y otras, y reabre áreas cerradas.

**¿Con la dirección pública de Funnel, las direcciones de siempre dejan de dar datos?** Respuesta: pendiente.
- **Hallazgo.** El ticket dice «solo se responde a la dirección pública de Funnel y a las de siempre». Pero la dirección pública es el `ORIGEN` que ya existe (`docs/areas/PANT.md`, «Pantalla completa e HTTPS»), y con él la de casa y la de Tailscale mandan a la pública (301, sin datos): una sola dirección y un solo emparejamiento (plan §17.5, decisión del 08-12-2026).
- **Propuesta (recomendada).** MOVI-2 sigue lo que hay: con dirección pública, solo ella y el propio PC dan datos; sin ella, todo es como en PANT. No hace falta código nuevo para la dirección.
- **Alternativa.** Que la dirección de casa y la de Tailscale sigan dando datos además de la pública. Cada emparejamiento valdría para una sola dirección (la cookie es del `Host`), y el servidor tendría que dejar de redirigir.

**¿Los avisos nacen apagados y la persona elige la hora?** Respuesta: pendiente.
- **Hallazgo.** El ticket pide avisos locales de los repasos y del bucle, sin decir con qué hora ni si están encendidos al principio. El informe respalda el disparador fijo de inicio de sesión (sección 2.4), no una hora concreta.
- **Propuesta (recomendada).** MOVI-6: apagados al principio, y la persona los enciende y elige la hora en Ajustes; el permiso del sistema se pide entonces. Así no hay una hora por defecto sin respaldo ni un permiso que se pide al abrir.
- **Alternativa.** Encendidos desde el primer uso a una hora fija (por ejemplo, las 08:00), con el permiso pedido al abrir. Más avisos al principio y un número más sin evidencia.

**¿Cómo reutiliza la app los casos de uso de `src/aplicacion/` si `movil/` solo puede importar de `src/dominio/`?** Respuesta: pendiente.
- **Hallazgo.** La regla de capas de `docs/tickets/arnes-movil.md` (punto 5) deja a `movil/` importar solo `src/dominio/`. Los repasos del día, presentar un ítem y guardar al declarar la confianza (PANT-2.2) viven hoy en `src/aplicacion/` (por ejemplo `src/aplicacion/pant/pantalla-practica.ts` y `casos-de-pantallas.ts`). Copiarlos rompe «una sola copia de las reglas» (decisión 2 de `movil-base`).
- **Propuesta (recomendada).** Que `movil/` pueda importar también de `src/aplicacion/`, sin la parte que usa `node:fs` ni `node:http` (que ya entra por puertos), ajustando la regla de `arnes-movil` antes de `movil-practica`.
- **Alternativa.** Bajar a `src/dominio/` la parte pura de esos casos de uso, en un ticket impl previo a `movil-practica`. Mantiene la regla, pero toca áreas cerradas.
