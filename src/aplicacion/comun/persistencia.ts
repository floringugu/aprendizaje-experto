import { PASOS_DEL_BUCLE } from '../../dominio/bucl/pasos.ts';
import type { ClavePaso } from '../../dominio/bucl/pasos.ts';
import type { Fase } from '../../dominio/mast/fases.ts';
import type { MemoriaSm2 } from '../../dominio/plan/planificador.ts';
import type { AutoexplicacionesDelDominio } from '../ayud/estado-autoexplicaciones.ts';
import type { PasosRetirados } from '../ayud/estado-ayuda.ts';
import type { AjusteAyuda } from '../bucl/bucle.ts';
import type { BucleDelDominio, BucleGuardado } from '../bucl/estado-bucle.ts';
import type { Intento, RespuestasDelDominio } from '../diag/estado-respuestas.ts';
import type { AvanceDelDominio } from '../mast/estado-avance.ts';
import { codificarJson } from '../mate/mesa-guardada.ts';
import type { RepasoDeItem, RepasosDelDominio } from '../plan/estado-repasos.ts';
import { EstadoPersona } from './estado.ts';
import type { EstadoDominio } from './estado.ts';
import type { Ficheros } from './puertos.ts';
import { aceptar, rechazar } from './resultado.ts';
import type { Resultado } from './resultado.ts';
import { QUE_HACE_CADA_CONTEXTO } from './sesiones.ts';

// El progreso de la persona en `progreso.json`, en la carpeta de datos (PANT-2, docs/areas/PANT.md,
// «Persistencia del progreso»). Se guarda lo que no sale de otra cosa, y nada más:
//
//   { "version": 1,
//     "dominios": { "<dominio>": {
//       "intentos": [ <Intento>, … ],            respuestas.intentos, con `confianza` solo si la hay
//       "cambiosDominado": [ <CambioDominado>, … ], avance.cambiosDominado
//       "cambiosFase": [ <CambioFase>, … ],          avance.cambiosFase
//       "pasosRetirados": { "<objetivo>": <número>, … }, ayuda.todos
//       "autoexplicaciones"?: [ { "fecha", "objetivo", "texto" }, … ], autoexplicaciones.todas (AYUD)
//       "repasos": { "horizonte"?: <texto>,
//                    "items": [ { "item", "fecha", "fsrs"?, "sm2"? }, … ] },  repasos.horizonte y repasos.todos
//       "bucle"?: { "ultimo"?: { "inicio", "desde", "hasta", "paso"?: <ClavePaso>,
//                                "ajustes": [ { "objetivo", "pasosRetiradosAntes", "pasosRetiradosDespues" }, … ] },
//                   "intencion"?: <texto> } } } }  bucle.ultimo y bucle.intencion (BUCL)
//
// Las fechas van en texto ISO (`toISOString`). La fase y los dominados no se guardan: salen de los cambios.
// Tampoco las respuestas pendientes, los ítems en curso ni la sesión en curso: un reinicio los pierde, y por
// eso una respuesta sin confianza no sobrevive (@PANT-2.3). Los repasos van en una lista y no en un objeto
// por ítem para que conserven el orden en que se programaron. Un bucle vacío no se escribe. Un fichero anterior sin `autoexplicaciones` carga sin ninguna. Un `paso` ausente en el bucle es un bucle
// terminado, y un fichero anterior sin `bucle` carga con el bucle vacío. La tarjeta `fsrs` se guarda tal cual la dio el
// puerto, sin mirarla: solo el adaptador de `ts-fsrs` conoce su forma, y la valida al usarla.

const RUTA = 'progreso.json';
const VERSION = 1;

/** Las fases que puede haber en el fichero. Un `Record` para que una fase nueva no compile hasta que se añada aquí. */
const FASES: Readonly<Record<Fase, true>> = {
  diagnostico: true,
  novato: true,
  intermedio: true,
  avanzado_experto: true,
};

/** Un objeto del JSON, ya sabido que es un objeto y no una lista, un texto o `null`. */
type Registro = Readonly<Record<string, unknown>>;

/** Un registro de una lista, con el prefijo de su lugar en el fichero. */
interface Elemento {
  readonly campos: Registro;
  readonly prefijo: string;
}

/**
 * El fichero no se puede leer. Se lanza dentro de este módulo y `cargarProgreso` lo convierte en un rechazo:
 * así los lectores de abajo no pasan un `Resultado` por cada propiedad. Cualquier otro error (el del disco)
 * no es de esto y sube tal cual.
 */
class FormatoRoto extends Error {}

/** `prefijo` + `propiedad` es el lugar del fallo (`dominios.O1.intentos[0].fecha`): lo que la persona debe revisar. */
function falla(prefijo: string, propiedad: string): never {
  throw new FormatoRoto(`${RUTA} no cumple el formato: revisa ${prefijo}${propiedad}.`);
}

/** El prefijo de lo que hay dentro de `propiedad`: el lugar de sus propiedades empieza por él. */
const dentroDe = (prefijo: string, propiedad: string): string => `${prefijo}${propiedad}.`;

const esRegistro = (valor: unknown): valor is Registro =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

// Los lectores de una propiedad: `registro[propiedad]`, que `prefijo` sitúa en el fichero. Si falta o es de
// otro tipo, el fichero está mal.

function texto(registro: Registro, propiedad: string, prefijo: string): string {
  const valor = registro[propiedad];
  return typeof valor === 'string' ? valor : falla(prefijo, propiedad);
}

/** Un número finito: ni `NaN` ni infinito, que `JSON.stringify` escribe como `null`. */
function cifra(registro: Registro, propiedad: string, prefijo: string): number {
  const valor = registro[propiedad];
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : falla(prefijo, propiedad);
}

function booleano(registro: Registro, propiedad: string, prefijo: string): boolean {
  const valor = registro[propiedad];
  return typeof valor === 'boolean' ? valor : falla(prefijo, propiedad);
}

/** Un texto que `Date` lee: el ISO que escribe `toISOString`. */
function fecha(registro: Registro, propiedad: string, prefijo: string): Date {
  const instante = new Date(texto(registro, propiedad, prefijo));
  return Number.isNaN(instante.getTime()) ? falla(prefijo, propiedad) : instante;
}

function subregistro(registro: Registro, propiedad: string, prefijo: string): Registro {
  const valor = registro[propiedad];
  return esRegistro(valor) ? valor : falla(prefijo, propiedad);
}

/** Un texto que es una de las claves de `opciones`: un contexto o una fase que existe. */
function unoDe<Opcion extends string>(opciones: Readonly<Record<Opcion, unknown>>) {
  return (registro: Registro, propiedad: string, prefijo: string): Opcion => {
    const valor = texto(registro, propiedad, prefijo);
    return Object.hasOwn(opciones, valor) ? (valor as Opcion) : falla(prefijo, propiedad);
  };
}

const contexto = unoDe(QUE_HACE_CADA_CONTEXTO);
const fase = unoDe(FASES);
const clavePaso = unoDe<ClavePaso>(
  Object.fromEntries(PASOS_DEL_BUCLE.map((paso) => [paso, true])) as Record<ClavePaso, true>,
);

/** Los registros de la lista `registro[propiedad]`, en su orden, cada uno con el lugar que ocupa. */
function elementos(registro: Registro, propiedad: string, prefijo: string): Elemento[] {
  const lista = registro[propiedad];
  if (!Array.isArray(lista)) {
    return falla(prefijo, propiedad);
  }
  return lista.map((campos: unknown, posicion) => {
    const lugar = `${propiedad}[${String(posicion)}]`;
    return esRegistro(campos) ? { campos, prefijo: dentroDe(prefijo, lugar) } : falla(prefijo, lugar);
  });
}

const ausente = (registro: Registro, propiedad: string): boolean => registro[propiedad] === undefined;

/**
 * La persona guardada en `progreso.json`, o una persona nueva si el fichero no existe. Recarga cada dominio
 * con los métodos de sus partes (`registrarIntento`, `cambiarDominado`, `cambiarFase`, `fijar`,
 * `elegirHorizonte` y `programar`), en el orden del fichero, así que la forma en que cada parte guarda lo
 * suyo no sale de su módulo. `anterior` de cada cambio de fase se comprueba que sea una fase, pero lo
 * vuelve a poner `cambiarFase`.
 *
 * Rechaza, sin escribir nada, si el fichero no es JSON en UTF-8 o no cumple el formato de arriba: falta una
 * propiedad o es de otro tipo, `version` no es 1, una fecha no se lee, `contexto`, `anterior` o `nueva` no
 * son de los que hay, o una cifra no es un número finito. El motivo nombra `progreso.json` y, si el fallo
 * está dentro de un dominio, el dominio y la propiedad, para que se sepa qué revisar; quien arranca la
 * aplicación no arranca, y así nunca pisa el fichero con un progreso vacío (PANT-2).
 */
export function cargarProgreso(ficheros: Ficheros): Resultado<EstadoPersona> {
  try {
    const bytes = ficheros.leer(RUTA);
    return aceptar(bytes === undefined ? new EstadoPersona() : personaDe(analizar(bytes)));
  } catch (error) {
    if (error instanceof FormatoRoto) {
      return rechazar(error.message);
    }
    throw error;
  }
}

/** El JSON del fichero, sin mirar su forma. Un texto que no es UTF-8 o no es JSON es un fichero mal hecho. */
function analizar(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown;
  } catch {
    // `decode` lanza `TypeError` si los bytes no son UTF-8 y `JSON.parse`, `SyntaxError`: no hay otro error posible.
    throw new FormatoRoto(`${RUTA} no es un JSON en UTF-8: revisa el fichero.`);
  }
}

function personaDe(json: unknown): EstadoPersona {
  if (!esRegistro(json)) {
    return falla('', 'la raíz');
  }
  if (json['version'] !== VERSION) {
    return falla('', 'version');
  }
  const dominios = subregistro(json, 'dominios', '');
  const lugarDeLosDominios = dentroDe('', 'dominios');
  const persona = new EstadoPersona();
  for (const nombre of Object.keys(dominios)) {
    const dominio = subregistro(dominios, nombre, lugarDeLosDominios);
    cargarDominio(persona.estadoDe(nombre), dominio, dentroDe(lugarDeLosDominios, nombre));
  }
  return persona;
}

/** Recarga cada parte del dominio con sus métodos, que son los que saben cómo guardan lo suyo. */
function cargarDominio(estado: EstadoDominio, dominio: Registro, prefijo: string): void {
  cargarRespuestas(estado.respuestas, dominio, prefijo);
  cargarAvance(estado.avance, dominio, prefijo);
  cargarAyuda(estado.ayuda, dominio, prefijo);
  cargarAutoexplicaciones(estado.autoexplicaciones, dominio, prefijo);
  cargarRepasos(estado.repasos, dominio, prefijo);
  cargarBucle(estado.bucle, dominio, prefijo);
}

function cargarRespuestas(respuestas: RespuestasDelDominio, dominio: Registro, prefijo: string): void {
  for (const { campos, prefijo: lugar } of elementos(dominio, 'intentos', prefijo)) {
    respuestas.registrarIntento(intentoDe(campos, lugar));
  }
}

function intentoDe(campos: Registro, prefijo: string): Intento {
  return {
    fecha: fecha(campos, 'fecha', prefijo),
    contexto: contexto(campos, 'contexto', prefijo),
    item: texto(campos, 'item', prefijo),
    objetivo: texto(campos, 'objetivo', prefijo),
    correcta: booleano(campos, 'correcta', prefijo),
    pasosRetirados: cifra(campos, 'pasosRetirados', prefijo),
    // `confianza` falta en el intento de un reintento: no se inventa una.
    ...(ausente(campos, 'confianza') ? {} : { confianza: cifra(campos, 'confianza', prefijo) }),
  };
}

function cargarAvance(avance: AvanceDelDominio, dominio: Registro, prefijo: string): void {
  for (const { campos, prefijo: lugar } of elementos(dominio, 'cambiosDominado', prefijo)) {
    avance.cambiarDominado({
      fecha: fecha(campos, 'fecha', lugar),
      objetivo: texto(campos, 'objetivo', lugar),
      dominado: booleano(campos, 'dominado', lugar),
      acierto: cifra(campos, 'acierto', lugar),
    });
  }
  for (const { campos, prefijo: lugar } of elementos(dominio, 'cambiosFase', prefijo)) {
    // `anterior` se lee para comprobar el fichero; `cambiarFase` la vuelve a sacar de la fase en que está.
    fase(campos, 'anterior', lugar);
    avance.cambiarFase(fecha(campos, 'fecha', lugar), fase(campos, 'nueva', lugar));
  }
}

function cargarAyuda(ayuda: PasosRetirados, dominio: Registro, prefijo: string): void {
  const pasos = subregistro(dominio, 'pasosRetirados', prefijo);
  const lugar = dentroDe(prefijo, 'pasosRetirados');
  ayuda.fijar(
    new Map(Object.keys(pasos).map((objetivo): [string, number] => [objetivo, cifra(pasos, objetivo, lugar)])),
  );
}

function cargarAutoexplicaciones(
  autoexplicaciones: AutoexplicacionesDelDominio,
  dominio: Registro,
  prefijo: string,
): void {
  // Un fichero guardado antes de las autoexplicaciones no las tiene: carga sin ninguna.
  if (ausente(dominio, 'autoexplicaciones')) {
    return;
  }
  for (const { campos, prefijo: lugar } of elementos(dominio, 'autoexplicaciones', prefijo)) {
    autoexplicaciones.registrar({
      fecha: fecha(campos, 'fecha', lugar),
      objetivo: texto(campos, 'objetivo', lugar),
      texto: texto(campos, 'texto', lugar),
    });
  }
}

function cargarRepasos(repasos: RepasosDelDominio, dominio: Registro, prefijo: string): void {
  const campos = subregistro(dominio, 'repasos', prefijo);
  const lugar = dentroDe(prefijo, 'repasos');
  if (!ausente(campos, 'horizonte')) {
    repasos.elegirHorizonte(texto(campos, 'horizonte', lugar));
  }
  for (const repaso of elementos(campos, 'items', lugar)) {
    repasos.programar(texto(repaso.campos, 'item', repaso.prefijo), repasoDe(repaso.campos, repaso.prefijo));
  }
}

function repasoDe(campos: Registro, prefijo: string): RepasoDeItem {
  return {
    fecha: fecha(campos, 'fecha', prefijo),
    // La tarjeta de FSRS se queda como está: solo el adaptador de `ts-fsrs` la entiende.
    ...(ausente(campos, 'fsrs') ? {} : { fsrs: campos['fsrs'] }),
    ...(ausente(campos, 'sm2')
      ? {}
      : { sm2: memoriaSm2De(subregistro(campos, 'sm2', prefijo), dentroDe(prefijo, 'sm2')) }),
  };
}

function memoriaSm2De(campos: Registro, prefijo: string): MemoriaSm2 {
  return {
    repeticiones: cifra(campos, 'repeticiones', prefijo),
    intervaloDias: cifra(campos, 'intervaloDias', prefijo),
    factor: cifra(campos, 'factor', prefijo),
  };
}

/**
 * Recarga el bucle semanal. `bucle` puede faltar (un fichero anterior al bucle): entonces queda vacío. Si está,
 * `ultimo` y `intencion` pueden faltar cada uno por su lado.
 */
function cargarBucle(bucle: BucleDelDominio, dominio: Registro, prefijo: string): void {
  if (ausente(dominio, 'bucle')) {
    return;
  }
  const campos = subregistro(dominio, 'bucle', prefijo);
  const lugar = dentroDe(prefijo, 'bucle');
  bucle.restaurar(
    ausente(campos, 'ultimo')
      ? undefined
      : bucleGuardadoDe(subregistro(campos, 'ultimo', lugar), dentroDe(lugar, 'ultimo')),
    ausente(campos, 'intencion') ? undefined : texto(campos, 'intencion', lugar),
  );
}

function bucleGuardadoDe(campos: Registro, prefijo: string): BucleGuardado {
  return {
    inicio: fecha(campos, 'inicio', prefijo),
    desde: cifra(campos, 'desde', prefijo),
    hasta: cifra(campos, 'hasta', prefijo),
    // Sin `paso` el bucle está terminado: no se inventa uno.
    paso: ausente(campos, 'paso') ? undefined : clavePaso(campos, 'paso', prefijo),
    ajustes: elementos(campos, 'ajustes', prefijo).map(({ campos: ajuste, prefijo: lugar }) => ajusteDe(ajuste, lugar)),
  };
}

function ajusteDe(campos: Registro, prefijo: string): AjusteAyuda {
  return {
    objetivo: texto(campos, 'objetivo', prefijo),
    pasosRetiradosAntes: cifra(campos, 'pasosRetiradosAntes', prefijo),
    pasosRetiradosDespues: cifra(campos, 'pasosRetiradosDespues', prefijo),
  };
}

/**
 * Escribe `progreso.json` entero con el progreso de la persona, en el formato de arriba, que `cargarProgreso`
 * vuelve a leer igual: cargar lo guardado da los mismos intentos, cambios, pasos y repasos, en el mismo
 * orden. Reescribirlo todo cuesta unos cientos de bytes por intento; que un corte a mitad no deje medio
 * fichero es cosa del adaptador de `Ficheros`, que escribe a un temporal y lo renombra.
 */
export function guardarProgreso(ficheros: Ficheros, persona: EstadoPersona): void {
  const dominios = [...persona.todosLosDominios].map(([nombre, estado]): [string, unknown] => [
    nombre,
    dominioAJson(estado),
  ]);
  ficheros.escribir(RUTA, codificarJson({ version: VERSION, dominios: Object.fromEntries(dominios) }));
}

/**
 * Lo que se guarda de un dominio. Las propiedades que valen `undefined` (`confianza`, `horizonte`, `fsrs`,
 * `sm2`) no las escribe `JSON.stringify`, y eso es lo que las deja ausentes.
 */
function dominioAJson(estado: EstadoDominio): unknown {
  return {
    intentos: estado.respuestas.intentos.map(conFechaEnTexto),
    cambiosDominado: estado.avance.cambiosDominado.map(conFechaEnTexto),
    cambiosFase: estado.avance.cambiosFase.map(conFechaEnTexto),
    pasosRetirados: Object.fromEntries(estado.ayuda.todos),
    ...autoexplicacionesAJson(estado.autoexplicaciones),
    repasos: {
      horizonte: estado.repasos.horizonte,
      items: [...estado.repasos.todos].map(([item, repaso]) => ({ item, ...conFechaEnTexto(repaso) })),
    },
    ...bucleAJson(estado.bucle),
  };
}

/**
 * Las autoexplicaciones como van en el fichero, con la fecha en texto. Sin ninguna no se escribe `autoexplicaciones`: el
 * fichero de quien nunca ha escrito una es el mismo que antes de ellas.
 */
function autoexplicacionesAJson(autoexplicaciones: AutoexplicacionesDelDominio): {
  readonly autoexplicaciones?: unknown;
} {
  return autoexplicaciones.todas.length === 0
    ? {}
    : { autoexplicaciones: autoexplicaciones.todas.map(conFechaEnTexto) };
}

/**
 * El bucle como va en el fichero: `ultimo` con `inicio` en texto, y sin `paso` si ya se terminó. Un bucle vacío
 * no escribe `bucle`: así el fichero de quien nunca ha hecho un bucle es el mismo que antes del bucle.
 */
function bucleAJson(bucle: BucleDelDominio): { readonly bucle?: unknown } {
  const { ultimo, intencion } = bucle;
  if (ultimo === undefined && intencion === undefined) {
    return {};
  }
  return { bucle: { ultimo: ultimo && { ...ultimo, inicio: ultimo.inicio.toISOString() }, intencion } };
}

/** La misma entrada con su `fecha` en texto ISO, que es como va en el fichero. */
const conFechaEnTexto = <Entrada extends { readonly fecha: Date }>(entrada: Entrada) => ({
  ...entrada,
  fecha: entrada.fecha.toISOString(),
});

/**
 * Los mismos casos de uso, cada uno envuelto para guardar el progreso cuando termina: si `persona.cambios` es
 * otro que en el último guardado (o que al envolverlos), llama a `guardarProgreso` antes de devolver el
 * resultado. Un caso que devuelve una promesa guarda al resolverse o rechazarse, antes de que la vea quien
 * espera. Así se guarda una vez por caso de uso, sea cual sea, y el intento queda escrito antes de que la
 * persona vea el feedback (@PANT-2.2, también el de un reintento, que se registra al responderlo). Un caso
 * que solo lee no escribe nada. Las propiedades que no son funciones se copian tal cual.
 */
export function guardandoProgreso<Casos extends object>(
  casos: Casos,
  persona: EstadoPersona,
  ficheros: Ficheros,
): Casos {
  let guardados = persona.cambios;
  const guardarSiHayCambios = (): void => {
    const actuales = persona.cambios;
    if (actuales !== guardados) {
      guardarProgreso(ficheros, persona);
      // Después de escribir: si el disco falla, el caso de uso siguiente lo vuelve a intentar.
      guardados = actuales;
    }
  };
  const propiedades: [string, unknown][] = Object.entries(casos);
  const envueltas = propiedades.map(([nombre, valor]) => [
    nombre,
    esCaso(valor) ? guardandoAlTerminar(valor, guardarSiHayCambios) : valor,
  ]);
  return Object.fromEntries(envueltas) as Casos;
}

type CasoDeUso = (...argumentos: readonly unknown[]) => unknown;

const esCaso = (valor: unknown): valor is CasoDeUso => typeof valor === 'function';

/**
 * El caso de uso, con `guardar` al terminar y antes de devolver. Si lanza, guarda lo que alcanzó a cambiar y
 * deja que el error siga. Si devuelve una promesa, guarda cuando se resuelve o se rechaza, y quien espera
 * recibe la promesa de después de guardar.
 */
function guardandoAlTerminar(caso: CasoDeUso, guardar: () => void): CasoDeUso {
  return (...argumentos) => {
    let resultado: unknown;
    try {
      resultado = caso(...argumentos);
    } catch (error) {
      guardar();
      throw error;
    }
    if (resultado instanceof Promise) {
      return resultado.finally(guardar);
    }
    guardar();
    return resultado;
  };
}
