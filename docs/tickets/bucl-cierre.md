---
fase: impl
area: BUCL
depende: [bucl, cali-reglas, bucl-pantallas]
toca: [src/aplicacion/bucl/, tests/unidad/aplicacion/bucl/, config/cerradas/BUCL, config/en-rojo/BUCL-*, docs/areas/BUCL.md, docs/areas/BUCL/, src/aplicacion/comun/persistencia.ts, tests/unidad/aplicacion/comun/persistencia*.test.ts, docs/tickets/bucl-cierre.md, docs/deuda-diseno.md]
estado: hecho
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

## Diseño

**Interfaz elegida: un módulo `src/aplicacion/bucl/calibracion.ts` que lee el estado y traduce, sin guardar nada propio; lo enseñado se guarda en el bucle.** Las reglas son de `src/dominio/cali/` (`cali-reglas`); este módulo solo hace tres cosas: pasar los intentos del estado a `IntentoDeCalibracion`, leer los parámetros y traducir la salida a `Calibracion`.

- `objetivoDeLasTarjetas(entorno, situacion)`: al empezar un bucle, el primer objetivo del contenido con tarjetas que aún no se han enseñado (`tarjetasEnsenadas`). Sale de las pruebas de retención de todo el historial, no solo de la semana: así el segundo objetivo de CALI-5.9 sale en el bucle siguiente.
- `calibracionDelBucle(entorno, situacion, bucle)`: el paso 2. Confianza media, acierto y diferencia (CALI-2) de los intentos de la semana del bucle (`desde`..`hasta`, por índice: es exacta, como el corte de `bucl`); las tarjetas del objetivo que fijó el bucle o, si no, las siluetas de todos los intentos (CALI-4, CALI-6.1).
- `abrirTarjeta`: busca el ítem entre las tarjetas de la última pantalla y devuelve enunciado, respuesta y confianza; no cambia el estado (CALI-5.6).
- `BucleGuardado` gana `tarjetas?` (el objetivo cuyas tarjetas enseñó ese bucle) y `tarjetasEnsenadas` (acumulado): son lo único que se guarda nuevo, en `progreso.json`. Un `progreso.json` anterior, sin ellos, se carga con la lista vacía.
- Los intentos de calibración: `exploracion` y `prepregunta` por su contexto, `reintento`, y los demás (diagnóstico, práctica, repaso, intercalado, retención, transferencia) como `intento`; los de los experimentos no se pasan. `sinAyuda` es siempre `true`: en esta aplicación ningún intento se responde viendo la respuesta (plan §0, «Acierto sin ayuda»).

**Alternativa descartada: calcular las tarjetas al presentar y guardar solo «enseñadas» como una lista aparte del bucle.** Parece más simple, pero la pantalla de un bucle retomado cambiaría de objetivo si entretanto cambia la lista, y «un objetivo por bucle» dejaría de ser una propiedad del bucle. Con `tarjetas` en el bucle, retomarlo enseña lo mismo.

## Deuda de BUCL

Qué se hizo con cada partida de BUCL de `docs/deuda-diseno.md` al cerrar el área (06-12-2026):

- **Pagada:** D-BUCL-3 (`hayRespuestas` usa el mismo filtro que la calibración, `diferencia !== undefined`).
- **Anotadas, porque su arreglo cae fuera del `toca` de este ticket:**
  - D-BUCL-1: el filtro de origen está en `src/dominio/ayud/ajuste.ts`; lo ve `ayud-cierre`.
  - D-BUCL-2: `consultarRepasos` está en `src/aplicacion/plan/repasos.ts`.
  - D-BUCL-4, 6 y 7: piden cambiar `ResultadoBucle` y `src/interfaz/pantallas/bucl/`; un dato sin pantalla que lo use sería código muerto.
  - D-BUCL-5: `abrirTarjeta` ya está conectado; falta un ticket de interfaz que lo llame (la propuesta de la fila cambió).
  - D-BUCL-8: el arnés visual está en `/tmp`, fuera del repositorio.
- **Nuevas, de `revisor-codigo` y `revisor-evidencia`, anotadas sin tocar el código** (cambiarlo habría invalidado la mutación, y varias caen fuera del `toca`): D-BUCL-9 (qué intentos cuentan en el bucle, tres sitios), D-BUCL-10 (dos lecturas del algoritmo del planificador), D-BUCL-11 (repeticiones en `calibracion.ts`), D-BUCL-12 (las tarjetas se recalculan al abrirlas), D-BUCL-13 (`ejecucion.ts` con varias responsabilidades), D-BUCL-14 (nombres y métodos que pasan la llamada), D-BUCL-15 y D-BUCL-16 (textos y parámetros frente al informe).
- D-PLAN-9 dice que `recalcular` no lo llama nada: ya no es cierto desde `bucl`. No es de BUCL.
