---
fase: impl
area: ARNES
depende: []
toca: [tests/arnes/temporal.ts, tests/arnes/origen.ts, vitest.config.ts]
estado: abierto
---
# Los tests del arnés borran los directorios temporales que crean

**Qué:** los tests de `tests/arnes/` crean carpetas y repositorios en `/tmp` (`directorioTemporal`, `repositorioConCommit` y `repositorioConWorktree` en `tests/arnes/temporal.ts`, y `principalConOrigen` en `tests/arnes/origen.ts`) y no los borran nunca. Que los borren al acabar: por ejemplo, con un directorio padre por ejecución que se borra al final, o apuntando cada uno y borrándolo en un `afterEach`.

**Hecho cuando:** después de `npx vitest run tests/arnes` no queda en `/tmp` ningún `arnes-test-*` nuevo, y `make check` está en verde.

**Leer primero:** `tests/arnes/temporal.ts`, `tests/arnes/origen.ts:148-158` y `vitest.config.ts`.

## Por qué

- 29-11-2026, carril `arnes-area-juguete`: el `make check` que pasa `make juguete` en su worktree temporal falló en el paso `unidad` con `ENOSPC: no space left on device`, y 6 tests de `tests/arnes/ramas.test.ts` salieron en rojo. `/tmp` es un tmpfs con 1.048.576 nodos-i, y tenía 1.048.015 en uso, con 16.880 directorios `arnes-test-*`. Espacio libre había (5,5 GB): lo que se acabó fueron los nodos-i.
- Una pasada de `npx vitest run tests/arnes` deja 205 directorios y unos 12.200 nodos-i (medido ese día: de 2.070 a 2.275 directorios y de 126.144 a 138.345 nodos-i). `make check` la incluye, así que con unas 85 pasadas `/tmp` se llena hasta el siguiente reinicio, y desde entonces `make check` falla en todos los checkouts.
- Mientras tanto, ese día se borraron a mano los de más de una hora: `find /tmp -maxdepth 1 -name 'arnes-test-*' -mmin +60 -exec rm -rf {} +`.
