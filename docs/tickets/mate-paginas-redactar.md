---
fase: impl
area: MATE
depende: [mate-pasos-paginas-redactar, mate-dominio-nuevo]
toca: [src/aplicacion/mate/material.ts, src/aplicacion/mate/material-guardado.ts, src/aplicacion/mate/paginas-pdf.ts, src/aplicacion/mate/paginas-a-redactar.ts, src/aplicacion/mate/trozos-de-paginas.ts, src/aplicacion/mate/casos-de-material.ts, src/aplicacion/comun/puertos.ts, src/infraestructura/mate/claude-code-en-pc.ts, src/interfaz/pantallas/mate-material.ts, src/interfaz/pantallas/material/, tests/unidad/, config/en-rojo/MATE-2.*, docs/deuda-diseno.md, docs/areas/MATE.md, docs/tickets/mate-paginas-redactar.md, docs/tickets/specs-paginas-redactar.md, docs/tickets/mate-pasos-paginas-redactar.md]
estado: abierto
---
# MATE: redactar un PDF largo por trozos de páginas, con su texto, y recordar lo redactado

**Qué:** pone en verde los escenarios de elegir páginas de la regla MATE-2.
- La redacción (`redactarBorrador`, `src/aplicacion/mate/material.ts:144`) acepta «desde» y «hasta». Comprueba el trozo contra el máximo de `config/parametros/maximo_paginas_por_borrador.json` y contra las páginas del documento antes de llamar a la IA.
- Corta esas páginas del PDF con `pdfseparate` y `pdfunite` de Poppler, en un `paginas-pdf.ts` nuevo, al lado de `texto-pdf.ts`.
- La IA recibe el PDF cortado, el texto de esas páginas y qué páginas son: `LecturaDelDocumento` deja de ser «uno de los dos». `claude-code-en-pc.ts` escribe `documento.pdf` y `documento.txt`, con «--- Página N ---» delante de cada página, y añade `paginas` y `texto` al bloque JSON de `componerEntrada`.
- Cuando el borrador llega, el trozo se apunta en la entrada del documento del índice del material.
- Material pone un «Redactar un borrador» por documento, sin el desplegable. Un PDF de más de 20 páginas lleva sus páginas, lo redactado y los campos con el trozo propuesto (decisión 9).
- Pedir más reservados (`pedirMasReservados`, `:152`) acepta el mismo trozo, que no se apunta como redactado (decisión 10).

**Hecho cuando:**
- los escenarios nuevos de MATE-2 pasan y salen de `config/en-rojo/`;
- las pruebas unitarias cubren el corte, los rechazos del trozo y que un fallo de la IA no apunta nada;
- la cobertura del dominio sigue en el 100 %;
- `make check` está en verde.

**Leer primero:**
- `docs/tickets/specs-paginas-redactar.md` y sus decisiones;
- `src/aplicacion/mate/material.ts:315-400` (`redactarConLaIa`, `peticionParaLaIa`);
- `src/aplicacion/mate/material-guardado.ts:20-110` (`DocumentoNuevo`, `guardarDocumento`, `lecturaDelDocumento`);
- `src/aplicacion/mate/texto-pdf.ts`, el modelo para llamar a Poppler;
- `src/aplicacion/comun/puertos.ts:72-90`;
- `src/infraestructura/mate/claude-code-en-pc.ts:316-403`;
- `src/interfaz/pantallas/mate-material.ts:77-100` y `src/interfaz/pantallas/material/vista.ts:53`.

## Por qué

La medición del 08-12-2026, en `docs/tickets/specs-paginas-redactar.md`, «## Por qué»: hoy un PDF de más de 20 páginas se redacta solo con su principio, sin avisar, y casi ninguna cita de un libro con fórmulas se encuentra.

## Diseño

- **Elegida: la aplicación corta el PDF y el adaptador solo escribe lo que recibe.** El caso de uso conoce el trozo y el máximo y ya llama a Poppler para el texto (`texto-pdf.ts`), así que la IA de prueba ve en la petición el PDF ya cortado, y los escenarios pueden contar sus páginas.
- **Descartada: pasarle al adaptador el PDF entero y el trozo, y que corte él.** La IA de prueba no vería el corte, y el adaptador necesitaría Poppler además de Claude Code.
- **Lo redactado va en la entrada del documento en `material/<dominio>/indice.json`.** Volver a añadir el mismo documento sustituye su entrada (`guardarDocumento`), así que lo vacía, como pide la decisión 11.
- **Descartada: deducirlo de las `fuente` del borrador y del aprobado.** Una pieza descartada borraría su página, y la decisión 6 cuenta el trozo cuando llega el borrador, aunque después se descarten sus piezas.

## Decisiones del dueño (08-12-2026)

Respuestas a las dudas de `specs-paginas-redactar` y de `mate-pasos-paginas-redactar` (PR #304), escritas también en esos tickets.

1. **El trozo propuesto se corta donde empieza lo ya redactado.** Con 1–20 y 31–50 redactadas, propone 21–30.
2. **Con todo el documento redactado, Material vuelve a proponer 1 a 20,** como al volver a añadirlo.
3. **El HTML de Material (MATE-2.30 a 2.33) lo cubre este ticket,** con tests unitarios de `src/interfaz/`: un botón por documento, ningún desplegable, los campos «Desde» y «Hasta» y el formulario que funciona sin JavaScript. Sin costura nueva en la capa de aplicación.
4. **«No entrega nada en 10 minutos» (MATE-2.28) se simula como una IA que rechaza.** El corte de 10 minutos ya tiene sus tests en el adaptador.

## Dudas

**¿Cómo se ponen en verde MATE-2.25, 2.26, 2.28, 2.29 y 2.31, que se quedan en `config/en-rojo/`?** Respuesta (dueño, 08-12-2026): se sigue la propuesta. Un ticket de aceptación, `mate-pasos-trozos`, parte en el «Dado» cada «N a M» en trozos de 20 páginas como mucho y atrapa en `redactarTrozo` el rechazo de la IA; un ticket `specs-trozo-propuesto` cambia la fila «11 a 30» de MATE-2.26 a «1 a 10», según su respuesta 1 a `specs-paginas-redactar`. MATE-2.25, 2.26, 2.28, 2.29 y 2.31 siguen en `config/en-rojo/` hasta entonces.
- **Hallazgo.** Con la aplicación hecha, los 12 escenarios restantes de MATE-2 pasan y 5 siguen en rojo por la spec y los pasos, no por el código. Con una copia temporal de los pasos que corrige los puntos 1 y 2 (no commiteada: `tests/aceptacion/` no es de impl), pasan todos salvo la fila `11 a 30` de MATE-2.26.
  1. **«Dado que la IA ha redactado … 1 a 40» pide un trozo de 40 páginas** (`tests/aceptacion/pasos/material-paginas-redactar.ts:181-186`, que llama una vez a `redactarBorrador` por cada «N a M»). El máximo es 20 y MATE-2.21 exige rechazar de 1 a 21, así que la aplicación lo rechaza («el máximo es de 20 páginas por borrador»). Afecta a MATE-2.26 (fila `1 a 40`), MATE-2.29 y MATE-2.31, y a MATE-2.25 en su fila `1 a 20 y 10 a 30` (10 a 30 son 21 páginas).
  2. **MATE-2.28 no puede pasar con el paso actual:** `redactarTrozo` (`:100-105`) no atrapa el rechazo de la IA, y `redactarBorrador` lo propaga a propósito (la pantalla lo atiende en `redactarEnSegundoPlano`, y `textoDelFallo` distingue el límite de uso). El paso lanza antes del «Entonces».
  3. **MATE-2.26, fila `11 a 30` → `1 a 20`:** contradice la respuesta (b) del dueño (el trozo propuesto se corta donde empieza lo redactado: con 11–30 redactadas propone 1–10). El orquestador lleva al dueño el cambio de esa fila.
- **Propuesta (recomendada).** Un ticket `pasos-` de aceptación que (a) trocee en el «Dado» cada «N a M» en trozos de 20 páginas como mucho (así `1 a 40` son `1 a 20` y `21 a 40`, y `10 a 30` son `10 a 29` y `30 a 30`) y (b) atrape en `redactarTrozo` el rechazo de la IA para dejar `redaccion` sin respuesta; y un ticket `specs-` que cambie la fila `11 a 30` de MATE-2.26 a `1 a 10`. Con eso, el código de este PR pone los cinco en verde sin más cambios. No se abren aquí: el orquestador los lleva al dueño.
- **Alternativa.** Cambiar las filas de la spec en vez del paso: `1 a 40` por `1 a 20 y 21 a 40`, `10 a 30` por `11 a 30`. MATE-2.28 sigue necesitando el cambio del paso.
