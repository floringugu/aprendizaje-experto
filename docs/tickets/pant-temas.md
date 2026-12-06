---
fase: impl
area: PANT
depende: [pant-pasos-temas, pant-pantallas-material]
toca: [src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, src/dominio/pant/, src/dominio/comun/unidades.ts, src/interfaz/pantallas/pant-ajustes.ts, src/interfaz/pantallas/pant-temas*.ts, src/interfaz/pantallas/ajustes/, src/interfaz/pantallas/temas/, src/interfaz/render/, src/interfaz/cliente/, src/interfaz/publico/estilo/, src/interfaz/servidor-http.ts, tests/unidad/aplicacion/pant/, tests/unidad/dominio/pant/, tests/unidad/interfaz/, config/en-rojo/PANT-*, docs/areas/PANT.md, docs/areas/PANT/DESIGN.md, docs/areas/PANT/maquetas/, docs/deuda-diseno.md, docs/tickets/pant-temas.md]
estado: abierto
---
# PANT: el selector de tema base y los temas personales, con su editor, su comprobación y su fichero

**Qué:** implementa las reglas PANT-4 a PANT-8 de `specs-temas`. En Ajustes, el selector de tema (los cuatro temas base y los personales) y el modo aparte, con `<html data-paleta>` como en las maquetas. El editor de un tema personal (fondo, acento y bloques, con vista previa en vivo en claro y en oscuro). Un módulo puro, sin ficheros ni red, con la comprobación (contraste de WCAG 2.2, daltonismo con las matrices de Machado, Oliveira y Fernandes y distancia en OKLab) y la propuesta del color válido más cercano, que se mide con la misma distancia de OKLab y solo se da en el editor, no al importar. El cálculo del resto de colores para claro y oscuro a partir del fondo, el acento, los bloques y el tema base: la persona elige un color de cada uno, el del modo claro, y la opción elegida y el foco salen del acento y del fondo (papel; la superficie se calcula de él). La vista previa tiene un interruptor claro/oscuro. Los temas llevan nombre (único, sin formato), se borran y se renombran desde Ajustes, y borrar el elegido devuelve Base. Guardar los temas en `preferencias.json`, y exportar e importar un fichero que solo lleva el nombre, el tema base, el fondo, el acento y los bloques, con una lectura estricta que rechaza todo lo demás y dos topes, el del tamaño del fichero (`tamano_maximo_fichero_tema_bytes`) y el del número de temas (`maximo_temas_personales`), que se leen de `config/parametros/`. Diseñado dos veces: escribe en «Mecanismo» de `docs/areas/PANT.md` la interfaz elegida y la descartada, y en `DESIGN.md` el editor.

**Hecho cuando:** los escenarios PANT-4.1 a PANT-8.9 pasan, y 35 de sus 39 ficheros salen de `config/en-rojo/`: los cuatro últimos (PANT-7.1, PANT-7.3, PANT-8.3 y PANT-8.9) salen con el cierre de PANT en `pant-pasos-temas-listo` (decisión del dueño, 06-12-2026); el editor, visto con `agent-browser` a 412 px en claro y en oscuro con los cuatro temas base, se lee y se maneja bien, y `web-design-guidelines` ha revisado sus ficheros, con cada hallazgo arreglado o justificado; `revisor-evidencia` ha revisado los textos nuevos; los textos del aviso de contraste dicen qué texto y en qué modo falla; y `make check` da verde.

**Leer primero:** las reglas PANT-4 a PANT-8 de `features/pantallas.feature`; las «Decisiones del dueño (05-12-2026)» y las «Dudas» de `docs/tickets/specs-temas.md`; `docs/areas/PANT/DESIGN.md`, «Colores» y «Los temas base»; `docs/areas/PANT/maquetas/tokens.css` y `medidas.css`; `tests/unidad/interfaz/maquetas.test.ts` (la comprobación que hoy vive en una prueba y pasa a ser código de la app); `src/aplicacion/pant/preferencias.ts` y `src/interfaz/pantallas/pant-ajustes.ts`.

## Por qué

El dueño pidió el 05-12-2026 que cada persona pueda hacerse sus temas, y el selector de los cuatro temas base llega con ellos (decisión 5 de `specs-temas`). Va después de `pant-pantallas-material` porque las dos tocan la pantalla de Ajustes y sus ficheros.

## Cómo queda

- **Con `pant-cierre`.** PANT no se puede cerrar con PANT-4 a PANT-7 en rojo (`make cerrar-area A=PANT` exige que no quede ningún `PANT-*` en `config/en-rojo/`), así que `pant-cierre` depende de este ticket.
- **Reglas que no se pueden relajar** (decisión 4 de `specs-temas`): lo que no pasa la comprobación ni se guarda ni se importa, y el tema ya guardado no cambia si un cambio no pasa (PANT-6.6).
- **Un tema solo cambia los colores** (decisión 2): ni el fichero ni el editor tocan la fuente, los tamaños, las formas, los bordes ni las sombras, y la lectura del fichero no deja pasar CSS ni código, ni siquiera dentro de un valor de color.
- **Cuatro escenarios esperan a `pant-pasos-temas-listo`.** PANT-7.1, PANT-7.3, PANT-8.3 y PANT-8.9 fallan por un defecto de sus pasos (piden el nombre del tema antes de `mundo().listo()`), no de `src/`. Sus cuatro ficheros siguen en `config/en-rojo/` y no los borra este ticket, sino `pant-pasos-temas-listo` con el cierre de PANT (ver «Decisiones del dueño (06-12-2026)»).

## Decisiones del dueño (06-12-2026)

- **Este ticket no borra de `config/en-rojo/` los ficheros PANT-7.1, PANT-7.3, PANT-8.3 y PANT-8.9.** Son los últimos de PANT en esa carpeta, y el arnés trata un área abierta sin ningún fichero ahí como «fallan todos» (`escenariosEnRojo`, `scripts/arnes/comun/alcance.ts:97`). Por eso salen de la lista junto con el cierre de PANT, en el PR #168 de `pant-pasos-temas-listo`, que espera a `pant-cierre`. Este ticket se cierra con 35 de los 39 ficheros fuera de `config/en-rojo/`, sin esperar a #168.

## Revisión de cierre (06-12-2026)

`agent-browser` a 412 px (claro y oscuro, cuatro temas base), `web-design-guidelines` y `revisor-evidencia`: lo que arreglaba el ticket está arreglado en su último PR (rechazo del editor con foco, enlace «Usar», selector, desplegable y selector de fichero de «Mis temas», nombres accesibles, textos de la Comprobación y del importar). Lo demás queda justificado en `docs/deuda-diseno.md`: D-PANT-5, D-PANT-6 y D-PANT-7.
