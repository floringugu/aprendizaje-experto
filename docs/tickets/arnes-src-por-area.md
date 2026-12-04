---
fase: impl
area: ARNES
depende: [arnes-juguete-pasa-su-check]
toca: [src/dominio/, src/aplicacion/, src/infraestructura/, tests/unidad/, tests/aceptacion/pasos/, tests/aceptacion/soporte/, tests/arnes/juguete.test.ts, scripts/arnes/comun/juguete.ts, scripts/arnes/comun/area-de-prueba.ts, scripts/arnes/comun/pistas-lint.ts, stryker.config.json, eslint.config.js, .claude/agents/implementador.md, .github/workflows/puerta.yml, docs/plan.md, docs/areas/, docs/deuda-diseno.md, docs/tickets/ayud.md, docs/tickets/bucl.md, docs/tickets/cali.md, docs/tickets/hora.md, docs/tickets/inst.md, docs/tickets/inte.md, docs/tickets/tare.md, docs/tickets/pant-adaptadores.md, docs/tickets/pant-cliente.md, docs/tickets/pant-emparejamiento.md, docs/tickets/pant-pantallas.md, docs/tickets/pant-pantallas-material.md, docs/tickets/pant-persistencia.md, docs/tickets/pant-servidor.md, docs/tickets/specs-formulas-anclas.md, docs/tickets/arnes-src-por-area.md]
estado: hecho
---
# `src/` se ordena por área dentro de cada capa, `src/<capa>/<área>/`, y tocar un área es tocar su carpeta

**Qué:** mueve los 82 ficheros de `src/dominio/`, `src/aplicacion/` y `src/infraestructura/` a una carpeta por área dentro de cada capa (el código del área en minúsculas, y `comun/` para lo que no es de ningún área), según la tabla de «## Reparto». Solo mueve: no renombra, no parte ningún fichero y no cambia el comportamiento. Los imports siguen siendo relativos; los reescribe una vez un script desechable, que no se commitea. `tests/unidad/` copia la nueva estructura. En el mismo PR cambian las rutas de la configuración (`stryker.config.json`, `eslint.config.js`, el comentario de `.github/workflows/puerta.yml`, `.claude/agents/implementador.md` y `scripts/arnes/comun/pistas-lint.ts`), la receta del área de juguete (`scripts/arnes/comun/juguete.ts`), y las rutas y el texto de los docs vivos: los tickets abiertos de `toca`, `docs/areas/`, `docs/deuda-diseno.md` y `docs/plan.md`. `src/interfaz/` no se toca (decisión 4).

**Hecho cuando:** no queda ningún `.ts` en la raíz de `src/dominio/`, `src/aplicacion/`, `src/infraestructura/` ni `tests/unidad/`; `git diff -M --stat origin/main` enseña cada movimiento como un renombrado; `git grep -n -E "src/(dominio|aplicacion|infraestructura)/[a-z-]+\.ts" -- docs/plan.md docs/areas/ docs/deuda-diseno.md .claude/ .github/ scripts/ eslint.config.js stryker.config.json` y la misma búsqueda en los tickets de `toca` no encuentran nada; `make juguete` acaba con ✓ y el área de juguete solo crea su carpeta y en `src/` solo edita `aplicacion/comun/aplicacion.ts` y `aplicacion/comun/estado-partes.ts`; `npm run tickets` y `make tickets` pasan, y `make check` da verde sin cambiar ningún test de aceptación más que sus imports, con `config/en-rojo/` igual que en `origin/main`.

**Leer primero:** «## Reparto» y «## Decisiones del dueño (04-12-2026)» de este ticket; `.dependency-cruiser.cjs:10-75` (las reglas de capa van por prefijo, `^src/<capa>/`, y `sin-ciclos` cuenta los `import type`); `scripts/arnes/comun/juguete.ts:113-190` (la receta del juguete, con las rutas escritas a mano); `stryker.config.json:6-22`; `eslint.config.js:71-92`; `docs/plan.md:109-162` (§3, «Estructura del repositorio»; la línea «aún no existen» se quedó vieja); las rutas que hay que reescribir, con `git grep -n -E "src/(dominio|aplicacion|infraestructura)/" -- docs/ .claude/ .github/ scripts/`.

## Por qué

- `src/aplicacion/` tiene 67 ficheros en la misma carpeta, y `src/dominio/` 14 (04-12-2026). Nada dice de qué área es cada uno salvo su cabecera.
- Medida del acierto del `toca`: `aplicacion.ts` se escapó del `toca` en 3 tickets (`docs/tickets/deuda-casos-por-area.md:19`).
- De los 45 pares de tickets impl de producto abiertos, 29 se solapan (`docs/tickets/deuda-casos-por-area.md:22`). Con una carpeta por área, el `toca` de un ticket de producto es su carpeta en cada capa más las líneas de `comun/` que añade.
- Lo pidió el dueño el 04-12-2026: «no tiene carpetas para cada módulo ni back ni front».

## Reparto

Cada fichero conserva su nombre. Lo que ya decidía otra fuente lleva la fuente.

**`src/dominio/`**

| carpeta | ficheros |
|---|---|
| `comun/` | `sin-indefinidos.ts`, `unidades.ts`, `turnos.ts` (su cabecera: «Es general: no sabe de ítems ni de objetivos») |
| `diag/` | `diagnostico.ts` |
| `recu/` | `correccion.ts`, `numero-escrito.ts`, `reintentos.ts` |
| `mast/` | `acierto.ts`, `criterio-dominio.ts`, `fases.ts`, `ruta.ts`, `transferencia.ts` |
| `mate/` | `citas.ts` |
| `plan/` | `planificador.ts` |

**`src/aplicacion/`**

| carpeta | ficheros |
|---|---|
| `comun/` | `aplicacion.ts`, `dependencias.ts`, `puertos.ts`, `resultado.ts`, `sin-implementar.ts`, `estado.ts`, `estado-partes.ts`, `parametros.ts`, `peticiones.ts`, `sesiones.ts`, `contenido.ts`, `formato-contenido.ts`, `dominio-valido.ts` |
| `diag/` | `diagnostico.ts`, `regla-del-diagnostico.ts`, `estado-respuestas.ts` (de DIAG, `docs/tickets/arnes-estado-por-area.md:116`) |
| `recu/` | `presentacion.ts`, `sesion-en-curso.ts`, `practica.ts`, `respuestas.ts`, `casos-de-sesiones.ts`, `estado-sesion.ts` (de RECU, `arnes-estado-por-area.md:151`) |
| `mast/` | `criterio-dominio.ts`, `progreso.ts`, `dominio.ts`, `casos-de-dominio.ts`, `estado-avance.ts` (de MAST, `arnes-estado-por-area.md:79`) |
| `mate/` | `material.ts`, `material-guardado.ts`, `mesa.ts`, `mesa-guardada.ts`, `redaccion.ts`, `redaccion-formato.ts`, `redaccion-ids.ts`, `revision.ts`, `revision-del-material.ts`, `texto-html.ts`, `texto-pdf.ts`, `inicio-sesion.ts`, `claude-code.ts`, `avisos-de-reservados.ts`, `orden-de-las-tareas.ts`, `casos-de-material.ts` |
| `plan/` | `planificador.ts`, `repasos.ts`, `estado-repasos.ts` (de PLAN, `docs/areas/PLAN.md:36`) |
| `pant/` | `emparejamiento.ts`, `preferencias.ts`, `pantallas.ts`, `casos-de-emparejamiento.ts`, `casos-de-preferencias.ts`, `casos-de-pantallas.ts` |
| `ayud/` | `estado-ayuda.ts` (de AYUD, `arnes-estado-por-area.md:106`), `autoexplicaciones.ts`, `casos-de-autoexplicaciones.ts` |
| `bucl/` | `bucle.ts`, `casos-de-bucle.ts` |
| `hora/` | `horas.ts`, `casos-de-horas.ts` |
| `tare/` | `tareas.ts`, `casos-de-tareas.ts`, `nivel-experto.ts` (su cabecera: «lo deciden las evaluaciones externas (TARE-3)») |
| `inst/` | `exportacion.ts`, `csv.ts`, `casos-de-exportacion.ts` |
| `cali/` | `experimento.ts`, `casos-de-experimento.ts` |

**`src/infraestructura/`**: `planificador-fsrs.ts` a `plan/`.

**Los ficheros que aún no existen** y que nombran los tickets abiertos se reescriben en su `toca` y su texto con la misma regla (decisiones 5 y 7):
- `ayuda.ts` va a `ayud/`, `intercalado.ts` a `inte/`, `calibracion.ts` a `cali/` y los `pantalla-*.ts` a `pant/`;
- `persistencia.ts` va a `aplicacion/comun/`, porque guarda el estado de todas las áreas;
- los adaptadores de `pant-adaptadores` van con el área que usa su puerto, o a `infraestructura/comun/` si lo usan varias (`git grep` de `.<puerto>` en `src/aplicacion/` el 04-12-2026):
  - van a `infraestructura/mate/`: `claude-code-en-pc.ts`, `temporizador-del-sistema.ts` (los usa `inicio-sesion.ts`), `libreoffice-en-pc.ts` y `web-con-fetch.ts` (los usa `material.ts`);
  - van a `infraestructura/comun/`: `reloj-del-sistema.ts` (lo usan DIAG, MAST, PLAN y RECU), `ficheros-en-disco.ts` (lo usan también `estado.ts` y `aplicacion.ts`) y `parametros-en-disco.ts`.

**Tests.**
- Cada test de `tests/unidad/` va a la copia de la carpeta del fichero que prueba, por ejemplo `tests/unidad/aplicacion/mate/redaccion.test.ts`. Si prueba ficheros de varias carpetas, va con el primero que importa.
- Un fichero de ayuda de los tests (`dependencias-de-prueba.ts`, `ficheros-en-memoria.ts`, `formato-contenido-piezas.ts`, `redaccion-fabricas.ts` y `revision-fabricas.ts`) va junto a los tests que lo usan. Si lo usan tests de carpetas distintas, va al `comun/` de su capa.
- `tests/aceptacion/` solo cambia sus imports. La regla `aceptacion-contra-la-capa-de-aplicacion` sigue valiendo, porque va por prefijo.

## Decisiones del dueño (04-12-2026)

Entrevista con `/grill-tickets`, el 04-12-2026.

1. **Una carpeta por área dentro de cada capa: `src/<capa>/<área>/`.** Las reglas de capa de `.dependency-cruiser.cjs` siguen valiendo, porque van por prefijo. Descartadas: la capa dentro del área (`src/<área>/<capa>/`), que obliga a reescribir todas las reglas de capa, y agrupar por concepto, que no dice de qué área es cada fichero.
2. **Se hace ahora, antes de PANT, mientras no hay carriles de producto abiertos.** Toca casi todo `src/`, así que se solapa con cualquier ticket de producto.
3. **`tests/unidad/` copia la estructura de `src/`.** Es el precedente de `tests/unidad/interfaz/cliente/` (`docs/areas/PANT.md:50`).
4. **`src/interfaz/` queda fuera.** La decisión 2 de PANT (`docs/areas/PANT.md:50`, aprobada el 31-10-2026) no se reabre: el código del navegador sigue en `src/interfaz/cliente/`.
5. **`comun/` solo para lo que no es de ningún área:** la composición, los puertos, el estado y el resultado. Un fichero con la regla de un área va a esa área aunque lo usen otras.
6. **Las carpetas se llaman con el código del área en minúsculas:** `diag/`, `recu/`, `mast/`, `mate/`, `plan/`, `pant/`, `ayud/`, `inte/`, `cali/`, `tare/`, `bucl/`, `hora/` e `inst/`, además de `comun/`.
7. **`infraestructura/` sigue la misma regla.** Un adaptador va con el área que usa su puerto, o a `comun/` si lo usan varias.
8. **Los imports siguen siendo relativos.** Los reescribe una vez un script desechable, que no se commitea. Sin alias de rutas.
9. **Primero el juguete (`depende: [arnes-juguete-pasa-su-check]`).** Con `make juguete` en ✓, el juguete comprueba la reorganización: un área nueva crea solo su carpeta.
10. **Un ticket y un PR.** El código, los tests, la configuración y los docs vivos cambian juntos, para que `main` no quede nunca a medias.
11. **Se reescriben los docs vivos; los tickets hechos y descartados, no.** Los tickets abiertos cambian su `toca` y su texto, y también cambian `docs/areas/`, `docs/deuda-diseno.md` y `docs/plan.md` (§3 y sus referencias). Los hechos y los descartados son historia.
12. **Modelo: Sonnet.** Pasa a Opus si lleva dos relevos sin avanzar.
13. **`sesiones.ts` va a `aplicacion/comun/`; `practica.ts`, `respuestas.ts` y `casos-de-sesiones.ts`, a `aplicacion/recu/`.** Los tipos de las sesiones los importan 12 ficheros de DIAG, MAST, PLAN y RECU. Iniciar, presentar y responder los ítems es la regla de RECU.
14. **`acierto.ts` va a `dominio/mast/`.** Decide qué intento cuenta para dominar un objetivo. DIAG lo usa, pero no lo define.
15. **`contenido.ts`, `formato-contenido.ts` y `dominio-valido.ts` van a `aplicacion/comun/`.** El formato del contenido lo fija el plan (§0, «Formato del contenido»), no un área.
16. **Solo se mueven: ni se renombran ni se parten.** git sigue la historia de cada fichero como un renombrado, y los nombres de las citas `fichero:línea` siguen siendo reconocibles. Quitar los prefijos que repiten la carpeta, si hace falta, va en otro ticket.
17. **`casos-de-dominio.ts` va a `aplicacion/mast/`.** 4 de sus 6 casos son de MAST. Partirlo cambiaría el grupo `dominio` que usan las pruebas de aceptación.
18. **El área de juguete edita solo `aplicacion/comun/aplicacion.ts` y `aplicacion/comun/estado-partes.ts` de `src/`: 4 líneas de tipo 1 en el primero y 1 en el segundo.** Bajar a una sola línea exigiría un registro de áreas, un mecanismo nuevo fuera de «solo mueve» y sin dato (plan §1, principio 7). Decidido por el dueño el 05-12-2026.
