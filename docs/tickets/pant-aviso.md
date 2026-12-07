---
fase: impl
area: PANT
depende: [pant-pasos-aviso]
toca: [src/aplicacion/pant/, src/aplicacion/comun/aplicacion.ts, src/interfaz/pantallas/pant-*.ts, src/interfaz/pantallas/ajustes/, src/interfaz/render/, src/interfaz/cliente/, src/interfaz/publico/, src/interfaz/respuestas.ts, src/interfaz/servidor-http.ts, docs/areas/PANT/maquetas/, docs/areas/PANT.md, docs/deuda-diseno.md, tests/unidad/aplicacion/pant/, tests/unidad/interfaz/, config/en-rojo/PANT-*, config/cerradas/PANT, docs/tickets/pant-aviso.md]
estado: hecho
---
# La aplicación avisa de que no da títulos al empezar y en Ajustes

**Qué:** implementa la regla PANT-9 de `specs-aviso-titulos`. La aplicación guarda si la persona ya vio el aviso, y la primera vez que se abre una instalación nueva lo enseña, con el texto exacto de la decisión 1 de `docs/tickets/specs-aviso-titulos.md`. No hay nada que aceptar y no bloquea ninguna pantalla; se da por visto al enseñarse y no vuelve a salir, tampoco tras un reinicio. Ajustes lleva un apartado «Qué es esta aplicación» con el mismo texto, siempre. El texto es una sola constante: el aviso y Ajustes no lo repiten. Al dar el nivel experto la aplicación enseña el aviso al lado, pero eso es de `specs-examen-final`, no de este ticket.

**Hecho cuando:** los escenarios PANT-9.1 a PANT-9.6 pasan y sus ficheros salen de `config/en-rojo/`; el aviso y el apartado, vistos con `agent-browser` a 412 px en claro y en oscuro, se leen bien; `revisor-evidencia` ha revisado el texto; `make cerrar-area A=PANT` da verde; y `make check` da verde.

**Leer primero:** las «Decisiones del dueño (06-12-2026)» de `docs/tickets/specs-aviso-titulos.md`; la regla PANT-9 de `features/pantallas.feature`; «Mecanismo» de `docs/areas/PANT.md`; `docs/areas/PANT/DESIGN.md` y `docs/areas/PANT/maquetas/ajustes.html`; `src/aplicacion/pant/preferencias.ts` (el fichero de las preferencias, que comparte con los temas).

## Por qué

El dueño lo pidió el 06-12-2026 (`specs-aviso-titulos`, «## Por qué»): hoy la aplicación no dice a la persona que no da títulos.

## Dudas

**¿Dejamos constancia de que «técnicas que respalda la investigación» se refiere a cada técnica y no al conjunto?** Respuesta (dueño, 07-12-2026): dejarlo tal cual; no se apunta nada.
- **Hallazgo.** `revisor-evidencia` (06-12-2026) no ve nada que impida cerrar, pero la frase del aviso (`src/aplicacion/pant/aviso.ts:9`) puede leerse como «el sistema está respaldado». El informe respalda técnica a técnica (`docs/investigacion.md` §1); la secuencia de fases, el uso combinado y la aditividad son extrapolación (§4, §6), y la IA generativa como tutor no se revisó (§6).
- **Propuesta (recomendada).** No cambiar el texto, que es decisión 1 del dueño; apuntar en «Decisiones del dueño» de `specs-aviso-titulos` que la frase habla de cada técnica y no promete eficacia del conjunto ni tiempo hasta la pericia.
- **Alternativa.** Dejarlo como está: la frase dice «te ayuda», más débil que lo que dice el informe.

**¿Hace falta una frase junto a la marca «Fase: avanzado y experto» de Hoy?** Respuesta (dueño, 07-12-2026): nada ahora; se revisa en `specs-rangos` / `pant-rangos`, cuando «Experto» se pinte como rango.
- **Hallazgo.** `src/interfaz/pantallas/pant-hoy.ts:19` pinta esa marca al dominar todos los objetivos, sin examen. Es el nombre de la fase del informe, pero puede leerse como nivel alcanzado, y el aviso de Hoy sale una sola vez. Lo contienen MAST-6.5 y el apartado fijo de Ajustes.
- **Propuesta (recomendada).** Nada ahora: el apartado de Ajustes es permanente y MAST-6.5 ya dice que dominar los objetivos no da el nivel experto. Revisarlo en `specs-rangos` / `pant-rangos`, cuando «Experto» se pinte como rango y deba llevar el aviso al lado (`specs-rangos.md:27`).
- **Alternativa.** Un ticket de specs para una frase corta bajo la marca.

**¿Se da el aviso por visto al calcular el modelo de Hoy o al entregar la página?** Respuesta (dueño, 07-12-2026): dejarlo así, al calcular el modelo de Hoy; Ajustes cubre el caso de una página que no llega a pintarse.
- **Hallazgo.** `src/aplicacion/pant/pantalla-hoy.ts` lo marca al calcular el modelo (PANT-9: «se da por visto al enseñarse»). Si la página no llegara a pintarse, la persona solo lo vería en Ajustes.
- **Propuesta (recomendada).** Dejarlo así: el apartado de Ajustes cubre ese caso y un acuse de recibo al entregar añadiría una ruta sin un dato que lo pida.
- **Alternativa.** Marcarlo desde una petición aparte al pintar la página.
