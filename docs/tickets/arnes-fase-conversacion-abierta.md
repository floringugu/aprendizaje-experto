---
fase: impl
area: ARNES
depende: []
toca: [docs/plan.md]
estado: abierto
---
# El plan dice bien qué le pasa a una conversación abierta cuando cambia la fase

**Qué:** `docs/plan.md:820` dice que, tras `make fase`, las conversaciones ya abiertas «siguen en su fase». El código hace lo contrario: los hooks leen la fase y el área del checkout en cada llamada, así que una conversación abierta en la carpeta principal pasa a la fase nueva. Lo que no cambia hasta la conversación siguiente es el modelo y el esfuerzo (`scripts/arnes/fijar-fase.ts:10-14`, y el aviso de `make fase` en la línea 74). Que el plan diga lo que hace el código, y que se corrija cualquier otra línea del plan que repita la afirmación vieja. Si el carril concluye que lo que está mal es el código, y que la fase debería quedarse, es una duda para el dueño y no un cambio.

**Hecho cuando:** `docs/plan.md:820`, y cualquier otra línea del plan que hable de lo mismo, dicen lo mismo que el aviso de `scripts/arnes/fijar-fase.ts:74`, y `make check` está en verde.

**Leer primero:** `docs/plan.md:815-822`, `scripts/arnes/fijar-fase.ts:1-14` y `:74`, y `.claude/hooks/bloquear-config.ts:1-10`.

## Por qué

- 29-11-2026, carril `arnes-fase-de-la-rama` (PR #96): la conversación vio la contradicción al reescribir `fijar-fase.ts`. No la arregló porque no era de su ticket. Desde ese PR, `make fase` avisa: «Una conversación ya abierta ahí pasa a esta fase; el modelo y el esfuerzo cambian en la próxima.» El plan, en la línea 820, sigue diciendo que «siguen en su fase».
- Quien se fíe del plan cree que una conversación abierta sigue con las reglas de la fase vieja, pero los hooks ya aplican las de la nueva. Un ejemplo es el objetivo que el hook del push ejecuta antes de `git push`.
