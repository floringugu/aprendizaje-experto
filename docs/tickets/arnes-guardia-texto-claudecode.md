---
fase: impl
area: ARNES
depende: []
toca: [scripts/arnes/comun/guardia.ts, tests/arnes/guardia.test.ts, docs/plan.md]
estado: abierto
---
# La guardia de Bash no niega un comando solo porque su texto nombre CLAUDECODE

**Qué:** el patrón de `scripts/arnes/comun/guardia.ts:42` niega cualquier comando Bash cuyo texto contenga la palabra `CLAUDECODE`, aunque esté en un comentario, en un texto que se escribe en un fichero o en una búsqueda como `grep -n CLAUDECODE scripts/`. Que niegue solo lo que altera la variable: `unset CLAUDECODE`, asignarla o exportarla (`CLAUDECODE=…`, `export CLAUDECODE`, `export -n`), `env -i` y `env -u` (la otra mitad del patrón, que se queda), y borrarla o cambiarla desde un script (`os.environ`, `process.env`, `delete`). Lo demás debe pasar. La guardia sigue siendo textual (plan §11): basta con que los descuidos sigan negados, y no hace falta cerrar la ofuscación.

**Hecho cuando:** `tests/arnes/guardia.test.ts` deja pasar los tres comandos del 29-11 (abajo) y un `grep` que busca la palabra. También sigue negando cada forma que altera la variable, con un caso por forma. El plan §11 (`docs/plan.md:817`) dice qué niega ahora la regla, y `make check` está en verde.

**Leer primero:** `scripts/arnes/comun/guardia.ts:40-60`, los casos de `CLAUDECODE` en `tests/arnes/guardia.test.ts`, `scripts/arnes/comun/solo-dueno.ts:1-8` (por qué importa la variable) y `docs/plan.md:805-818`.

## Por qué

- 29-11-2026, carril `arnes-fase-de-la-rama`, segunda conversación (de 12:33 a 12:47): la guardia negó 3 comandos, y ninguno alteraba el entorno:
  1. `cat > scripts/arnes/fijar-fase.ts <<'EOF'`: el comentario de cabecera dice «(variable CLAUDECODE)».
  2. `python3 - <<'EOF'`, que reemplaza texto de `docs/plan.md`: el texto nuevo dice «`make fase` se niega si lo lanza Claude (variable `CLAUDECODE` o sin terminal)».
  3. Un `echo` que añade a la memoria de la conversación la nota «El hook niega el texto CLAUDECODE».

  La conversación lo resolvió escribiendo con Write, a costa de varios turnos. Esas 3 son las únicas negaciones de esta regla en los registros de las 32 conversaciones de carril del 28 y el 29-11, así que ninguna fue un intento real de alterar el entorno.
- Choca con ella cualquier carril que documente o pruebe `make fase` o `solo-dueno.ts`, porque ahí la palabra aparece por fuerza.
