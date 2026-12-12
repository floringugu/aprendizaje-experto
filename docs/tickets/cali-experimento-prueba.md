---
fase: impl
area: CALI
depende: [cali-experimento-estudio]
toca: [src/aplicacion/cali/, src/dominio/cali/, tests/unidad/aplicacion/cali/, tests/unidad/dominio/cali/, config/en-rojo/CALI-{10,11,12}.*, config/cerradas/CALI, docs/areas/CALI.md, docs/deuda-diseno.md, docs/tickets/cali-experimento-prueba.md]
estado: abierto
---
# CALI: la prueba y el resultado del experimento de releer (CALI-10, 11 y 12) y el cierre del área

**Qué:** implementa la segunda mitad del experimento. La prueba con las dos mitades tiene su plazo y no caduca (CALI-10, con `iniciarPrueba` de `src/aplicacion/cali/casos-de-experimento.ts`). El resultado enseña dos pilas con los aciertos de cada mitad junto a la confianza declarada, y el nombre corto del objetivo en CALI-11.10 (CALI-11). Los intentos del experimento no cuentan para nada más (CALI-12). Usa el módulo del experimento que diseñó `cali-experimento-estudio` y no lo rediseña: si su interfaz no da para la prueba, lo anota en «## Dudas». Después cierra el área con los pasos del plan §16 (`git grep -n "^## 16" -- docs/plan.md`): `revisor-codigo`, `revisor-evidencia` y `make mutacion` sobre lo de CALI. Escribe `docs/areas/CALI.md` con `docs/areas/plantilla.md`, juntando el «## Diseño» de `cali-experimento-estudio` y las decisiones de los tickets de CALI, y ejecuta `make cerrar-area A=CALI`.

**Hecho cuando:** pasan los escenarios de CALI-10, 11 y 12 (`npx cucumber-js --profile area --tags '@CALI-10 or @CALI-11 or @CALI-12'`) y ya no queda ningún `config/en-rojo/CALI-*`. `docs/areas/CALI.md` está escrito, `make cerrar-area A=CALI` da verde y deja `config/cerradas/CALI`, y `make check` da verde.

**Leer primero:** `features/calibracion.feature`, las reglas de CALI-10 a CALI-12 (`git grep -n "Regla:" -- features/calibracion.feature`); `tests/aceptacion/pasos/experimento-prueba.ts` y `experimento-resultado.ts`; el «## Diseño» de `docs/tickets/cali-experimento-estudio.md`; `docs/areas/plantilla.md` y `docs/areas/BUCL.md` como modelo; la tabla «Cómo se dividió (12-12-2026)» de `docs/tickets/cali.md`.

## Por qué

Es la segunda parte del experimento, con 23 de sus 46 escenarios en rojo (medido el 12-12-2026 en `origin/main`, 62a9f823), y el último ticket de lógica de CALI. Por eso cierra el área, como `pant-impl-web-sin-practica` cierra PANT. El dueño no quiso un `cali-cierre` aparte (decisión 1 del 12-12-2026 en `docs/tickets/cali.md`).
