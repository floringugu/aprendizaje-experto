---
fase: aceptacion
area: AYUD
depende: [ayud-pasos-argumentos]
toca: [tests/aceptacion/pasos/ayuda.ts, tests/aceptacion/pasos/ayuda-instruccion.ts, config/en-rojo/AYUD-2.5, config/en-rojo/AYUD-7.3, docs/tickets/ayud-pasos-cierre-argumentos.md]
estado: abierto
---
# Los pasos de AYUD-2.5 y AYUD-7.3 reciben los datos que nombran

**Qué:** dos pasos más declaran un parámetro en su frase y su función no lo recibe. Cucumber los rechaza con «function has 0 arguments, should have 1» antes de llegar al código: `tests/aceptacion/pasos/ayuda.ts:110` («que en la última semana la persona no respondió ningún problema de {objetivo}», AYUD-2.5, `features/ayuda.feature:108`) y `tests/aceptacion/pasos/ayuda-instruccion.ts:195` («no muestra el diagrama de {item}, que podría dar el paso retirado», AYUD-7.3, `features/ayuda.feature:465`). Dales su parámetro y úsalo, como hizo `ayud-pasos-argumentos`: el primero puede comprobar que la persona no tiene ningún intento de ese objetivo desde el último bucle (o desde el diagnóstico), y el segundo, que el ejemplo estudiado es el `{item}` que nombra el escenario antes de comprobar que no trae diagrama. Después corre los dos con el código de `main` y borra sus ficheros de `config/en-rojo/`.

**Hecho cuando:** los dos pasos reciben su parámetro; AYUD-2.5 y AYUD-7.3 pasan con `make cerrar-area A=AYUD` en el carril `ayud-cierre` o con `npm run aceptacion-area`; sus ficheros ya no están en `config/en-rojo/`; `make check` y `npm run tickets` dan verde; y el PR está fusionado.

**Leer primero:** `docs/tickets/ayud-pasos-argumentos.md` (el mismo arreglo en otros cuatro pasos); `features/ayuda.feature` en las líneas 108 y 465; los dos ficheros de pasos.

## Por qué

`ayud-cierre` ejecutó los escenarios de AYUD con BUCL cerrada: de los 478 de `npm run aceptacion-area`, los ocho que fallan son estos dos pasos (AYUD-2.5, AYUD-7.3) y el registro de `cambios_ayuda.csv`, que sí es de código (el resto de pasos funciona). El cierre de AYUD no puede crear `config/cerradas/AYUD` mientras AYUD-2.5 y AYUD-7.3 sigan en rojo, y un carril impl no toca `tests/aceptacion/`.
