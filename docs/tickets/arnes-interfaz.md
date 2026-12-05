---
fase: impl
area: ARNES
depende: []
toca: [docs/plan.md, docs/areas/PANT/prototipo-interfaz.md, docs/tickets/arnes-interfaz.md, docs/tickets/pant-pantallas.md, docs/tickets/pant-pantallas-material.md, docs/tickets/specs-tutor-socratico.md]
estado: hecho
---
# ARNES: la interfaz, sin framework ni compilación, con las técnicas del prototipo en los tickets de pantallas

**Qué:** el plan pasa a decir lo que el dueño decidió el 05-12-2026 tras probar tres prototipos de la Sesión de práctica en su móvil: la interfaz es HTML, CSS y JS sin framework y sin compilar. La línea «Interfaz web local» (`docs/plan.md:99`) deja de ser «Propuesta» y añade que el chat del tutor socrático se prueba antes con un prototipo pequeño sin framework; el §17.1 (`docs/plan.md:1071`) cita la decisión. El resumen del informe del prototipo entra en `docs/areas/PANT/prototipo-interfaz.md`. La decisión 3 de `pant-pantallas` y de `pant-pantallas-material` («Espera al ticket que decida el framework») pasa a resuelta, y cada uno recibe las técnicas de sus pantallas; `specs-tutor-socratico` recibe la condición del prototipo del chat.

**Hecho cuando:** `docs/plan.md:99` ya no dice «Propuesta» y nombra la fecha y el resumen; `docs/areas/PANT/prototipo-interfaz.md` tiene los datos de «## Por qué» y las cinco técnicas con lo que hace falta para hacerlas; los tres tickets llevan sus decisiones nuevas; `npm run tickets` y `make check` en verde.

**Leer primero:** `docs/plan.md:95-100` y el §17.1 (`git grep -n "^### 17.1" -- docs/plan.md`); `docs/tickets/pant-pantallas.md` y `docs/tickets/pant-pantallas-material.md` («## Decisiones del dueño (05-12-2026)»); `docs/tickets/specs-tutor-socratico.md`; el informe del prototipo, fuera del repositorio: `/home/florin/prototipo-interfaz/informe.md` (§1, §2, §3, §5 y §6, y «Dudas» 3, 4, 6, 8, 17 y 20) y la sesión del móvil, `/home/florin/prototipo-interfaz/resultados/resumen-05-12-2026.md`.

## Por qué

Los tickets `pant-pantallas` y `pant-pantallas-material` esperan, en su decisión 3, al ticket que decida el framework, y `arnes-diseno` (decisión 6) lo dejó para él. El dueño probó el 05-12-2026 tres variantes con el mismo aspecto (21 fotos iguales píxel a píxel): A, sin framework y sin compilar; B, el mismo código compilado con Vite 8; C, Preact 11 con signals.

- **A ciegas, en su móvil:** 7 pares de 15, casi todo puntuado 5 de 5. En «¿Cuál prefieres?», A–B 1–2, A–C 1–0 y B–C 2–1: ninguna llega a los 4 de 5 que pedía la regla del informe para compilar o para Preact.
- **Medida en el móvil:**

  | | B | C |
  |---|---|---|
  | Cambios de fase con fotogramas perdidos | 27 % | 29 % |
  | Hasta la siguiente pregunta (mediana) | 145 ms, prerenderizada el 100 % | 83 ms |
  | Interacción, p98 | 80 ms | 112 ms |

  Todo queda por debajo de 200 ms. A no se midió en el móvil; en el PC navega igual que B (69 y 69 ms hasta la siguiente).
- **Coste:**

  | | A | B | C |
  |---|---|---|---|
  | Paquetes | 0 | 15 (37 MB) | 91 (59 MB) |
  | Líneas propias | 97 | 97 | 224 |

## Decisiones del dueño (05-12-2026)

1. **Sin framework ni compilación para toda la app.** `docs/plan.md:97` («Sin paso de compilación») no cambia, y `:99` deja de ser propuesta. Porqué: el dueño no nota diferencia entre las tres y A no añade dependencias (datos en «## Por qué»).
2. **Las otras modalidades no se prototipan.** Respuesta escrita y numérica, ejemplos resueltos con pasos, autoexplicación, tareas y calibración son formularios y vistas fijas, más sencillos para A que la Sesión de práctica. Porqué: el dueño señaló que el prototipo solo tenía preguntas de opciones, y se decidió que no hace falta.
3. **El chat del tutor socrático se prueba antes con un prototipo pequeño sin framework.** Es la única modalidad con varios turnos seguidos y respuestas que llegan poco a poco. Si no sirve, se reabre solo entonces si hace falta framework o compilación. Va en `docs/plan.md:99` y en las decisiones de `specs-tutor-socratico`.
4. **Las técnicas del prototipo van en los tickets que hacen sus pantallas,** sin tickets nuevos:
   - En `pant-pantallas` (Sesión de práctica):
     - View Transitions entre documentos con `@view-transition { navigation: auto }`; funcionan también tras POST → 303;
     - precarga de la pregunta siguiente con la cabecera `Speculation-Rules` en la fase de feedback, con el tipo `application/speculationrules+json`;
     - muelles `linear()` como tokens;
     - el deslizador de confianza declara también en `pointerup`, porque un toque en el valor de partida no dispara `input`.
   - En `pant-pantallas-material`: la hoja de la fuente es un `<dialog>` que se abre y se cierra sin JS (`closedby="any"`, `command`/`commandfor`), y su arrastre lo lleva el cliente.
5. **El informe entra resumido** en `docs/areas/PANT/prototipo-interfaz.md`. Lleva los datos de la decisión y lo que hace falta para hacer las cinco técnicas, sin el código del prototipo y sin cómo se hizo el prototipo. El texto no menciona agentes ni IA de desarrollo.

## Dudas

**¿Qué hace que el prototipo del chat «sirva»?** Respuesta (dueño, 05-12-2026): la propuesta recomendada. El ticket impl del chat escribe el criterio antes de hacer el prototipo, con la misma forma que el de la Sesión de práctica; no sirve si salta el desplazamiento al llegar cada trozo, si se pierden fotogramas al escribir o si el dueño lo nota peor que la Sesión de práctica, y los umbrales numéricos salen de los datos del propio prototipo.
- **Hallazgo.** La decisión 3 dice «si no sirve, se reabre solo entonces si hace falta framework o compilación», pero no fija el criterio. Para las tres variantes de la Sesión de práctica el informe tenía una regla escrita antes de probar (4 de 5 a ciegas, sin empeorar INP ni fotogramas perdidos); para el chat no hay ninguna, y `specs-tutor-socratico` no la lleva.
- **Propuesta (recomendada).** Que el ticket impl del chat la escriba antes de hacer el prototipo, con la misma forma: el dueño lo prueba en su móvil con un turno simulado que llega por trozos, y «no sirve» si salta el desplazamiento al llegar cada trozo, si se pierden fotogramas al escribir o si el dueño lo nota peor que la Sesión de práctica. Los umbrales numéricos, con los datos del propio prototipo.
- **Alternativa.** Fijar el criterio ya, en `specs-tutor-socratico`. Costaría una decisión sin haber visto el chat y obligaría a cambiar el ticket specs, que está aparcado hasta después del primer release.

**¿Quién decide la compresión y la caché de los estáticos sin compilar?** Respuesta (dueño, 05-12-2026): la propuesta recomendada. Lo mide `pant-pantallas` con sus pantallas reales en el móvil y, si compensa, abre un ticket PANT.
- **Hallazgo.** Sin compilar, el servidor sirve el CSS y el JS tal cual, con `no-cache` y `ETag`: 36 peticiones 304 por pregunta y 388 KB en frío (`docs/areas/PANT/prototipo-interfaz.md`, «Lo que A paga»). Comprimir al vuelo con `node:zlib` no añade dependencias ni compilación. `pant-servidor` ya está hecho y ningún ticket abierto lo lleva.
- **Propuesta (recomendada).** Que lo mida `pant-pantallas`, con sus pantallas reales y en el móvil, y, si compensa, abra un ticket PANT para ello. En el prototipo la diferencia con compilar eran milisegundos por cable y en local.
- **Alternativa.** Un ticket PANT ahora, antes de `pant-pantallas`. Se haría con los 12 ítems de prueba, no con las pantallas reales.
