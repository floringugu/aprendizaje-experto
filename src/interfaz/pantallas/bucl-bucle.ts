import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import { modeloDelBucle, numeroDePaso } from '../../aplicacion/pant/pantalla-bucle.ts';
import type { ModeloDeBucle } from '../../aplicacion/pant/pantalla-bucle.ts';
import type { ModeloDeProgreso } from '../../aplicacion/pant/pantallas.ts';
import type { IntencionDelPlan } from '../../aplicacion/bucl/bucle.ts';
import { PASOS_DEL_BUCLE } from '../../dominio/bucl/pasos.ts';
import type { ClavePaso } from '../../dominio/bucl/pasos.ts';
import { escapar } from '../render/documento.ts';
import type { AccionDePantalla, Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDeAjuste } from './bucl/ajuste.ts';
import { cuerpoDeCalibracion } from './bucl/calibracion.ts';
import { cuerpoDeEntrada, pieDeEntrada } from './bucl/entrada.ts';
import { cuerpoDeHecha, pieDeHecha } from './bucl/hecha.ts';
import { marcoDelBucle, pieDeLosPasos } from './bucl/marco.ts';
import { cuerpoDePlan } from './bucl/plan.ts';
import { cuerpoDeRepasos } from './bucl/repasos.ts';
import { cuerpoDeResultados } from './bucl/resultados.ts';

// El bucle semanal, un paso por ficha (BUCL, ticket `bucl-pantallas`; decisiones en su «## Diseño»). Una sola ruta,
// `/bucle?dominio=<d>`, que enseña siempre el paso que guarda el servidor, y un `POST` por cada cosa que cambia el estado:
//
//   GET  /bucle?dominio=<d>[&entrada=1][&ver=<paso>][&aviso=intencion|hecha]   la ficha
//   POST /bucle/avanzar    { dominio }                                           avanzarPaso; 303 a /bucle?dominio=<d>
//   POST /bucle/terminar   { dominio, intencion, si, entonces }                  terminarBucle
//
// Cada ficha es una función de `src/interfaz/pantallas/bucl/`; este fichero solo elige la ficha y pone el marco.

/** Lo que decide qué ficha sale. */
export interface VistaDelBucle {
  readonly dominio: string;
  readonly modelo: ModeloDeBucle;
  /** La ficha que se ve: la de un paso, o `entrada` (el paso 0 de la maqueta). */
  readonly ficha: ClavePaso | 'entrada';
  /** El `aviso` ya redactado (sin escapar), si lo hay. */
  readonly aviso?: string;
}

/**
 * El paso que se ve: `ver` si es uno de `pasos` que no pasa de `guardado` (mirar un paso anterior es solo mirar); si no
 * (sin `ver`, `ver` desconocido o posterior al guardado), el guardado.
 */
export function pasoQueSeVe(pasos: readonly ClavePaso[], guardado: ClavePaso, ver: string | null): ClavePaso {
  // Solo valen los pasos hasta el guardado, incluido: `slice` cubre desde el primero hasta ahí. Con un `guardado` que no
  // está en `pasos`, `indexOf` da -1 y la lista queda vacía, así que sale el guardado.
  const hastaElGuardado = pasos.slice(0, pasos.indexOf(guardado) + 1);
  return hastaElGuardado.find((paso) => paso === ver) ?? guardado;
}

/** La ficha de cada paso. Solo la del plan usa el dominio (para el `form` que termina el bucle). */
const FICHAS: Readonly<Record<ClavePaso, (modelo: ModeloDeBucle, dominio: string) => string>> = {
  resultados: cuerpoDeResultados,
  calibracion: cuerpoDeCalibracion,
  ajuste_ayuda: cuerpoDeAjuste,
  repasos: cuerpoDeRepasos,
  revision_plan: cuerpoDePlan,
};

/**
 * El `<body>` de la vista: `marcoDelBucle` (`bucl/marco.ts`) con la ficha elegida y su pie:
 * - `entrada`: `cuerpoDeEntrada(modelo.pasos)` y `pieDeEntrada(dominio)`, con `numero` 0;
 * - un paso: su `cuerpoDe…` (`cuerpoDePlan` lleva también el dominio) y `pieDeLosPasos` con `vista` el paso y `guardado`
 *   `modelo.paso`, con `numero` el de `numeroDePaso`;
 * - `aviso` va escapado con `escapar` antes de pasárselo al marco.
 * `total` es `modelo.pasos.length`.
 */
export function cuerpoDelBucle(vista: VistaDelBucle): string {
  const { dominio, modelo, ficha, aviso } = vista;
  const total = modelo.pasos.length;
  // El aviso llega sin escapar; el marco espera el HTML ya escapado.
  const delAviso = aviso === undefined ? {} : { aviso: escapar(aviso) };
  if (ficha === 'entrada') {
    return marcoDelBucle({
      dominio,
      total,
      numero: 0,
      ficha: cuerpoDeEntrada(modelo.pasos),
      pie: pieDeEntrada(dominio),
      ...delAviso,
    });
  }
  return marcoDelBucle({
    dominio,
    total,
    numero: numeroDePaso(modelo.pasos, ficha),
    ficha: FICHAS[ficha](modelo, dominio),
    pie: pieDeLosPasos({ dominio, pasos: modelo.pasos, vista: ficha, guardado: modelo.paso }),
    ...delAviso,
  });
}

/**
 * La intención que manda el formulario del paso 5, o `undefined` si no vale: `intencion=mantener` es
 * `{ accion: 'confirmar_anterior' }`; `intencion=otra` con `si` y `entonces` no vacíos (recortados) es
 * `{ accion: 'nueva', texto: 'Si <si>, entonces <entonces>.' }`; cualquier otra cosa (sin elegir, un campo en blanco),
 * `undefined`, y el servidor deja que `terminarBucle` la rechace (BUCL-3.1).
 */
export function intencionDelFormulario(parametros: URLSearchParams): IntencionDelPlan | undefined {
  const eleccion = parametros.get('intencion');
  if (eleccion === 'mantener') {
    return { accion: 'confirmar_anterior' };
  }
  if (eleccion !== 'otra') {
    return undefined;
  }
  const si = (parametros.get('si') ?? '').trim();
  const entonces = (parametros.get('entonces') ?? '').trim();
  return si === '' || entonces === '' ? undefined : { accion: 'nueva', texto: `Si ${si}, entonces ${entonces}.` };
}

const RUTA_DE_HOY = '/';
const TITULO = 'Revisión semanal';

/**
 * La intención que dejó cada dispositivo al terminar su último bucle, por dominio, para la ficha «Revisión hecha». Se pierde
 * con un reinicio. La clave es una lista en JSON: con un separador suelto, dos pares distintos podrían chocar.
 */
const INTENCIONES = new Map<string, string>();

function claveDeLaIntencion(dispositivo: string, dominio: string): string {
  return JSON.stringify([dispositivo, dominio]);
}

function rutaDelBucle(dominio: string): string {
  return `/bucle?dominio=${encodeURIComponent(dominio)}`;
}

/** El aviso del paso del plan cuando se intentó terminar sin intención; cambia si hay una anterior que confirmar. */
function avisoDeLaIntencion(modelo: ModeloDeBucle): string {
  const hayAnterior = modelo.plan.puedeConfirmarAnterior && modelo.plan.intencionAnterior !== undefined;
  return hayAnterior
    ? 'Para terminar, mantén tu intención o escribe otra con su «si» y su «entonces».'
    : 'Para terminar, escribe tu intención con su «si» y su «entonces».';
}

/**
 * La ficha que sale y su aviso. Con `entrada=1` y sin `ver` (la persona llega de Hoy): la entrada si el bucle empieza, o
 * el paso guardado con el aviso de que sigue donde lo dejó. Si no, `pasoQueSeVe`, con el aviso de la intención solo en el
 * paso del plan.
 */
function elegirLaFicha(parametros: URLSearchParams, modelo: ModeloDeBucle): Pick<VistaDelBucle, 'ficha' | 'aviso'> {
  const guardado = modelo.paso;
  if (parametros.get('entrada') === '1' && parametros.get('ver') === null) {
    if (guardado === 'resultados') {
      return { ficha: 'entrada' };
    }
    const numero = String(numeroDePaso(modelo.pasos, guardado));
    return { ficha: guardado, aviso: `Sigues donde lo dejaste: paso ${numero} de ${String(modelo.pasos.length)}` };
  }
  const ficha = pasoQueSeVe(modelo.pasos, guardado, parametros.get('ver'));
  if (parametros.get('aviso') === 'intencion' && ficha === 'revision_plan') {
    return { ficha, aviso: avisoDeLaIntencion(modelo) };
  }
  return { ficha };
}

/** La ficha «Revisión hecha»: sin ficha de pasos, con el progreso lleno y la intención que recuerda este dispositivo. */
function paginaDeHecha({ dispositivo }: PeticionDePantalla, dominio: string, proximoBucle: Date): Pagina {
  const intencion = INTENCIONES.get(claveDeLaIntencion(dispositivo, dominio));
  const delCierre = intencion === undefined ? { proximoBucle } : { proximoBucle, intencion };
  const cuerpo = marcoDelBucle({
    dominio,
    total: PASOS_DEL_BUCLE.length,
    numero: PASOS_DEL_BUCLE.length,
    ficha: cuerpoDeHecha(delCierre),
    pie: pieDeHecha(dominio),
  });
  return { titulo: TITULO, cuerpo };
}

/**
 * El «Progreso» del dominio, que da a cada objetivo del paso 1 su parada (PANT-11.9). Si `abrirPantalla` rechaza o devuelve el
 * modelo de otra pantalla, la ficha sigue sin él: enseña el id como nombre y no pinta parada, que es lo que se ve sin «Progreso».
 */
function progresoDelDominio(
  { aplicacion, dispositivo }: PeticionDePantalla,
  dominio: string,
): ModeloDeProgreso | undefined {
  const progreso = aplicacion.abrirPantalla({ dispositivo, pantalla: 'progreso', dominio });
  // `abrirPantalla` devuelve el modelo de cualquier pantalla: para `progreso` siempre es el de Progreso, pero el tipo no lo sabe.
  return progreso.ok && progreso.valor.pantalla === 'progreso' ? progreso.valor : undefined;
}

function paginaDelBucle(peticion: PeticionDePantalla): Resultado<Pagina> {
  const { aplicacion, parametros } = peticion;
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return rechazar('Falta el dominio de la revisión.');
  }
  const apertura = aplicacion.abrirSesion({ dominio });
  if (!apertura.ok) {
    return apertura;
  }
  if (parametros.get('aviso') === 'hecha') {
    return aceptar(paginaDeHecha(peticion, dominio, apertura.valor.proximoBucle));
  }
  // `ejecutarBucle` empezaría un bucle si no hubiera ninguno en curso: sin esta comprobación, abrir `/bucle` a mano
  // arrancaría una revisión que no toca.
  if (!apertura.valor.bucleEnCurso) {
    return rechazar('No hay una revisión en curso.');
  }
  const bucle = aplicacion.ejecutarBucle({ dominio });
  if (!bucle.ok) {
    return bucle;
  }
  const modelo = modeloDelBucle(bucle.valor, progresoDelDominio(peticion, dominio));
  return aceptar({ titulo: TITULO, cuerpo: cuerpoDelBucle({ dominio, modelo, ...elegirLaFicha(parametros, modelo) }) });
}

/** Una acción que lee el `dominio` del formulario; sin él, redirige a Hoy. */
function accionDelDominio(hacer: (peticion: PeticionDePantalla, dominio: string) => string): AccionDePantalla {
  return (peticion) => {
    const dominio = peticion.parametros.get('dominio');
    if (dominio === null) {
      return RUTA_DE_HOY;
    }
    return hacer(peticion, dominio);
  };
}

/** `/bucle/avanzar`: pasa al paso siguiente. Si `avanzarPaso` rechaza no hay nada que cambiar: la ficha enseña el paso guardado. */
function avanzarElBucle({ aplicacion }: PeticionDePantalla, dominio: string): string {
  aplicacion.avanzarPaso({ dominio });
  return rutaDelBucle(dominio);
}

/** La intención anterior que guarda el servidor, o `undefined` si no hay (o el bucle no se puede leer). */
function intencionAnteriorDelBucle(aplicacion: Aplicacion, dominio: string): string | undefined {
  const bucle = aplicacion.ejecutarBucle({ dominio });
  return bucle.ok ? bucle.valor.revisionPlan.intencionAnterior : undefined;
}

/** Guarda lo que verá la ficha «Revisión hecha»; sin texto, borra lo que hubiera de un bucle anterior. */
function recordarLaIntencion(clave: string, texto: string | undefined): void {
  if (texto === undefined) {
    INTENCIONES.delete(clave);
  } else {
    INTENCIONES.set(clave, texto);
  }
}

/** `/bucle/terminar`: termina con la intención del formulario; si `terminarBucle` la rechaza, vuelve al paso con el aviso. */
function terminarElBucle({ aplicacion, dispositivo, parametros }: PeticionDePantalla, dominio: string): string {
  const intencion = intencionDelFormulario(parametros);
  // Hay que leer la anterior antes de terminar: después, `ejecutarBucle` empezaría otro bucle.
  const mantenida =
    intencion?.accion === 'confirmar_anterior' ? intencionAnteriorDelBucle(aplicacion, dominio) : undefined;
  const terminado = aplicacion.terminarBucle(intencion === undefined ? { dominio } : { dominio, intencion });
  if (!terminado.ok) {
    return `${rutaDelBucle(dominio)}&aviso=intencion`;
  }
  const texto = intencion?.accion === 'nueva' ? intencion.texto : mantenida;
  recordarLaIntencion(claveDeLaIntencion(dispositivo, dominio), texto);
  return `${rutaDelBucle(dominio)}&aviso=hecha`;
}

/**
 * La pantalla del bucle, `ruta` `/bucle`:
 * - `pagina`: sin `dominio`, rechaza. Llama a `aplicacion.abrirSesion({ dominio })` (que empieza el bucle solo si toca).
 *   Con `aviso=hecha`, enseña «Revisión hecha» (`cuerpoDeHecha` y `pieDeHecha`, dentro del marco con `numero` igual al total y
 *   sin ficha de pasos) con `proximoBucle` de esa apertura y la intención que guarda la memoria del módulo para el
 *   dispositivo y el dominio (un `Map` como `FEEDBACKS` de `pant-practica.ts`; se pierde con un reinicio). Sin `aviso=hecha`,
 *   rechaza si la apertura rechaza o no hay `bucleEnCurso` (el servidor contesta 404: `ejecutarBucle` empezaría un bucle que
 *   no toca); si no, llama a `ejecutarBucle`, pide `aplicacion.abrirPantalla({ dispositivo, pantalla: 'progreso', dominio })` (si rechaza, o devuelve el modelo de otra pantalla, sigue sin él), arma `modeloDelBucle(bucle, progreso)` y elige la ficha: con `entrada=1`, sin `ver` y el
 *   paso guardado `resultados`, la de entrada; con `entrada=1`, sin `ver` y otro paso guardado, la de ese paso con el
 *   aviso «Sigues donde lo dejaste: paso N de 5»; si no, `pasoQueSeVe`. Con `aviso=intencion` (solo en el paso del plan),
 *   el aviso es «Para terminar, mantén tu intención o escribe otra con su «si» y su «entonces».» si hay intención anterior
 *   que confirmar, y «Para terminar, escribe tu intención con su «si» y su «entonces».» si no. El `titulo` es «Revisión
 *   semanal»; sin pestaña.
 * - `acciones['/bucle/avanzar']`: sin `dominio`, redirige a `/`. Llama a `avanzarPaso` (si rechaza no hace nada más) y
 *   redirige a `/bucle?dominio=<d>` (con `encodeURIComponent`).
 * - `acciones['/bucle/terminar']`: sin `dominio`, redirige a `/`. Si `intencion=mantener`, antes de terminar lee con
 *   `ejecutarBucle` la `intencionAnterior` (después de terminar, `ejecutarBucle` empezaría otro bucle). Llama a
 *   `terminarBucle` con `intencionDelFormulario`; si rechaza, redirige a `/bucle?dominio=<d>&aviso=intencion`; si acepta,
 *   guarda en la memoria la intención (el texto de la nueva o la anterior mantenida) y redirige a
 *   `/bucle?dominio=<d>&aviso=hecha`.
 */
export const pantalla: PantallaWeb = {
  ruta: '/bucle',
  pagina: paginaDelBucle,
  acciones: {
    '/bucle/avanzar': accionDelDominio(avanzarElBucle),
    '/bucle/terminar': accionDelDominio(terminarElBucle),
  },
};
