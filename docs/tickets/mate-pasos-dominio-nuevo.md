---
fase: aceptacion
area: MATE
depende: [specs-dominio-nuevo, mate-dominio-nuevo]
toca: [tests/aceptacion/, config/en-rojo/MATE-2.*, docs/tickets/mate-pasos-dominio-nuevo.md]
estado: abierto
---
# MATE: los pasos del escenario del primer borrador de un dominio sin nada aprobado

**Qué:** escribe los pasos del escenario que añadió `specs-dominio-nuevo` a la regla MATE-2 de `features/material.feature`, reutilizando los pasos de MATE y de Hoy que ya existen, y lo pone en verde: el código ya lo arregló `mate-dominio-nuevo`, así que el escenario debe pasar sin tocar `src/`. Quita su fichero de `config/en-rojo/`.

**Hecho cuando:** el escenario pasa con la IA de prueba, su fichero ya no está en `config/en-rojo/` y la comprobación de la fase de aceptación está en verde. Si no pasa, el ticket no toca `src/`: deja el escenario en rojo y apunta en «## Dudas» qué falla.

**Leer primero:** el escenario nuevo (`git grep -n "nada aprobado" -- features/material.feature`); `docs/tickets/mate-dominio-nuevo.md` y `docs/tickets/specs-dominio-nuevo.md`; los pasos de MATE y de Hoy que ya existen (`git grep -n -E "Dado el dominio de prueba|Hoy enseña" -- tests/aceptacion/`).

## Por qué

El fallo del 08-12-2026 («Le doy a redactar un borrador y no me deja») pasó porque ningún escenario redactaba en un dominio sin aprobado. Sin pasos, el escenario nuevo no comprueba nada.

## Dudas

Ninguna por ahora.
