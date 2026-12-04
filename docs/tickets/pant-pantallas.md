---
fase: impl
area: PANT
depende: [pant, pant-servidor]
toca: [src/interfaz/render/, src/interfaz/pantallas/, src/interfaz/servidor.ts, src/interfaz/publico/, src/aplicacion/pant/pantallas.ts, src/aplicacion/pant/casos-de-pantallas.ts, src/aplicacion/pant/pantalla-*.ts, tests/unidad/interfaz/, tests/unidad/aplicacion/pant/pantallas*.test.ts, docs/areas/PANT.md, docs/tickets/ayud.md, docs/tickets/inte.md, docs/tickets/hora.md, docs/tickets/tare.md, docs/tickets/bucl.md, docs/tickets/cali.md, docs/tickets/inst.md, docs/tickets/pant-pantallas-material.md, docs/tickets/pant-pantallas.md, docs/deuda-diseno.md]
estado: abierto
---
# PANT: las pantallas Hoy, Sesión de práctica y Ajustes, cada una en su fichero

**Qué:** primero, el registro de pantallas: fija en el «Mecanismo» de `docs/areas/PANT.md` un fichero por pantalla en `src/interfaz/` y un sitio donde se registran sin editar línea a línea (como `src/aplicacion/<área>/casos-de-<grupo>.ts`, que pagó D39), y cambia `src/interfaz/` por el fichero de cada uno en el `toca` de `ayud`, `inte`, `hora`, `tare`, `bucl`, `cali`, `inst` y `pant-pantallas-material`. Después, las pantallas de DIAG, RECU, MAST y PLAN: Hoy (los dominios, el diagnóstico pendiente, los repasos y la fase), Sesión de práctica (presentar, responder, la confianza antes del feedback y el feedback) y Ajustes (tema y vibración); sus modelos en `abrirPantalla`, que respeta la regla del diagnóstico con la función que deja `pant` (D9); sus acciones `POST`, y el CSS con un juego de variables por tema. Decide «qué dominios hay» (abajo). Sale del ticket `pant` (dividido el 30-11-2026).

**Hecho cuando:** cada pantalla está en su fichero y los ocho tickets nombran el suyo; las pruebas de `render/` cubren los textos, que Sesión de práctica no pone la respuesta antes de responder y que ninguna lleva elogios, plazos ni fechas de fin (§17.7); las de accesibilidad, el contraste de 4,5:1 de cada tema con la fórmula de WCAG, la zona táctil de 44 px y las tres consultas `prefers-*` (§17.1); `revisor-evidencia` ha revisado los textos, y `make check` da verde, con la mutación de `src/interfaz` por encima del umbral.

**Leer primero:** `docs/areas/PANT.md` entero (139 líneas); el plan §17.1, §17.3 y §17.7 (`git grep -n "^### 17" -- docs/plan.md`); `src/aplicacion/pant/pantallas.ts`; `src/aplicacion/comun/aplicacion.ts` y un `casos-de-<grupo>.ts`, como modelo del registro; la maqueta aprobada del plan §17.

## Por qué

El ticket `pant` era grueso (su «Qué» pedía dividirlo en la primera conversación). Su sección «Una pantalla por fichero» pide que, al dividirlo, las áreas siguientes dejen de llevar `src/interfaz/` entero en su `toca`: con eso, AYUD, INTE y HORA, que solo esperan a PANT, pueden tener carril a la vez.

## Qué dominios hay

`Hoy` necesita listar los dominios, y `Ficheros` no sabe listar carpetas. Añadir `listar(carpeta)` al puerto, como proponía el «Mecanismo», cambia el doble de `Ficheros` de `tests/aceptacion/soporte/externos.ts`, que es de la fase aceptacion: haría falta antes un ticket de esa fase. La otra salida es un índice en la carpeta de datos, como el de `src/aplicacion/mate/material-guardado.ts`, que queda dentro de impl. Se decide en este carril y se escribe en el «Mecanismo».
