---
fase: aceptacion
area: AYUD
depende: [ayud-primera-sesion]
toca: [tests/aceptacion/pasos/ayuda.ts, tests/aceptacion/pasos/ayuda-exploracion.ts, tests/aceptacion/pasos/ayuda-prepreguntas.ts, config/en-rojo/AYUD-4.1, config/en-rojo/AYUD-4.4, config/en-rojo/AYUD-5.1, config/en-rojo/AYUD-5.2, config/en-rojo/AYUD-7.1, config/en-rojo/AYUD-8.1, config/en-rojo/AYUD-8.5, config/en-rojo/AYUD-8.13, config/en-rojo/AYUD-1.2, config/en-rojo/AYUD-1.3, config/en-rojo/AYUD-2.2, config/en-rojo/AYUD-2.3, config/en-rojo/AYUD-2.4, config/en-rojo/AYUD-2.6, config/en-rojo/AYUD-2.7, config/en-rojo/AYUD-6.1, tests/aceptacion/soporte/ayuda.ts, tests/aceptacion/pasos/ayuda-instruccion.ts, tests/aceptacion/pasos/diagnostico.ts, docs/tickets/ayud-pasos-argumentos.md]
estado: hecho
---
# Los pasos de ocho escenarios de AYUD reciben los datos que nombran

**Qué:** cuatro pasos declaran parámetros en su frase, pero su función no los recibe. Cucumber los rechaza con «function has 0 arguments, should have N» antes de llegar al código. Son `tests/aceptacion/pasos/ayuda.ts:80` («que la persona nunca ha practicado {objetivo}»), `ayuda-exploracion.ts:80` (2 parámetros), `ayuda-prepreguntas.ts:84` (5 parámetros; la firma declara una tupla con el resto) y `ayuda-prepreguntas.ts:200` (1 parámetro). Por ellos fallan AYUD-4.1, 4.4, 5.1, 5.2, 7.1, 8.1, 8.5 y 8.13 (duda (a) de `docs/tickets/ayud-primera-sesion.md`). Dales sus parámetros y úsalos, por ejemplo para comprobar el objetivo o el ítem que nombran, como hizo `recu-pasos-reintentos-aridad` con RECU-6. Después corre los ocho con el código de `main` y borra de `config/en-rojo/` los que pasen. Los que sigan fallando por el código se quedan en rojo para `ayud-cierre`. Escribe en «## Dudas» por qué falla cada uno, con su `fichero:línea`, sin tocar `src/`.

**Hecho cuando:** los cuatro pasos reciben sus parámetros, y ninguno de los ocho escenarios da «should have N»; los ocho han salido de `config/en-rojo/`; han salido también AYUD-1.2, 1.3, 2.2, 2.3, 2.4, 2.6, 2.7 y 6.1, que ya pasaban, y AYUD-4.5 y 8.10, que pasan al arreglar sus pasos de apoyo; `make check`, `make check-aceptacion` y `npm run tickets` dan verde; y el PR está fusionado.

**Leer primero:** la duda (a) de `docs/tickets/ayud-primera-sesion.md` (`git grep -n "^\*\*(a)" -- docs/tickets/ayud-primera-sesion.md`); `docs/tickets/recu-pasos-reintentos-aridad.md`, el mismo arreglo en RECU; `features/ayuda.feature`, en las líneas que cita la duda; los tres ficheros de pasos.

## Por qué

`ayud-primera-sesion` (PR #189) escribió el código de esos escenarios, pero no pudo comprobarlos. Sus pasos son de la fase aceptación, y un carril impl no toca `tests/aceptacion/`.

## Decisiones del dueño (06-12-2026)

1. **Un ticket de pruebas aparte** corrige los cuatro pasos, sin esperar a nadie. Los escenarios que aún no pasen los comprueba `ayud-cierre` al cerrar el área.

## Dudas

**¿Cómo se deja en verde `make check-aceptacion` para poder subir el PR, si el rojo de `estado-aceptacion` no viene de los ocho escenarios?** Respuesta (dueño, 06-12-2026): ampliar este carril. Hecho: se borran de `config/en-rojo/` AYUD-1.2, 1.3, 2.2, 2.3, 2.4, 2.6, 2.7 y 6.1; se arregla `practicarEnUnaSesionAnterior` (`tests/aceptacion/soporte/ayuda.ts:137`) para AYUD-8.10, que ahora asegura dos problemas (uno hace de exploración) y responde uno como práctica. AYUD-4.5 no era un fallo del código: la fila que falla es la de «empieza una sesión de práctica» (`features/ayuda.feature:205`, no la del repaso), y el paso «domina O1 y no domina O2» (`tests/aceptacion/pasos/diagnostico.ts`) no hacía nada porque el contenido de AYUD no trae ítems de diagnóstico, así que O1 nunca quedaba dominado. Se arreglan los pasos (`diagnostico.ts` da ítems de diagnóstico a esos objetivos; `ayuda-instruccion.ts` hace el diagnóstico antes de actuar) y AYUD-4.5 pasa sin tocar `src/`; por eso no se escribe `ayud-repaso-sin-instruccion`.
- **Hallazgo.** Los ocho escenarios (AYUD-4.1, 4.4, 5.1, 5.2, 7.1, 8.1, 8.5 y 8.13) pasan con el código de `main` y sus ficheros de `config/en-rojo/` están borrados; `make check` da verde. El hook del push exige además `make check-aceptacion`, y su paso `estado-aceptacion` falla igual con y sin este cambio (comprobado con el árbol limpio, `main` = `origin/main`). Son tres causas, ninguna de este ticket:
  - Siete escenarios pasan y siguen en `config/en-rojo/`: AYUD-1.2, 1.3, 2.2, 2.3, 2.4, 2.6 y 2.7 (el bucle semanal ya está cerrado). `ayud-cierre` ya los tiene en su «Qué». AYUD-6.1 también pasa, pero su fichero es de `ayud-autoexplicacion`.
  - AYUD-4.5 (fila «hace un repaso programado de O1», `features/ayuda.feature:205`) falla en `tests/aceptacion/pasos/ayuda-instruccion.ts:146`: el repaso de un objetivo dominado en el diagnóstico sí le muestra la instrucción. Es del código de `src/aplicacion/recu/` (`primera-sesion.ts:25`, `esPrimeraSesion`) o del camino del repaso, no de un paso.
  - AYUD-8.10 (`features/ayuda.feature:601`) falla en `tests/aceptacion/pasos/ayuda-prepreguntas.ts:155`: el paso «practicó O4 en una sesión anterior» (`tests/aceptacion/soporte/ayuda.ts:137`) responde H1, H2 y H3 como prepreguntas, que `esPrimeraSesion` no cuenta como práctica, así que O4 sigue sin primera sesión. Parece un fallo del paso de apoyo: la sesión anterior necesita al menos un problema respondido en contexto de práctica.
- **Propuesta (recomendada).** Un solo carril de aceptación que, con `ayud-autoexplicacion` ya fusionado, saque del rojo AYUD-1.2, 1.3, 2.2, 2.3, 2.4, 2.6, 2.7 y 6.1; arregle `practicarEnUnaSesionAnterior` para AYUD-8.10; y deje AYUD-4.5 como ticket impl (el repaso no debe mostrar la instrucción de un objetivo dominado). Este PR se sube cuando `estado-aceptacion` esté en verde, o el dueño lo fusiona con `--admin`.
- **Alternativa.** Ampliar el `toca` de este ticket con esos ficheros y apuntar AYUD-4.5 y AYUD-8.10 en `config/en-rojo/`: sube ya el PR, pero toca ficheros de otros carriles (AYUD-6.1) y esconde dos fallos reales.
