---
fase: aceptacion
area: AYUD
depende: [ayud-primera-sesion]
toca: [tests/aceptacion/pasos/ayuda.ts, tests/aceptacion/pasos/ayuda-exploracion.ts, tests/aceptacion/pasos/ayuda-prepreguntas.ts, config/en-rojo/AYUD-4.1, config/en-rojo/AYUD-4.4, config/en-rojo/AYUD-5.1, config/en-rojo/AYUD-5.2, config/en-rojo/AYUD-7.1, config/en-rojo/AYUD-8.1, config/en-rojo/AYUD-8.5, config/en-rojo/AYUD-8.13, docs/tickets/ayud-pasos-argumentos.md]
estado: abierto
---
# Los pasos de ocho escenarios de AYUD reciben los datos que nombran

**Qué:** cuatro pasos declaran parámetros en su frase, pero su función no los recibe. Cucumber los rechaza con «function has 0 arguments, should have N» antes de llegar al código. Son `tests/aceptacion/pasos/ayuda.ts:80` («que la persona nunca ha practicado {objetivo}»), `ayuda-exploracion.ts:80` (2 parámetros), `ayuda-prepreguntas.ts:84` (5 parámetros; la firma declara una tupla con el resto) y `ayuda-prepreguntas.ts:200` (1 parámetro). Por ellos fallan AYUD-4.1, 4.4, 5.1, 5.2, 7.1, 8.1, 8.5 y 8.13 (duda (a) de `docs/tickets/ayud-primera-sesion.md`). Dales sus parámetros y úsalos, por ejemplo para comprobar el objetivo o el ítem que nombran, como hizo `recu-pasos-reintentos-aridad` con RECU-6. Después corre los ocho con el código de `main` y borra de `config/en-rojo/` los que pasen. Los que sigan fallando por el código se quedan en rojo para `ayud-cierre`. Escribe en «## Dudas» por qué falla cada uno, con su `fichero:línea`, sin tocar `src/`.

**Hecho cuando:** los cuatro pasos reciben sus parámetros, y ninguno de los ocho escenarios da «should have N»; los que pasan han salido de `config/en-rojo/`, y los que no tienen su motivo en «## Dudas»; `make check` da verde; y el PR está fusionado.

**Leer primero:** la duda (a) de `docs/tickets/ayud-primera-sesion.md` (`git grep -n "^\*\*(a)" -- docs/tickets/ayud-primera-sesion.md`); `docs/tickets/recu-pasos-reintentos-aridad.md`, el mismo arreglo en RECU; `features/ayuda.feature`, en las líneas que cita la duda; los tres ficheros de pasos.

## Por qué

`ayud-primera-sesion` (PR #189) escribió el código de esos escenarios, pero no pudo comprobarlos. Sus pasos son de la fase aceptación, y un carril impl no toca `tests/aceptacion/`.

## Decisiones del dueño (06-12-2026)

1. **Un ticket de pruebas aparte** corrige los cuatro pasos, sin esperar a nadie. Los escenarios que aún no pasen los comprueba `ayud-cierre` al cerrar el área.
