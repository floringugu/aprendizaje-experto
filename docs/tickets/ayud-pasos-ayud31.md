---
fase: aceptacion
area: AYUD
depende: [ayud-pasos]
toca: [tests/aceptacion/pasos/ayuda.ts, config/en-rojo/AYUD-3.1, config/en-rojo/AYUD-6.6, config/en-rojo/AYUD-7.5, docs/tickets/ayud-pasos-ayud31.md, docs/tickets/ayud.md]
estado: hecho
---
# AYUD-3.1: que su último paso mire lo que ve la persona, no los nombres de los campos

**Qué:** el paso «no le muestra ninguna instrucción de autoexplicación» de AYUD-3.1 (`tests/aceptacion/pasos/ayuda.ts:212-214`) pasa a comprobar solo los textos que ve la persona del ejemplo estudiado: sus pasos y, si las hubiera, sus instrucciones. Por ejemplo, `assert.doesNotMatch(JSON.stringify(ejemplo.pasos), /explic/i)`, y lo mismo con cada texto de `instruccionesAutoexplicacion`. Con el código de `ayud` (PR #182, ya en `main`), AYUD-3.1 pasa, así que el mismo PR borra `config/en-rojo/AYUD-3.1`. Un escenario de la lista que no falla es un error de la comprobación (`scripts/arnes/comun/estado-escenarios.ts:38`), como hicieron `ayud-pasos` y `pant-pasos-temas-listo`. En `docs/tickets/ayud.md` escribe la respuesta del dueño a su duda («Respuesta (dueño, 06-12-2026): …», con la decisión de abajo) y pone `estado: hecho`, porque AYUD-3.1 era lo único que le faltaba. No cambia `features/`, `src/` ni ningún otro paso.

**Hecho cuando:** AYUD-3.1 pasa con el código de `main`; `config/en-rojo/AYUD-3.1` ya no existe; `docs/tickets/ayud.md` tiene la respuesta y `estado: hecho`; y `make check-aceptacion` da verde en el carril.

**Leer primero:** `features/ayuda.feature:135-145` (la regla AYUD-3 y su escenario); `tests/aceptacion/pasos/ayuda.ts:205-214`; «## Dudas» de `docs/tickets/ayud.md`; `scripts/arnes/comun/estado-escenarios.ts:1-45`.

## Por qué

Los dos pasos finales de AYUD-3.1 se contradicen. `ayuda.ts:208-210` exige que `instruccionesAutoexplicacion` del ejemplo estudiado sea `[]`, y `:212-214` exige que el JSON del mismo ejemplo no case con `/explic/i`. Ese nombre de campo ya casa. Con un campo normal no se pueden cumplir los dos a la vez. Lo encontró el carril `ayud` (PR #182), y el orquestador lo comprobó el 06-12-2026.

## Decisiones del dueño (06-12-2026)

1. **Se arregla la prueba, no el código.** El escenario pide que la persona no vea ninguna instrucción de autoexplicación. Eso se comprueba en los textos que ve, no en los nombres internos. Quitar el campo cuando la combinación está apagada cambiaría lo que `ayud-autoexplicacion` espera y tocaría igualmente `tests/aceptacion/`.

## Añadido al hacerlo

Con el código de `ayud`, AYUD-6.6 y AYUD-7.5 también pasan (se probó con `npx cucumber-js --profile area --tags '@AYUD-6.6 or @AYUD-7.5'`), pero seguían en `config/en-rojo/` y `make check-aceptacion` fallaba con «no falla». Ningún carril abierto los toca, así que este PR borra también `config/en-rojo/AYUD-6.6` y `AYUD-7.5` y los añade al `toca`. `ayud-autoexplicacion` y `ayud-primera-sesion` los citan en su `toca` y en su «Hecho cuando»: ya no habrá nada que borrar de esos dos; deben seguir pasando.
