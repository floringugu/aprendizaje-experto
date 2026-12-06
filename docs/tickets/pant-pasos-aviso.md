---
fase: aceptacion
area: PANT
depende: [specs-aviso-titulos]
toca: [tests/aceptacion/pasos/, tests/aceptacion/soporte/, src/aplicacion/comun/aplicacion.ts, src/aplicacion/pant/, config/en-rojo/PANT-*, docs/areas/PANT.md, docs/tickets/pant-pasos-aviso.md]
estado: abierto
---
# Los escenarios del aviso de que no da títulos (PANT-9) tienen pasos y fallan en rojo

**Qué:** escribe los pasos de la regla PANT-9 de `features/pantallas.feature`: una instalación nueva en la que la persona nunca ha abierto la aplicación, abrir la aplicación (que enseña el aviso la primera vez), abrir una pantalla sin hacer nada con el aviso, abrir la aplicación otra vez y tras un reinicio del servidor, y el apartado «Qué es esta aplicación» de Ajustes con el mismo texto. Si los pasos necesitan un caso de uso nuevo (por ejemplo, el que dice si toca enseñar el aviso y lo da por visto), añade su firma a `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`) con `sinImplementar` (`src/aplicacion/comun/sin-implementar.ts`) y adapta `mundo.ts`. El texto del aviso es una sola constante de la aplicación que usan los escenarios 9.1, 9.5 y 9.6, y viene de la decisión 1 de `docs/tickets/specs-aviso-titulos.md`, palabra por palabra.

**Hecho cuando:** los escenarios PANT-9.1 a PANT-9.6 fallan por una comprobación y no por un paso sin definir; los de PANT-1 a PANT-8 siguen como estaban; cada uno de los seis tiene su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde.

**Leer primero:** la regla PANT-9 de `features/pantallas.feature`; las «Decisiones del dueño (06-12-2026)» de `docs/tickets/specs-aviso-titulos.md`; `tests/aceptacion/pasos/pantallas.ts` y `tests/aceptacion/soporte/escenario-pantallas.ts`; `docs/areas/PANT.md`, «Cómo se prueban las pantallas» y la sección de las preferencias (`src/aplicacion/pant/preferencias.ts`); el plan §6, «Pendientes de un área cerrada».

## Por qué

Es el paso de aceptación del pendiente de PANT que abre `specs-aviso-titulos` (plan §6): impl no puede empezar sin escenarios que fallen de verdad.

## Cómo queda

- «La persona abre la aplicación» es la primera petición de un móvil ya emparejado a la pantalla de entrada; lo que se comprueba es si el modelo de esa pantalla lleva el aviso, no cómo se pinta. «Ve el aviso» y «no ve el aviso» miran ese modelo, y «ve el apartado «Qué es esta aplicación»» mira el modelo de «Ajustes».
- «Se reinicia el servidor» es el paso que ya usan PANT-2 y PANT-3.2: el estado de «aviso visto» tiene que sobrevivir, así que el paso del reinicio vuelve a leer del disco.
- PANT-9.2 prueba que ninguna de las tres pantallas pide aceptar nada: no hay paso de «aceptar», y los escenarios no pulsan nada del aviso.
