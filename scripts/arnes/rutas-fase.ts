// Las rutas de cada fase: lo que una conversación o un PR de una fase no puede tocar (docs/plan.md §6).
// Una rama del arnés (impl/ARNES) tiene las suyas: todo salvo features/.
//   node scripts/arnes/rutas-fase.ts <rama> <base> <cabeza>
// es el job «rutas» de la CI (.github/workflows/puerta.yml): saca la fase y el área del nombre de la
// rama y comprueba los ficheros que cambia el PR. El hook proteger-rutas.ts (comun/guardia.ts) usa la misma
// tabla para negar las ediciones durante la conversación.
//
// No importa nada del repositorio: la CI lo ejecuta en la versión de la base, copiado fuera del
// checkout, para que un PR no pueda relajarlo.
import { spawnSync } from 'node:child_process';

export type Fase = 'specs' | 'aceptacion' | 'impl';

/**
 * El área de los carriles que cambian el arnés (scripts/, .claude/, la CI, config/ y sus documentos).
 * No tiene escenarios en features/, así que solo vale en la fase impl (comun/alcance.ts), y nunca se
 * cierra. Una rama impl/ARNES puede tocar todo salvo features/: su push exige make check completo, el
 * objetivo de impl, y lo que tiene dueño en CODEOWNERS espera su visto bueno.
 */
export const AREA_DEL_ARNES = 'ARNES';

/** La fase y el área de una rama o de un checkout: la forma de FaseYArea (comun/checkout.ts), sin importarla. */
export interface FaseYArea {
  readonly fase: Fase;
  /** El área, si la hay. Solo cambia las rutas si es AREA_DEL_ARNES y la fase es impl. */
  readonly area: string | undefined;
}

/** De quién son las reglas de rutas: de una fase o, en impl con AREA_DEL_ARNES, del arnés. */
type Reglas = Fase | 'arnes';

function reglasDe({ fase, area }: FaseYArea): Reglas {
  return fase === 'impl' && area === AREA_DEL_ARNES ? 'arnes' : fase;
}

/** «fase impl», o «fase impl con el área ARNES» en una rama del arnés: para los mensajes, tras «la». */
export function nombreDeLasReglas(carril: FaseYArea): string {
  return reglasDe(carril) === 'arnes' ? `fase impl con el área ${AREA_DEL_ARNES}` : `fase ${carril.fase}`;
}

interface RutaProtegida {
  /** Fichero, o directorio con «/» al final, relativo a la raíz del repositorio. */
  readonly ruta: string;
  /** Qué hay en la ruta, para explicar el bloqueo: «es la especificación». */
  readonly que: string;
  readonly laEscribe: Fase;
  readonly prohibidaEn: readonly Reglas[];
}

// config/cerradas/ y config/en-rojo/ no están: los escriben varias fases, y en impl se mira qué hace con
// cada fichero (problemaDeAlcance).
const RUTAS_PROTEGIDAS: readonly RutaProtegida[] = [
  {
    ruta: 'features/',
    que: 'es la especificación',
    laEscribe: 'specs',
    prohibidaEn: ['impl', 'aceptacion', 'arnes'],
  },
  {
    ruta: 'config/parametros.json',
    que: 'son los parámetros de la especificación',
    laEscribe: 'specs',
    prohibidaEn: ['impl', 'aceptacion'],
  },
  {
    ruta: 'config/peticion-ia.md',
    que: 'es la petición a la IA',
    laEscribe: 'specs',
    prohibidaEn: ['impl', 'aceptacion'],
  },
  {
    ruta: 'tests/aceptacion/',
    que: 'son los steps de aceptación',
    laEscribe: 'aceptacion',
    prohibidaEn: ['impl', 'specs'],
  },
  { ruta: 'src/', que: 'es el código', laEscribe: 'impl', prohibidaEn: ['specs'] },
  { ruta: 'tests/unidad/', que: 'son los tests unitarios', laEscribe: 'impl', prohibidaEn: ['specs'] },
];

/**
 * Lo único que impl puede hacer en cada carpeta del alcance (comun/alcance.ts), que tiene un fichero
 * vacío por área cerrada o por escenario en rojo: `estado` es la letra de git diff --name-status.
 */
const ALCANCE_EN_IMPL = [
  { carpeta: 'config/cerradas/', estado: 'A', puede: 'crear ficheros en config/cerradas/, al cerrar un área' },
  { carpeta: 'config/en-rojo/', estado: 'D', puede: 'borrar ficheros en config/en-rojo/, al implementar el escenario' },
] as const;

const QUE_HACE: Readonly<Record<string, string>> = { A: 'lo crea', D: 'lo borra' };

/**
 * Por qué la rama o el checkout de `carril` no puede tocar `ruta` (relativa a la raíz del repositorio,
 * con «/»), o undefined si puede: lo que su fase deja a otras o, en una rama del arnés, features/.
 * No mira config/cerradas/ ni config/en-rojo/: eso es problemaDeAlcance.
 */
export function motivoRutaDeOtraFase(carril: FaseYArea, ruta: string): string | undefined {
  const reglas = reglasDe(carril);
  const protegida = RUTAS_PROTEGIDAS.find(
    (candidata) => candidata.prohibidaEn.includes(reglas) && contiene(candidata.ruta, ruta),
  );
  if (protegida === undefined) return undefined;
  return `${protegida.ruta} ${protegida.que}, que escribe la fase ${protegida.laEscribe}`;
}

/** ¿Es `ruta` el fichero `protegida` o algo de dentro del directorio `protegida`? «features-viejas/» no está en «features/». */
function contiene(protegida: string, ruta: string): boolean {
  return protegida.endsWith('/') ? `${ruta}/`.startsWith(protegida) : ruta === protegida;
}

/**
 * Por qué la rama de `carril` no puede cambiar así `ruta`, o undefined si puede. `estado` es la letra
 * de git diff --name-status: A, lo crea; D, lo borra; otra, lo modifica. La fase impl solo puede crear
 * ficheros en config/cerradas/ y borrarlos en config/en-rojo/ (ALCANCE_EN_IMPL); las demás fases y
 * las ramas del arnés, cualquier cambio.
 */
export function problemaDeAlcance(carril: FaseYArea, ruta: string, estado: string): string | undefined {
  if (reglasDe(carril) !== 'impl') return undefined;
  const regla = ALCANCE_EN_IMPL.find(({ carpeta }) => contiene(carpeta, ruta));
  if (regla === undefined || regla.estado === estado) return undefined;
  return `la fase impl solo puede ${regla.puede}, y este cambio ${QUE_HACE[estado] ?? 'lo modifica'}`;
}

// ---------------------------------------------------------------------------
// El job «rutas» de la CI
// ---------------------------------------------------------------------------

/**
 * La fase y el área de la rama, de su nombre (<fase>/<ÁREA>/<carril>, comun/ramas.ts), o undefined
 * si no empieza por una fase. El job «rama» ya exige el formato; aquí basta con leerlo.
 */
function faseYAreaDeLaRama(rama: string): FaseYArea | undefined {
  const [, fase, area] = /^(impl|specs|aceptacion)\/(?:([^/]+)\/)?/.exec(rama) ?? [];
  return fase === undefined ? undefined : { fase: fase as Fase, area };
}

/** git en el directorio actual, el checkout de la CI. Lanza si falla. */
function git(argumentos: readonly string[]): string {
  const { status, stdout, stderr } = spawnSync('git', argumentos, { encoding: 'utf8' });
  if (status !== 0) throw new Error(`git ${argumentos[0] ?? ''} ha fallado:\n${stderr}`);
  return stdout;
}

/** Una línea por cada fichero que el PR cambia y la rama de `carril` no puede tocar. */
function problemasDelPr(carril: FaseYArea, base: string, cabeza: string): string[] {
  // Desde el punto en que la rama sale de la base: lo que main haya recibido después no es del PR.
  const origen = git(['merge-base', base, cabeza]).trim();
  // --no-renames: un renombrado es una baja y una alta, y se comprueban las dos rutas.
  const campos = git(['diff', '--name-status', '--no-renames', '-z', origen, cabeza]).split('\0');
  const problemas: string[] = [];
  for (let indice = 0; indice + 1 < campos.length; indice += 2) {
    const estado = campos[indice] ?? '';
    const ruta = campos[indice + 1] ?? '';
    const motivo = motivoRutaDeOtraFase(carril, ruta) ?? problemaDeAlcance(carril, ruta, estado);
    if (motivo !== undefined) problemas.push(`${ruta}: ${motivo}.`);
  }
  return problemas;
}

function principal(): number {
  const argumentos = process.argv.slice(2);
  const [rama = '', base = '', cabeza = ''] = argumentos;
  if (argumentos.length !== 3) {
    console.error('Uso: node scripts/arnes/rutas-fase.ts <rama> <base> <cabeza>');
    return 1;
  }
  const carril = faseYAreaDeLaRama(rama);
  if (carril === undefined) {
    console.error(`La rama «${rama}» no empieza por impl/, specs/ ni aceptacion/: no se sabe su fase.`);
    return 1;
  }
  const problemas = problemasDelPr(carril, base, cabeza);
  const reglas = nombreDeLasReglas(carril);
  if (problemas.length === 0) {
    console.log(`${rama}: el PR solo toca lo que puede tocar la ${reglas}.`);
    return 0;
  }
  const lineas = problemas.map((problema) => `  - ${problema}`).join('\n');
  console.error(`${rama}: el PR toca lo que la ${reglas} no puede tocar. Llévalo a un PR de su fase:\n${lineas}`);
  return 1;
}

// Solo al ejecutarlo: comun/guardia.ts lo importa por la tabla, y comun/alcance.ts por AREA_DEL_ARNES.
if (import.meta.main) process.exitCode = principal();
