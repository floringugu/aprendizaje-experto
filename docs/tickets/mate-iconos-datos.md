---
fase: impl
area: MATE
depende: [mate-pasos-iconos, pant-iconos-dibujos]
toca: [src/aplicacion/comun/contenido.ts, src/aplicacion/comun/aplicacion.ts, src/aplicacion/mate/, src/dominio/mate/, src/infraestructura/mate/, tests/unidad/aplicacion/, tests/unidad/dominio/mate/, tests/unidad/infraestructura/mate/, src/aplicacion/comun/puertos.ts, src/dominio/comun/unidades.ts, config/en-rojo/MATE-10.*, docs/areas/MATE.md, docs/deuda-diseno.md, docs/tickets/mate-iconos-datos.md]
estado: abierto
---
# MATE: el nombre y el icono de cada objetivo, en los datos y en la petición a la IA

**Qué:** la parte de datos de MATE-10, sin pantallas: la revisión «Nombres e iconos», «Ver todos» y el aviso de Material son de `mate-iconos-revision`, y si una pantalla del dominio tiene que llamar al caso de uso al abrirse (MATE-10.7), la llamada la pone aquel. Este ticket hace:
- el formato: `ObjetivoContenido` (`src/aplicacion/comun/contenido.ts:79`) gana `nombre` e `icono`, y el objetivo del borrador, además, `iconos_sugeridos`;
- la validación: el nombre con el límite de `config/parametros/longitud_maxima_nombre_objetivo.json`; el icono y los sugeridos, solo del catálogo (`config/parametros/catalogo_iconos_objetivo.json`); los sugeridos que no valen se quitan y la lista se completa con el ámbito del elegido y después con el resto del catálogo (MATE-10.16);
- la petición: el catálogo con el tema de cada icono (O2) y, para los objetivos ya aprobados que no tienen nombre, solo el nombre, el icono y los sugeridos (O3), como dice `config/peticion-ia.md`;
- el caso de uso que pide el nombre y el icono de los objetivos aprobados que no los tienen, sin volver a pedir los que ya tienen propuesta o petición (MATE-10.7 y 10.8), y lo que se hace con la propuesta (10.9 y 10.10); aprobar los nombres y los iconos (10.13); y sin una IA configurada, no pedir nada (10.14);
- una sola respuesta a «con qué nombre y con qué icono se enseña un objetivo»: el aprobado; si hay una propuesta o un cambio sin aprobar, ese (10.12); y si no hay nada, el nombre de respaldo, con la función de `src/dominio/pant/` de `pant-iconos-dibujos`, y el icono «tema-general» (PANT-14.2). La usarán todas las pantallas, los cambios de rango del bucle y la calibración.

**Hecho cuando:** los escenarios de MATE-10 que solo usan la aplicación pasan y salen de `config/en-rojo/`: se esperan 10.1 a 10.3, 10.5 a 10.8, 10.10, 10.13 a 10.16 y 10.20, y el PR dice cuáles se quedan para `mate-iconos-revision` o `pant-iconos-nombres` y por qué; los de las pantallas siguen en rojo; la cobertura del dominio sigue en el 100 %; los revisores han revisado el cambio; `make check` da verde; y el PR está fusionado.

**Leer primero:** `features/material.feature:937-1195`; `docs/tickets/specs-icono-objetivo.md`, sus decisiones y sus dudas respondidas (`git grep -n "^## " -- docs/tickets/specs-icono-objetivo.md` y lee solo esas secciones) y su ticket 3 de «Tickets que hacen falta después»; `config/peticion-ia.md`, O2 y O3; `src/aplicacion/comun/contenido.ts:79`; `tests/aceptacion/pasos/material-nombres-iconos.ts`, de `mate-pasos-iconos`; `docs/areas/MATE.md`, «Mecanismo».

## Por qué

MATE-10.1 a 10.20 están en `config/en-rojo/` desde `specs-icono-objetivo` (07-12-2026). Es la mitad de datos del ticket 3 de «Tickets que hacen falta después» de `docs/tickets/specs-icono-objetivo.md`, que lo llamaba `impl-icono-objetivo-mate`. Sin nombres, «Progreso» y los cambios de rango del bucle nombran los objetivos por la instrucción recortada o por su id («O1 sube a Plata»), y BUCL-4.1 a 4.6 siguen en rojo.

## Decisiones del dueño (07-12-2026)

1. **El ticket de MATE se divide en dos: los datos aquí, y las pantallas en `mate-iconos-revision`.** Cada uno cabe en una sesión, y las pantallas de PANT pueden usar los datos sin esperar a la revisión («Dos tickets (recomendado)», en la entrevista de los tickets de iconos).
2. **Una sola respuesta a «con qué nombre y con qué icono se enseña un objetivo», aquí.** La usan las pantallas (`pant-iconos-nombres`), los cambios de rango (`bucl-nombres-rangos`) y la calibración (`cali`) (resumen de la entrevista, confirmado por el dueño).
3. **Lo ya decidido en `specs-icono-objetivo` no se reabre:** 30 caracteres como mucho; el catálogo fijo; 12 iconos en la rejilla, el elegido y 11 sugeridos; el material ya aprobado se completa al abrir una pantalla del dominio; «Progreso» enseña la propuesta hasta que se aprueba; los nombres y los iconos se aprueban todos de una vez; los ficheros de Anki y los de datos siguen con el id.

## Dudas

1. **¿Dónde vive el 11 de los iconos sugeridos?** MATE-10.15 y 10.16 piden 11 sugeridos (12 con el elegido) y no hay un parámetro en `config/parametros/` que lo diga; el lint no deja un número suelto en `src/` (`no-restricted-syntax`). Opciones: (a) un parámetro nuevo `iconos_sugeridos_por_objetivo` con su sección y evidencia «decisión del dueño», que es de un ticket specs, porque este carril no toca `config/parametros/`; (b) una constante en `src/dominio/comun/unidades.ts` (no es técnica, pero es lo que el lint permite). Propuesta: (b) ahora, anotada en `docs/deuda-diseno.md`, y (a) en un ticket specs. Respuesta (dueño, 08-12-2026): una constante fija con nombre en el código, que cite la decisión de los 12 iconos de `specs-icono-objetivo`. Es un número de diseño de la pantalla, no un umbral que se ajuste con datos: sin parámetro en `config/parametros/`, sin partida de deuda y sin ticket specs («Constante fija (recomendado)»).

2. **Los pasos de aceptación no compilan ni pasan el lint con el tipo nuevo.** Al dar a `ObjetivoContenido` los campos `nombre`, `icono` e `iconos_sugeridos` (lo que pide este ticket), tres líneas de los soportes de `mate-pasos-iconos` y `pant-pasos-iconos` fallan en `make check`: `tests/aceptacion/soporte/nombres-iconos.ts:123` y `tests/aceptacion/soporte/nombres-objetivos.ts:21` (`no-unnecessary-type-assertion`: el `as Partial<ObjetivoContenido>` ya no hace falta) y `tests/aceptacion/soporte/nombres-iconos.ts:150` (TS2322: `{ ...objetivo, ...nombrado }` con `nombre?: string | undefined` y `exactOptionalPropertyTypes`). `docs/areas/PANT.md:244` ya prevé que «basta con cambiarlo en esos soportes», pero la regla de rutas por fase no deja a un carril impl tocar `tests/aceptacion/`, y `make check` no pasa sin ello, así que el push queda bloqueado. Opciones: (a) dejar que este carril toque esas tres líneas de los soportes (quitar los dos `as` y pasar `nombrado` por `sinIndefinidos`), con el visto bueno del dueño para saltarse la regla de fase; (b) un ticket aceptacion que las cambie antes, y este carril rebasa sobre él. Propuesta: (b) si el ticket cabe en un rato, si no (a). Respuesta: pendiente.
