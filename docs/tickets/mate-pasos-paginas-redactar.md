---
fase: aceptacion
area: MATE
depende: [specs-paginas-redactar]
toca: [tests/aceptacion/, config/en-rojo/MATE-2.*, docs/tickets/mate-pasos-paginas-redactar.md]
estado: abierto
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

## Dudas

Ninguna por ahora.
