---
fase: specs
area: PANT
depende: []
toca: [features/pantallas.feature, features/ayuda.feature, features/bucle.feature, features/calibracion.feature, features/diagnostico.feature, features/dominio.feature, features/instrumentacion.feature, features/intercalado.feature, features/planificador.feature, features/recuperacion.feature, features/tareas.feature, config/en-rojo/, docs/tickets/specs-web-sin-practica.md]
estado: abierto
---
# PANT: la web del PC deja de dejar practicar y queda para añadir y revisar material

**Qué:** cambia las features de la web del PC para que no deje practicar: ni la sesión de práctica, ni los repasos del día, ni el diagnóstico, ni el bucle semanal se hacen en el PC, porque el progreso vive en el móvil y la copia que sube el móvil sustituye a la del PC (MOVI-5.1). La web queda para añadir y revisar material (MATE) y, si sigue haciendo falta, para lo que enseñe del progreso sin escribirlo. Decide, con el dueño, qué pasa con el emparejamiento con el QR de PANT-1 ahora que el móvil entra en Firebase (MOVI-1) y no en el PC. Las reglas de práctica siguen valiendo, porque el móvil practica con ellas (MOVI-4): cambian las que dicen que eso pasa en la web del PC. Búscalas con `git grep -n -i -E "web|pantalla|servidor" -- features/` y deja el resto igual; `features/movil.feature` y `features/material.feature` no son de este ticket. Cambia escenarios de áreas cerradas (PANT, RECU, AYUD, PLAN, BUCL…), así que el PR espera al dueño y pone al día `config/en-rojo/` con los escenarios nuevos, como hizo el PR de PLAN, AYUD e INST (`git log --oneline -- config/en-rojo/ | head`).

**Hecho cuando:** ninguna feature deja practicar en la web del PC; las que dicen qué enseña la web del progreso lo dicen sin escribirlo; los escenarios nuevos o cambiados están en `config/en-rojo/`; `npm run tickets` y la comprobación de la fase specs dan verde; y el PR espera al dueño, porque toca `features/`.

**Leer primero:** la duda «¿La web del PC deja de dejar practicar…?» de `docs/tickets/specs-movil.md` y su respuesta; `features/movil.feature`, MOVI-1 y MOVI-5; `features/pantallas.feature`, PANT-1 y PANT-2; y `docs/areas/MOVI.md`, «Dónde vive cada cosa».

## Por qué

El dueño respondió el 11-12-2026 a la duda 1 de `docs/tickets/specs-movil.md`: retirar ya la práctica de la web. Si no, lo que se practique en el PC entre dos sincronizaciones se pierde al sincronizar, porque la copia del móvil sustituye a la del PC (MOVI-5.1) y la web guarda en el mismo `progreso.json` (PANT-2).
