---
fase: specs
area: PLAN
depende: [specs-escritura-oral-diseno]
toca: [docs/investigacion.md, docs/cobertura-investigacion.md, docs/tickets/specs-investigar-dosis-estudio.md, docs/tickets/specs-examen-final.md, docs/tickets/specs-descarga.md]
estado: abierto
---
# El informe dice cuánto estudiar al día, con qué descansos y a qué hora, y si conviene estudiar de más

**Qué:** investigar en fuentes primarias la dosis de estudio y añadir lo encontrado a `docs/investigacion.md`, en una sección 2.9 nueva, con su fila en la tabla de §3, sus lagunas en §6 y sus referencias en §7. Seis preguntas. 1) Cuánto estudio al día rinde, y desde cuándo rinde menos cada minuto más. 2) Cuánto dura la atención sostenida, qué hace la fatiga mental y qué descansos ayudan (cuántos, cuándo y cuánto duran). 3) Si importa la hora del día: el cronotipo, y estudiar antes de dormir. 4) Si sobreaprender (seguir practicando lo ya dominado) ayuda a largo plazo o es tiempo perdido frente a espaciar. 5) Cuántos ítems nuevos al día admite una persona sin que la carga de repasos futura la haga abandonar, y si eso cambia con la dificultad del material o lo que ya sabe. 6) Si conviene desaconsejar o premiar estudiar más de lo planificado. Cada hallazgo lleva su tamaño del efecto y su calidad, separa lo medido sobre el aprendizaje de lo medido sobre la constancia, y señala los mitos (como el «lapso de atención de 10 minutos») cuando los encuentre. Termina con «## Propuestas para el dueño» en este ticket. No cambia `features/` ni `config/`: lo que se decida irá en tickets specs aparte.

**Hecho cuando:** la §2.9 responde a las seis preguntas con fuentes primarias citadas en §7 (metaanálisis o ensayos antes que estudios sueltos, y «según fuente secundaria» cuando lo sea); dice dónde la evidencia es débil o contradictoria; la tabla de §3 y `docs/cobertura-investigacion.md` tienen sus filas; toda referencia a una línea de `docs/investigacion.md` que se haya movido apunta a la línea nueva; «## Propuestas para el dueño» dice, para cada pregunta, qué haría la aplicación y qué no (un tope de ítems nuevos, una duración de sesión sugerida, descansos, la hora), con la cita; y `make check-specs` da verde.

**Leer primero:** `docs/investigacion.md` por partes, nunca entero: `git grep -n "^#" -- docs/investigacion.md` para el índice; la nota metodológica; lo que ya dice del intervalo óptimo según el horizonte (Cepeda et al., 2008), del sueño y la consolidación, de la atención al codificar y de las siestas (`git grep -n -i -E "Cepeda|sueño|siesta|atención" -- docs/investigacion.md`); la §2.8 que deja `specs-escritura-oral-diseno`, como modelo y para no repetirla; `features/planificador.feature`, PLAN-1 (FSRS adapta el intervalo a cada ítem) y `:449` (los pesos se optimizan con los repasos de la persona); y `docs/tickets/specs-racha-constancia.md`, decisión 6.

## Por qué

El 11-12-2026 el dueño preguntó:
- si la repetición espaciada tiene en cuenta que unas asignaturas necesitan más horas que otras;
- cuánto puede estudiar una persona con ritmos crecientes;
- cuál es el límite de la atención;
- si conviene incentivar estudiar cuando el cerebro está más fresco, y desaconsejar, sin obligar, estudiar de más.

El informe solo roza la dosis:
- el intervalo óptimo según el horizonte;
- la consolidación durante el sueño;
- que lo que no se atiende apenas se codifica, sin metaanálisis;
- el efecto de las siestas.

Nada dice de límites diarios, del lapso de atención, de la hora del día ni del sobreaprendizaje. Tampoco hay en `features/` ni en `config/parametros/` ningún tope de repasos o de ítems nuevos por día. Mientras tanto, la racha deja estudiar de más sin premio ni aviso (decisión 6 de `specs-racha-constancia`).

## Decisiones del dueño (11-12-2026)

1. **Investigar antes de decidir topes, descansos u horas.** Nada de esto entra en la aplicación hasta ver la evidencia.
2. **Quien quiera estudiar más debe poder.** La aplicación como mucho lo desaconseja; nunca lo prohíbe.
3. **Va detrás de `specs-escritura-oral-diseno`.** Las dos escriben `docs/investigacion.md`: esta sección es la 2.9.
4. **Las líneas movidas se arreglan en este PR**, como en el ticket anterior. Hay que buscar con `git grep -n "investigacion\.md" -- docs/ features/ config/` y añadir a `toca` lo que haga falta. `docs/plan.md` no se toca.
5. **Lo fusiona el dueño:** el informe tiene dueño en `.github/CODEOWNERS`.
