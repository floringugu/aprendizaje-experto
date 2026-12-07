---
fase: impl
area: PANT
depende: []
toca: [src/interfaz/filtro.ts, src/interfaz/servidor.ts, tests/unidad/interfaz/filtro*.test.ts, tests/unidad/interfaz/servidor*.ts, docs/areas/PANT.md, docs/deuda-diseno.md, docs/tickets/pant-tailscale.md]
estado: hecho
---
# PANT: el móvil entra también desde fuera de casa, por Tailscale

**Qué:** el servidor acepta las direcciones de Tailscale (100.64.0.0/10) además de las de la red de casa, y el QR usa la dirección de Tailscale del PC si la tiene. El filtro (`src/interfaz/filtro.ts`) añade 100.64.0.0/10 a las permitidas, siempre, tenga el PC Tailscale o no; las IPv6 de Tailscale (fd7a:115c:a1e0::/48) ya entran, porque están dentro de fc00::/7. El nombre del servidor (`nombreDelServidor`, `src/interfaz/servidor.ts:40`) es `DIRECCION` si está; si no, la primera IPv4 de Tailscale de las interfaces; si no, la primera IPv4 privada, como hoy; y si no, `localhost`. `nombresPropios` lleva la de Tailscale y la de casa, para que el `Host` de las dos valga y un móvil ya emparejado por la de casa siga entrando en casa. Se usa la dirección IP, no el nombre de MagicDNS. No cambia nada más: `GET /emparejar` sigue solo desde el PC, la cookie y la clave de un solo uso son las mismas y no hay HTTPS. En `docs/areas/PANT.md` cambian las líneas del filtro, del `Host` y del HTTPS (28, 29 y 35) y se añade la sección «Usarla fuera de casa», con los pasos para instalar Tailscale en el PC y en el móvil y emparejar una vez con el QR nuevo.

**Hecho cuando:** el filtro deja pasar 100.64.0.1 y 100.127.255.254 y sigue rechazando 100.63.255.255, 100.128.0.0 y una dirección pública; el nombre del servidor sale de `DIRECCION`, después de Tailscale, después de la red de casa y al final `localhost`, con un test por caso; las peticiones con `Host` de Tailscale y de casa pasan y las de otro nombre dan 421 (lo que ya daba el servidor con un `Host` que no es suyo); `docs/areas/PANT.md` dice lo nuevo y tiene «Usarla fuera de casa»; `make check` da verde; y el PR, que solo toca la lista blanca, está fusionado.

**Leer primero:** `src/interfaz/filtro.ts` (entero, 86 líneas); `src/interfaz/servidor.ts:35-90`; `src/interfaz/servidor-http.ts:100-125` (`hostPermitido` y `emparejarEnElPc`); `docs/areas/PANT.md:26-36`; `tests/unidad/interfaz/filtro.test.ts`.

## Por qué

El dueño quiere usar la aplicación desde el móvil fuera de casa (07-12-2026). Hoy no puede: el filtro rechaza todo lo que no sea loopback, red privada o enlace local (`docs/areas/PANT.md:28`, `src/interfaz/filtro.ts:17-40`), y Tailscale da al móvil una dirección de 100.64.0.0/10. Con Tailscale, el tráfico que sale de casa va cifrado (WireGuard) y solo entran los dispositivos de la cuenta del dueño, así que el límite de no tener HTTPS sigue valiendo.

## Decisiones del dueño (07-12-2026)

1. **Tailscale, con un ticket:** el acceso desde fuera de casa se hace con Tailscale, cambiando el filtro del servidor, y no abriendo un puerto del router ni con un túnel público.
2. **El rango de Tailscale se acepta siempre:** el filtro admite 100.64.0.0/10 tenga el PC Tailscale o no. Se descartan una variable de entorno con redes extra y aceptarlo solo si el PC tiene una interfaz de Tailscale: más código para el mismo resultado en un PC personal.
3. **El QR usa la dirección de Tailscale:** si el PC tiene una, el QR la lleva, porque así el móvil emparejado entra igual en casa y fuera. La de casa sigue valiendo como `Host`. `DIRECCION` manda sobre las dos, como hoy.
4. **Dos tickets:** este cambia el código y `docs/areas/PANT.md` y se fusiona solo; `arnes-plan-tailscale` cambia el §17.5 del plan («el servidor no se abre fuera de ella», `docs/plan.md:1121`, 20-10-2026), que reabre el dueño. La descripción de `features/pantallas.feature` («por la wifi de casa») no es una regla y se queda.
5. **El servidor arranca solo al encender el PC:** lo deja el orquestador fuera del repositorio, con un servicio de usuario de systemd, tras la fusión. No es de este ticket.

## Diseño

**Elegida:** el rango y la elección del nombre viven en `src/interfaz/filtro.ts`, que ya es el dueño de «qué red es de casa». Dos cambios:

- `LISTA_PERMITIDAS` suma `100.64.0.0/10` (un grupo nuevo, `TAILSCALE_IPV4`), y `primeraIPv4DeTailscale(interfaces)` da la primera IPv4 no interna dentro de ese rango, con la misma forma que `primeraIPv4Privada`.
- `nombresDelServidor(indicada, interfaces)` devuelve `{ nombre, propios }`: `nombre` es la dirección del QR (`DIRECCION`, si no la de Tailscale, si no la privada, si no `localhost`) y `propios` son los `Host` válidos (con `DIRECCION`, solo ella, como hoy; sin ella, la de Tailscale y la de casa, las que existan, sin repetir). `servidor.ts` solo la llama con `process.env['DIRECCION']` y `networkInterfaces()`.

Es la función pura la que se prueba: `servidor.ts` es la raíz de composición, arranca el servidor al importarlo y no se puede cargar en un test. La interfaz esconde el rango, el orden de preferencia y la lista de `Host`; el que llama no sabe que existe Tailscale.

**Descartada:** que `servidor.ts` ejecute `tailscale ip -4` (o `tailscale status --json`) para saber la dirección del PC, y que el filtro reciba las redes de fuera, como un parámetro de `crearFiltro(redes)`. Daría la dirección exacta del daemon y dejaría abierta cualquier red, pero necesita el binario en el `PATH`, un proceso hijo en el arranque y un fallo que manejar cuando no está, y la dirección de Tailscale ya está en `os.networkInterfaces()` (la interfaz `tailscale0`) sin pedirle nada a nadie. Un filtro parametrizable es justo lo que la decisión 2 descartó (redes extra a mano): más superficie para el mismo resultado en un PC personal.
