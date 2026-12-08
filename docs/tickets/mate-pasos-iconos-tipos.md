---
fase: aceptacion
area: MATE
depende: [mate-pasos-iconos, pant-pasos-iconos]
toca: [tests/aceptacion/soporte/externos.ts, tests/aceptacion/soporte/nombres-iconos.ts, tests/aceptacion/soporte/nombres-objetivos.ts, docs/tickets/mate-pasos-iconos-tipos.md]
estado: hecho
---
# Los soportes de los pasos del nombre y el icono compilan y pasan el lint con los tipos de `main` y con los de `mate-iconos-datos`

**Qué:** reescribe cinco líneas de los soportes de `tests/aceptacion/soporte/` para que `tsc` y el lint pasen con los tipos de `main` y con los que añade `mate-iconos-datos` (`ObjetivoContenido` con `nombre`, `icono` e `iconos_sugeridos`; `RedactorIa.redactar` con la unión `PeticionDeRedaccion | PeticionDeNombres`), sin cambiar lo que prueban:
- `externos.ts:161` y `:268`: `IaDePrueba.redactar` solo acepta `PeticionALaIa`, con `documento` obligatorio, y el puerto acepta también la petición de solo nombres, que no lo lleva (TS2416 y TS2322). Toma el parámetro del puerto, `Parameters<RedactorIa['redactar']>[0]`, y usa `'documento' in peticion` donde haga falta distinguir las dos.
- `nombres-iconos.ts:123` y `nombres-objetivos.ts:21`: el `as Partial<ObjetivoContenido>` sobra con los campos nuevos y el lint lo niega (`no-unnecessary-type-assertion`). Escríbelo con una variable anotada con un tipo que añada los campos opcionales, que valga con el tipo de `main` y con el nuevo.
- `nombres-iconos.ts:150`: `{ ...objetivo, ...nombrado }` con `nombre?: string | undefined` falla con `exactOptionalPropertyTypes` (TS2322). Pasa `nombrado` por `sinIndefinidos(nombrado)`.

No hay más cambios: ni pasos nuevos ni escenarios que salgan de `config/en-rojo/`.

**Hecho cuando:** `make check` da verde sobre `origin/main`; los mismos escenarios siguen en rojo que antes y por el mismo motivo; y `npx tsc --noEmit` y el lint de esos tres ficheros no dan errores tampoco con los tipos de `mate-iconos-datos` aplicados en su carril sin commitearlos. Son los commits locales de ese carril, que comparten objetos con todos los carriles: `git -C /home/florin/aprendizaje-experto-mate-iconos-datos log --oneline origin/main..HEAD`. Para probarlo: `git diff origin/main <hash> -- src/ | git apply`, la comprobación y `git checkout -- src/`.

**Leer primero:** la duda 2 de `docs/tickets/mate-iconos-datos.md` (`git grep -n "no compilan" -- docs/tickets/mate-iconos-datos.md`); `src/aplicacion/comun/puertos.ts` (`RedactorIa`, `PeticionDeRedaccion`; en el carril `mate-iconos-datos`, también `PeticionDeNombres`); `src/aplicacion/comun/contenido.ts:79` (`ObjetivoContenido`); `tests/aceptacion/soporte/externos.ts:150-280`.

## Por qué

`make check` del carril `mate-iconos-datos` falla solo en «tipos» y en el lint por estas cinco líneas, y la regla de rutas por fase no deja a un carril impl tocar `tests/aceptacion/`: sin este ticket su push queda bloqueado. `docs/areas/PANT.md:244` ya prevé que basta con cambiar esos soportes.

## Decisiones del dueño (08-12-2026)

Respuesta (dueño, 08-12-2026) a la duda 2 de `mate-iconos-datos`: (b). Un ticket de fase aceptacion pequeño, `mate-pasos-iconos-tipos`, reescribe esas líneas de `tests/aceptacion/soporte/` para que compilen y pasen el lint con los tipos de `main` y con los de este carril, sin cambiar lo que prueban. Ese ticket solo toca `tests/aceptacion/`, así que se fusiona solo. El carril `mate-iconos-datos` sigue con el caso de uso y al final rebasa sobre él («Ticket aceptación pequeño (recomendado)»).

## Cómo se comprobó (08-12-2026)

- `sinIndefinidos(nombrado)` devuelve `T`, así que por sí solo no quita el `| undefined` que falla con `exactOptionalPropertyTypes`: en `nombres-iconos.ts:150` va con `as Partial<ObjetivoConNombre>`.
- Los tipos de `mate-iconos-datos` (último commit `b64aa69`) se aplicaron con el diff desde la base común con `main` (`git merge-base origin/main b64aa69`), no desde `origin/main`: la base de ese carril es anterior a lo que `main` ya fusionó, y el diff contra `origin/main` deshacía esos cambios. Con ellos, `tsc` solo da errores en `tests/unidad/` de ese carril (su trabajo), ninguno en `tests/aceptacion/`, y el lint de los tres ficheros no da errores.
