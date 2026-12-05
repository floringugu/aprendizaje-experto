---
fase: specs
area: PANT
depende: [pant-pantallas, arnes-temas-base]
toca: [features/pantallas.feature, config/en-rojo/PANT-*, config/parametros/, docs/tickets/specs-temas.md, docs/tickets/pant-pasos-temas.md, docs/tickets/pant-temas.md]
estado: abierto
---
# PANT: el selector de tema base y los temas personales, que se editan, se comprueban y se comparten

**Qué:** especificar en `features/pantallas.feature` cómo cada persona elige y se hace sus temas. En Ajustes, el selector de los cuatro temas base (Base, Mar, Arcilla y Prado, que pone `arnes-temas-base`), aparte del claro y el oscuro. El editor de temas personales: parte de un tema base, cambia el fondo, el acento y los bloques con vista previa en vivo, y la app calcula el resto para claro y oscuro. La comprobación del contraste: dice qué texto no se lee bien, propone el color válido más cercano y no guarda un tema que no pase. Y exportar e importar un tema en un fichero que solo lleva colores. Los escenarios nuevos son `@extrapolacion`, como el resto de la feature, y se quedan en rojo. En el mismo PR, este ticket escribe los dos que lo siguen: `pant-pasos-temas` (aceptacion) y `pant-temas` (impl), con las decisiones de abajo.

**Hecho cuando:** hay escenarios para el selector (los cuatro temas, Base en una instalación nueva, se conserva tras un reinicio como PANT-3.2), para el editor (qué se edita, de qué tema parte, la vista previa, el acierto y el fallo heredados del tema base), para el contraste (qué se avisa, qué se propone, que no se guarda) y para el fichero (qué lleva, qué se rechaza al importar, que lo importado pasa la misma comprobación); cada número nuevo está en `config/parametros/` con su nivel de evidencia; `pant-pasos-temas` y `pant-temas` están escritos y `npm run tickets` los acepta, y `make check-specs` da verde.

**Leer primero:** `features/pantallas.feature`, la cabecera y la regla PANT-3 (`git grep -n "PANT-3" -- features/pantallas.feature`); el plan §17.1, «Tema» y «Accesibilidad» (`git grep -n "^### 17.1" -- docs/plan.md`), y `docs/plan.md:34` («Una persona por instalación»); `docs/areas/PANT.md:60` (los ajustes, en `preferencias.json`); `docs/areas/PANT/DESIGN.md`, «Colores»; `docs/tickets/arnes-temas-base.md`, sus decisiones.

## Por qué

El dueño, el 05-12-2026, al quedarse con las paletas: «Quiero que puedas subir tus propias modificaciones y temas personales. Me gustaría que fuese personalizable para la gente que lo use. Y estos tres pueden ser temas base». Hoy `features/pantallas.feature` solo especifica el tema automático, claro u oscuro (PANT-3.1 y PANT-3.2), y nada decide cómo se elige un tema base ni cómo se hace uno propio sin romper el contraste del §17.1.

## Decisiones del dueño (05-12-2026)

1. **Editar y compartir.** Un tema personal se edita en Ajustes a partir de un tema base, con vista previa en vivo; la app calcula el resto de los colores para claro y para oscuro. Se exporta y se importa en un fichero.
2. **Un tema solo cambia los colores.** La fuente, los tamaños y las formas siguen siendo los de `DESIGN.md`. El fichero de un tema lleva colores y nada más: ni CSS ni código.
3. **Se edita el fondo, el acento y los bloques.** El acierto y el fallo salen del tema base del que parte, porque ya pasan la comprobación de daltonismo de `arnes-temas-base`.
4. **El contraste no se negocia: no se guarda, con arreglo.** La app dice qué texto no se lee bien, propone el color válido más cercano y no guarda un tema que no pase. Las reglas son las del §17.1 (texto a 4,5:1; el foco y los bordes de control a 3:1) y las de daltonismo de `arnes-temas-base`. Un tema importado pasa la misma comprobación.
5. **El selector de tema base llega con los temas personales,** en este ticket y en `pant-temas`. Hasta entonces la app usa Base.
6. **Base es el tema de una instalación nueva.**
7. **Va después de `pant-pantallas`, sin frenarlo.** Por eso depende de él.

Ya decidido antes: una persona por instalación, sin cuentas ni perfiles (`docs/plan.md:34`), así que los temas personales son de la instalación; los ajustes se guardan en `preferencias.json`, en la carpeta de datos (`docs/areas/PANT.md:60`).
