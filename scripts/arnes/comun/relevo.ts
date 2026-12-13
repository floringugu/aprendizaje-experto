// Relevo entre conversaciones (docs/plan.md §5, «Relevo»).
//
// En cada llamada, el modelo vuelve a leer el contexto entero de la conversación: cuanto más largo
// es, más cuesta cada paso. En vez de compactar, al pasar de UMBRAL_DE_RELEVO tokens Claude acaba el
// paso en curso, apunta el estado en el reports/relevo.md de su checkout (fuera de git) y para con
// [RELEVO]. El dueño sigue en una conversación nueva, que lee el fichero y lo borra. El relevo es
// obligatorio: la conversación que lo ha pasado ya no edita (MOTIVO_EDICION_TRAS_RELEVO) y no puede
// pasar otro; solo le queda explicar y parar.
//
// Lo usan cinco hooks:
//   - vigilar-contexto (PostToolUse): avisa al pasar el umbral, y otra vez cada PASO_DE_AVISO tokens;
//   - anotar-parada (Stop): anota la parada con [RELEVO] como relevo, si el contexto pasa del umbral
//     y la conversación no ha pasado ya el relevo;
//   - bloquear-tras-relevo (PreToolUse): niega Edit, Write, MultiEdit y NotebookEdit a la conversación
//     que ya ha pasado el relevo;
//   - anunciar-fase (SessionStart): señala los checkouts del repositorio que tienen un relevo pendiente;
//   - anunciar-carril (PostToolUse de EnterWorktree): señala el relevo pendiente del carril en el que entra.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { campo } from './entrada-hook.ts';
import { MARCA_DECISION_PENDIENTE } from './exigir-check.ts';
import { git } from './git.ts';
import { anotarLinea, leerLineas, parsearLineas } from './jsonl.ts';

export const MARCA_RELEVO = '[RELEVO]';
// Por debajo de la autocompactación de Claude Code (~167 k con la ventana de 200 k), con el margen
// que se gasta entre el aviso y el [RELEVO] (docs/plan.md §5, «Relevo»).
const UMBRAL_DE_RELEVO = 145_000;
const PASO_DE_AVISO = 20_000;

// Fuera de git (.gitignore), como el registro del hook Stop.
const RUTA_REGISTRO_CONTEXTO = '.claude/registro-contexto.jsonl';
// En cada checkout, dentro de reports/, que está fuera de git (.gitignore).
const RUTA_DEL_RELEVO = 'reports/relevo.md';

// ---------------------------------------------------------------------------
// Tamaño del contexto
// ---------------------------------------------------------------------------

/**
 * Tokens de contexto de la última llamada al modelo que recoge el transcript de Claude Code: los de
 * entrada, más los que se escriben en la caché y los que se leen de ella. undefined si aún no hay
 * ninguna. Claude Code escribe el transcript con algo de retraso: puede ir una llamada por detrás.
 */
export function tokensDeContexto(transcript: string): number | undefined {
  // Solo se interpretan las líneas con «usage»: el transcript puede pesar varios MB.
  const conUso = transcript.split('\n').filter((linea) => linea.includes('"usage"'));
  return parsearLineas(conUso.join('\n'), esObjeto).flatMap(tokensDeLlamada).at(-1);
}

/** Lo mismo, leyendo el fichero. undefined si la ruta no llega o el fichero no existe. */
export function tokensDelTranscript(ruta: string | undefined): number | undefined {
  if (ruta === undefined || !existsSync(ruta)) return undefined;
  return tokensDeContexto(readFileSync(ruta, 'utf8'));
}

function esObjeto(valor: unknown): valor is object {
  return typeof valor === 'object' && valor !== null;
}

/** Los tokens de una respuesta de la conversación principal, o ninguno si la línea es otra cosa. */
function tokensDeLlamada(linea: object): number[] {
  // Las líneas «isSidechain» son de un subagente, que tiene su propio contexto.
  if (campo(linea, 'type') !== 'assistant' || campo(linea, 'isSidechain') === true) return [];
  const uso = campo(campo(linea, 'message'), 'usage');
  const entrada = campo(uso, 'input_tokens');
  if (typeof entrada !== 'number') return [];
  return [
    entrada +
      numeroOCero(campo(uso, 'cache_creation_input_tokens')) +
      numeroOCero(campo(uso, 'cache_read_input_tokens')),
  ];
}

function numeroOCero(valor: unknown): number {
  return typeof valor === 'number' ? valor : 0;
}

/** 0 por debajo del umbral, 1 desde el umbral, 2 desde el umbral más un paso de aviso, y así. */
export function tramoDeContexto(tokens: number): number {
  return tokens < UMBRAL_DE_RELEVO ? 0 : 1 + Math.floor((tokens - UMBRAL_DE_RELEVO) / PASO_DE_AVISO);
}

/**
 * [RELEVO] solo cuenta por encima del umbral: por debajo, nombrar la marca en un mensaje no deja a la
 * conversación sin poder editar.
 */
export function puedePasarElRelevo(tokens: number): boolean {
  return tokens >= UMBRAL_DE_RELEVO;
}

// ---------------------------------------------------------------------------
// Registro de tramos: para avisar una vez por tramo, y no en cada herramienta
// ---------------------------------------------------------------------------

export interface TramoAnotado {
  /** Fecha y hora ISO 8601. */
  readonly fecha: string;
  /** session_id de Claude Code: identifica la conversación. */
  readonly sesion: string;
  /** Carril del checkout de la conversación (nombreDelCarril en checkout.ts); no está en el directorio principal. */
  readonly carril?: string;
  readonly tokens: number;
  readonly tramo: number;
}

export function anotarTramo(raiz: string, tramo: TramoAnotado): void {
  anotarLinea(path.join(raiz, RUTA_REGISTRO_CONTEXTO), tramo);
}

export function leerRegistroContexto(raiz: string): TramoAnotado[] {
  return leerLineas(path.join(raiz, RUTA_REGISTRO_CONTEXTO), esTramo);
}

function esTramo(valor: unknown): valor is TramoAnotado {
  return typeof campo(valor, 'sesion') === 'string' && typeof campo(valor, 'tramo') === 'number';
}

/** El tramo de la última anotación de la conversación; 0 si no tiene ninguna. */
export function ultimoTramo(registro: readonly TramoAnotado[], sesion: string): number {
  return registro.filter((anotado) => anotado.sesion === sesion).at(-1)?.tramo ?? 0;
}

// ---------------------------------------------------------------------------
// Mensajes
// ---------------------------------------------------------------------------

function miles(tokens: number): string {
  return `${String(Math.round(tokens / 1000))} k`;
}

/** El aviso del umbral, con la ruta absoluta del relevo del checkout de la conversación. */
export function avisoParaClaude(tokens: number, checkout: string): string {
  return (
    `Relevo: el contexto de esta conversación va por ${miles(tokens)} tokens (umbral: ${miles(UMBRAL_DE_RELEVO)}), ` +
    'y cada llamada lo vuelve a leer entero. Acaba el paso en curso sin empezar otro. Después apunta el estado ' +
    `en ${rutaDelRelevo(checkout)} con los siete apartados: «Hecho» (qué está hecho), «Falta» (qué falta), ` +
    '«Paso siguiente», «Leer primero» (en rangos fichero:líneas y no en ficheros enteros), «Búsquedas» (las ' +
    'búsquedas que ya has hecho y lo que dieron), «Estado comprobado» (el último commit del carril, si make check ' +
    'pasó en verde y en qué commit, y el PR si lo hay) y «No hace falta releer» (lo ya leído que la conversación ' +
    `nueva puede dar por sabido). Termina el mensaje con ${MARCA_RELEVO}: el hook Stop comprueba la nota antes ` +
    'de aceptarlo (si falta algo, lo rechaza una vez), y el dueño seguirá en una conversación nueva. Después de ' +
    'ese relevo esta conversación ya no podrá editar ficheros.'
  );
}

export function avisoParaElDueno(tokens: number): string {
  return (
    `Contexto: ${miles(tokens)} tokens (umbral de relevo: ${miles(UMBRAL_DE_RELEVO)}). Claude acabará el paso en ` +
    `curso, apuntará el relevo y parará con ${MARCA_RELEVO}. Después, esa conversación ya no edita: sigue en una nueva.`
  );
}

export function avisoDeRelevoPasado(tokens: number, notaIncompleta = false): string {
  const avisoNota = notaIncompleta ? ' (con nota de relevo incompleta)' : '';
  return (
    `Claude ha parado con ${MARCA_RELEVO}${avisoNota} (contexto: ${miles(tokens)} tokens). Sigue en una ` +
    'conversación nueva: el aviso de inicio te dirá qué carril tiene el relevo.'
  );
}

/** Motivo con el que el hook Stop rechaza el primer [RELEVO] si a reports/relevo.md le falta algo. */
export function motivoDeRelevoIncompleto(faltas: readonly string[], checkout: string): string {
  return (
    `La nota de relevo (${rutaDelRelevo(checkout)}) está incompleta: ${faltas.join('; ')}. ` +
    `Complétala y vuelve a terminar con ${MARCA_RELEVO}. Si sigue incompleta, la segunda vez se aceptará ` +
    'y quedará anotado en el registro.'
  );
}

/** Lo que ve Claude si intenta editar después de pasar el relevo (hook bloquear-tras-relevo). */
export const MOTIVO_EDICION_TRAS_RELEVO =
  `Esta conversación ya ha pasado el relevo (${MARCA_RELEVO}) y no edita más ficheros: el dueño sigue en una ` +
  `conversación nueva, que lee el relevo (${RUTA_DEL_RELEVO}). Si falta algo, dilo en tu mensaje y para; si necesitas ` +
  `una decisión, termina con ${MARCA_DECISION_PENDIENTE}.`;

// ---------------------------------------------------------------------------
// Relevos pendientes
// ---------------------------------------------------------------------------

/** Ruta absoluta del relevo del checkout. */
export function rutaDelRelevo(checkout: string): string {
  return path.join(checkout, RUTA_DEL_RELEVO);
}

/** Los checkouts de `checkouts` con un relevo pendiente: los que tienen un reports/relevo.md. */
export function carrilesConRelevo(checkouts: readonly string[]): string[] {
  return checkouts.filter((checkout) => existsSync(rutaDelRelevo(checkout)));
}

/** Aviso de inicio para los checkouts de carrilesConRelevo, con la ruta absoluta de cada relevo. */
export function avisoDeRelevoPendiente(checkouts: readonly string[]): string {
  const ficheros = checkouts.map(rutaDelRelevo).join(', ');
  return (
    `Relevo pendiente en ${ficheros}. Si sigues en ese carril, lee primero el relevo y bórralo: ` +
    'el próximo relevo escribirá otro.'
  );
}

// ---------------------------------------------------------------------------
// Comprobación de la nota de relevo (hook Stop)
// ---------------------------------------------------------------------------

interface ApartadoDeRelevo {
  readonly nombre: string;
  readonly patron: RegExp;
}

const APARTADOS_DE_RELEVO: readonly ApartadoDeRelevo[] = [
  { nombre: 'Hecho', patron: /\bhecho\b/ },
  { nombre: 'Falta', patron: /^(?:que\s+)?falta\b/ },
  { nombre: 'Paso siguiente', patron: /paso siguiente/ },
  { nombre: 'Leer primero', patron: /leer primero/ },
  { nombre: 'Búsquedas', patron: /busquedas/ },
  { nombre: 'Estado comprobado', patron: /estado comprobado/ },
  { nombre: 'No hace falta releer', patron: /no hace falta releer/ },
];

/** Rango fichero:líneas (p. ej. `CLAUDE.md:53`, `scripts/a.ts:10-20`, `Makefile:56`); evita URLs y horas. */
const RANGO_FICHERO_LINEAS = /(?:^|[\s(`«"'[])(?:[\w.-]+\/[\w./-]+|[\w.-]+\.[a-zA-Z0-9]+|Makefile):\d+(?:-\d+)?/m;
const HASH_COMMIT = /\b[0-9a-f]{7,40}\b/g;

const CERCA_DE_CODIGO = /^\s*(?:```|~~~)/;
const URL_HTTP = /https?:\/\/\S+/g;
const SOLO_DIGITOS = /^\d+$/;

function normalizarTitulo(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[*_`«»]/g, '')
    .replace(/^\s*\d+[.):-]\s*/, '')
    .toLowerCase()
    .trim();
}

interface SeccionAbierta {
  readonly nivel: number;
  readonly titulo: string;
  readonly lineas: string[];
}

function abrirSeccion(
  abiertas: SeccionAbierta[],
  linea: string,
  { nivel, titulo }: { readonly nivel: number; readonly titulo: string },
): SeccionAbierta {
  while ((abiertas.at(-1)?.nivel ?? 0) >= nivel) abiertas.pop();
  for (const seccion of abiertas) seccion.lineas.push(linea);
  const nueva: SeccionAbierta = { nivel, titulo: normalizarTitulo(titulo), lineas: [] };
  abiertas.push(nueva);
  return nueva;
}

/**
 * Reparte el texto Markdown por encabezados (`#`..`######`) ignorando bloques cercados (```` ``` ```` / `~~~`).
 * Cada sección conserva sus subencabezados de nivel mayor hasta el siguiente encabezado de nivel menor o igual.
 */
function seccionesDeLaNota(texto: string): { readonly titulo: string; readonly cuerpo: string }[] {
  const todas: SeccionAbierta[] = [];
  const abiertas: SeccionAbierta[] = [];
  let enBloque = false;
  for (const linea of texto.split('\n')) {
    if (CERCA_DE_CODIGO.test(linea)) enBloque = !enBloque;
    const encabezado = enBloque ? null : /^(#{1,6})\s+(.+?)\s*$/.exec(linea);
    if (encabezado?.[1] !== undefined && encabezado[2] !== undefined) {
      todas.push(abrirSeccion(abiertas, linea, { nivel: encabezado[1].length, titulo: encabezado[2] }));
    } else {
      for (const seccion of abiertas) seccion.lineas.push(linea);
    }
  }
  return todas.map(({ titulo, lineas }) => ({ titulo, cuerpo: lineas.join('\n').trim() }));
}

function comprobarCommitsDeEstado(cuerpo: string, existeCommit: (hash: string) => boolean): string[] {
  const candidatos = [...new Set(cuerpo.replace(URL_HTTP, '').match(HASH_COMMIT) ?? [])];
  const validos = candidatos.filter((hash) => existeCommit(hash));
  const inexistentes = candidatos.filter((hash) => !existeCommit(hash) && !SOLO_DIGITOS.test(hash));
  if (validos.length === 0 && inexistentes.length === 0) return ['«Estado comprobado» no cita ningún commit'];
  return inexistentes.map((hash) => `el commit ${hash} de «Estado comprobado» no existe`);
}

/**
 * Comprueba el contenido de `reports/relevo.md`: los siete apartados con contenido, al menos un rango
 * `fichero:líneas` en «Leer primero» y que los commits citados en «Estado comprobado» existan.
 * Devuelve la lista de faltas (vacía si la nota está completa).
 */
export function comprobarTextoDeRelevo(texto: string, existeCommit: (hash: string) => boolean): string[] {
  const secciones = seccionesDeLaNota(texto);
  const faltas: string[] = [];
  const porNombre = new Map<string, string>();
  for (const { nombre, patron } of APARTADOS_DE_RELEVO) {
    const encontrada = secciones.find(({ titulo }) => patron.test(titulo));
    if (encontrada === undefined) {
      faltas.push(`falta el apartado «${nombre}»`);
    } else if (encontrada.cuerpo === '') {
      faltas.push(`el apartado «${nombre}» está vacío`);
    } else {
      porNombre.set(nombre, encontrada.cuerpo);
    }
  }
  const leerPrimero = porNombre.get('Leer primero');
  if (leerPrimero !== undefined && !RANGO_FICHERO_LINEAS.test(leerPrimero)) {
    faltas.push('«Leer primero» no tiene ningún rango fichero:líneas');
  }
  const estadoComprobado = porNombre.get('Estado comprobado');
  if (estadoComprobado !== undefined) {
    faltas.push(...comprobarCommitsDeEstado(estadoComprobado, existeCommit));
  }
  return faltas;
}

/** Comprueba `reports/relevo.md` en `checkout`, validando los commits contra su repositorio git. */
export function comprobarNotaDeRelevo(checkout: string): string[] {
  const ruta = rutaDelRelevo(checkout);
  if (!existsSync(ruta)) return [`falta el fichero ${RUTA_DEL_RELEVO}`];
  const existeCommit = (hash: string): boolean => git(checkout, ['cat-file', '-e', `${hash}^{commit}`]).codigo === 0;
  return comprobarTextoDeRelevo(readFileSync(ruta, 'utf8'), existeCommit);
}
