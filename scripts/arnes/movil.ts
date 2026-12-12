// make check, pasos «movil-tipos» y «movil-unidad»: el script «tipos» o «test» del package.json de movil/, la app del
// móvil. Sin movil/package.json no hacen nada (comun/movil.ts).
// Uso: node scripts/arnes/movil.ts <tipos|test>
import { ejecutarEnMovil } from './comun/movil.ts';
import { RAIZ } from './comun/raiz.ts';

const script = process.argv[2];
if (script !== 'tipos' && script !== 'test') {
  console.error('Uso: node scripts/arnes/movil.ts <tipos|test>');
  process.exitCode = 1;
} else {
  const { codigo, mensaje } = ejecutarEnMovil(RAIZ, script);
  if (mensaje !== '') (codigo === 0 ? console.log : console.error)(mensaje);
  process.exitCode = codigo;
}
