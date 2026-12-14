---
fase: impl
area: MOVI
depende: [movil-servidor, movil-pasos-contenido]
toca: [src/aplicacion/movil/servicio.ts, src/interfaz/servicio-movil.ts, src/interfaz/dependencias-en-pc.ts, src/infraestructura/comun/, tests/unidad/aplicacion/movil/, tests/unidad/interfaz/, config/en-rojo/MOVI-5.10, docs/areas/MOVI.md, docs/tickets/movil-vigilar-contenido.md]
estado: abierto
---
# MOVI: el servicio del PC vigila `contenido/` y publica en la nube lo que se aprueba en la web del PC (MOVI-5.10)

**Qué:** `ServicioDelPc.alCambiarElMaterial` (`src/aplicacion/movil/servicio.ts`) no tiene ningún llamador de producción: el servicio (`src/interfaz/servicio-movil.ts`) y la web del PC son procesos distintos, así que aprobar en la web no publica nada en la nube hasta el siguiente arranque o una revisión desde el móvil. Este ticket hace que el servicio vigile `contenido/` (el fichero aprobado de cada dominio, `rutaDelAprobado` de `src/aplicacion/mate/mesa-guardada.ts`) y, cuando cambia, llame a `alCambiarElMaterial`, que sube solo los dominios cuya huella difiere de la publicada. La web del PC no cambia, y solo un programa escribe en la nube.

**Hecho cuando:** un test unitario, con ficheros en memoria que emiten el cambio y una nube en memoria que recibe la publicación, comprueba que aprobar publica el dominio cambiado y nada más, que un cambio en un borrador no publica, que con el servicio apagado no publica y que un fallo al publicar no tumba el servicio; `config/en-rojo/MOVI-5.10` está borrado y MOVI-5.10 pasa; `make check` en verde.

**Leer primero:** las decisiones 4 y 6 de «## Decisiones del dueño (14-12-2026)» de `docs/tickets/movil-servidor.md` y su duda «¿Quién llama a `alCambiarElMaterial`…?» (`git grep -n "alCambiarElMaterial" -- docs/tickets/movil-servidor.md`); la interfaz `ServicioDelPc` de `src/aplicacion/movil/servicio.ts`; `src/interfaz/servicio-movil.ts` y `src/interfaz/dependencias-en-pc.ts`; `src/infraestructura/comun/ficheros-en-disco.ts`; MOVI-5.10 y MOVI-5.11 en `features/movil.feature` (`git grep -n "MOVI-5.1[01]" -- features/movil.feature`) y su paso en `tests/aceptacion/pasos/movil-sincronizar.ts:245`.

## Por qué

La revisión del PR #366 (`movil-servidor`) encontró que `alCambiarElMaterial` solo lo llaman los tests (`git grep -n "alCambiarElMaterial" -- src/ tests/`). En producción, lo que el dueño aprueba en el PC no llega al móvil hasta que el servicio rearranca, y por eso MOVI-5.10 sigue en `config/en-rojo/`.

## Decisiones del dueño (14-12-2026)

1. **El servicio vigila `contenido/` con `fs.watch` y la web del PC no cambia** (respuesta del dueño, delegada en el orquestador, a la duda de `movil-servidor`): así solo un programa escribe en la nube. La alternativa descartada era dejarlo sin cablear, anotarlo en MOVI-5.10 y quitar el método del puerto.
2. **Solo publica cuando cambia el fichero aprobado, y solo los dominios cuya huella difiere de la publicada.** Los borradores de la mesa no publican nada.
3. **Se prueba con ficheros en memoria y una nube en memoria**; el adaptador real de `fs.watch` queda fino, sin lógica, en `src/infraestructura/`.
4. **Un fallo al publicar no para el servicio:** va a `alError` y se reintenta en el siguiente cambio y al arrancar, como el fallo al publicar tras revisar (decisión 4 de `movil-servidor`; delegada en el orquestador).
5. **Va después de `movil-pasos-contenido`** (delegada en el orquestador): ese ticket deja que `publicarElMaterial` decida solo por huella y los dos tocarían `publicar-material.ts`.
