---
fase: impl
area: BUCL
depende: [bucl, cali-reglas, bucl-pantallas]
toca: [src/aplicacion/bucl/, tests/unidad/aplicacion/bucl/, config/cerradas/BUCL, config/en-rojo/BUCL-*, docs/areas/BUCL.md, docs/areas/BUCL/, docs/tickets/bucl-cierre.md, docs/deuda-diseno.md]
estado: abierto
---
# BUCL: conectar la calibración al paso 2 y cerrar el área

**Qué:** el paso 2 del bucle llama a los cálculos de `cali-reglas` (`src/dominio/cali/`) y llena `Calibracion`: la confianza media, el acierto y la diferencia, las siluetas o las tarjetas, el recuento y los textos. También implementa `abrirTarjeta`. Así pasa BUCL-2.6, y borra `config/en-rojo/BUCL-2.6`. Después, los pasos de cierre del plan §16 para BUCL (`git grep -n "^## 16" -- docs/plan.md`): `revisor-codigo`, `revisor-evidencia` y `make mutacion` sobre lo de BUCL, y la revisión de las pantallas contra la maqueta aprobada. Escribe `docs/areas/BUCL.md` con la plantilla de áreas, juntando la sección «## Diseño» de `bucl`, `bucl-pantallas` y la suya. Decide las partidas de BUCL que queden en `docs/deuda-diseno.md`: se pagan o se quedan anotadas, con su porqué. Termina con `make cerrar-area A=BUCL` y `config/cerradas/BUCL`. Los escenarios de CALI de las reglas 2, 4, 5 y 6 pasan por el bucle. Si al conectarlo alguno pasa, no lo saca del rojo aquí: lo hará la división de CALI, que es su área.

**Hecho cuando:** pasan los 15 escenarios de BUCL; `make cerrar-area A=BUCL` y `make check` dan verde; `docs/areas/BUCL.md` está escrito; y el PR que crea `config/cerradas/BUCL` está fusionado por el dueño, porque esa carpeta tiene dueño (`.github/CODEOWNERS`).

**Leer primero:** el plan §16 (`git grep -n "^## 16" -- docs/plan.md`); `features/bucle.feature:84-96` (BUCL-2.5 y 2.6); la sección «## Diseño» de `docs/tickets/bucl.md`, `cali-reglas.md` y `bucl-pantallas.md`; `docs/tickets/pant-cierre.md` (cómo se cerró PANT); un área ya cerrada como modelo, `docs/areas/PANT.md`.

## Por qué

BUCL-2.6 pide en el paso 2 la confianza media, el acierto y la diferencia (CALI-2.1), y las tarjetas sin siluetas (CALI-6.1). Esos cálculos los escribe `cali-reglas`, en paralelo con `bucl` (tabla «Cómo se dividió (06-12-2026)» de `docs/tickets/bucl.md`). Cerrar BUCL desbloquea `ayud-cierre`, que espera al bucle para sacar del rojo doce escenarios de AYUD.

## Decisiones del dueño (06-12-2026)

1. **CALI calcula y el bucle enseña.** El paso 2 solo llama a `cali-reglas` y traduce a los tipos del bucle.
2. **`docs/areas/BUCL.md` lo escribe solo este ticket**, juntando el diseño de cada parte, como hace `ayud-cierre` con AYUD.
