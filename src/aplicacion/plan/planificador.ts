// El planificador de repasos (PLAN) en la aplicación: el único sitio que lee su configuración y decide
// qué algoritmo programa cada intento. Los hechos van con FSRS, por el puerto `PlanificadorFsrs`, o con
// SM-2 (`planificador_algoritmo.principal`, que es `fsrs` o `sm2`), y los problemas, con «fracción ×
// horizonte» (`intervalo_repaso_por_horizonte`). Lo puro está en src/dominio/planificador.ts.
//
// El repaso se calcula al responder y se guarda (interfaz A del «Mecanismo» de PLAN): FSRS se llama una vez
// por intento, justo al responder (@PLAN-1.1, @PLAN-1.5), y consultar los repasos solo lee.
import { siguientePorHorizonte, siguienteSm2 } from '../../dominio/plan/planificador.ts';
import type { ItemValidado } from '../comun/contenido.ts';
import type { Dependencias } from '../comun/dependencias.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import type { RepasoDeItem } from './estado-repasos.ts';
import type { IntentoNuevo } from '../diag/estado-respuestas.ts';
import { parametroListaDeObjetos, parametroNumerico, parametroTexto } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { ParametrosJson } from '../comun/puertos.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';
import type { CasosDeSesiones } from '../comun/sesiones.ts';
import { QUE_HACE_CADA_CONTEXTO } from '../comun/sesiones.ts';

type PeticionHorizonte = Parameters<CasosDeSesiones['elegirHorizonte']>[0];

const PARAMETRO_HORIZONTES = 'intervalo_repaso_por_horizonte';

/** Los campos que se leen de cada horizonte: su nombre, sus días y la fracción de ellos que separa los repasos. */
const CAMPOS_DEL_HORIZONTE = { textos: ['horizonte'], numeros: ['horizonte_dias', 'fraccion_usada'] } as const;

function horizontesConfigurados(parametros: ParametrosJson) {
  return parametroListaDeObjetos(parametros, PARAMETRO_HORIZONTES, CAMPOS_DEL_HORIZONTE);
}

/** El intento recién corregido y el ítem del contenido al que responde, que dice si es hecho o problema. */
export interface IntentoDelItem {
  readonly intento: IntentoNuevo;
  readonly item: ItemValidado;
}

/** Lo que se sabía del ítem antes de este intento (`undefined` la primera vez) y el intento que acaba de corregirse. */
interface IntentoYRepasoAnterior {
  readonly anterior: RepasoDeItem | undefined;
  readonly intento: IntentoNuevo;
}

/**
 * Un problema se repasa a «fracción × horizonte» desde la hora de la respuesta, acierte o falle (@PLAN-3.3).
 * El horizonte es el que eligió la persona; sin elección, o si ese horizonte ya no está en la configuración,
 * el primero de la lista (decisión 2 del «Mecanismo» de PLAN). No lee `planificador_algoritmo`.
 */
function repasoDeProblema(
  dependencias: Dependencias,
  situacion: Situacion,
  { anterior, intento }: IntentoYRepasoAnterior,
): RepasoDeItem {
  const horizontes = horizontesConfigurados(dependencias.leerParametros());
  const elegido = horizontes.find(({ horizonte }) => horizonte === situacion.estado.repasos.horizonte);
  const horizonte = elegido ?? horizontes[0];
  if (horizonte === undefined) {
    throw new Error(`El parámetro «${PARAMETRO_HORIZONTES}» de config/parametros/ no tiene ningún horizonte`);
  }
  const fecha = siguientePorHorizonte(intento.fecha, horizonte.fraccion_usada, horizonte.horizonte_dias);
  return { ...anterior, fecha };
}

/** Un hecho lo programa el algoritmo que dice `planificador_algoritmo.principal`: `fsrs` o `sm2`. */
function repasoDeHecho(dependencias: Dependencias, hecho: IntentoYRepasoAnterior): RepasoDeItem {
  const parametros = dependencias.leerParametros();
  const algoritmo = parametroTexto(parametros, 'planificador_algoritmo', 'principal');
  switch (algoritmo) {
    case 'fsrs':
      return repasoConFsrs(dependencias, parametros, hecho);
    case 'sm2':
      return repasoConSm2(hecho);
    default:
      throw new Error(
        `El parámetro «planificador_algoritmo» de config/parametros/ tiene que ser «fsrs» o «sm2», y su principal es «${algoritmo}»`,
      );
  }
}

/**
 * FSRS por el puerto: `Good` si acierta y `Again` si falla, nunca `Hard` ni `Easy` (@PLAN-1.2), y sin mirar la
 * confianza (@PLAN-1.4). La tarjeta que devuelve se guarda sin interpretarla.
 */
function repasoConFsrs(
  dependencias: Dependencias,
  parametros: ParametrosJson,
  { anterior, intento }: IntentoYRepasoAnterior,
): RepasoDeItem {
  const salida = dependencias.planificadorFsrs.programar({
    tarjeta: anterior?.fsrs,
    calificacion: intento.correcta ? 'Good' : 'Again',
    retencionObjetivo: parametroNumerico(parametros, 'retencion_objetivo_fsrs'),
    ahora: dependencias.reloj.ahora(),
  });
  return { ...anterior, fsrs: salida.tarjeta, fecha: salida.proximoRepaso };
}

/** SM-2 es código propio: cuenta desde la hora de la respuesta, no desde la del reloj. */
function repasoConSm2({ anterior, intento }: IntentoYRepasoAnterior): RepasoDeItem {
  const { memoria, fecha } = siguienteSm2(anterior?.sm2, intento.correcta, intento.fecha);
  return { ...anterior, sm2: memoria, fecha };
}

/**
 * El repaso que deja el intento, o `undefined` si su contexto no programa (`programaRepaso` de
 * `QUE_HACE_CADA_CONTEXTO`: el reintento, el reservado…). Parte de lo que el estado sabe del ítem y no lo
 * toca: lo guarda quien llama, después de registrar el intento. Solo lee los parámetros que usa:
 * - un problema: el siguiente repaso es la hora de la respuesta más «fracción × horizonte», con el horizonte
 *   que la persona eligió en el dominio o, si no ha elegido o el elegido ya no está en la configuración, el
 *   primero de `intervalo_repaso_por_horizonte` (@PLAN-3.1, @PLAN-3.3, @PLAN-4.1). No llama a FSRS ni calcula SM-2;
 * - un hecho con FSRS: llama a `programar` con la tarjeta guardada (ninguna la primera vez), `Good` si
 *   acierta y `Again` si falla, nunca `Hard` ni `Easy` (@PLAN-1.1, @PLAN-1.2), la retención de
 *   `retencion_objetivo_fsrs` en ese momento (@PLAN-1.3) y la hora del reloj. La confianza no cuenta
 *   (@PLAN-1.4). Guarda la tarjeta y la fecha que devuelve;
 * - un hecho con SM-2: `siguienteSm2` con la memoria de SM-2 del ítem y la hora de la respuesta (@PLAN-2.1, @PLAN-2.2).
 *
 * La memoria del otro algoritmo se conserva tal cual. Falla si falta un parámetro de los que lee, o si
 * `planificador_algoritmo.principal` no es `fsrs` ni `sm2`.
 */
export function repasoTrasElIntento(
  entorno: Entorno,
  situacion: Situacion,
  { intento, item }: IntentoDelItem,
): RepasoDeItem | undefined {
  // Se decide antes de leer ningún parámetro: lo que no programa no depende de la configuración.
  if (!QUE_HACE_CADA_CONTEXTO[intento.contexto].programaRepaso) {
    return undefined;
  }
  const anterior = situacion.estado.repasos.de(item.id);
  return item.tipo === 'problema'
    ? repasoDeProblema(entorno.dependencias, situacion, { anterior, intento })
    : repasoDeHecho(entorno.dependencias, { anterior, intento });
}

/** Los `horizonte` de `intervalo_repaso_por_horizonte`, en su orden (@PLAN-3.2). */
export function consultarHorizontes(entorno: Entorno, peticion: PeticionDominio): Resultado<readonly string[]> {
  return enDominio(entorno, peticion.dominio, () => {
    const horizontes = horizontesConfigurados(entorno.dependencias.leerParametros());
    return aceptar(horizontes.map(({ horizonte }) => horizonte));
  });
}

/**
 * Guarda el horizonte que la persona elige en el dominio, si es uno de los de `consultarHorizontes`; si no,
 * rechaza y no cambia nada. Cuenta desde la siguiente respuesta: no mueve los repasos ya programados.
 */
export function elegirHorizonte(entorno: Entorno, peticion: PeticionHorizonte): Resultado<null> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const opciones = horizontesConfigurados(entorno.dependencias.leerParametros()).map(({ horizonte }) => horizonte);
    if (!opciones.includes(peticion.horizonte)) {
      const lista = opciones.map((opcion) => `«${opcion}»`).join(', ');
      return rechazar(`El horizonte «${peticion.horizonte}» no existe. Las opciones son ${lista}.`);
    }
    situacion.estado.repasos.elegirHorizonte(peticion.horizonte);
    return aceptar(null);
  });
}
