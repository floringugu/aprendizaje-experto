// make fase F=<fase> [A=<ÁREA>]: fija la fase y el área en curso de la carpeta principal, que sigue en
// main y no tiene rama de fase. Solo lo ejecuta el dueño, desde cualquier checkout: desde su terminal
// o con la tarea de VS Code «Arnés: fase de la próxima conversación» (.vscode/tasks.json).
//
// El área es obligatoria en la fase aceptacion y opcional en las demás: sin ella, la fase impl solo
// comprueba la regresión de las áreas cerradas. Un carril no pasa por aquí: lleva la fase y el área en
// el nombre de su rama (faseYAreaDelCheckout en comun/checkout.ts). Con N=<carril> se niega y dice
// cómo cambiarlas: retirar el carril y abrir otro (comun/worktrees.ts).
//
// Se niega a ejecutarse dentro de Claude Code (variable CLAUDECODE) o sin un terminal interactivo,
// que es como Claude Code lanza los comandos. Los hooks del arnés leen la fase y el área del checkout
// en cada llamada: una conversación ya abierta en la carpeta principal pasa a la fase nueva. El
// modelo y el esfuerzo, no: Claude Code los lee al empezar, y el hook ConfigChange bloquea los
// cambios en caliente.
import { fijarFase, RUTA_AJUSTES_LOCALES } from './comun/ajustes-locales.ts';
import { problemaDeFaseYArea } from './comun/alcance.ts';
import { carpetaPrincipal } from './comun/checkout.ts';
import { MODELO_POR_FASE } from './comun/fases.ts';
import { esFase, FASES } from './comun/fases.ts';
import type { Fase } from './comun/fases.ts';
import { RAIZ } from './comun/raiz.ts';
import { motivoSiNoEsElDueno } from './comun/solo-dueno.ts';

interface Peticion {
  readonly fase: Fase;
  readonly area: string | undefined;
  /** El carril de N=, que no vale: se lee para negarse con un aviso. */
  readonly carril: string | undefined;
}

function leerPeticion(): Peticion | undefined {
  const [fase = '', area = '', carril = ''] = process.argv.slice(2);
  if (!esFase(fase)) return undefined;
  return { fase, area: area === '' ? undefined : area, carril: carril === '' ? undefined : carril };
}

/** Por qué no se puede fijar la fase de la petición en la carpeta `principal`, o undefined si se puede. */
function problemaDe({ fase, area, carril }: Peticion, principal: string): string | undefined {
  if (carril !== undefined) {
    return (
      `make fase solo fija la fase de la carpeta principal. El carril ${carril} lleva la fase y el área ` +
      `en el nombre de su rama; para cambiarlas, retíralo y abre otro: make retirar N=${carril} y ` +
      `make abrir N=<carril> F=<fase> A=<ÁREA>.`
    );
  }
  return problemaDeFaseYArea(principal, fase, area);
}

function principal(): number {
  const noEsElDueno = motivoSiNoEsElDueno('La fase');
  if (noEsElDueno !== undefined) {
    console.error(noEsElDueno);
    return 1;
  }
  const peticion = leerPeticion();
  if (peticion === undefined) {
    console.error(`Uso: make fase F=<fase> [A=<ÁREA>], con una de estas fases: ${FASES.join(', ')}.`);
    return 1;
  }
  const checkout = carpetaPrincipal(RAIZ);
  const problema = problemaDe(peticion, checkout);
  if (problema !== undefined) {
    console.error(problema);
    return 1;
  }
  const { fase, area } = peticion;
  fijarFase(checkout, { fase, area });
  const { modelo, esfuerzo } = MODELO_POR_FASE[fase];
  console.log(
    `Fase de ${checkout}: ${fase}, con ${modelo} y esfuerzo ${esfuerzo}, ` +
      `área en curso: ${area ?? 'ninguna'} (${RUTA_AJUSTES_LOCALES}).`,
  );
  console.log('Abre una conversación nueva de Claude Code. Al empezar, un aviso te confirmará la fase.');
  console.log('Una conversación ya abierta ahí pasa a esta fase; el modelo y el esfuerzo cambian en la próxima.');
  console.log('Al entrar en un carril valen la fase y el área de su rama, que dice el aviso del carril.');
  return 0;
}

process.exitCode = principal();
