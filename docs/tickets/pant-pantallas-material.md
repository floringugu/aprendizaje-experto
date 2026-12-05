---
fase: impl
area: PANT
depende: [pant-pantallas, pant-adaptadores, pant-maquetas, arnes-diseno, arnes-interfaz]
toca: [src/interfaz/pantallas/mate-*.ts, src/interfaz/pantallas/pant-ajustes.ts, src/interfaz/render/, src/interfaz/cliente/, src/interfaz/publico/estilo/, tests/unidad/interfaz/pantallas/mate-*.test.ts, tests/unidad/interfaz/pantallas/pant-ajustes.test.ts, tests/unidad/interfaz/render/, tests/unidad/interfaz/cliente/, docs/tickets/pant-pantallas-material.md, docs/deuda-diseno.md, docs/areas/PANT.md, src/aplicacion/mate/limite-de-uso.ts, tests/unidad/aplicacion/mate/limite-de-uso.test.ts, src/infraestructura/mate/claude-code-en-pc.ts, tests/unidad/infraestructura/mate/claude-code-en-pc.test.ts, src/interfaz/servidor-http.ts, tests/unidad/interfaz/servidor-http-subida.test.ts, tests/unidad/interfaz/pantallas/peticion-de-prueba.ts, tests/unidad/interfaz/pantallas/practica-de-prueba.ts, tests/unidad/infraestructura/mate/claude-code-en-pc-limite.test.ts, tests/unidad/infraestructura/mate/claude-code-de-prueba.ts]
estado: abierto
---
# PANT: las pantallas de MATE y el inicio de sesión de Claude Code en Ajustes

**Qué:** las pantallas de MATE del plan §17.6: el material (subir PDF, PPTX y DOCX, o una URL, y verlo), redactar un borrador, Revisión del material (los filtros Pendientes, No está en tu material y Cita no encontrada; «Ver fuente» en una hoja con el gesto de `pant-cliente`; aprobar, corregir y descartar una a una, con deshacer; el `diagrama` como imagen; «Va antes de T3»), y en Ajustes el inicio de sesión de Claude Code (el enlace y, si hace falta, la casilla del código; corta a los 5 minutos y tiene «Cancelar»; nunca muestra credenciales). Usan los casos de uso de MATE que ya existen, cada una en su fichero `src/interfaz/pantallas/mate-<pantalla>.ts`, como fija `pant-pantallas` (PANT, «Una pantalla por fichero»). Sale del ticket `pant` (dividido el 30-11-2026).

**Hecho cuando:** cada pantalla está en su fichero, con pruebas de `render/` y de sus acciones (también la subida de un fichero por el servidor); `revisor-evidencia` ha revisado los textos; `web-design-guidelines` no deja ningún hallazgo sin arreglar o sin justificar en el PR (si choca con el §17, manda el §17); Material, Revisión del material y el inicio de sesión de Ajustes, vistos con `agent-browser` a 412 px en claro y en oscuro, coinciden con sus maquetas de `docs/areas/PANT/maquetas/`, y `make check` da verde.

**Leer primero:** el plan §17.6 y §17.7 (`git grep -n "^### 17.6" -- docs/plan.md`); el registro de pantallas en `docs/areas/PANT.md`; `docs/areas/PANT/DESIGN.md` y las maquetas de Material y Revisión del material en `docs/areas/PANT/maquetas/`; `features/material.feature`; `src/aplicacion/mate/casos-de-material.ts`.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). Las pantallas de MATE son la mitad de las del primer release y no las necesitan Hoy ni Sesión de práctica, así que van en su propio carril, detrás del registro.

## Decisiones del dueño (05-12-2026)

1. **Las maquetas de `pant-maquetas` son la referencia.** El estilo, la fuente Inter y los colores salen de `docs/areas/PANT/DESIGN.md`, no del Frutiger Aero ni de la Selawik del §17.1 y el §17.2, que actualiza `arnes-diseno`.
2. **`web-design-guidelines` revisa las pantallas.** Cada hallazgo se arregla o se justifica en el PR. Si choca con el §17, manda el §17.
3. **Resuelta: sin framework ni compilación** (`arnes-interfaz`, 05-12-2026; plan §2, «Interfaz web local»). Este ticket no se reescribe. Los datos y las técnicas, en `docs/areas/PANT/prototipo-interfaz.md`.
4. **La hoja de la fuente es un `<dialog>`** que se abre y se cierra sin JS (`closedby="any"`, `command` y `commandfor`); su arrastre lo lleva el cliente, con la curva `--muelle-hoja` que fija `pant-pantallas`. Qué hace falta, en `docs/areas/PANT/prototipo-interfaz.md`, técnica 4; cómo anima al abrirse y al cerrarse, en la decisión 5.
5. **La hoja de la fuente sube desde abajo al abrirse y baja al cerrarse** (dueño, 05-12-2026). Sube con la curva de `--muelle-hoja`. Al cerrarse con «Cerrar», con Escape o con un toque fuera, baja con la misma curva, solo con CSS: `@starting-style` y `transition-behavior: allow-discrete` en `display` y `overlay`. Con «reducir movimiento» no se anima (`docs/areas/PANT/DESIGN.md`, «Qué sí y qué no»).
6. **Lo que tarda en el PC va en segundo plano, y la pantalla se actualiza sola.** «Redactar un borrador» arranca la redacción en el PC y vuelve enseguida a Material, que dice «Redactando el borrador…» hasta que sale «Revisar el borrador» o el fallo. Lo mismo el inicio de sesión de Claude Code en Ajustes: el enlace, la casilla del código y «Sesión iniciada» salen solos cuando llegan. Solo cambia el aviso: la página no se recarga entera ni borra lo que se esté escribiendo (el código, una URL). Con el móvil bloqueado el PC sigue. *Descartado:* que la petición espere a que acabe la redacción, porque si el móvil se bloquea o el navegador corta la conexión no se ve ni el resultado ni el fallo.
7. **Si la redacción falla por el límite de uso, el aviso lo dice.** «Claude Code ha llegado a su límite de uso.» Cualquier otro fallo: «No se ha podido redactar el borrador. Tu material sigue guardado. Vuelve a intentarlo más tarde.» La salida de `claude` no se enseña ni se registra (plan §0, «Inicio de sesión de Claude Code», 20-10-2026). Reconocer el límite es leer un texto de la CLI que puede cambiar: va en el adaptador, junto a `PIDE_CODIGO`, y se contrasta a mano con la CLI real al cerrar el área, como dice «Lo que hay que saber de la implementación» de `docs/tickets/pant-adaptadores.md`.
8. **El diagrama se muestra como imagen, con `<img>`.** El SVG lo escribe la IA a partir de material de fuera, así que no se mete en la página: se sirve en su propia ruta como `image/svg+xml` y se pinta con `<img>`, donde el navegador no ejecuta nada, no carga nada de fuera y no deja meter HTML. Sin saneador propio. En el tema oscuro se invierten sus colores con CSS. *Descartado:* meterlo en la página con un saneador propio, como la maqueta, porque es código de seguridad y un fallo suyo deja meter HTML.

## Hecho y lo que falta (05-12-2026)

**Hecho (primer PR):** pendiente de rellenar al cerrar el corte.

## Dudas

**¿Cómo se elige el dominio en Material, y cómo se sube un fichero sin estilo nuevo?** Respuesta: pendiente.
- **Hallazgo.** La maqueta `material.html` enseña un solo dominio («Material de ficticio») y no dice cómo se llega a él ni cómo se crea el primero. Hoy manda a «tu material en la pestaña Material» cuando no hay dominios, y un dominio solo entra en `dominios.json` cuando se aprueba su primera pieza (`escribirPar`), así que el primer dominio no está en ningún índice. `Ficheros` no sabe listar carpetas, así que tampoco se pueden listar los que solo tienen material. La maqueta tampoco tiene el selector de fichero: «Subir un fichero» es un enlace.
- **Propuesta (recomendada).** `/material?dominio=<dominio>` es la pantalla de la maqueta. Sin `dominio`, Material enseña los dominios del índice como enlaces y un campo «Nombre del dominio» para abrir uno nuevo (un `GET`). Para subir, el campo de fichero nativo con su etiqueta y el botón «Subir el fichero», sin CSS nuevo, para que la hoja siga igual a la de las maquetas (`tests/unidad/interfaz/estilo.test.ts`).
- **Alternativa.** Añadir a la maqueta y a la hoja servida un selector de dominio y un botón de fichero con el estilo de la maqueta, en un PR que toque `docs/areas/PANT/maquetas/`. Cambia la maqueta aprobada.
