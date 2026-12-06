// Los pasos del arnés en la CI de GitHub (.github/workflows/puerta.yml):
//   node scripts/arnes/ci.ts rama <rama>       el job «rama»: el nombre de la rama del PR sigue el
//                                              formato de los carriles (comun/ramas.ts) y su área vale para su fase
//   node scripts/arnes/ci.ts ajustes [<rama>]  guarda la fase y el área de la rama en los ajustes locales
//                                              (comun/ajustes-locales.ts), como «make fase» en la carpeta principal
//   node scripts/arnes/ci.ts resto             el objetivo de make que falta tras make check para completar el
//                                              de esa fase (OBJETIVO_TRAS_CHECK_EN_LA_CI), si falta alguno
//
// En un push a main no hay rama de PR: «ajustes» no guarda nada y el checkout queda en impl sin área
// en curso, que comprueba la regresión de las áreas cerradas. «resto» no imprime nada.
import { fijarFase } from './comun/ajustes-locales.ts';
import { faseYAreaDelCheckout } from './comun/checkout.ts';
import type { FaseYArea } from './comun/checkout.ts';
import { OBJETIVO_TRAS_CHECK_EN_LA_CI } from './comun/fases.ts';
import { faseYAreaDeLaRama } from './comun/ramas.ts';
import { RAIZ } from './comun/raiz.ts';

/** La fase y el área de la rama `nombre`, tras imprimirlas; undefined, tras imprimir por qué no valen. */
function faseYAreaImpresas(nombre: string): FaseYArea | undefined {
  const deLaRama = faseYAreaDeLaRama(RAIZ, nombre);
  if ('problema' in deLaRama) {
    console.error(deLaRama.problema);
    return undefined;
  }
  console.log(`${nombre}: fase ${deLaRama.fase}, área ${deLaRama.area ?? 'ninguna'}.`);
  return deLaRama;
}

function rama(nombre: string): number {
  return faseYAreaImpresas(nombre) === undefined ? 1 : 0;
}

function ajustes(nombre: string): number {
  if (nombre === '') return 0;
  const deLaRama = faseYAreaImpresas(nombre);
  if (deLaRama === undefined) return 1;
  fijarFase(RAIZ, deLaRama);
  return 0;
}

function resto(): number {
  const tras = OBJETIVO_TRAS_CHECK_EN_LA_CI[faseYAreaDelCheckout(RAIZ).fase];
  if (tras !== undefined) console.log(tras);
  return 0;
}

const SUBCOMANDOS = new Map<string, (nombre: string) => number>([
  ['rama', rama],
  ['ajustes', ajustes],
  ['resto', resto],
]);

function principal(): number {
  const [subcomando = '', nombre = ''] = process.argv.slice(2);
  const ejecutar = SUBCOMANDOS.get(subcomando);
  if (ejecutar === undefined) {
    console.error('Uso: node scripts/arnes/ci.ts rama <rama> | ajustes [<rama>] | resto');
    return 1;
  }
  return ejecutar(nombre);
}

process.exitCode = principal();
