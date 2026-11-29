// Hook PreToolUse (Edit, Write, MultiEdit, NotebookEdit y Bash): bloquea lo destructivo: escribir en
// los carriles de otras conversaciones (leerlos sí se puede), el .git/ de cada checkout, ~/.claude/ y
// unos pocos comandos que se salen del arnés. La carpeta principal no se frena: main la protege GitHub.
// Las rutas de cada fase las aplica el job rutas de la CI. La lógica está en scripts/arnes/comun/guardia.ts.
import os from 'node:os';
import { checkoutDeLaEntrada, checkoutsDelRepositorio } from '../../scripts/arnes/comun/checkout.ts';
import { ejecutarHook, leerEntradaHook, responder } from '../../scripts/arnes/comun/entrada-hook.ts';
import { motivoBloqueoDeLaEntrada } from '../../scripts/arnes/comun/guardia.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';

ejecutarHook('proteger-rutas', async () => {
  const entrada = await leerEntradaHook();
  const checkout = checkoutDeLaEntrada(RAIZ, entrada);
  const motivo = motivoBloqueoDeLaEntrada(entrada, { ...checkoutsDelRepositorio(RAIZ), checkout, home: os.homedir() });
  if (motivo === undefined) return;
  responder({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: motivo },
  });
});
