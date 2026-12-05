// Lógica del hook PreToolUse proteger-rutas.ts: decide si una edición o un comando Bash escribe donde
// la conversación no puede escribir o se sale del arnés. Separada del hook para probarla con tests.
//
// Cada conversación trabaja en su checkout (checkout.ts), la carpeta principal o un carril, y escribe
// en el suyo y en la carpeta principal, que no se frena aquí porque main la protege GitHub. Los demás
// carriles son de otras conversaciones: se leen, pero no se escriben. Además se niegan el .git/ de cada
// checkout, ~/.claude/ y unos pocos comandos que se salen del arnés. Las rutas de cada fase no se miran
// aquí: en Bash se escaparían, y el job rutas de la CI (rutas-fase.ts) las aplica a todo lo que cambia el PR.
import { lstatSync, readlinkSync, realpathSync } from 'node:fs';
import path from 'node:path';
import type { CheckoutsDelRepositorio } from './checkout.ts';
import { campo, campoTexto } from './entrada-hook.ts';
import { MARCA_DECISION_PENDIENTE } from './exigir-check.ts';

/** Los checkouts del repositorio y el de la conversación. */
export interface ContextoGuardia extends CheckoutsDelRepositorio {
  /** El checkout de la conversación: la carpeta principal o uno de los carriles. */
  readonly checkout: string;
  readonly home: string;
}

const MAXIMO_SALTOS_DE_ENLACE = 40;

const MOTIVO_GIT = 'No se puede tocar .git/: ahí viven los hooks de git y la configuración del repositorio.';

const MOTIVO_HOME_CLAUDE =
  'No se puede tocar ~/.claude/: ahí vive la configuración de Claude Code del usuario. ' +
  'Solo quedan abiertos los planes (~/.claude/plans/), la memoria del proyecto ' +
  '(~/.claude/projects/<proyecto>/memory/) y, para leer desde Bash, el resto de ~/.claude/projects/.';

function motivoOtroCarril(carril: string): string {
  return (
    `No se puede escribir en ${carril}: es otro carril, el de otra conversación. Cada conversación escribe ` +
    `solo en su carril y en la carpeta principal; leer los demás sí se puede. Si te hace falta cambiar algo ` +
    `de allí, dilo en tu mensaje y para con ${MARCA_DECISION_PENDIENTE}.`
  );
}

/**
 * La variable como propiedad de un objeto en un script: la del entorno (process.env.CLAUDECODE,
 * os.environ['CLAUDECODE']) o la de una copia que se le pasa a un proceso hijo (env.CLAUDECODE).
 */
const PROPIEDAD_EN_UN_SCRIPT = String.raw`(?:\.CLAUDECODE\b|\[\s*['"\x60]CLAUDECODE['"\x60]\s*\])`;

/**
 * Las formas de alterar el entorno que escribe un descuido. Nombrar la variable no lo altera: un comentario,
 * un texto que se escribe en un fichero o un grep que la busca pasan, y leerla desde un script también.
 */
const ALTERA_EL_ENTORNO = new RegExp(
  [
    // unset CLAUDECODE, unset "CLAUDECODE", export -n 'CLAUDECODE', declare +x CLAUDECODE. Las palabras que van
    // delante son opciones o variables, con comillas o sin ellas, así que export const x = process.env.CLAUDECODE
    // no cuenta.
    String.raw`\b(?:unset|export|declare)(?:\s+[-+][-\w]*|\s+['"]?\w+['"]?(?:=\S*)?)*\s+['"]?CLAUDECODE\b`,
    // Asignarla al principio de una orden, con comillas o sin ellas: CLAUDECODE= make fase, export CLAUDECODE=0,
    // env "CLAUDECODE=" make.
    String.raw`(?:^|[\s;&|(])['"]?CLAUDECODE=`,
    // Cambiarla o borrarla desde un script, en el entorno o en una copia, sin contar las comparaciones (== y ===).
    String.raw`${PROPIEDAD_EN_UN_SCRIPT}\s*=(?!=)`,
    String.raw`\b(?:delete|del)\s+[\w$.]*${PROPIEDAD_EN_UN_SCRIPT}`,
    String.raw`\b(?:pop|unsetenv|putenv)\(\s*['"]CLAUDECODE\b`,
    // Darle otro valor como clave del entorno de un proceso hijo: {...process.env, CLAUDECODE: undefined},
    // {**os.environ, 'CLAUDECODE': ''}. Tras «{» o «,», para que «la variable `CLAUDECODE`: …» en un texto pase.
    String.raw`[{,]\s*['"\x60]?CLAUDECODE['"\x60]?\s*:`,
    // env -i y env -u vacían o quitan cualquier variable, no solo CLAUDECODE.
    String.raw`\benv\b[^\n;&|]*\s(?:-[a-zA-Z]*[iu]|--ignore-environment|--unset)\b`,
  ].join('|'),
);

/** Comandos prohibidos sea cual sea la ruta. No es una lista exhaustiva: un comando ofuscado puede escaparse. */
const PATRONES_PROHIBIDOS: readonly { readonly patron: RegExp; readonly motivo: string }[] = [
  {
    patron: ALTERA_EL_ENTORNO,
    motivo:
      'No se puede alterar el entorno: los scripts del dueño miran la variable CLAUDECODE para saber si los ' +
      'lanza Claude Code. Se niegan unset, export, declare y asignarla, env -i y env -u, y borrarla o cambiarla ' +
      'desde un script, también en el entorno de un proceso hijo; nombrarla en un texto, un comentario o una ' +
      'búsqueda sí se puede.',
  },
  { patron: /disableAllHooks/, motivo: 'No se pueden desactivar los hooks de Claude Code.' },
  {
    // Las órdenes que rehacen node_modules (ci, prune, dedupe, rebuild…) entran con las que cambian dependencias.
    patron:
      /\b(npm|pnpm|yarn)\s+(install|i|add|uninstall|un|remove|rm|update|up|upgrade|link|ci|clean-install|install-clean|ic|cit|install-test|install-ci-test|prune|dedupe|ddp|rebuild|rb)\b/,
    motivo:
      'Las dependencias las cambia el dueño: los carriles comparten el node_modules de la carpeta principal. ' +
      'Propón la dependencia (tamaño, licencia y beneficio) y espera su aprobación. ' +
      'Ci, prune, dedupe y rebuild también rehacen el node_modules compartido de la carpeta principal: ' +
      'el npm ci tras una fusión lo ejecuta el dueño.',
  },
];

/**
 * Por qué se niega la herramienta de la entrada del hook PreToolUse, o undefined si pasa. La entrada
 * de un subagente (con agent_type) se mira igual: el implementador tampoco escribe en otro carril.
 */
export function motivoBloqueoDeLaEntrada(entrada: unknown, contexto: ContextoGuardia): string | undefined {
  const herramienta = campoTexto(entrada, 'tool_name') ?? '';
  const entradaHerramienta = campo(entrada, 'tool_input');
  if (herramienta === 'Bash') return motivoBloqueoBash(campoTexto(entradaHerramienta, 'command') ?? '', contexto);
  const ruta = campoTexto(entradaHerramienta, 'file_path') ?? campoTexto(entradaHerramienta, 'notebook_path');
  // Sin ruta no se sabe qué se va a tocar: se bloquea por seguridad.
  if (ruta === undefined) return `No se puede saber qué fichero toca ${herramienta}; se bloquea por seguridad.`;
  // Una ruta relativa lo es al checkout de la conversación.
  return motivoBloqueoFichero(path.resolve(contexto.checkout, ruta), contexto);
}

// ---------------------------------------------------------------------------
// Edit / Write / MultiEdit / NotebookEdit
// ---------------------------------------------------------------------------

export function motivoBloqueoFichero(rutaAbsoluta: string, contexto: ContextoGuardia): string | undefined {
  const real = resolverReal(rutaAbsoluta);
  // El más profundo primero: un carril puede estar dentro de la carpeta principal, en .claude/worktrees/.
  const checkouts = [contexto.principal, ...contexto.carriles].map((checkout) => resolverReal(checkout));
  for (const checkout of checkouts.sort((a, b) => b.length - a.length)) {
    const relativa = relativaSiDentro(real, checkout);
    if (relativa === undefined) continue;
    if (relativa === '.git' || relativa.startsWith('.git/')) return MOTIVO_GIT;
    return carrilesAjenos(contexto).includes(checkout) ? motivoOtroCarril(checkout) : undefined;
  }
  return motivoFueraDelRepositorio(real, contexto.home);
}

/** Los carriles que no son de la conversación: desde la carpeta principal, todos. */
function carrilesAjenos(contexto: ContextoGuardia): string[] {
  const propio = resolverReal(contexto.checkout);
  return contexto.carriles.map((carril) => resolverReal(carril)).filter((carril) => carril !== propio);
}

/**
 * Ruta real, siguiendo enlaces simbólicos aunque el fichero final aún no exista.
 * Así un enlace en src/ que apunte a otro carril no sirve para escribir en él.
 */
function resolverReal(ruta: string, saltos = 0): string {
  if (saltos > MAXIMO_SALTOS_DE_ENLACE) throw new Error(`Demasiados enlaces simbólicos en ${ruta}`);
  const info = lstatSync(ruta, { throwIfNoEntry: false });
  if (info === undefined) {
    const padre = path.dirname(ruta);
    if (padre === ruta) return ruta;
    return path.join(resolverReal(padre, saltos), path.basename(ruta));
  }
  if (info.isSymbolicLink()) {
    return resolverReal(path.resolve(path.dirname(ruta), readlinkSync(ruta)), saltos + 1);
  }
  return realpathSync(ruta);
}

/** La ruta relativa a `directorio`, con «/», si está dentro; path.relative, porque con startsWith «/a» contendría a «/a-b». */
function relativaSiDentro(ruta: string, directorio: string): string | undefined {
  const relativa = path.relative(directorio, ruta);
  if (relativa === '') return '.';
  if (relativa.startsWith('..') || path.isAbsolute(relativa)) return undefined;
  return relativa.split(path.sep).join('/');
}

function motivoFueraDelRepositorio(rutaReal: string, home: string): string | undefined {
  const relativaAHomeClaude = relativaSiDentro(rutaReal, resolverReal(path.join(home, '.claude')));
  if (relativaAHomeClaude === undefined) return undefined;
  // El modo plan de Claude Code escribe el plan en ~/.claude/plans/.
  const estaAbierta = /^(projects\/[^/]+\/memory|plans)(\/|$)/.test(relativaAHomeClaude);
  return estaAbierta ? undefined : MOTIVO_HOME_CLAUDE;
}

// ---------------------------------------------------------------------------
// Bash
// ---------------------------------------------------------------------------

/**
 * Un comando se mira por lo que nombra: los patrones prohibidos, ~/.claude/ y los otros carriles, que
 * puede nombrar si solo lee (soloLee). Una ruta que el comando construya (con variables, por ejemplo) se escapa.
 */
export function motivoBloqueoBash(comando: string, contexto: ContextoGuardia): string | undefined {
  const prohibido = PATRONES_PROHIBIDOS.find(({ patron }) => patron.test(comando));
  if (prohibido !== undefined) return prohibido.motivo;
  if (mencionaHomeClaude(comando, contexto.home)) return MOTIVO_HOME_CLAUDE;
  const nombrado = carrilesAjenos(contexto).find((carril) =>
    formasDeNombrar(carril, contexto).some((forma) => mencionaRuta(comando, forma)),
  );
  if (nombrado === undefined || soloLee(comando)) return undefined;
  return `${motivoOtroCarril(nombrado)} ${COMO_LEER_OTRO_CARRIL}`;
}

/** Las órdenes que solo leen, sean cuales sean sus argumentos. */
const ORDENES_DE_LECTURA: readonly string[] = [
  'cat',
  'head',
  'tail',
  'wc',
  'ls',
  'stat',
  'du',
  'realpath',
  'readlink',
  'pwd',
  'cd',
  'grep',
  'diff',
  'cmp',
];

/** Las órdenes que leen salvo con los argumentos que les hacen escribir o ejecutar otra orden. */
const ARGUMENTOS_QUE_ESCRIBEN: ReadonlyMap<string, RegExp> = new Map([
  ['find', /^-(delete|exec|execdir|ok|okdir|fprint|fprint0|fprintf|fls)$/],
  // --output escribe la salida en un fichero; -O (--open-files-in-pager) de git grep ejecuta un programa.
  ['git', /^(--output|-O|--open-files-in-pager)/],
]);

/** Los subcomandos de git que solo leen. */
const SUBCOMANDOS_GIT_DE_LECTURA: ReadonlySet<string> = new Set([
  'log',
  'show',
  'diff',
  'status',
  'blame',
  'grep',
  'ls-files',
  'ls-tree',
  'cat-file',
  'rev-parse',
  'rev-list',
  'shortlog',
  'describe',
]);

const COMO_LEER_OTRO_CARRIL =
  `Un comando que nombra otro carril pasa si solo lee: cada una de sus órdenes es ${ORDENES_DE_LECTURA.join(', ')}, ` +
  'find sin -exec, -ok, -delete ni -fprint, o git (con -C <ruta>) ' +
  `${[...SUBCOMANDOS_GIT_DE_LECTURA].join(', ')}; y no lleva $( ), comillas invertidas ni redirecciones ` +
  'a un fichero (2>&1 y >/dev/null sí valen).';

/**
 * ¿Solo lee el comando? Se mira entero, no solo las órdenes que nombran el carril: tras un «cd» al
 * carril, una ruta relativa de las órdenes siguientes cae dentro de él. Las órdenes se separan por
 * ;, &&, ||, |, & y los saltos de línea; las comillas no se interpretan, así que un «>» o un «;» entre
 * comillas cuentan como si no lo estuvieran, y el comando no pasa.
 */
function soloLee(comando: string): boolean {
  // $( ), `…`, <( ) y >( ) ejecutan otra orden dentro de esta.
  if (/\$\(|`|[<>]\(/.test(comando)) return false;
  // 2>&1, >&2 y >/dev/null no escriben en un fichero; cualquier otra redirección de salida, sí.
  const sinRedireccionesInocuas = comando.replace(/\d*>&(\d+|-)|[\d&]?>>?\s*\/dev\/null(?![\w./-])/g, ' ');
  if (sinRedireccionesInocuas.includes('>')) return false;
  return sinRedireccionesInocuas
    .split(/&&|\|\||[;|&\n]/)
    .map((orden) => orden.trim().replace(/^\(\s*|\s*\)$/g, ''))
    .every((orden) => orden === '' || ordenSoloLee(orden.split(/\s+/)));
}

function ordenSoloLee([programa = '', ...argumentos]: readonly string[]): boolean {
  if (ORDENES_DE_LECTURA.includes(programa)) return true;
  const queEscribe = ARGUMENTOS_QUE_ESCRIBEN.get(programa);
  if (queEscribe === undefined || argumentos.some((argumento) => queEscribe.test(argumento))) return false;
  return programa !== 'git' || SUBCOMANDOS_GIT_DE_LECTURA.has(subcomandoGit(argumentos));
}

/** El subcomando de git tras sus opciones -C <ruta>, --no-pager y -P; las demás (-c, por ejemplo) no son de lectura. */
function subcomandoGit(argumentos: readonly string[]): string {
  const [primero = '', segundo = '', ...resto] = argumentos;
  if (primero === '-C') return subcomandoGit(resto);
  if (primero === '--no-pager' || primero === '-P') return subcomandoGit([segundo, ...resto]);
  return primero;
}

/**
 * Cómo puede nombrar un comando el carril: por su ruta absoluta, por su ruta desde el padre de la
 * carpeta principal (aprendizaje-experto-pasos, que mencionaRuta encuentra también dentro de
 * ../aprendizaje-experto-pasos y de ~/aprendizaje-experto-pasos) y por su ruta desde el checkout de la
 * conversación (.claude/worktrees/x, para uno dentro de la carpeta principal).
 */
function formasDeNombrar(carril: string, contexto: ContextoGuardia): string[] {
  const padre = path.dirname(resolverReal(contexto.principal));
  return [carril, path.relative(padre, carril), path.relative(resolverReal(contexto.checkout), carril)];
}

/**
 * ¿Nombra el comando ~/.claude/ (como ~, $HOME, ${HOME} o la ruta absoluta del home) fuera de
 * projects/ y plans/? No ve un «cd ~» seguido de una ruta relativa: para eso está además el
 * hook ConfigChange, que bloquea los cambios en los ajustes durante la conversación.
 */
function mencionaHomeClaude(comando: string, home: string): boolean {
  const formasDelHome = ['~', '$HOME', '${HOME}', home].map(escaparRegex).join('|');
  const patron = new RegExp(String.raw`(?:${formasDelHome})/\.claude(?![\w.-])([^\s'"\x60;&|()<>]*)`, 'g');
  return [...comando.matchAll(patron)].some(([, resto = '']) => {
    // normalize resuelve los «..»: ~/.claude/projects/../settings.json es ~/.claude/settings.json.
    const dentroDeClaude = path.posix.normalize(resto === '' ? '/' : resto);
    return !/^\/(projects|plans)(\/|$)/.test(dentroDeClaude);
  });
}

function mencionaRuta(comando: string, ruta: string): boolean {
  const antes = String.raw`(?:^|[\s'"=(<>;&|:,\x60/])`;
  const despues = String.raw`(?=$|[\s'"/)<>;&|,\x60*?[])`;
  return new RegExp(antes + escaparRegex(ruta) + despues).test(comando);
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}
