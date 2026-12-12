---
fase: specs
area: CALI
depende: []
toca: [features/calibracion.feature, config/en-rojo/CALI-6.4, docs/tickets/specs-cali-siluetas.md]
estado: abierto
---
# CALI: las siluetas de la calibración empiezan por el nombre corto del objetivo (CALI-6.4)

**Qué:** cambia el escenario CALI-6.4 de `features/calibracion.feature` para que los textos de las siluetas empiecen por el nombre corto del objetivo y el grupo de ítems («Derivadas, ítems practicados»), no por su id («O1, ítems practicados»). Su último paso pasa a decir «los textos de las siluetas empiezan por el nombre corto del objetivo y el grupo de ítems», y el escenario gana un «Y que el objetivo O1 se llama «…»» con el paso común de los nombres, como CALI-8.3. Como el paso nuevo aún no tiene definición, el escenario va a `config/en-rojo/CALI-6.4`. No cambia ninguna otra regla.

**Hecho cuando:** CALI-6.4 dice «nombre corto del objetivo», `config/en-rojo/CALI-6.4` existe y `make check-specs` da verde.

**Leer primero:** `features/calibracion.feature`, la regla CALI-6 (`git grep -n "@CALI-6.4" -- features/calibracion.feature`) y CALI-8.3 como modelo del nombre corto (`git grep -n "@CALI-8.3" -- features/calibracion.feature`); la partida D-PANT-47 de `docs/deuda-diseno.md` (`git grep -n "D-PANT-47" -- docs/deuda-diseno.md`); la tabla «Cómo se dividió (12-12-2026)» de `docs/tickets/cali.md`.

## Por qué

La partida D-PANT-47 (`docs/deuda-diseno.md`) dejaba al ticket de CALI decidir con el dueño el título de las siluetas: hoy llevan el id del objetivo y CALI-6.4 pide que el texto empiece «por el objetivo». El dueño decidió el 12-12-2026 que llevan el nombre corto, como CALI-8.3 y CALI-11.10 (decisión del 07-12-2026 en `docs/tickets/cali.md`).

## Decisiones del dueño (12-12-2026)

1. **El título de la silueta lleva el nombre corto del objetivo**, el mismo que da `mate-iconos-datos` y que ya usan CALI-8.3 y CALI-11.10. Las otras opciones eran dejar el id o quitar el título y que la pantalla ponga el nombre.
2. **El paso lo reescribe `cali-acept-siluetas`, y lo pone en verde `cali`.** Este ticket solo cambia el texto.
3. **Lo lanza el orquestador en Haiku:** es un cambio de una línea. El campo `modelo` solo admite sonnet u opus, así que no lo lleva.
