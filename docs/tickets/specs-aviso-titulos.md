---
fase: specs
area: PANT
depende: []
toca: [features/pantallas.feature, config/en-rojo/PANT-*, docs/tickets/specs-aviso-titulos.md, docs/tickets/pant-pasos-aviso.md, docs/tickets/pant-aviso.md]
estado: abierto
---
# La aplicación avisa, al empezar y en Ajustes, de que no da títulos

**Qué:** una regla nueva de PANT. PANT está cerrada, así que la regla va como pendiente suyo (plan §6, «Pendientes de un área cerrada»). La primera vez que se abre una instalación nueva, la persona ve un aviso de lo que la aplicación es y lo que no es. No tiene que aceptarlo para seguir, y el mismo texto queda siempre en Ajustes, en un apartado «Qué es esta aplicación». Este ticket escribe la regla y sus escenarios y crea un fichero en `config/en-rojo/` por escenario. También escribe los tickets que siguen: `pant-pasos-aviso`, de aceptación, y `pant-aviso`, de impl, que depende del primero.

**Hecho cuando:** los escenarios de la regla nueva, con su ID `PANT-n.m` y `@extrapolacion`, dicen cuatro cosas. El aviso sale la primera vez, con el texto exacto de la decisión 1. La persona puede ir a cualquier pantalla sin aceptarlo. No vuelve a salir al abrir la aplicación otra vez. «Qué es esta aplicación», en Ajustes, lleva el mismo texto. Además, hay un fichero en `config/en-rojo/` por escenario, están escritos `pant-pasos-aviso` y `pant-aviso` con su `depende` y su `toca`, y `make check-specs` da verde.

**Leer primero:** `features/pantallas.feature`: la cabecera, la regla de los ajustes (`:87`) y la de los temas (`:107`); el plan §6, «Pendientes de un área cerrada» (`git grep -n "Pendientes de un área cerrada" -- docs/plan.md`); `docs/tickets/specs-descarga.md`, un specs vecino en un área cerrada, que también creó sus tickets de pasos e impl; `docs/tickets/specs-examen-final.md`, decisión 1, que enseña este aviso junto al nivel experto.

## Por qué

El dueño, el 06-12-2026: «La app debería ser completamente autónoma, pero avisar de que no permite obtener ningún título o conocimientos reglamentados, y que para ello se debe ir a examinarse por externos. Y no bloquear al estudiante». Hoy la aplicación no se lo dice a la persona: `git grep -n -i "título" -- features/` solo da la cabecera de `features/tareas.feature:4-5` («La pericia es … no un título»), que no sale en ninguna pantalla.

## Decisiones del dueño (06-12-2026)

1. **El texto:** «Esta aplicación te ayuda a estudiar con técnicas que respalda la investigación. No da títulos ni acredita conocimientos reglados: para eso tienes que examinarte en tu universidad o ante quien corresponda.»
2. **Sale al empezar, una vez, y no hay que aceptarlo.** Es lo que queda de «no bloquear al estudiante»: los frenos de la aplicación (diagnóstico, bucle semanal, objetivos, confianza y autoexplicación) se quedan como hoy, por decisión del dueño del mismo día.
3. **Queda siempre en Ajustes, en «Qué es esta aplicación».**
4. **Al dar el nivel experto, la aplicación enseña el aviso al lado.** Lo escribe `specs-examen-final`; aquí solo va el aviso.
