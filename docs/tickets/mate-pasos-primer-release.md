---
fase: aceptacion
area: MATE
depende: [specs-mate-primer-release]
toca: [tests/aceptacion/pasos/material.ts, tests/aceptacion/pasos/redaccion.ts, tests/aceptacion/soporte/pdf.ts, tests/aceptacion/soporte/escenario-material.ts, tests/aceptacion/soporte/externos.ts, config/en-rojo/MATE-*]
estado: hecho
---
# Los escenarios de las páginas sin texto y de la página web tienen pasos y fallan en rojo

**Qué:** los pasos de los escenarios que `specs-mate-primer-release` añade o cambia en `features/material.feature`: añadir un PDF con todas o con algunas páginas sin texto y, si specs decide redactar desde una página web, su escenario de MATE-2. MATE está cerrada: esos escenarios son sus pendientes, los que tienen su fichero en `config/en-rojo/`, y el resto del área sigue en verde. Hace falta un PDF de prueba con páginas sin capa de texto, en `tests/aceptacion/soporte/pdf.ts`.

**Hecho cuando:** `make check-aceptacion` da verde en el carril (fase aceptacion, área MATE): los escenarios de MATE con fichero en `config/en-rojo/` fallan por una comprobación y no por un paso sin definir, y los demás escenarios de MATE siguen en verde.

**Leer primero:** `docs/tickets/specs-mate-primer-release.md` y los escenarios que dejó en `features/material.feature`; `tests/aceptacion/pasos/material.ts` y `redaccion.ts`; `tests/aceptacion/soporte/pdf.ts` y `escenario-material.ts`; el plan §6, «Pendientes de un área cerrada».

## Lo que los pasos fijan para el impl

- `anadirMaterial` rechaza con `causa` `documento_sin_texto` y un `motivo` que dice que la aplicación no lee texto de imágenes (MATE-1.6, 1.9).
- Al aceptar, el `valor` lleva siempre `paginasSinTexto: readonly number[]` (páginas desde la 1), también vacío: sin esa propiedad, MATE-1.8 pasaría hoy y no estaría en rojo.
- `PeticionDeRedaccion` lleva `pdf` o `texto`, nunca los dos; de una página web, `texto` es el que se sacó al añadirla (MATE-2.15 a 2.17).
- El doble de la IA (`respuestaSegun`) solo cita una página web si la petición le da `texto`: así MATE-2.16 falla mientras la IA reciba un PDF.
- Se añadió `tests/aceptacion/soporte/externos.ts` al `toca` (LibreOffice con las páginas que diga el escenario, página web de solo imágenes, petición a la IA con `pdf` o `texto`).
