---
fase: aceptacion
area: MATE
depende: [specs-paginas-redactar]
toca: [tests/aceptacion/, config/en-rojo/MATE-2.*, docs/tickets/mate-pasos-paginas-redactar.md]
estado: hecho
---
# MATE: los pasos de los escenarios de elegir páginas al redactar

**Qué:** escribe los pasos de los escenarios que añadió `specs-paginas-redactar` a la regla MATE-2 de `features/material.feature`, reutilizando los de MATE-2.15 a 2.17 («la petición a la IA lleva…») y los de los PDF de prueba de MATE-1 («que «mixto.pdf» tiene 5 páginas…»). Los PDF de prueba se hacen con Poppler, como en MATE-1, y las páginas del PDF que lleva la petición se cuentan también con Poppler, con `pdfinfo`. Lo que la aplicación aún no hace queda «Sin implementar», y sus escenarios siguen en `config/en-rojo/` hasta `mate-paginas-redactar`.

**Hecho cuando:**
- cada escenario nuevo tiene sus pasos;
- los que fallan lo hacen por lo que falta en `src/`, no por un paso sin definir;
- la comprobación de la fase de aceptación está en verde.

**Leer primero:** los escenarios nuevos (`git grep -n "maximo_paginas_por_borrador\|Redactado: págs" -- features/material.feature`) y `docs/tickets/specs-paginas-redactar.md`, con sus decisiones; los pasos de MATE-2.15 a 2.17 y los de los PDF de MATE-1 (`git grep -n -E "la petición a la IA lleva|tiene [0-9]+ páginas" -- tests/aceptacion/`); la IA de prueba, que guarda la petición (`git grep -n "peticion" -- tests/aceptacion/soporte/ | head`).

## Por qué

Sin pasos, los escenarios de `specs-paginas-redactar` no comprueban nada, y `mate-paginas-redactar` no tendría con qué saber que ha terminado.

## Lo que los pasos esperan de `src/`

Para `mate-paginas-redactar`. Los 17 escenarios `@MATE-2.19` a `@MATE-2.36` que siguen en `config/en-rojo/` fallan por esto; `@MATE-2.24` ya pasa y salió de la lista.

- `redactarBorrador` y `pedirMasReservados` aceptan `desde` y `hasta`. Los rechazan, sin llamar a la IA, con un `motivo` que contiene el texto del escenario: «el máximo es de 20 páginas por borrador», ««desde» es mayor que «hasta»» y «el documento va de la página 1 a la 50».
- La petición a la IA lleva `pdf` (cortado al trozo), `texto` (con «--- Página N ---» delante de cada página) y `paginas: {desde, hasta}`. También en un PDF de 20 páginas o menos (de 1 a N).
- Método nuevo `documentosDeMaterial({dominio})` → `Resultado` con una fila por documento, en el orden de `listarMaterial`: `{documento, paginas?, redactado?: "1–20, 41–50", propuesto?: {desde, hasta}}`. `paginas` y `propuesto` solo en un PDF de más de 20 páginas.

## Dudas

**¿Quién comprueba el HTML de la pantalla Material (un botón por documento, ningún desplegable, los campos «Desde» y «Hasta», el formulario sin JavaScript)?** Respuesta (dueño, 08-12-2026): la propuesta recomendada. Lo cubre `mate-paginas-redactar` con tests unitarios de `src/interfaz/`: un botón por documento, ningún desplegable, los campos «Desde» y «Hasta» y el formulario que funciona sin JavaScript. Sin costura nueva en la capa de aplicación.
- **Hallazgo.** Los escenarios 2.30, 2.31, 2.32 y 2.33 hablan de HTML, que los pasos no ven: la regla de capas `aceptacion-contra-la-capa-de-aplicacion` les prohíbe `src/interfaz`. Los pasos solo comprueban el modelo `documentosDeMaterial` y que, sin JavaScript, la aplicación recibe lo mismo.
- **Propuesta (recomendada).** Que `mate-paginas-redactar` cubra el HTML con tests unitarios de `src/interfaz/`.
- **Alternativa.** Un paso de aceptación que lea el HTML por una costura nueva de la capa de aplicación; añade una capa solo para esto.

**¿Vale simular «no entrega nada en 10 minutos» (MATE-2.28) como una IA que rechaza?** Respuesta (dueño, 08-12-2026): sí, se deja así; el corte de 10 minutos ya tiene sus tests en el adaptador.
- **Hallazgo.** El corte a los 10 minutos es del adaptador de Claude Code, no del caso de uso, así que el paso hace que la IA de prueba rechace.
- **Propuesta (recomendada).** Dejarlo así.
- **Alternativa.** Un reloj falso en la IA de prueba; solo prueba el adaptador, que ya tiene sus tests.
