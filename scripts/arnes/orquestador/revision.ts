// La revisión que el orquestador comprueba antes de activar la fusión automática de un PR (docs/plan.md
// §6, «El orquestador»; ticket arnes-orquestador-revision). Para cada revisor que piden las rutas del
// PR (plan §7), su última llamada tiene que ser posterior al último commit que toca esas rutas y traer
// un veredicto que empieza por «Sin hallazgos». Un PR de pantallas lleva además capturas (.png) y la
// sesión las hizo con agent-browser después del último commit que toca las pantallas. Aquí solo hay
// funciones puras: los transcripts, los commits y los ficheros del PR los reúne procesos.ts.
//
// Lo medido (11-12-2026, en ~/.claude/projects/): la llamada es un «tool_use» «Agent» con
// «subagent_type». Un revisor en primer plano devuelve su informe en el «tool_result»; uno en segundo
// plano devuelve «Async agent launched successfully … agentId: <id>», y su informe llega después en
// un mensaje «<agent-message from="<id>"> … The report follows:», con cada línea sangrada.
import { eventoDeLaLinea } from './stream.ts';

const REVISORES = ['revisor-codigo', 'revisor-evidencia'] as const;
export type Revisor = (typeof REVISORES)[number];

/** Las rutas que piden cada revisor (plan §7). Una ruta que acaba en «/» es una carpeta. */
const RUTAS_DE_REVISOR: Readonly<Record<Revisor, readonly string[]>> = {
  'revisor-codigo': ['src/', 'tests/'],
  'revisor-evidencia': ['features/', 'config/parametros/', 'config/peticion-ia.md', 'src/'],
};

/**
 * Lo que vuelve a pedir a revisor-evidencia tras su primera revisión (re-revisión acotada, ticket
 * arnes-motor-agy, decisión 8): la evidencia, los umbrales y los textos de la interfaz. Un arreglo que solo
 * toca otro código de src/ no lo vuelve a pedir; su primera llamada sí tiene que ser posterior al primer
 * commit que toca alguna de sus RUTAS_DE_REVISOR.
 */
const RUTAS_DE_EVIDENCIA_TRAS_REVISAR: readonly string[] = [
  'features/',
  'config/parametros/',
  'config/peticion-ia.md',
  'src/interfaz/',
];

/** Las pantallas: un PR que las toca no se fusiona sin capturas de agent-browser (plan §17.2.1). */
const RUTAS_DE_PANTALLAS: readonly string[] = ['src/interfaz/cliente/', 'src/interfaz/publico/'];

/** Lo que el PR cambia respecto a origin/main. */
export interface CambiosDelPr {
  readonly ficheros: readonly string[];
  /** Sus commits, cada uno con su fecha de commit y los ficheros que toca. */
  readonly commits: readonly CommitDelPr[];
}

export interface CommitDelPr {
  readonly fecha: Date;
  readonly ficheros: readonly string[];
}

export interface LlamadaARevisor {
  readonly revisor: Revisor;
  readonly fecha: Date;
  /** La primera línea de su informe; undefined si no lo ha devuelto. */
  readonly veredicto: string | undefined;
  /** El fichero con el informe entero, si lo lanzó el orquestador (motor-agy.ts): la falta lo cita al hijo. */
  readonly informe?: string | undefined;
}

/** Lo que hicieron las sesiones del carril, según sus transcripts. */
export interface LoQueHizoLaSesion {
  readonly llamadas: readonly LlamadaARevisor[];
  /** Cuándo pidió una captura a agent-browser. */
  readonly capturas: readonly Date[];
}

function tocaAlguna(fichero: string, rutas: readonly string[]): boolean {
  return rutas.some((ruta) => (ruta.endsWith('/') ? fichero.startsWith(ruta) : fichero === ruta));
}

/** Los revisores que piden los ficheros del PR, en el orden de REVISORES. */
export function revisoresDelPr(ficheros: readonly string[]): Revisor[] {
  return REVISORES.filter((revisor) => ficheros.some((fichero) => tocaAlguna(fichero, RUTAS_DE_REVISOR[revisor])));
}

export function tocaPantallas(ficheros: readonly string[]): boolean {
  return ficheros.some((fichero) => tocaAlguna(fichero, RUTAS_DE_PANTALLAS));
}

/** La fecha del último commit del PR que toca `rutas`; undefined si ninguno las toca. */
function ultimoCommitEn(commits: readonly CommitDelPr[], rutas: readonly string[]): Date | undefined {
  const fechas = commits
    .filter(({ ficheros }) => ficheros.some((fichero) => tocaAlguna(fichero, rutas)))
    .map(({ fecha }) => fecha.getTime());
  return fechas.length === 0 ? undefined : new Date(Math.max(...fechas));
}

/** La fecha del primer commit del PR que toca `rutas`; undefined si ninguno las toca. */
function primerCommitEn(commits: readonly CommitDelPr[], rutas: readonly string[]): Date | undefined {
  const fechas = commits
    .filter(({ ficheros }) => ficheros.some((fichero) => tocaAlguna(fichero, rutas)))
    .map(({ fecha }) => fecha.getTime());
  return fechas.length === 0 ? undefined : new Date(Math.min(...fechas));
}

function posterior(fecha: Date, commit: Date | undefined): boolean {
  return commit === undefined || fecha.getTime() > commit.getTime();
}

export function sinHallazgos(veredicto: string): boolean {
  return /^(veredicto:\s*)?sin hallazgos/i.test(veredicto);
}

/**
 * Lo que le falta a la revisión del PR para que el orquestador active su fusión automática, una frase
 * por falta, dicha al hijo. Vacío si no le falta nada; también si el PR no pide ningún revisor.
 */
export function faltasDeLaRevision(cambios: CambiosDelPr, sesion: LoQueHizoLaSesion): string[] {
  const faltas = revisoresDelPr(cambios.ficheros).flatMap((revisor) => faltaDelRevisor(revisor, cambios, sesion));
  return tocaPantallas(cambios.ficheros) ? [...faltas, ...faltasDeLasCapturas(cambios, sesion)] : faltas;
}

function faltaDelRevisor(revisor: Revisor, { commits }: CambiosDelPr, { llamadas }: LoQueHizoLaSesion): string[] {
  const ultima = ultimaLlamada(revisor, llamadas);
  if (ultima === undefined) return [`llama a ${revisor}: el PR toca ${RUTAS_DE_REVISOR[revisor].join(', ')}`];
  const caduca = porQueCaduca(revisor, ultima.fecha, commits);
  if (caduca !== undefined) return [`vuelve a llamar a ${revisor}: su última llamada es ${caduca}`];
  if (ultima.veredicto === undefined) return [`${revisor} no ha devuelto su informe: espera a que termine`];
  if (!sinHallazgos(ultima.veredicto)) {
    // Si la revisión la lanzó el orquestador (motor-agy.ts), el informe entero está en un fichero y el
    // hijo lo lee: la primera línea sola no le dice qué arreglar.
    const informe = ultima.informe === undefined ? '' : `; informe entero en ${ultima.informe}`;
    return [`${revisor} trae hallazgos («${ultima.veredicto}»${informe}): arréglalos, commitea y vuelve a llamarlo`];
  }
  return [];
}

/** La llamada más reciente a `revisor`; undefined si no lo ha llamado. */
function ultimaLlamada(revisor: Revisor, llamadas: readonly LlamadaARevisor[]): LlamadaARevisor | undefined {
  return llamadas
    .filter((llamada) => llamada.revisor === revisor)
    .reduce<LlamadaARevisor | undefined>(
      (antes, llamada) => (antes !== undefined && antes.fecha > llamada.fecha ? antes : llamada),
      undefined,
    );
}

/**
 * Por qué una llamada hecha en `fecha` ya no vale (la frase que sigue a «su última llamada es»); undefined
 * si vale. La comparten faltaDelRevisor y revisoresSinRevisar, para que el orquestador y la falta digan lo
 * mismo. revisor-codigo caduca con el último commit de sus rutas. revisor-evidencia, solo con el último
 * commit de RUTAS_DE_EVIDENCIA_TRAS_REVISAR (re-revisión acotada), y su llamada tiene que ser además
 * posterior al primer commit de sus rutas: una llamada hecha antes de que el PR las toque no revisó nada.
 */
function porQueCaduca(revisor: Revisor, fecha: Date, commits: readonly CommitDelPr[]): string | undefined {
  const rutas = RUTAS_DE_REVISOR[revisor];
  const caducan = revisor === 'revisor-evidencia' ? RUTAS_DE_EVIDENCIA_TRAS_REVISAR : rutas;
  if (!posterior(fecha, ultimoCommitEn(commits, caducan))) {
    return `anterior al último commit que toca ${caducan.join(', ')}`;
  }
  if (revisor === 'revisor-evidencia' && !posterior(fecha, primerCommitEn(commits, rutas))) {
    return `anterior al primer commit que toca ${rutas.join(', ')}`;
  }
  return undefined;
}

function faltasDeLasCapturas({ ficheros, commits }: CambiosDelPr, { capturas }: LoQueHizoLaSesion): string[] {
  const faltas: string[] = [];
  if (!ficheros.some((fichero) => fichero.endsWith('.png') && !fichero.startsWith('src/'))) {
    faltas.push('el PR toca pantallas y no lleva sus capturas (.png): commitea las de las pantallas que cambia');
  }
  const ultimo = ultimoCommitEn(commits, RUTAS_DE_PANTALLAS);
  if (!capturas.some((fecha) => posterior(fecha, ultimo))) {
    faltas.push('haz las capturas de las pantallas que cambia con agent-browser, después de su último commit');
  }
  return faltas;
}

/**
 * Los revisores que piden las rutas del PR y no tienen una llamada vigente: ninguna, o la última anterior
 * al commit que la vuelve a pedir (la misma regla que faltasDeLaRevision). Son los que el orquestador
 * lanza con agy; uno que trae hallazgos no está aquí: primero lo arregla el hijo.
 */
export function revisoresSinRevisar({ ficheros, commits }: CambiosDelPr, { llamadas }: LoQueHizoLaSesion): Revisor[] {
  return revisoresDelPr(ficheros).filter((revisor) => {
    const ultima = ultimaLlamada(revisor, llamadas);
    return ultima === undefined || porQueCaduca(revisor, ultima.fecha, commits) !== undefined;
  });
}

/** Lo que el modo en seco con --pr dice de la revisión: revisores, llamadas leídas, capturas y faltas. */
export function textoDeLaRevision(cambios: CambiosDelPr, sesion: LoQueHizoLaSesion): string[] {
  const revisores = revisoresDelPr(cambios.ficheros);
  const faltas = faltasDeLaRevision(cambios, sesion);
  const hora = (fecha: Date): string => fecha.toISOString().slice(0, 16).replace('T', ' ');
  return [
    `Revisores que piden sus rutas: ${revisores.length === 0 ? 'ninguno' : revisores.join(', ')}.`,
    ...sesion.llamadas.map(
      ({ revisor, fecha, veredicto }) => `  ${hora(fecha)} ${revisor}: ${veredicto ?? '(sin informe)'}`,
    ),
    tocaPantallas(cambios.ficheros)
      ? `Toca pantallas; capturas de agent-browser: ${sesion.capturas.length === 0 ? 'ninguna' : sesion.capturas.map(hora).join(', ')}.`
      : 'No toca pantallas.',
    faltas.length === 0 ? 'A la revisión no le falta nada.' : 'Le falta:',
    ...faltas.map((falta) => `  - ${falta}`),
  ];
}

// ---------------------------------------------------------------------------
// Los commits del PR («git log --format=%x00%cI --name-only»)
// ---------------------------------------------------------------------------

/** Los commits de la salida de «git log --format=%x00%cI --name-only». */
export function leerCommits(salida: string): CommitDelPr[] {
  return salida
    .split('\0')
    .filter((trozo) => trozo.trim() !== '')
    .map((trozo) => {
      const [fecha = '', ...ficheros] = trozo.split('\n').filter((linea) => linea.trim() !== '');
      return { fecha: new Date(fecha.trim()), ficheros };
    });
}

// ---------------------------------------------------------------------------
// Los transcripts de las sesiones (o un stream con la hora delante)
// ---------------------------------------------------------------------------

type Evento = Readonly<Record<string, unknown>>;
type Bloque = Readonly<Record<string, unknown>>;

interface Lectura {
  readonly llamadas: { revisor: Revisor; fecha: Date; veredicto: string | undefined }[];
  readonly capturas: Date[];
  /** Las llamadas por el id de su «tool_use», hasta que llega su «tool_result». */
  readonly porUso: Map<string, Lectura['llamadas'][number]>;
  /** Las llamadas en segundo plano por su agentId, hasta que llega su informe. */
  readonly porAgente: Map<string, Lectura['llamadas'][number]>;
}

/** Lo que hicieron las sesiones, leyendo sus líneas en orden: las de un transcript o las de un stream. */
export function leerLaSesion(texto: string): LoQueHizoLaSesion {
  const lectura: Lectura = { llamadas: [], capturas: [], porUso: new Map(), porAgente: new Map() };
  for (const linea of texto.split('\n')) {
    for (const evento of eventoDeLaLinea(linea)) leerEvento(lectura, evento, fechaDe(linea, evento));
  }
  return { llamadas: lectura.llamadas, capturas: lectura.capturas };
}

/** La hora del stream, delante de la línea, o la del transcript, en «timestamp». */
function fechaDe(linea: string, evento: Evento): Date {
  const delante = linea.slice(0, Math.max(0, linea.indexOf('\t')));
  const marca = delante === '' ? evento['timestamp'] : delante;
  return new Date(typeof marca === 'string' ? marca : 0);
}

/** Los «tool_use» y «tool_result» de los mensajes; los informes en segundo plano, en cualquier texto. */
function leerEvento(lectura: Lectura, evento: Evento, fecha: Date): void {
  if (evento['type'] === 'assistant' || evento['type'] === 'user') {
    for (const bloque of bloquesDe(evento)) {
      if (bloque['type'] === 'tool_use') leerUso(lectura, bloque, fecha);
      if (bloque['type'] === 'tool_result') leerResultado(lectura, bloque);
    }
  }
  for (const texto of textosDe(evento)) leerInformes(lectura, texto);
}

function bloquesDe(evento: Evento): Bloque[] {
  const contenido = (evento['message'] as Evento | undefined)?.['content'];
  return Array.isArray(contenido) ? (contenido as unknown[]).filter(esObjeto) : [];
}

function esObjeto(valor: unknown): valor is Bloque {
  return typeof valor === 'object' && valor !== null;
}

function leerUso(lectura: Lectura, bloque: Bloque, fecha: Date): void {
  const entrada = esObjeto(bloque['input']) ? bloque['input'] : {};
  const { subagent_type: tipo, command: orden } = entrada;
  if ((bloque['name'] === 'Agent' || bloque['name'] === 'Task') && esRevisor(tipo)) {
    const llamada = { revisor: tipo, fecha, veredicto: undefined };
    lectura.llamadas.push(llamada);
    lectura.porUso.set(String(bloque['id']), llamada);
  }
  if (bloque['name'] === 'Bash' && typeof orden === 'string' && /agent-browser\b[^\n;&|]*\bscreenshot\b/.test(orden)) {
    lectura.capturas.push(fecha);
  }
}

/** Si el valor es el nombre de uno de los revisores. */
export function esRevisor(valor: unknown): valor is Revisor {
  return (REVISORES as readonly unknown[]).includes(valor);
}

function leerResultado(lectura: Lectura, bloque: Bloque): void {
  const llamada = lectura.porUso.get(String(bloque['tool_use_id']));
  if (llamada === undefined) return;
  const texto = textoDelContenido(bloque['content']);
  const agente = /Async agent launched[\s\S]*?agentId: ([\w-]+)/.exec(texto)?.[1];
  if (agente === undefined) llamada.veredicto = primeraLinea(texto);
  else lectura.porAgente.set(agente, llamada);
}

/**
 * Los informes en segundo plano que trae un texto, cada uno a su llamada. Hasta noviembre de 2026
 * llegaban en «<task-notification>», dentro de «<result>»; desde diciembre, en «<agent-message>», y
 * el «<result>» de la notificación solo dice que el informe llegó aparte.
 */
function leerInformes(lectura: Lectura, texto: string): void {
  const informes = [
    ...texto.matchAll(/<agent-message from="([^"]+)">[\s\S]*?The report follows:\n([\s\S]*?)(?=<\/agent-message>|$)/g),
    ...texto.matchAll(
      /<task-id>([^<]+)<\/task-id>[\s\S]*?<result>(?!This agent's report was delivered)([\s\S]*?)<\/result>/g,
    ),
  ];
  for (const [, agente = '', informe = ''] of informes) {
    const llamada = lectura.porAgente.get(agente);
    if (llamada !== undefined) llamada.veredicto = primeraLinea(informe);
  }
}

/** Todos los textos de un evento, a cualquier profundidad: el informe llega en sitios distintos según la versión. */
function textosDe(valor: unknown): string[] {
  if (typeof valor === 'string') return valor.includes('<') ? [valor] : [];
  if (Array.isArray(valor)) return valor.flatMap(textosDe);
  return esObjeto(valor) ? Object.values(valor).flatMap(textosDe) : [];
}

function textoDelContenido(contenido: unknown): string {
  if (typeof contenido === 'string') return contenido;
  if (!Array.isArray(contenido)) return '';
  return (contenido as unknown[])
    .filter(esObjeto)
    .map((bloque) => (typeof bloque['text'] === 'string' ? bloque['text'] : ''))
    .join('\n');
}

/** La primera línea con texto, sin la sangría ni las marcas de Markdown del principio y del final. */
export function primeraLinea(texto: string): string | undefined {
  const linea = texto.split('\n').find((candidata) => candidata.trim() !== '');
  return linea?.replace(/^[\s#*_>]+/, '').replace(/[\s*_]+$/, '');
}
