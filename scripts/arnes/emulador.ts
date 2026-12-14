// make check, pasos que usan el emulador de Firestore (aceptacion, aceptacion-area, estado-aceptacion): el script del
// package.json con el mismo nombre, dentro de `firebase emulators:exec --only firestore` (comun/emulador.ts).
// Uso: node scripts/arnes/emulador.ts <paso>
import { ejecutarConEmulador } from './comun/emulador.ts';
import { RAIZ } from './comun/raiz.ts';

const paso = process.argv[2];
if (paso === undefined || !/^[\w-]+$/.test(paso)) {
  console.error('Uso: node scripts/arnes/emulador.ts <paso de package.json>');
  process.exitCode = 1;
} else {
  const { codigo, mensaje } = ejecutarConEmulador(RAIZ, paso);
  if (mensaje !== '') console.error(mensaje);
  process.exitCode = codigo;
}
