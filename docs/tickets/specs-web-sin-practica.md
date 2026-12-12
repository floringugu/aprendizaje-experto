---
fase: specs
area: PANT
depende: []
toca: [features/pantallas.feature, features/ayuda.feature, features/bucle.feature, features/calibracion.feature, features/diagnostico.feature, features/dominio.feature, features/instrumentacion.feature, features/intercalado.feature, features/planificador.feature, features/recuperacion.feature, features/tareas.feature, config/en-rojo/, config/parametros/bloqueo_emparejar_minutos.json, config/parametros/intentos_maximos_emparejar.json, docs/tickets/inst.md, docs/tickets/specs-web-sin-practica.md, docs/tickets/arnes-plan-sin-qr.md, docs/tickets/pant-acept-web-sin-practica.md, docs/tickets/pant-impl-web-sin-practica.md, docs/tickets/pant-impl-sin-emparejamiento.md, docs/tickets/inst-acept-exportacion-app.md, docs/tickets/cali-acept-experimento-app.md]
estado: hecho
---
# PANT: la web del PC deja de dejar practicar y queda para añadir y revisar material

**Qué:** cambia las features de la web del PC para que no deje practicar: ni la sesión de práctica, ni los repasos del día, ni el diagnóstico, ni el bucle semanal se hacen en el PC, porque el progreso vive en el móvil y la copia que sube el móvil sustituye a la del PC (MOVI-5.1). La web queda para añadir y revisar material (MATE) y, si sigue haciendo falta, para lo que enseñe del progreso sin escribirlo. Decide, con el dueño, qué pasa con el emparejamiento con el QR de PANT-1 ahora que el móvil entra en Firebase (MOVI-1) y no en el PC. Las reglas de práctica siguen valiendo, porque el móvil practica con ellas (MOVI-4): cambian las que dicen que eso pasa en la web del PC. Búscalas con `git grep -n -i -E "web|pantalla|servidor" -- features/` y deja el resto igual; `features/movil.feature` y `features/material.feature` no son de este ticket. Cambia escenarios de áreas cerradas (PANT, RECU, AYUD, PLAN, BUCL…), así que el PR espera al dueño y pone al día `config/en-rojo/` con los escenarios nuevos, como hizo el PR de PLAN, AYUD e INST (`git log --oneline -- config/en-rojo/ | head`).

**Hecho cuando:** ninguna feature deja practicar en la web del PC; las que dicen qué enseña la web del progreso lo dicen sin escribirlo; los escenarios nuevos o cambiados están en `config/en-rojo/`; `npm run tickets` y la comprobación de la fase specs dan verde; y el PR espera al dueño, porque toca `features/`.

**Leer primero:** la duda «¿La web del PC deja de dejar practicar…?» de `docs/tickets/specs-movil.md` y su respuesta; `features/movil.feature`, MOVI-1 y MOVI-5; `features/pantallas.feature`, PANT-1 y PANT-2; y `docs/areas/MOVI.md`, «Dónde vive cada cosa».

## Por qué

El dueño respondió el 11-12-2026 a la duda 1 de `docs/tickets/specs-movil.md`: retirar ya la práctica de la web. Si no, lo que se practique en el PC entre dos sincronizaciones se pierde al sincronizar, porque la copia del móvil sustituye a la del PC (MOVI-5.1) y la web guarda en el mismo `progreso.json` (PANT-2).

## Decisiones del dueño (11-12-2026)

1. **El emparejamiento con QR de PANT-1 se quita: la web solo se abre en el propio PC.** El móvil entra en Firebase con la cuenta de Google (MOVI-1) y no habla con el PC; la web ya solo sirve para añadir material, así que no hace falta abrirla desde otro dispositivo. Se retiran las reglas y los escenarios del emparejamiento (PANT-1; los IDs 1.1 a 1.5 se reutilizan con su contenido nuevo, para no dejar citas colgando en `src/` y `tests/unidad/`) y lo que dependía de él: el bloqueo tras intentos fallidos y sus dos parámetros, `bloqueo_emparejar_minutos` e `intentos_maximos_emparejar`.
2. **Los CSV de la instrumentación se exportan desde la app del móvil, no desde la web del PC.** `features/instrumentacion.feature` lo dice así. La regla de MOVI y la pantalla del móvil no son de este ticket (`features/movil.feature` está en el carril de `specs-movil`): las añadirá el ticket `specs-racha-constancia`. `docs/tickets/inst.md` lleva la decisión, para que su división la tenga en cuenta.
3. **Los borradores del material se revisan y aprueban en el móvil** (respuesta del dueño en `docs/tickets/specs-movil.md`, que llega con el PR de `specs-movil-2`). `features/material.feature` no es de este ticket y no se toca.

## Hecho en este PR

- `features/pantallas.feature`: PANT-1 pasa a «La web solo se abre en el propio PC y no deja practicar» (1.1 a 1.5, que reutilizan los IDs del QR con contenido nuevo: así `src/` y `tests/unidad/` no citan IDs que ya no existen, y `cobertura-ids` sigue sin colgar). PANT-2 pasa a la copia del progreso que sube el móvil (2.1) y deja 2.2 y 2.3, las reglas de guardado de cada intento, como reglas de la app. La descripción dice qué hace la web.
- `features/instrumentacion.feature`: la exportación es de la app del móvil (INST-2.3 cambia; INST-2.4 nuevo: la web no exporta).
- Nueve features (ayuda, bucle, calibracion, diagnostico, dominio, intercalado, planificador, recuperacion, tareas) llevan una frase en su descripción: lo que practican pasa en la app del móvil, no en la web (PANT-1). No cambia ningún escenario: los que dicen «la persona hace una sesión» ya valen para la app (MOVI-4).
- Se borran `config/parametros/bloqueo_emparejar_minutos.json` e `intentos_maximos_emparejar.json`.
- `config/en-rojo/`: PANT-1.1 a 1.5, PANT-2.1 a 2.3 e INST-2.4 (INST-2.3, que cambia, ya estaba).
- `features/calibracion.feature` (12-12-2026): CALI-7.1, 7.2, 7.4, 8.1, 8.2, 8.3, 8.5, 8.7, 10.4 y 13.5 dicen «en la app del móvil», igual que la descripción y la regla CALI-7. Ya estaban en `config/en-rojo/`.
- Tickets de seguimiento (plan §6, «Pendientes de un área cerrada»): `pant-acept-web-sin-practica` (aceptacion PANT) y `pant-impl-web-sin-practica` (impl PANT); `inst-acept-exportacion-app` (aceptacion INST) y `cali-acept-experimento-app` (aceptacion CALI), cuyo impl cubren `docs/tickets/inst.md` y `docs/tickets/cali.md`; y `arnes-plan-sin-qr` (impl ARNES), que quita el QR del plan.

## Dudas

**¿Qué hace `features/movil.feature` con lo que toma de PANT-1 y PANT-2?** Respuesta (dueño, 12-12-2026): ya la resolvió specs-movil-2 (#322). Comprobado tras el rebase: `features/movil.feature` ya no nombra el QR ni PANT-1, `docs/areas/MOVI.md` describe Firestore (solo queda el QR y el límite de intentos como opción descartada, en `:75`) y los dos parámetros del emparejamiento están borrados.
- **Hallazgo.** MOVI-1 («La app se empareja con el QR del PC», `features/movil.feature:23`), MOVI-2.3 y 2.4 (la página del QR «sigue viéndose desde el propio PC», `:97-107`), MOVI-3 (límite de intentos «configurado», `:110-121`) y la cabecera (`:9`) citan «el emparejamiento de siempre (PANT-1)» y la clave del QR; MOVI-4 (`:183`) cita «las mismas reglas de guardado que PANT-2», que sigue diciéndolas (2.2 y 2.3 son ahora de la app). Este PR retira el emparejamiento y borra los dos parámetros del límite, que MOVI-3 usa; `movil.feature` es del carril `specs-movil`. `docs/areas/MOVI.md:14` y `:40` también quedan desactualizados.
- **Propuesta (recomendada).** Que `specs-movil-2`, que ya cambia el acceso del móvil a Firebase, quite MOVI-1 a MOVI-3 y los pasos del límite, y deje MOVI-4 como está. Hasta entonces `make check-specs` da verde, pero la feature de MOVI contradice PANT-1.
- **Alternativa.** Que este PR espere a `specs-movil-2` y lo rehaga sobre él.

**¿«Ajustes» de la web del PC sigue siendo de lectura y de temas, y el experimento de releer se empieza y se cancela solo en el móvil?** Respuesta (dueño, 12-12-2026): se reescriben los escenarios de CALI. CALI-7.1, 7.2, 7.4, 8.1, 8.2, 8.3, 8.5, 8.7, 10.4 y 13.5, la descripción y la regla CALI-7 dicen que el experimento se empieza, se cancela y se hace en la app del móvil; los que solo leen (PLAN-5.1, 8.5, 8.6 y 9, CALI-7.3, 10.3, 11.7 y 11.8, y los temas de PANT-3 a PANT-8) se quedan en la web. Todos ya estaban en `config/en-rojo/`; el revisor-evidencia dio «Sin hallazgos».
- **Hallazgo.** CALI-7.2 y 7.4, CALI-8 y CALI-10.4 ofrecen empezar, cancelar y hacer el experimento desde «Ajustes» y «Hoy» (`features/calibracion.feature:475`, `:488`, `:679`), y PANT-3 a PANT-8 ponen los temas en «Ajustes». PANT-1.3 dice que la web no ofrece el experimento, pero no se ha reescrito cada escenario.
- **Propuesta (recomendada).** La web conserva los temas y las vistas de «Ajustes» que solo leen (PLAN-5.1, 8.5, 8.6 y 9, CALI-7.3, 10.3 y 11.7), y el experimento se empieza, se cancela y se hace en la app. Los escenarios de CALI valen así, sin cambiarlos, porque la descripción de la feature lo dice.
- **Alternativa.** Reescribir cada escenario de CALI-7, 8 y 10 con «en la app del móvil» y llevarlos a `config/en-rojo/`.

**¿Quién actualiza `docs/plan.md` y `docs/areas/MOVI.md`, que siguen contando el emparejamiento por QR?** Respuesta (dueño, 12-12-2026): un ticket ARNES pequeño, arnes-plan-sin-qr. `docs/areas/PANT.md` lo pone al día `pant-impl-web-sin-practica`.
- **Hallazgo.** `docs/plan.md:55` y el §17.5 («Emparejamiento por QR», `docs/plan.md:1088-1092`) dicen lo contrario de la decisión 1, y `docs/areas/MOVI.md:14` dice que la web «sigue siendo la que muestra el QR». Un carril specs no escribe el plan, y MOVI.md es de otro ticket.
- **Propuesta (recomendada).** Un ticket `ARNES` para el plan (§17.5 y la línea 55) tras fusionar este PR, y que el ticket impl de PANT ponga al día `docs/areas/PANT.md` y `docs/areas/MOVI.md`.
- **Alternativa.** Dejarlo hasta el cierre del área PANT.
