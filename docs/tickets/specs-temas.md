---
fase: specs
area: PANT
depende: [pant-pantallas, arnes-temas-base]
toca: [features/pantallas.feature, config/en-rojo/PANT-*, config/parametros/, docs/tickets/specs-temas.md, docs/tickets/pant-pasos-temas.md, docs/tickets/pant-temas.md, docs/tickets/pant-cierre.md]
estado: hecho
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
8. **El nombre lo escribe la persona al guardar.** Si ya hay un tema con ese nombre, la app lo dice y no guarda. El fichero lleva el nombre, un texto sin formato que se enseña como texto, y quien lo importa puede cambiarlo antes de guardar. *Descartado:* usar el nombre del fichero.
9. **Un tema personal se borra y se renombra desde Ajustes; si se borra el elegido, vuelve Base.** Va en este ticket, con sus escenarios. *Descartado:* dejarlo para más adelante, porque un tema importado por error se quedaría para siempre.
10. **Cada color se elige una vez, el del modo claro, y la app calcula el del oscuro** como en los temas base (`DESIGN.md`, «Tema y ambiente»). *Descartado:* un color por modo, que dobla los campos y el fichero.
11. **Hay un tope de tamaño para el fichero que se importa y otro de número de temas personales,** los dos en `config/parametros/`, con un escenario cada uno. *Descartado:* sin topes, porque el fichero viene de fuera.
12. **La vista previa tiene un interruptor entre claro y oscuro, y salir del editor sin guardar descarta sin preguntar.** *Descartado:* pedir confirmación al salir.
13. **La app calcula la opción elegida y el foco a partir del acento y del fondo, y han de pasar la comprobación.** «El fondo» es el papel, y la superficie se calcula de él; «el color válido más cercano» es el de menor distancia ΔE en OKLab, la de la comprobación de daltonismo; la propuesta de color solo está en el editor: al importar, la app avisa de lo que falla y no importa el fichero; el tema base de un tema personal es siempre uno de los cuatro de fábrica. *Descartado:* proponer el arreglo también al importar.

Ya decidido antes: una persona por instalación, sin cuentas ni perfiles (`docs/plan.md:34`), así que los temas personales son de la instalación; los ajustes se guardan en `preferencias.json`, en la carpeta de datos (`docs/areas/PANT.md:60`).

## Cómo queda (05-12-2026)

- Cinco reglas nuevas en `features/pantallas.feature`, con 39 escenarios `@extrapolacion` en rojo (un fichero cada uno en `config/en-rojo/`): PANT-4, el selector de los cuatro temas base (4.1 a 4.5; Base en una instalación nueva, 4.2, y el tema y el modo conservados tras un reinicio, 4.5, como PANT-3.2); PANT-5, el editor (5.1 a 5.9: parte de un tema base, cambia el fondo, el acento y los bloques con un solo color cada uno, vista previa en vivo con interruptor claro/oscuro, salir sin preguntar, acierto y fallo heredados, el nombre al guardar y el nombre repetido; decisiones 8, 10 y 12); PANT-6, la comprobación (6.1 a 6.6: qué avisa, qué propone con la distancia ΔE en OKLab, que no se guarda; decisión 13); PANT-7, el fichero (7.1 a 7.10: qué lleva, con el nombre; qué rechaza; que lo importado pasa la misma comprobación sin proponer colores; el nombre del fichero como texto, que se puede cambiar y no puede repetirse; y el tope de tamaño, con un escenario en el límite); y PANT-8, borrar y renombrar un tema personal y el tope de temas (8.1 a 8.9; decisiones 9 y 11). PANT-3.1 y PANT-3.2 no cambian: siguen hablando del modo.
- Cinco parámetros nuevos en `config/parametros/`, con nivel «extrapolación del autor» porque el informe no dice nada de la interfaz: `contraste_minimo_texto` (4,5; WCAG 1.4.3), `contraste_minimo_foco_y_bordes` (3; WCAG 1.4.11, que está en `DESIGN.md` y no en el plan) `distancia_minima_daltonismo` (8, ΔE en OKLab por cien, el umbral de `arnes-temas-base`), `tamano_maximo_fichero_tema_bytes` (4096) y `maximo_temas_personales` (12); los dos últimos son números del autor, sin evidencia propia, que fijó la decisión 11.
- **Lo que lleva el fichero.** De las decisiones 2 y 3 sale que el fichero lleva el tema base del que parte, el fondo, el acento y los bloques, y que el resto lo calcula la aplicación al importar, como en el editor. Así un fichero no puede cambiar el acierto ni el fallo, que son los de su tema base. Por la decisión 8 lleva además el nombre, que es un texto sin formato.
- **PANT no se cierra sin los temas.** Con los 39 ficheros en `config/en-rojo/`, `make cerrar-area A=PANT` no pasa hasta que `pant-temas` los borre, así que `pant-cierre` depende ahora de `pant-temas` (este PR toca su cabecera). `pant-temas` depende de `pant-pantallas-material` porque las dos tocan Ajustes.
- **Palabras.** «Tema base» son solo los cuatro de fábrica; lo que está activo, sea de fábrica o personal, es «el tema elegido», y el selector se llama «selector de tema». El tema vale para todas las pantallas (4.3).
- Los ejemplos de color de los escenarios (`#1d6a4f`, `#1f3a5f`, `#e8e0a0`, `#89beeb`) se midieron con la fórmula de WCAG 2.2 contra Base y Mar: `#1f3a5f` da 1,51:1 con la tinta de Base; `#e8e0a0` da 1,20:1 con su papel; `#1d6a4f` da 5,45:1 con el papel de Mar. El cálculo del resto de colores es de `pant-temas`; si no deja que esos ejemplos hagan lo que dice la feature, `pant-pasos-temas` lo apunta en un ticket specs nuevo.

## Dudas

Ninguna frena los escenarios de arriba, que no dependen de lo que se conteste. Si una respuesta cambia la feature, va a un ticket specs nuevo.

**¿Cómo se llama un tema personal: quién le pone el nombre, qué pasa si se repite y lo lleva el fichero?** Respuesta (dueño, 05-12-2026): la propuesta.
- **Hallazgo.** Los escenarios solo dan nombre a un tema al guardarlo (`lo guarda como «Bosque»`, PANT-5.5) y no dicen más: ni la decisión 2 de este ticket (el fichero lleva «colores y nada más») ni `DESIGN.md` hablan del nombre. PANT-7.1 dice lo que el fichero no lleva (CSS, código, ajustes, progreso) sin cerrar si lleva el nombre.
- **Propuesta (recomendada).** El nombre lo escribe la persona al guardar; si ya existe uno igual, la aplicación lo dice y no guarda; el fichero lleva el nombre, un texto sin formato que se enseña como texto, y el que importa puede cambiarlo antes de guardar.
- **Alternativa.** El fichero no lleva nombre y se usa el nombre del fichero al importar.

**¿Se puede borrar o renombrar un tema personal, y qué pasa si se borra el que está elegido?** Respuesta (dueño, 05-12-2026): la propuesta.
- **Hallazgo.** Ningún escenario borra ni renombra: el «Hecho cuando» pedía el selector, el editor, el contraste y el fichero. Sin borrar, un tema importado por error se queda para siempre.
- **Propuesta (recomendada).** Sí, se borra y se renombra desde Ajustes; si se borra el elegido, vuelve a Base. Va a un ticket specs nuevo, con sus escenarios.
- **Alternativa.** Se deja para más adelante y esta primera versión solo añade temas.

**¿Hay tope de temas personales y de tamaño del fichero que se importa?** Respuesta (dueño, 05-12-2026): la propuesta.
- **Hallazgo.** PANT-7.4 rechaza lo que no es un tema, pero ninguna regla dice cuántos caben ni cuánto puede pesar el fichero. Es un número, así que iría a `config/parametros/`.
- **Propuesta (recomendada).** Un tope en el tamaño del fichero (unos pocos kilobytes, que sobran para cuatro colores y un nombre) y otro en el número de temas, los dos como parámetros, con un escenario cada uno.
- **Alternativa.** Sin topes: confía en que una persona por instalación no va a abusar. El fichero viene de fuera, así que no lo recomiendo.

**¿La persona elige un color por modo o uno solo, del que la aplicación saca el del otro modo?** Respuesta (dueño, 05-12-2026): la propuesta.
- **Hallazgo.** La decisión 1 dice que la aplicación «calcula el resto de los colores para claro y para oscuro», sin decir si el fondo, el acento y los bloques que cambia la persona valen para los dos modos o para el que está viendo. Los escenarios avisan del fallo sin nombrar el modo (PANT-6.1) y piden que el tema pase la comprobación en los dos (PANT-5.5 y PANT-6.4).
- **Propuesta (recomendada).** Un solo color de cada uno, que es el del modo claro, y la aplicación calcula el del oscuro como en los temas base (el papel pasa a un tono hondo del mismo color, `DESIGN.md`, «Tema y ambiente»). Es lo más sencillo para la persona y cabe en el fichero.
- **Alternativa.** Dos colores de cada uno, uno por modo: más control, el doble de campos y de ficheros.

**¿Qué calcula la aplicación y con qué métrica: la opción elegida, el foco, qué es «el fondo» y qué es «el más cercano»?** Respuesta (dueño, 05-12-2026): la propuesta.
- **Hallazgo.** `DESIGN.md` dice que `--elegida` es «un color propio del tema» y que el foco es «un azul propio de cada tema»; la decisión 3 solo fija que el acierto y el fallo salen del tema base. Ningún texto dice si «el fondo» es solo `--papel` o también `--superficie`, ni cómo se mide «el color válido más cercano». PANT-6.2 y PANT-6.3 dependen de eso. Tampoco dice si la propuesta de color se da también al importar (PANT-7.5 solo exige el aviso), si un tema personal puede ser el tema base de otro, ni qué pasa con un fichero cuyo tema base no es de fábrica (PANT-7.4 lo rechaza como «un tema base que no existe»).
- **Propuesta (recomendada).** La opción elegida y el foco los calcula la aplicación a partir del acento y del fondo, con la condición de pasar la comprobación; «el fondo» es el papel, y la superficie se calcula de él; «más cercano» es la distancia ΔE en OKLab, la de la comprobación de daltonismo; la propuesta se da solo en el editor, y al importar se avisa y se rechaza; el tema base de un tema personal es siempre uno de los cuatro de fábrica.
- **Alternativa.** Otra métrica (RGB) o proponer también al importar: cambia 6.3 y 7.5, no el resto.

**¿La vista previa se ve en claro y en oscuro a la vez, y salir del editor sin guardar descarta sin preguntar?** Respuesta (dueño, 05-12-2026): la propuesta.
- **Hallazgo.** La decisión 1 solo dice «vista previa en vivo»; PANT-5.3 pide verla en los dos modos y PANT-5.4 que salir no guarde nada, sin confirmación.
- **Propuesta (recomendada).** Un interruptor de modo en la vista previa, y descartar sin confirmar mientras no haya cambios guardados que perder.
- **Alternativa.** Pedir confirmación al salir con cambios.
