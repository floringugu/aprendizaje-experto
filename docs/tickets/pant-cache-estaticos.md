---
fase: impl
area: PANT
depende: []
toca: [src/interfaz/estaticos.ts, src/interfaz/paginas.ts, src/interfaz/respuestas.ts, src/interfaz/servidor-http.ts, src/interfaz/servidor.ts, src/interfaz/render/documento.ts, src/interfaz/render/hoja-de-tema.ts, src/interfaz/pantallas/material/cuerpo-de-corregir.ts, src/interfaz/pantallas/material/documento-para-leer.ts, src/interfaz/pantallas/material/elegir-dominio.ts, src/interfaz/pantallas/material/hoja-de-fuente.ts, src/interfaz/publico/estilo/base.css, tests/unidad/interfaz/estaticos.test.ts, tests/unidad/interfaz/respuestas.test.ts, tests/unidad/interfaz/servidor-http.test.ts, tests/unidad/interfaz/servidor-http-cache.test.ts, tests/unidad/interfaz/servidor-http-pantallas.test.ts, tests/unidad/interfaz/servidor-de-prueba.ts, tests/unidad/interfaz/estaticos-relativos.test.ts, tests/unidad/interfaz/estilo.test.ts, tests/unidad/interfaz/paginas.test.ts, tests/unidad/interfaz/render/documento.test.ts, tests/unidad/interfaz/render/hoja-de-tema.test.ts, tests/unidad/interfaz/pantallas/material/documento-para-leer.test.ts, docs/areas/PANT.md, docs/deuda-diseno.md, docs/tickets/pant-cache-estaticos.md]
estado: hecho
---
# PANT: el móvil guarda el CSS, el código y la fuente, y cada pantalla pide solo su HTML

**Qué:** el CSS, el código del navegador y la fuente se sirven bajo una ruta con la versión de la aplicación, `/v/<huella>/…` (por ejemplo `/v/<huella>/estilo/estilo.css` y `/v/<huella>/cliente/principal.ts`), con `Cache-Control: public, max-age=31536000, immutable`; la huella es un resumen del contenido de `src/interfaz/publico/` y `src/interfaz/cliente/` calculado al arrancar el servidor, así que cambia sola tras un `git pull` y un reinicio. Las importaciones de dentro (`@import url('tokens.css')`, `from './constantes.ts'`) son relativas y heredan el prefijo; la única absoluta, la fuente de `base.css` (`url('/fuentes/InterVariable.woff2')`), pasa a relativa. Todas las páginas toman las rutas de una sola función, en vez de escribir `/estilo/…` o `/cliente/…` cada una. Las páginas, las acciones, `/tema.css`, `/temas/vista-previa.css` y `/reglas/precarga.json` siguen con `no-store`; las rutas sin versión siguen respondiendo, con `no-store`, para la página del QR y las pestañas abiertas antes de actualizar.

**Hecho cuando:** las pruebas comprueban que cada página enlaza el CSS y el código solo por `/v/<huella>/`, que esas respuestas llevan `immutable` y las páginas y acciones `no-store`, que la huella cambia si cambia un fichero de `publico/` o de `cliente/`, y que `/v/<otra-huella>/…` da 404; con `agent-browser` y el servidor de prueba, la segunda pantalla que se abre solo pide su HTML (dilo en el PR con el recuento de peticiones de la primera y de la segunda); `docs/areas/PANT.md` cuenta la caché; y `make check` en verde.

**Leer primero:** `src/interfaz/estaticos.ts` entero; `src/interfaz/respuestas.ts:15-70` (`CABECERAS_DE_SEGURIDAD` y `enviarEstatico`); `src/interfaz/servidor-http.ts:185-200` (`darEstatico`); `src/interfaz/render/documento.ts:60-90`; `docs/areas/PANT.md:33` (las cabeceras) y `:53` (la precarga); la duda respondida de `docs/tickets/arnes-interfaz.md:58-60`.

## Por qué

Medido el 07-12-2026 con la app en el móvil del dueño, fuera de casa y por Tailscale. El móvil no logra conexión directa con el PC y va por un relé de Tailscale, a 130-220 ms por ida y vuelta. Cada pantalla son 40 peticiones (el HTML y 39 ficheros, en cuatro niveles seguidos: HTML, 3 ficheros, 34 y 2) y 455 KB, de los que 352 KB son la fuente. Todo va con `Cache-Control: no-store` (`src/interfaz/respuestas.ts:17`), así que cada pantalla lo vuelve a bajar entero: unos 3-4 s por pantalla, aunque el servidor tarda 1 ms en dar el HTML. El dueño: «Va muy lento no?». Con la caché, tras la primera carga cada pantalla es una petición. Es lo que dejó decidido `arnes-interfaz` (05-12-2026): medirlo en el móvil y, si compensa, abrir un ticket PANT.

## Decisiones del dueño (07-12-2026)

1. **Caché larga con la versión en la ruta, no revalidar.** Con `no-cache` y `ETag` el móvil seguiría haciendo 40 peticiones por pantalla (304), y con 200 ms por ida y vuelta se gana poco («Caché con versión (recomendado)», en la entrevista de la app lenta).
2. **Las páginas con datos siguen sin guardarse.** Solo se guardan los ficheros que no llevan nada del progreso (`src/interfaz/estaticos.ts:5-6`); el HTML, las acciones y las hojas de tema personales siguen con `no-store` (`docs/areas/PANT.md:33`).
3. **Sin compilar y sin comprimir.** Sigue sin compilar (`docs/plan.md:100`, 05-12-2026); comprimir al vuelo ahorraría unos 70 KB solo en la primera carga, porque la fuente ya va comprimida, y no entra en este ticket.

## Diseño

- **Elegida: la versión como prefijo de la ruta**, `/v/<huella>/…`. Las importaciones relativas del CSS y del código la heredan solas, así que basta con cambiar los enlaces de las páginas y quitar el prefijo al servir.
- **Descartada: la versión como parámetro**, `?v=<huella>`. Las importaciones de dentro no lo llevan, así que habría que reescribir cada `@import` e `import` al servirlos, o se quedarían viejos en el móvil para siempre.
