# Maquetas del móvil, versión 1

Cada pantalla y estado de `docs/tickets/movil-maquetas.md`, en Expo web a 412 px, en claro y en oscuro (tema Base). Se entra por `/maquetas` (índice) y `/maquetas/<id>?modo=claro|oscuro`; la app real no enseña esa ruta. Todo son datos de prueba. La exportación sale de `npx expo export --platform web` en `movil/`.

| Pantalla o estado | Claro | Oscuro |
| --- | --- | --- |
| Hoy | ![](capturas/hoy-claro.png) | ![](capturas/hoy-oscuro.png) |
| Hoy: sin conexión | ![](capturas/hoy-sin-conexion-claro.png) | ![](capturas/hoy-sin-conexion-oscuro.png) |
| Práctica: pregunta de opción múltiple | ![](capturas/practica-cerrada-claro.png) | ![](capturas/practica-cerrada-oscuro.png) |
| Práctica: pregunta abierta | ![](capturas/practica-abierta-claro.png) | ![](capturas/practica-abierta-oscuro.png) |
| Práctica: la confianza, sin declarar | ![](capturas/practica-confianza-claro.png) | ![](capturas/practica-confianza-oscuro.png) |
| Práctica: la confianza, elegida | ![](capturas/practica-confianza-elegida-claro.png) | ![](capturas/practica-confianza-elegida-oscuro.png) |
| Práctica: banda de acierto | ![](capturas/practica-acierto-claro.png) | ![](capturas/practica-acierto-oscuro.png) |
| Práctica: banda de fallo | ![](capturas/practica-fallo-claro.png) | ![](capturas/practica-fallo-oscuro.png) |
| Pregunta abierta: la corrección espera al PC | ![](capturas/abierta-espera-al-pc-claro.png) | ![](capturas/abierta-espera-al-pc-oscuro.png) |
| Pregunta abierta: la corrección que llega más tarde | ![](capturas/abierta-correccion-llega-claro.png) | ![](capturas/abierta-correccion-llega-oscuro.png) |
| Pregunta abierta: la IA no pudo corregir | ![](capturas/abierta-fallo-de-la-ia-claro.png) | ![](capturas/abierta-fallo-de-la-ia-oscuro.png) |
| Bucle semanal | ![](capturas/bucle-claro.png) | ![](capturas/bucle-oscuro.png) |
| Ajustes | ![](capturas/ajustes-claro.png) | ![](capturas/ajustes-oscuro.png) |
| Ajustes: avisos encendidos | ![](capturas/ajustes-avisos-encendidos-claro.png) | ![](capturas/ajustes-avisos-encendidos-oscuro.png) |
| Ajustes: el sistema niega el permiso | ![](capturas/ajustes-avisos-denegados-claro.png) | ![](capturas/ajustes-avisos-denegados-oscuro.png) |
| Permiso de los avisos (hoja) | ![](capturas/permiso-de-avisos-claro.png) | ![](capturas/permiso-de-avisos-oscuro.png) |
| Sincronizar: la última vez y qué pasó | ![](capturas/sincronizar-claro.png) | ![](capturas/sincronizar-oscuro.png) |
| Sincronizar: sin conexión | ![](capturas/sincronizar-sin-conexion-claro.png) | ![](capturas/sincronizar-sin-conexion-oscuro.png) |
| Sincronizar: con fallo | ![](capturas/sincronizar-con-fallo-claro.png) | ![](capturas/sincronizar-con-fallo-oscuro.png) |
| Entrar con la cuenta del dueño | ![](capturas/entrar-claro.png) | ![](capturas/entrar-oscuro.png) |
| Entrar: cuenta no admitida | ![](capturas/entrar-con-error-claro.png) | ![](capturas/entrar-con-error-oscuro.png) |
| Material | ![](capturas/material-claro.png) | ![](capturas/material-oscuro.png) |
| Pedir un borrador: PDF, dominio y páginas | ![](capturas/pedir-borrador-claro.png) | ![](capturas/pedir-borrador-oscuro.png) |
| Pedir un borrador: páginas no válidas | ![](capturas/pedir-borrador-con-error-claro.png) | ![](capturas/pedir-borrador-con-error-oscuro.png) |
| Borrador: subiendo el PDF | ![](capturas/borrador-subiendo-claro.png) | ![](capturas/borrador-subiendo-oscuro.png) |
| Borrador: espera al PC | ![](capturas/borrador-espera-claro.png) | ![](capturas/borrador-espera-oscuro.png) |
| Borrador: vuelve al móvil | ![](capturas/borrador-vuelve-claro.png) | ![](capturas/borrador-vuelve-oscuro.png) |
| Revisión: piezas por objetivo con sus marcas | ![](capturas/revision-claro.png) | ![](capturas/revision-oscuro.png) |
| Revisión: «Ver fuente» (hoja) | ![](capturas/revision-ver-fuente-claro.png) | ![](capturas/revision-ver-fuente-oscuro.png) |
| Revisión: corregir (hoja) | ![](capturas/revision-corregir-claro.png) | ![](capturas/revision-corregir-oscuro.png) |
| Revisión: descartar con «Deshacer» | ![](capturas/revision-descartada-claro.png) | ![](capturas/revision-descartada-oscuro.png) |
| Revisión: la decisión espera al PC | ![](capturas/revision-espera-al-pc-claro.png) | ![](capturas/revision-espera-al-pc-oscuro.png) |
| Revisión: la pieza ya se revisó en el PC | ![](capturas/revision-ya-en-el-pc-claro.png) | ![](capturas/revision-ya-en-el-pc-oscuro.png) |

## Supuestos para el dueño

1. **Pestañas:** Hoy · Material · Ajustes, como la web. El bucle semanal se abre desde Hoy y la revisión y el borrador, desde Material, con su pestaña activa. La sesión de práctica no lleva barra.
2. **Iconos:** los botones de icono llevan un glifo de texto (×) hasta que los iconos de trazo tengan su ticket.
3. **Hojas:** el permiso de los avisos, sincronizar, «Ver fuente» y corregir suben desde abajo sobre un velo; en el móvil se cierran también arrastrando. La maqueta solo las pinta ya subidas.
4. **Sincronizar** es una hoja que se abre desde Ajustes, con la última vez y qué pasó; el estado sin conexión dice «la copia se subirá al volver».
5. **Pregunta abierta sin PC:** la sesión sigue con la siguiente pregunta; la corrección que llega más tarde se avisa en Hoy.
6. **Pedir un borrador:** tres pasos en una sola pantalla (PDF, dominio, páginas), con el botón desactivado mientras las páginas no sean válidas.
7. **Revisión:** cada pieza lleva Aprobar, Corregir, Ver fuente y Descartar; descartar enseña la barra «Deshacer». Una decisión tomada sin PC se queda marcada «Aprobada, espera al PC» con «Se aplicará cuando el PC esté encendido.»
8. Los textos de los estados que fija la feature (`features/movil.feature`) se han copiado tal cual; el resto de textos son propuestas.
