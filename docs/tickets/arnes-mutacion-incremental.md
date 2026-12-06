---
fase: impl
area: ARNES
depende: []
toca: [.github/workflows/puerta.yml, docs/plan.md, docs/tickets/arnes-mutacion-incremental.md]
estado: hecho
---
# ARNES: la mutación de la CI reutiliza el resultado de `main` y en un PR solo revisa lo que cambia

**Qué:** el job `check` de `.github/workflows/puerta.yml` guarda en la caché de GitHub Actions (`actions/cache`) el fichero incremental de Stryker, `reports/stryker-incremental.json` (`stryker.config.json`, `incrementalFile`). En un push a `main`, `make mutacion` hace una ejecución completa, sin partir de nada, y guarda su fichero con una clave que lleva el commit. En un PR, restaura el último fichero guardado por `main` (`restore-keys` por prefijo) y Stryker solo revisa los mutantes de lo que ha cambiado. Un PR no guarda caché que otro pueda leer. El plan §9 (`git grep -n "de forma incremental" -- docs/plan.md`) y la decisión 16 del §14 (`git grep -n "| 16 | Integración continua" -- docs/plan.md`) dicen cómo queda.

**Hecho cuando:** en la CI de un PR pequeño, el registro de `make mutacion` dice que encontró el fichero incremental y reutiliza los resultados, y la mutación tarda pocos minutos (hoy, de 12 a 20); en un push a `main` hace la ejecución completa y guarda el fichero; el umbral `break: 95` no cambia; el plan lo dice, y `make check` da verde.

**Leer primero:** `.github/workflows/puerta.yml`, el job `check`; `stryker.config.json`, `incremental` e `incrementalFile`; el plan §9 (`git grep -n "^## 9. Mutation testing" -- docs/plan.md`) y la decisión 16 (`git grep -n "| 16 | Integración continua" -- docs/plan.md`); la documentación de Stryker sobre el modo incremental.

## Por qué

Cada PR tarda entre 14 y 21 minutos en la CI, y casi todo es `make mutacion`: en la ejecución 47581937128 (PR #155, 05-12-2026), `make check` tardó 1 minuto y `make mutacion` 20 (23:22:34 → 23:42:33 UTC); en la 47583514197 (push a `main`), 12 minutos y medio. El registro de las dos dice «No incremental result file found at reports/stryker-incremental.json, a full mutation testing run will be performed»: la configuración pide el modo incremental, pero la CI empieza cada vez sin el fichero, porque `reports/` no está en git y nada lo guarda entre ejecuciones. Así, cada PR revisa los 4750 mutantes de todo `src/`, aunque cambie dos ficheros, y los carriles esperan unos 20 minutos por PR.

## Decisiones del dueño (06-12-2026)

1. **Se guarda el resultado de la mutación entre ejecuciones, y la prueba sigue igual de estricta.** Se descartó además saltar los 686 mutantes estáticos (`ignoreStatic`), que se llevan el 90 % del tiempo, porque la prueba dejaría de mirar esa parte del código.
2. **`main` hace siempre la ejecución completa y es la única que guarda el fichero.** Lo que reutilizan los PR sale siempre de una ejecución completa, así que un error del modo incremental (Stryker no ve, por ejemplo, un cambio de configuración) no se arrastra de un PR a otro. Los unos 20 minutos de `main` no los espera nadie, y el repositorio es público, así que los minutos de la CI no cuestan.
3. **Un solo PR con el ticket y el cambio,** que fusiona el dueño porque toca `.github/`.
