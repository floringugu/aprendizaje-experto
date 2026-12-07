---
fase: impl
area: TARE
depende: [tare-examen-correccion]
toca: [docs/areas/TARE/maquetas/, docs/tickets/tare-maqueta-examen.md]
estado: hecho
---
# TARE: la maqueta del examen final, para que el dueño la apruebe antes de las pantallas

**Qué:** las maquetas estáticas, en `docs/areas/TARE/maquetas/`, de lo que va a pintar `tare-examen-pantallas`. Hay una página por pantalla y estado, con el estilo y los componentes de `docs/areas/PANT/maquetas/` (enlazados, sin copiarlos si se puede) y un `index.html` que las lista:
- **El dominio:** el botón «Examen final» o, si falta dominar algún objetivo, el texto de que aparece al dominarlos todos (TARE-2.1 y 2.2).
- **Al empezar:**
  - el examen o lo que le falta, con la opción de pedirlo otra vez (TARE-2.5, 2.7 y 3.3);
  - sus modelos citados y su duración, con su origen (TARE-2.8 y 2.9).
- **El examen en curso:** el tiempo que queda.
- **Corrigiendo:** el examen y su resultado salen así mientras la IA corrige un examen que se entregó solo al acabarse el tiempo, sin aprobado ni acierto definitivos (TARE-2.10).
- **El resultado:**
  - el acierto y si está aprobado;
  - la corrección de cada pregunta abierta, criterio a criterio: el nivel con su descriptor, el del nivel más alto y la justificación;
  - «Nota dudosa: no cuenta para el aprobado» y el aviso «La nota de la IA puede tener errores.» (TARE-4.3 y 4.5).
- **Un examen suspendido:** los objetivos fallados que vuelven a la práctica (TARE-5.1 y 5.2).
- **El nivel experto:** el aviso de que no es un título, con el texto exacto de TARE-3.1.

Todas las páginas van en claro y en oscuro, a 412 px. Las correcciones usan las fichas de AYUD (`src/interfaz/render/fichas.ts`) tal como son. Ningún texto nombra una aplicación, una marca ni un producto. La aprobación es del dueño. El orquestador publica la maqueta, y el enlace y lo que decida el dueño los escribe `tare-examen-pantallas` en su «## Maqueta aprobada».

**Hecho cuando:**
- Las maquetas están en `docs/areas/TARE/maquetas/`.
- Se ven a 412 px, en claro y en oscuro, con `agent-browser`, y las capturas van en el PR.
- Cada estado de la lista tiene su página.
- `make check` da verde.
- El PR no lleva la fusión automática: se fusiona cuando el dueño apruebe la maqueta.

**Leer primero:** `docs/tickets/tare-examen-pantallas.md` (lo que pintará, y la decisión 1, «Maqueta antes»); `features/tareas.feature:126-260` (TARE-2 y 3.1), `:331-414` (TARE-4) y `:415-460` (TARE-5); `docs/areas/PANT/maquetas/index.html`, `estilo.css` y `bucle-paso-1.html`, el modelo de una maqueta aprobada; `docs/tickets/bucl-pantallas.md` («## Maqueta aprobada»).

## Por qué

El dueño decidió el 06-12-2026 ver la maqueta del examen final antes de construir sus pantallas (decisión 1 de `docs/tickets/tare-examen-pantallas.md`). La maqueta de TARE que vio ese día tenía las evaluaciones externas, que ya no existen, y no sirve. `tare-examen-pantallas` está listo desde que se fusionó `tare-examen-correccion` y solo espera a esta maqueta.

## Decisiones del dueño (06-12-2026)

1. **Maqueta antes**, como con los rangos (#231) y el bucle (`bucl-pantallas`): la aprueba el dueño en su móvil antes de que se construya ninguna pantalla de TARE.

## Notas

Suposiciones de la maqueta, para que el dueño las vea al aprobar:
- (a) Hay una pantalla «Empezar el examen» antes de que corra el reloj.
- (b) Las siete causas de TARE-2.7 se enseñan en una página de lista, no una por pantalla.
- (c) No se hizo la pantalla de TARE-3.7 (fecha desde la que otro aprobado da el nivel experto), porque el ticket no la listaba.
- (d) Solo P4 y P8 tienen página de corrección; las demás abiertas usan las mismas fichas.
- (e) Se añadió «Para acertar basta el nivel N» y «Tu respuesta» en la corrección.
