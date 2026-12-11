---
fase: specs
area: PANT
depende: [specs-web-sin-practica]
toca: [features/pantallas.feature, features/instrumentacion.feature, features/movil.feature, config/parametros/, config/en-rojo/, docs/cobertura-investigacion.md, docs/areas/PANT/DESIGN.md, docs/tickets/movil-maquetas.md, docs/tickets/inst.md, docs/tickets/specs-racha-constancia.md]
estado: abierto
---
# PANT: Hoy enseña la racha de días cumplidos, con escudos y felicitaciones, y la instrumentación registra las sesiones

**Qué:** escribe en `features/` la racha que diseñó el dueño el 11-12-2026 (las decisiones, abajo). Hoy enseña cuántos días cumplidos lleva la persona seguidos. Unos escudos cubren solos un día que falta. Hay una felicitación al cumplir el día y otra mayor en los hitos. PANT-11.7 cambia solo para la racha: los puntos, las clasificaciones y las comparaciones siguen prohibidos. La instrumentación gana tres tipos de evento, cada uno con su CSV (INST-1): las sesiones, el tiempo de cada paso y la racha. Añade también a MOVI la regla de exportar los CSV desde el móvil y su pantalla a `movil-maquetas`. Cada número nuevo va a `config/parametros/` con `"extrapolacion": true`, salvo lo que respalde la §2.7 del informe. MOVI-7 no cambia.

**Hecho cuando:** las decisiones de abajo están en escenarios con su ID; PANT-11.7 deja ver la racha y sigue prohibiendo los puntos; los tres CSV nuevos tienen sus columnas en INST; MOVI tiene la regla de exportar desde el móvil y `movil-maquetas` lista la racha, las felicitaciones y la pantalla de exportar; los escenarios nuevos o cambiados están en `config/en-rojo/`; las filas O15 y 61 de `docs/cobertura-investigacion.md` dicen lo decidido; el revisor-evidencia da «Sin hallazgos»; `npm run tickets` y `make check-specs` dan verde; y el PR espera al dueño, porque toca `features/`.

**Leer primero:** `docs/investigacion.md` §2.7 (rachas, puntos y rangos), con `git grep -n "^### 2.7" -- docs/investigacion.md` y solo esa sección; `docs/tickets/specs-investigar-rachas-grupo.md`, «## Propuestas para el dueño», punto 1; `features/pantallas.feature:652-656` (PANT-11.7); la regla de los avisos diarios de `features/movil.feature` (MOVI-7, `git grep -n "no menciona rachas" -- features/movil.feature`); `features/instrumentacion.feature:25` (INST-1, un CSV por tipo de evento) e INST-2 (la exportación completa); `docs/areas/PANT/DESIGN.md:269` («reducir movimiento»); `docs/cobertura-investigacion.md:78-80` y `:110-111` (O14 y O15); y un parámetro de ejemplo, `config/parametros/acierto_examen_final.json`.

## Por qué

El objetivo del producto, fijado por el dueño el 11-12-2026, es que quien relee y subraya pase a practicar con recuperación espaciada sin abandonar. El cuello de botella es la constancia. La §2.7 del informe dice dos cosas:
- **Una racha intacta y destacada aumenta la continuación.** Siguieron el 92,5 % frente al 64,9 % (Silverman y Barasch, 2023), y un ensayo con unos 60.000 alumnos la confirma (Aulagnon et al., 2025).
- **Una racha rota y destacada la baja.** Siguieron el 45,2 % frente al 60,9 %.

Sobre el aprendizaje no hay ensayo fiable, así que la prueba de 4 semanas lo mide con los CSV de este ticket. El 11-12-2026 nadie había practicado todavía con la aplicación, así que no hay registros de sesiones que analizar.

## Decisiones del dueño (11-12-2026)

1. **Se enseña ya, en Hoy.** No espera a medir primero. Se reabre PANT-11.7 (decisión 11 de `specs-rangos`, 06-12-2026), pero solo para la racha. Los puntos siguen prohibidos: suben la cantidad, no la calidad (Mekler et al., 2017, en §2.7).
2. **Un día cuenta si está cumplido:** se han hecho todos los repasos del día, o no había ninguno pendiente. Estudiar de más no suma racha. **El día acaba a las 4:00, hora del móvil**: repasar a la 1:00 cuenta para el día anterior, para que quien estudia de noche no parta su sesión en dos días. La hora va a `config/parametros/` con `"extrapolacion": true`.
3. **Escudos.** Protegen la racha, porque romperla es lo que el informe asocia a dejarlo.
   - Se empieza con 1, y se gana 1 por cada 7 días cumplidos, **seguidos o no**: la cuenta hacia el escudo siguiente no se pierde si se rompe la racha, para ser clemente con quien vuelve.
   - Como mucho se tienen 3; con 3, no se ganan más hasta gastar uno.
   - Se gastan solos el día que falta, y la racha sigue. **El día cubierto no suma: la racha se congela**, y su número cuenta solo días cumplidos de verdad.
   - Los tres números van a `config/parametros/` con `"extrapolacion": true`.
4. **Una racha rota no se destaca.** Hoy enseña la racha nueva, desde 0 o 1, sin mencionar la pérdida ni su número, y sin «tu mejor racha».
5. **Felicitaciones.**
   - Una corta con animación al cumplir el día, y una mayor a los 7, 30 y 100 días; los hitos van a `config/parametros/`.
   - Con «reducir movimiento» se felicita sin animar (`docs/areas/PANT/DESIGN.md:269`).
   - Animar y felicitar no cuentan como puntos ni como comparación.
6. **Quien quiera estudiar más puede, sin premio y sin aviso.** Así hasta que la investigación de la dosis de estudio (`specs-investigar-dosis-estudio`) diga si conviene desaconsejarlo.
7. **MOVI-7 no cambia:** los avisos nunca hablan de la racha ni de días sin practicar.
8. **Los frenos se quedan.** La racha no cambia el planificador, las sesiones ni el bucle semanal.
9. **Tres CSV nuevos, solo para exportar.** Ninguna regla de la aplicación los usa, como el resto de INST.
   - **Sesiones**, una fila por sesión:
     - inicio y fin;
     - cómo acabó: se cerró la app, o pasaron 30 minutos sin actividad (parámetro con `"extrapolacion": true`);
     - repasos pendientes al empezar y repasos hechos;
     - si quedó a medias, es decir, sin acabar los repasos del día;
     - el paso en que se dejó.
   - **Tiempo por paso:** los segundos de cada paso de la sesión.
   - **Racha:** cada día cumplido, cada escudo ganado o gastado y cada rotura.
10. **Los CSV se exportan desde la app del móvil, no desde la web del PC.** `specs-web-sin-practica` cambia INST para decirlo. Este ticket añade la regla de MOVI, con la pantalla de exportar en `docs/tickets/movil-maquetas.md`, y en `docs/tickets/inst.md` los tres tipos de evento nuevos.

Lo que estas decisiones no fijen va a «## Dudas», con su «Propuesta (recomendada)» y «Respuesta: pendiente.»: no se decide en silencio.
