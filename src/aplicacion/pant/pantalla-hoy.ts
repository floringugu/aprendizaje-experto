import type { Fase } from '../mast/dominio.ts';
import { esFaseAvanzada } from '../../dominio/mast/fases.ts';
import { CAUSA_SIN_NADA_APROBADO, type Entorno } from '../comun/estado.ts';
import { abrirDominio } from '../diag/diagnostico.ts';
import { leerDominios } from '../mate/indice-de-dominios.ts';
import { consultarProgreso } from '../mast/progreso.ts';
import { consultarRangoDeDominio } from '../mast/rangos.ts';
import { consultarRepasos } from '../plan/repasos.ts';
import { consultarTareas } from '../tare/practica.ts';
import { crearCasosDeExamenFinal } from '../tare/examen-final.ts';
import { tomarElAviso } from './aviso.ts';
import type { DominioDeHoy, ModeloDeHoy } from './pantallas.ts';
import { rangoVisibleDeUnDominio } from './rangos-visibles.ts';
import { leerTemaElegido } from './selector-de-tema.ts';
import { tomarLaTarjeta } from './tarjeta-de-rangos.ts';

/**
 * El modelo de Hoy: cada dominio de `leerDominios`, en su orden. Para cada uno, con los casos de uso que ya
 * existen y sin cambiar nada del estado:
 * - `abrirDominio` dice si el diagnóstico está pendiente (la regla del diagnóstico, D9); si lo está, el
 *   dominio sale como `diagnostico_pendiente` y no se consulta nada más;
 * - si no, `consultarProgreso` da la fase y cada objetivo con su estado, en el orden del contenido, y
 *   `consultarRepasos` dice si hay algún repaso con fecha de ahora (`reloj.ahora()`) o anterior;
 * - en un dominio `en_curso`, `examenFinal` es `ofrecido` si `consultarOfertaExamenFinal` (de `crearCasosDeExamenFinal`,
 *   `src/aplicacion/tare/examen-final.ts`) dice que se ofrece, y `al_dominar_todos` si no, o si rechaza;
 * - en un dominio `en_curso` y en la fase `avanzado_experto`, `tareas` lleva cuántas tareas de práctica tiene practicadas y cuántas
 *   hay (`consultarTareas`); en otra fase, o si `consultarTareas` rechaza, sin la clave;
 * - un dominio del índice cuyo aprobado no tiene objetivos (`CAUSA_SIN_NADA_APROBADO`) no sale: se le deshizo su primera aprobación;
 * - si alguno de ellos rechaza (el contenido no cumple el formato), sale como `no_se_puede_abrir` con
 *   su motivo.
 * - cada dominio lleva su fase con `rango` (PANT-10): `rangoVisibleDeUnDominio` con el nombre de `consultarRangoDeDominio` (sin nombre y
 *   en gris mientras esté en el diagnóstico, también el `diagnostico_pendiente` y el `no_se_puede_abrir`: ahí, gris y sin nombre). Un
 *   dominio `en_curso` lleva además `alTocar: { pantalla: 'progreso', dominio }` (PANT-10.3);
 * Los dominios no cambian el estado, pero la primera vez en una instalación nueva el modelo lleva `aviso` y se da por
 * visto (`tomarElAviso`, PANT-9.1): ahí Hoy escribe `avisoVisto` en `preferencias.json`. Después no lleva la clave. La tarjeta de los
 * rangos (`tomarLaTarjeta`, PANT-12.1) va aparte, con su clave `tarjetaVista`: sale en Hoy mientras no esté vista, y en la primera
 * apertura justo tras el aviso (el modelo lleva `aviso` y `tarjetaDeRangos` a la vez). Después no lleva la clave.
 */
export function modeloDeHoy(entorno: Entorno): ModeloDeHoy {
  const { ficheros } = entorno.dependencias;
  const dominios = leerDominios(ficheros);
  // Primero el aviso y justo detrás la tarjeta de los rangos (PANT-12.1): cada una se da por vista al devolverse.
  const aviso = tomarElAviso(ficheros);
  const tarjeta = tomarLaTarjeta(entorno, ficheros);
  return {
    pantalla: 'hoy',
    tema: leerTemaElegido(ficheros),
    dominios: dominios.flatMap((dominio) => dominioDeHoy(entorno, dominio) ?? []),
    // Con `exactOptionalPropertyTypes` el modelo sin aviso no lleva la clave, en vez de `aviso: undefined`.
    ...(aviso === undefined ? {} : { aviso }),
    ...(tarjeta === undefined ? {} : { tarjetaDeRangos: tarjeta }),
  };
}

// Un dominio sin ningún objetivo aprobado (`undefined`) no sale: está en el índice porque se le aprobó un objetivo
// y se deshizo, y no tiene nada que estudiar hasta que se apruebe otro. También lo salta el que perdió su fichero
// aprobado: `enDominio` no distingue los dos casos (deuda apuntada en el ticket mate-dominio-nuevo).
function dominioDeHoy(entorno: Entorno, dominio: string): DominioDeHoy | undefined {
  const apertura = abrirDominio(entorno, { dominio });
  if (!apertura.ok) {
    if (apertura.causa === CAUSA_SIN_NADA_APROBADO) {
      return undefined;
    }
    return noSePuedeAbrir(dominio, apertura.motivo);
  }
  // Con el diagnóstico pendiente no se enseña nada más del dominio: lo primero es el diagnóstico (DIAG-1.1).
  if (apertura.valor.diagnosticoPendiente) {
    // Sin fase todavía: gris y sin nombre de rango (PANT-10.2).
    return { dominio, estado: 'diagnostico_pendiente', rango: rangoVisibleDeUnDominio(undefined) };
  }
  return dominioEnCurso(entorno, dominio);
}

// Un dominio cuyo contenido no se pudo leer: sale con el motivo, para que la persona sepa qué fichero revisar.
function noSePuedeAbrir(dominio: string, motivo: string): DominioDeHoy {
  return { dominio, estado: 'no_se_puede_abrir', motivo, rango: rangoVisibleDeUnDominio(undefined) };
}

// Un dominio con el diagnóstico hecho. `abrirDominio` ya leyó el contenido, y aun así se comprueba el rechazo de
// cada consulta: son casos de uso distintos y cada uno puede rechazar, así que ninguno se da por seguro.
function dominioEnCurso(entorno: Entorno, dominio: string): DominioDeHoy {
  const progreso = consultarProgreso(entorno, { dominio });
  if (!progreso.ok) {
    return noSePuedeAbrir(dominio, progreso.motivo);
  }
  const repasos = consultarRepasos(entorno, { dominio });
  if (!repasos.ok) {
    return noSePuedeAbrir(dominio, repasos.motivo);
  }
  const rango = consultarRangoDeDominio(entorno, { dominio });
  if (!rango.ok) {
    return noSePuedeAbrir(dominio, rango.motivo);
  }
  const ahora = entorno.dependencias.reloj.ahora().getTime();
  return {
    dominio,
    estado: 'en_curso',
    fase: progreso.valor.fase,
    // La fase con su nombre y su color (PANT-10.1) y, al tocar el dominio, la pantalla «Progreso» (PANT-10.3).
    rango: rangoVisibleDeUnDominio(rango.valor.rango),
    alTocar: { pantalla: 'progreso', dominio },
    // Solo el estado de cada objetivo, en el orden del contenido: lo demás del progreso no sale en Hoy.
    objetivos: progreso.valor.objetivos.map(({ objetivo, estado }) => ({ objetivo, estado })),
    // Una fecha igual a ahora ya toca: «de ahora o anterior».
    repasosPendientes: repasos.valor.some((repaso) => repaso.fecha.getTime() <= ahora),
    examenFinal: examenFinalDe(entorno, dominio),
    // Con `exactOptionalPropertyTypes`, sin tareas no se pone la clave (en vez de `tareas: undefined`).
    ...tareasDe(entorno, dominio, progreso.valor.fase),
  };
}

// El estado del examen final en Hoy (TARE-2.1, TARE-2.2). Si la consulta rechaza, no se bloquea todo el dominio por
// ello: se queda en `al_dominar_todos`, que no ofrece nada que no se pueda empezar.
function examenFinalDe(entorno: Entorno, dominio: string): 'ofrecido' | 'al_dominar_todos' {
  const oferta = crearCasosDeExamenFinal(entorno).consultarOfertaExamenFinal({ dominio });
  return oferta.ok && oferta.valor.ofrecido ? 'ofrecido' : 'al_dominar_todos';
}

// Las tareas de práctica en Hoy: solo en la fase `avanzado_experto` (la única que las ofrece) y solo si la consulta acepta.
// Devuelve el trozo a esparcir en el dominio, vacío si no hay nada que enseñar.
function tareasDe(
  entorno: Entorno,
  dominio: string,
  fase: Fase,
): { readonly tareas?: { readonly practicadas: number; readonly total: number } } {
  if (!esFaseAvanzada(fase)) {
    return {};
  }
  const lista = consultarTareas(entorno, { dominio });
  if (!lista.ok) {
    return {};
  }
  return {
    tareas: { practicadas: lista.valor.filter(({ practicada }) => practicada).length, total: lista.valor.length },
  };
}
