---
fase: impl
area: PANT
depende: [pant-servidor]
toca: [src/interfaz/respuestas.ts, src/interfaz/servidor-http.ts, tests/unidad/interfaz/servidor-http.test.ts, tests/unidad/interfaz/servidor-http-post.test.ts, tests/unidad/interfaz/respuestas.test.ts, docs/areas/PANT.md, docs/tickets/pant-origen-formularios.md]
estado: abierto
---
# Los formularios HTML planos llegan al servidor con un Origin que vale

**Qué:** hoy todo `<form method="post">` plano da 403 en Chrome, porque la cabecera `Referrer-Policy: no-referrer` hace que el navegador mande `Origin: null` y `origenDelServidor` lo rechaza. Solo funcionan los `POST` con `fetch` (Ajustes). Afecta a «Empezar la práctica», a la práctica y a Material (subir, añadir una URL, redactar). Se cambia la cabecera a `Referrer-Policy: same-origin`: en una petición al propio servidor el navegador manda el `Origin` real (`http://<host>:<puerto>`), y a otro sitio no manda referente. La regla del `Origin` de `docs/areas/PANT.md` («El servidor») no cambia; solo lo que dice de la cabecera.

**Hecho cuando:** `respuestas.ts` pone `same-origin`; las pruebas que fijan la cabecera (`servidor-http.test.ts`) y la línea de `docs/areas/PANT.md` dicen lo mismo; un `POST` de formulario plano en Chrome llega a la acción, comprobado con `agent-browser` contra `npm run servidor` (por ejemplo «Añadir la página» de `/material?dominio=<dominio>`: da el rechazo de la URL, no el 403); y la comprobación de la fase en verde.

**Leer primero:** `src/interfaz/respuestas.ts:18` (la cabecera), `src/interfaz/servidor-http.ts` (`origenDelServidor`), `docs/areas/PANT.md` línea 32 (las cabeceras y el `Origin` de un `POST`).

## Por qué

La comprobación de Material en el navegador (carril `pant-pantallas-material`, 05-12-2026): con un servidor de eco que manda la misma cabecera, el formulario llega con `ORIGIN=null`; el mismo `POST` con `fetch` desde la página lleva el `Origin` real y la acción corre. Las pruebas unitarias no lo vieron porque usan `fetch` de Node, que no aplica la política de referente. Según la especificación de Fetch, con `no-referrer` un `POST` que no es `cors` serializa el origen como `null`.

La alternativa, aceptar `Origin: null` junto con `Sec-Fetch-Site: same-origin`, queda descartada: Safari anterior a 16.4 no manda `Sec-Fetch-Site`, y el móvil de la casa puede ser un iPhone.
