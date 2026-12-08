---
fase: impl
area: MATE
depende: [mate-iconos-datos, pant-rangos]
toca: [src/aplicacion/comun/aplicacion.ts, src/interfaz/pantallas/material/, src/interfaz/pantallas/mate-*.ts, src/interfaz/pantallas/pant-hoy.ts, src/interfaz/pantallas/pant-progreso.ts, src/interfaz/pantallas/pant-practica.ts, src/interfaz/cliente/, src/interfaz/publico/, src/interfaz/render/, src/interfaz/respuestas.ts, src/interfaz/servidor-http.ts, src/aplicacion/mate/, tests/unidad/interfaz/, tests/unidad/aplicacion/mate/, config/en-rojo/MATE-10.*, docs/areas/MATE.md, docs/deuda-diseno.md, docs/tickets/mate-iconos-revision.md]
estado: abierto
---
# MATE: la revisión «Nombres e iconos», «Ver todos» y el aviso «Por revisar» de Material

**Qué:** las pantallas del nombre y el icono de los objetivos, siguiendo la maqueta aprobada (`docs/areas/PANT/maquetas/revision-icono.html`, `revision-icono-todos.html` y `material-aviso-iconos.html`): en la revisión del borrador, el nombre y el icono de cada objetivo se ven y se corrigen (MATE-10.4); la revisión «Nombres e iconos» enseña cada propuesta con la marca «Propuesto por la IA» y se aprueba de una vez (10.11); la rejilla, con el icono elegido, sus 11 sugeridos y el botón «Ver todos» (10.17); «Ver todos» abre el catálogo entero por ámbitos, con el nombre de cada icono (10.18), y el que se escoge pasa a ser el del objetivo (10.19); y el aviso «Por revisar» de Material cuando hay una propuesta (10.9). Si MATE-10.7 necesita que una pantalla del dominio llame al caso de uso de `mate-iconos-datos` al abrirse, la llamada se pone aquí. Los iconos se dibujan con `src/interfaz/iconos/` (`pant-iconos-dibujos`), y los datos y la validación son de `mate-iconos-datos`.

**Hecho cuando:** MATE-10.4, 10.9, 10.11 y 10.17 a 10.19, y los que dejó `mate-iconos-datos` para las pantallas salvo MATE-10.12, pasan y salen de `config/en-rojo/`; cada pantalla tiene sus pruebas de `render` y las de accesibilidad de PANT; vista con `agent-browser` a 412 px, en claro y en oscuro, sigue la maqueta, con las capturas enlazadas en el PR; `make check` da verde; y el PR está fusionado.

**Leer primero:** las tres páginas de la maqueta y `docs/areas/PANT/maquetas/index.html`; `features/material.feature:937-1195`; `docs/tickets/pant-maqueta-rangos.md`, «## Decisiones del dueño»; `docs/tickets/mate-iconos-datos.md`; `docs/areas/PANT.md` (pantallas, render y cliente); `docs/areas/PANT/DESIGN.md`, «Iconos de los objetivos» (`git grep -n "Iconos de los objetivos" -- docs/areas/PANT/DESIGN.md`).

## Por qué

Es la mitad de pantallas del ticket 3 de «Tickets que hacen falta después» de `docs/tickets/specs-icono-objetivo.md` (`impl-icono-objetivo-mate`). Las tres páginas de la maqueta las aprobó el dueño el 07-12-2026 con `pant-maqueta-rangos`, y `pant-rangos` las listaba, pero son de MATE-10.

## Decisiones del dueño (07-12-2026)

1. **Las pantallas de MATE-10, aparte de los datos** («Dos tickets (recomendado)», en la entrevista de los tickets de iconos).
2. **Las tres páginas de revisión y aviso de la maqueta son de este ticket, no de `pant-rangos`.**
3. **Espera a `pant-rangos`.** Los dos tocan `src/interfaz/servidor-http.ts`, `src/interfaz/cliente/` y `src/interfaz/publico/`, y así no se pisan (resumen de la entrevista, confirmado por el dueño).

## Decisiones del dueño (08-12-2026)

1. **La fila «Nombres e iconos de los objetivos» de Material sale sin la marca «Por revisar» solo sin IA configurada, cuando algún objetivo aprobado no tiene nombre ni icono y no hay propuesta.** Sin IA no llegan propuestas, y sin esa fila MATE-10.14 (el nombre y el icono rellenados a mano) no tiene por dónde entrar salvo la dirección a mano. Con IA, la fila solo sale con propuestas, con la marca, como dice MATE-10.9, y la app pide a la IA los nombres que faltan al abrir (MATE-10.7). La condición vive en una sola función de la aplicación, `apartadoDeLosNombres(mesa, hayIa)` (`src/aplicacion/mate/propuestas-de-nombre.ts`), con su prueba unitaria: con IA y sin propuestas no sale; sin IA y con un objetivo sin nombre sale sin marca; con propuestas sale con la marca. Falta el escenario de la fila sin IA en `features/material.feature`: lo añadirá un ticket de specs con el visto bueno del dueño (`D-MATE-16` en `docs/deuda-diseno.md`).

## Dudas

**¿Cómo pasa MATE-10.13 con la fila «Nombres e iconos» también sin IA?** Respuesta (dueño, 08-12-2026): la fila sin marca sale solo sin IA configurada; con IA solo sale con propuestas. MATE-10.13 pasa con esa condición y sale de `config/en-rojo/`; el hallazgo y las opciones de abajo quedan como historia.
- **Hallazgo.** El último paso del escenario (`features/material.feature:1119`, «la pantalla «Material» ya no enseña «Nombres e iconos de los objetivos»») falla: el contenido base de `tests/aceptacion/soporte/contenido.ts:11` tiene O1, O2 y O3 aprobados y el escenario solo da nombre e icono a O2 y O3. O1 sigue sin nombre ni icono, y por la decisión del dueño del 08-12-2026 la fila sale (sin marca). El código hace lo que dice la decisión; el resto del escenario (el contenido aprobado, la instrucción, los ítems, las propuestas) pasa.
- **Propuesta (recomendada).** Dejar `config/en-rojo/MATE-10.13` y que un ticket de specs cambie el escenario (por ejemplo, un «Dado que O1 tiene el nombre y el icono» antes de aprobar, o que la última línea diga «sin la marca «Por revisar»»), junto con el escenario de la fila sin IA de `D-MATE-16`. Este carril no toca `features/` ni `tests/aceptacion/`.
- **Alternativa.** Que la decisión del 08-12 se limite a «sin IA y sin objetivos con propuesta pendiente en ningún caso», lo que dejaría fuera MATE-10.14 con objetivos sin nombre tras aprobar otros; no es lo que pidió el dueño.
