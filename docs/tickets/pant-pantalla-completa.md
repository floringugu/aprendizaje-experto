---
fase: impl
area: PANT
depende: []
toca: [src/interfaz/servidor.ts, src/interfaz/servidor-http.ts, src/interfaz/filtro.ts, src/interfaz/respuestas.ts, src/interfaz/estaticos.ts, src/interfaz/render/documento.ts, src/interfaz/paginas.ts, src/interfaz/publico/app/, tests/unidad/interfaz/, docs/areas/PANT.md, docs/deuda-diseno.md, docs/tickets/pant-pantalla-completa.md]
estado: abierto
---
# PANT: Periciapp se instala en el móvil a pantalla completa, servida por HTTPS con Tailscale

**Qué:** el servidor lee un origen HTTPS de una variable de entorno nueva, por ejemplo `ORIGEN=https://empollatro.tailccf2f7.ts.net`, la dirección que `tailscale serve` reenvía a `http://127.0.0.1:<puerto>` conservando el `Host` (sin puerto) y desde loopback. Con la variable: acepta ese `Host` sin puerto; el QR lleva `<origen>/entrar?clave=…`; la cookie `dispositivo` lleva además `Secure`; y una petición `GET` o `HEAD` con cualquier otro `Host` que no sea de loopback (la dirección vieja, `100.86.127.73:3000`, o la de la wifi) redirige con 301 a la misma ruta y consulta bajo el origen nuevo, y el resto da el 421 de ahora. El `Host` de loopback nunca redirige: el PC sigue emparejando desde `localhost`. Sin la variable, todo sigue como hoy. La app se puede instalar: `GET /manifest.webmanifest` (`application/manifest+json`, sin emparejar, como los estáticos), enlazado desde cada página con `<link rel="manifest">`, con `name` y `short_name` «Periciapp», `id`, `start_url` y `scope` `/`, `display: fullscreen`, `background_color` y `theme_color` del tema por defecto, e iconos PNG de 192 y 512 px, `any` y `maskable` (el símbolo dentro de la zona segura). El icono es un símbolo propio y sencillo sobre el color de acento: un SVG en `src/interfaz/publico/app/` pasado a PNG con `magick` (ImageMagick, instalado en el PC), y los dos van en git. El título de cada página pasa a «<título> · Periciapp», también en las del emparejamiento.

**Hecho cuando:** las pruebas unitarias cubren con la variable el `Host` del origen sin puerto aceptado, el QR con el origen, la cookie con `Secure` (y sin ella cuando no hay variable), el 301 de la dirección vieja con la misma ruta y consulta, el 421 de un `POST` a la dirección vieja, que loopback nunca redirige, que `/emparejar` sigue respondiendo solo con `Host` de loopback aunque la petición llegue desde 127.0.0.1 con el `Host` del origen (es lo que hace `tailscale serve`), los campos del manifiesto y los títulos; sin la variable, las pruebas de ahora pasan sin cambios; con el servidor de prueba en `localhost` y Chromium, `Page.getInstallabilityErrors` (CDP) devuelve una lista vacía, y el PR lo dice; PANT-1.1 sigue en verde; y `make check` en verde.

**Leer primero:** `src/interfaz/servidor.ts:38-80` (`DIRECCION`, la `direccion` del QR, `nombresPropios`); `src/interfaz/servidor-http.ts:66-120` y `:200-265` (`hostPermitido`, `emparejarEnElPc`, la cookie, el `Origin` de los `POST`); `src/interfaz/filtro.ts:100-121` (`nombresDelServidor`); `src/interfaz/render/documento.ts:70-95`; `docs/areas/PANT.md:30-36` (el emparejamiento y «Sigue sin haber HTTPS»); «La caché de los estáticos» (`git grep -n "caché de los estáticos" -- docs/areas/PANT.md`); D-PANT-7 (`git grep -n "D-PANT-7" -- docs/deuda-diseno.md`).

## Por qué

En el móvil del dueño, la app se abre por `http://100.86.127.73:3000` como una pestaña de Chrome: con la barra del navegador, el aviso de «No seguro» y las barras negras del sistema. El dueño lo dijo el 08-12-2026, con una captura: «No me gusta que tenga las bandas negras del navegador y mi movil. Me gustaria que fuese completa la vista». Chrome solo instala una web como app propia, sin su barra y con `display: fullscreen`, si el origen es seguro. Además, `tailscale status --json` da `CertDomains` vacío: la red de Tailscale aún no tiene activados los certificados HTTPS.

## Decisiones del dueño (08-12-2026)

1. **HTTPS con Tailscale.** Reabre «sin HTTPS» (`docs/areas/PANT.md:35`; plan §17.5, `docs/plan.md:1121`, decidido el 07-12-2026). `tailscale serve` da un certificado válido de `*.ts.net` para una dirección a la que solo llegan los dispositivos de la red privada. El dueño activa una vez «HTTPS Certificates» en la consola de Tailscale. El nombre del PC y el de la red quedan en los registros públicos de certificados («HTTPS con Tailscale (recomendado)»).
2. **Pantalla completa, sin ninguna barra:** `display: fullscreen` («Ninguna, pantalla completa (recomendado)»). D-PANT-7 (sin `theme-color`) no cambia: a pantalla completa no quedan barras que colorear. El CSS ya respeta las zonas seguras (`safe-area-inset`).
3. **La dirección vieja lleva a la nueva:** una sola dirección y un solo emparejamiento («Lleva a la nueva»).
4. **Nombre comercial «Periciapp»**, escrito siempre así, con una sola mayúscula. Sale en la app instalada (bajo el icono, en la lista de apps y en la pantalla de carga) y en el título de cada página. El repositorio y la carpeta de datos no cambian de nombre («App instalada y títulos (recomendado)», «Periciapp (recomendado)»). Ninguna app conocida se llama así el 08-12-2026.
5. **Un icono sencillo, sin consultar:** un símbolo propio sobre el color de acento, sin copiar ninguna marca. Si no gusta, se cambia en otro ticket («Uno sencillo, sin consultarte»).
6. **Va antes que `pant-rangos`**, que toca los mismos ficheros («Pantalla completa primero (recomendado)»).
7. **El plan lo pone al día `arnes-plan-https`, aparte.** Este ticket escribe la decisión aquí y en `docs/areas/PANT.md` («Ticket ARNES aparte (recomendado)»).

## Puesta en marcha

Se hace fuera del repositorio, una vez fusionado:
- el dueño activa «HTTPS Certificates» en la consola de Tailscale (DNS);
- `tailscale serve --bg 3000`;
- la variable nueva en el servicio de usuario `aprendizaje-experto`, y reiniciar;
- el dueño empareja el móvil con el QR nuevo e instala la app desde el menú de Chrome.

Este carril no toca nada de eso: solo deja el servidor listo para la variable.
