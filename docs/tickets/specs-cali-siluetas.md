---
fase: specs
area: CALI
depende: []
toca: [features/calibracion.feature, config/en-rojo/CALI-6.4, docs/tickets/specs-cali-siluetas.md]
estado: hecho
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

## Dudas

**¿El paso «las siluetas… empiezan por el nombre corto» dice el título o toda la frase de la silueta?** Respuesta (dueño, 12-12-2026): se acepta la propuesta recomendada; lo escribe cali-acept-siluetas.
- **Hallazgo.** CALI-6.2 (`features/calibracion.feature:429-430`) dice que la silueta «dice «La confianza supera al acierto en 30 puntos»», y el caso sin silueta de `features/calibracion.feature:227` dice solo «Aún no hay datos suficientes: 4 de 5 ítems», sin título. Con una igualdad exacta, el paso de CALI-6.4 chocaría con 6.2. Además, el Dado de CALI-6.4 (`features/calibracion.feature:455`) no dice de qué objetivo son las siluetas: el paso del nombre solo se puede comprobar si son de O1. Lo encontró `revisor-evidencia` sobre el commit 3a07b6f8; ninguno de los dos casos lo cambia este ticket.
- **Propuesta (recomendada).** Lo decide `cali-acept-siluetas` al escribir el paso: el título es una parte aparte de la frase, y el paso comprueba que el título empieza por el nombre corto de O1 (o del objetivo de la silueta) sin exigir la frase entera. Si el dueño prefiere, se añade una nota en CALI-6.4 que lo diga.
- **Alternativa.** Nombrar O1 en el Dado («siluetas de O1») y reescribir CALI-6.2 para que diga «el título» y la frase por separado. Cambia dos escenarios de la spec, así que pasa por este ticket y no por el de aceptación.
