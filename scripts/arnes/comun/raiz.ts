import path from 'node:path';

/**
 * Raíz del checkout del que se carga este fichero, que vive en scripts/arnes/comun/. En un script de
 * make, el checkout que lo ejecuta. En un hook, la carpeta principal, también en una conversación de
 * carril: .claude/settings.json carga los hooks por su ruta absoluta (docs/plan.md §5). El checkout
 * de la conversación sale de la entrada del hook (checkoutDeLaEntrada, en checkout.ts).
 */
export const RAIZ = path.resolve(import.meta.dirname, '..', '..', '..');
