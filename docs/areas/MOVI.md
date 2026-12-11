# MOVI: la app del móvil, la sincronización y la entrada desde internet

Archivo del área: qué se decidió al implementarla y cómo fue. Se crea en la primera conversación del área copiando esta plantilla a `docs/areas/<ÁREA>.md`, y se completa al cerrarla (docs/plan.md §16, etapa 4).

El relevo de una conversación del área no va en este fichero: va en `reports/relevo.md` de su checkout, fuera de git (docs/plan.md §5, «Relevo»).

## Mecanismo

**Borrador de `specs-movil` (11-12-2026), pendiente de la aprobación del dueño antes de escribir `src/`.** Las reglas son las de `features/movil.feature` (MOVI-1 a MOVI-8) y las decisiones de `docs/tickets/arnes-movil.md` y `docs/tickets/specs-movil.md` (08-12-2026). La versión 1 es practicar sin conexión, sincronizar y los avisos locales de los repasos y del bucle; las tareas, el examen final y los avisos al instante («Corrección lista», «Borrador listo») son de la versión 2.

### Dónde vive cada cosa

- **El móvil (`movil/`, app Expo con TypeScript)** guarda el progreso, los ajustes y el material recogido en su almacenamiento local, y practica con la lógica de `src/dominio/`, importada y no copiada (decisión 2 de `movil-base`). El progreso del móvil es el que manda (decisión 2 de `arnes-movil`).
- **El PC** guarda en la carpeta de datos una copia del progreso (`progreso.json`, PANT-2) y el material aprobado (`contenido/<dominio>.json`). Su web queda para añadir y revisar material (MATE) y sigue siendo la que muestra el QR.
- **Los avisos** los programa el móvil con la API de notificaciones locales del sistema. No hay servidor de avisos hasta la versión 2.

### Emparejar la app

La app no es un navegador y no guarda cookies. Gana una ruta, `POST /app/emparejar` con `{ clave }`, que llama al mismo `emparejar` de `src/aplicacion/pant/emparejamiento.ts` que `GET /entrar` (la misma clave de un solo uso, MOVI-1) y devuelve el token de dispositivo de 256 bits en JSON. La app lo guarda y lo manda en `Authorization: Bearer <token>` a las rutas `/app/*`. El servidor compara su hash con `dispositivos.json`, como con la cookie. Un `Bearer` no viaja solo con la petición, así que `/app/*` no necesita la comprobación de `Origin` que protege a los `POST` de la web.

### Sincronizar (MOVI-5)

Una sola ruta, `POST /app/sincronizar`, con el dispositivo emparejado. La app manda su copia entera del progreso (el contenido de `progreso.json`, con su `version`) y las huellas SHA-256 de los ficheros de material que ya tiene. El servidor:

1. valida la copia (la versión conocida y la forma de `progreso.json`) y, si no vale, responde sin guardar nada;
2. la guarda en `progreso.json` por el puerto `Ficheros`, que escribe a un temporal y renombra: o queda la copia nueva entera o queda la vieja;
3. responde con los `contenido/<dominio>.json` cuya huella no es la que mandó la app, o ninguno si coinciden. Solo lee `contenido/`, así que los borradores sin aprobar no salen (MOVI-5.4).

La app sustituye su material por lo recibido solo cuando ha leído la respuesta entera, y anota la fecha y el resultado de la sincronización para su pantalla (MOVI-5.8). Si la conexión se corta, el móvil no ha cambiado nada y el PC tiene la copia vieja o la nueva, nunca media (MOVI-5.5). Mandar la misma copia dos veces deja el PC igual (MOVI-5.2), porque la copia sustituye y no se suma. La app sincroniza sola al abrirse si ve el servidor (MOVI-5.6). Sin conexión no intenta nada y lo dice (MOVI-5.7).

La copia es el progreso entero cada vez: es lo más simple con un solo escritor. No hay un dato del tamaño que alcanza `progreso.json` tras meses de uso; si molesta, es un ticket aparte con ese dato.

### Entrar desde internet (MOVI-2 y MOVI-3)

- **La dirección.** La pública de Funnel es el `ORIGEN` que el servidor ya tiene (`docs/areas/PANT.md`, «Pantalla completa e HTTPS»): en el PC se lanza `tailscale funnel` donde antes `tailscale serve`, y el servidor no cambia. Con él, la dirección de casa y la de Tailscale ya no dan datos y mandan a la pública; y `/emparejar` sigue pidiendo `Host` de loopback y niega lo que traiga `X-Forwarded-For`. D-PANT-34 anotó que eso no se ha probado con un proxy real: `movil-servidor` lo prueba con Funnel antes que nada.
- **Las rutas que se ven desde fuera** (la revisión de la decisión 3 de `specs-movil`):
  - sin emparejar: `GET /entrar` y `POST /app/emparejar`, ambas con el límite de intentos; los estáticos con versión (`/v/<huella>/…`) y `/manifest.webmanifest`, que no llevan nada del progreso;
  - con dispositivo emparejado: las pantallas de la web, sus acciones y `POST /app/sincronizar`;
  - desde ningún sitio de internet: `/emparejar`, la página del PC con el QR.
- **El límite de intentos.** Un contador, uno solo para todo el servidor, de claves equivocadas seguidas en `/entrar` y `/app/emparejar` (`intentos_maximos_emparejar`). Al llegar al límite, todo intento de emparejar da 429, con la clave buena también, durante `bloqueo_emparejar_minutos`. Un emparejamiento bien hecho pone el contador a cero. El contador es de todo el servidor porque lo que llega por Funnel viene del propio PC y la dirección de origen no distingue a nadie (MOVI-3.4). Vive en memoria: reiniciar el servidor lo pone a cero, y para eso hay que tener acceso al PC. No limita a quien ya está emparejado (MOVI-3.6).
- **Lo que no se resuelve aquí.** Sin contraseña (decisión 3): un token robado de un móvil da acceso a todo mientras esté en `dispositivos.json`, y retirarlo hoy es borrar su hash a mano. Funnel hace que ese riesgo sea de internet entera y no solo del dueño; si el dueño quiere una pantalla para retirar dispositivos, es un ticket aparte.

### Avisos locales (MOVI-6 a MOVI-8)

Una función pura de `src/dominio/`, que `movil-servidor` o `movil-practica` colocarán en su sitio, recibe el estado (los repasos programados, el último bucle), los ajustes de avisos (encendidos y hora), la fecha y la hora de ahora y los parámetros (`dias_con_avisos_programados`, `periodicidad_bucle_dias`), y devuelve la lista completa de avisos que debe haber: la fecha y hora de cada uno y su texto. Las reglas (los repasos atrasados en el primer día, ningún aviso de hoy si la hora ya pasó, un solo aviso del bucle atrasado, el texto solo con el número de repasos) son de esa función y se prueban en Cucumber con la lógica, sin el móvil. La app llama a esa función al abrirse, al sincronizar y al terminar una sesión; cancela todos los avisos pendientes y programa los de la lista. Con eso, hacer los repasos, apagar los avisos o hacer el bucle quitan sus avisos sin código aparte (MOVI-6.4, 7.6 y 8.3). Encender los avisos pide el permiso del sistema en ese momento y no al abrir la app (MOVI-6.1 a 6.3).

### Lo que queda abierto para `movil-practica`

Para practicar con la lógica de siempre, la app necesita más que las reglas de `src/dominio/`: los repasos del día, presentar un ítem y guardar al declarar la confianza (PANT-2.2) son hoy casos de uso de `src/aplicacion/`, y la regla de capas de `arnes-movil` deja a `movil/` importar solo de `src/dominio/`. Está en «## Dudas» de `docs/tickets/specs-movil.md`.

## Interfaces descartadas y por qué

- **Sincronizar. Elegida:** la copia entera del progreso, que sustituye a la del PC, y el material por huellas, en una sola ruta. **Descartada:** un registro de cambios con merge (los intentos con un id, que cada lado manda y se unen). Motivo: con el móvil como único escritor del progreso no hay nada que unir, y el merge añade ids, orden, borrados y conflictos. Si algún día escriben dos dispositivos, se reabre.
- **Emparejar la app. Elegida:** un token en JSON con `Bearer`, por una ruta nueva que reutiliza `emparejar`. **Descartada:** que la app lea la cookie de `/entrar`. Motivo: la cookie es `HttpOnly`, `SameSite` y `Secure` para un navegador, y una app nativa tendría que sacarla de la cabecera `Set-Cookie` y reenviarla a mano.
- **Avisos. Elegida:** una función pura que da la lista completa de avisos, y la app cancela todo y reprograma. **Descartada:** programar y cancelar cada aviso según el evento (practicar, sincronizar, apagar). Motivo: es estado que puede desfasarse del plan de repasos, y no se prueba sin el móvil.

## Deuda pagada

Ninguna todavía.

## Mutación

Se rellena al cerrar el área.

- **Puntuación:** pendiente.
- **Supervivientes aceptados:** pendiente.

## Bloqueos de los hooks

Se rellena al cerrar el área.

```text
pendiente
```
