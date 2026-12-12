// make juguete: añade el área de juguete en un worktree temporal desde origin/main, pasa make check y
// enumera las ediciones que tuvo que hacer en ficheros existentes (comun/area-de-prueba.ts). Se ejecuta
// a demanda, fuera de la CI, antes de abrir varios carriles de la misma fase (docs/plan.md §6).
// Sale con 1 si make check falla o si las ediciones no bastan para el paso 4 del rediseño del arnés.
import { medirAreaDePrueba } from './comun/area-de-prueba.ts';
import { AREA_DE_JUGUETE } from './comun/juguete.ts';
import { ejecutarObjetivo } from './comun/make.ts';
import { RAIZ } from './comun/raiz.ts';

console.log('Añadiendo el área de juguete en un worktree temporal y pasando make check (tarda como make check)…');
// MOVIL= quita los pasos de movil/: el área de juguete no la toca, y el worktree no tiene su node_modules.
const medida = medirAreaDePrueba(RAIZ, AREA_DE_JUGUETE, (directorio) => ejecutarObjetivo(directorio, 'check MOVIL='));
console.log(medida.mensajes.join('\n'));
process.exitCode = medida.ok ? 0 : 1;
