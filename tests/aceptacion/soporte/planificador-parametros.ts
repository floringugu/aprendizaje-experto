import type {
  EstadoDeParametro,
  LineaDePesos,
  MovimientoDeParametro,
  OptimizacionDePesos,
  ParametroAjustable,
  ParametrosDeLaPersona,
  PesosDeLaPersona,
  SeccionDeParametros,
} from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import type { DiaOInstante } from './bucle-de-parametros.ts';
import { ejecutarYTerminarElBucle, esperarAlSiguienteBucle, instanteDe } from './bucle-de-parametros.ts';
import { esperarCasiIgual, presente } from './comprobar.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { valoresComparados } from './parametros-ajustables.ts';
import { MS_POR_DIA } from './reloj.ts';
import { anotadoDe, anotarPruebas } from './pruebas-de-retencion.ts';
import { actualDe } from './valores-de-la-persona.ts';

// Lo que un escenario prepara de los parámetros que se ajustan a cada persona (PLAN-5 a PLAN-9). Son funciones de preparación
// inmediatas, sin cola: los pasos de PLAN las meten en `mundo.preparar` y los de INST-5 (instrumentacion.feature) las llaman
// tal cual desde los suyos. Ninguna escribe en el estado de la aplicación: la persona practica, hace pruebas de retención y
// el bucle semanal se ejecuta, como en producción.

export { fijarRango, fijarSalto, fijarValorActual, forzarValor } from './valores-de-la-persona.ts';
export { anotarPruebas } from './pruebas-de-retencion.ts';
export { optimizarPesos, registrarRepasos } from './pesos-de-fsrs.ts';
export type { DiaOInstante } from './bucle-de-parametros.ts';

const MINIMO_DE_PRUEBAS = 'minimo_pruebas_por_brazo';
const PRUEBAS_PARA_MOVER_DE_PRUEBA = 1;
const TOLERANCIA = 1e-9;
/** Lo que tarda una prueba de las que da `moverValorActual`: su práctica, la semana de espera y la prueba. */
const DURACION_DE_UNA_PRUEBA_MS = 7 * MS_POR_DIA + 3 * 60 * 60 * 1000;

/**
 * Lo que en una pantalla de estudio delata que hay valores ajustados: el nombre de un parámetro ajustable o de su ajuste
 * (PLAN-6.6, PLAN-9.5).
 */
export const MENCION_DEL_AJUSTE =
  /fracci[oó]n de repaso|retenci[oó]n objetivo|valor de partida|pasos por ajuste|pasos_retirados_por_ajuste|fraccion_1_|retencion_objetivo_fsrs/i;

/** La sección de parámetros de «Ajustes», tal como la consulta la persona. */
export function seccionDeParametros(mundo: Mundo): SeccionDeParametros {
  return aceptado(mundo.listo().consultarAjustesDeParametros());
}

/** Los textos que «Ajustes» enseña de los parámetros: el título y el detalle de cada uno y el título de los pesos. */
export function textosDeLosParametros(mundo: Mundo): readonly string[] {
  const { parametros, pesos } = seccionDeParametros(mundo);
  return [...parametros.flatMap((linea) => [linea.titulo, linea.detalle]), pesos.titulo];
}

/** Cómo están ahora los parámetros ajustables y los pesos de la persona. */
export function parametrosDeLaPersona(mundo: Mundo): ParametrosDeLaPersona {
  return aceptado(mundo.listo().consultarParametros());
}

/** Cómo está ahora un parámetro ajustable: su valor actual, el de partida, el salto, el rango y los valores que compara. */
export function estadoDeUnParametro(mundo: Mundo, parametro: ParametroAjustable): EstadoDeParametro {
  return parametrosDeLaPersona(mundo).parametros[parametro];
}

/** Los pesos de FSRS que vigen para la persona y las optimizaciones que se han ejecutado. */
export function pesosRegistrados(mundo: Mundo): PesosDeLaPersona {
  return parametrosDeLaPersona(mundo).pesosFsrs;
}

/** La última optimización de los pesos que registra la aplicación, aplicada o no. */
export function ultimaOptimizacion(mundo: Mundo): OptimizacionDePesos {
  return presente(pesosRegistrados(mundo).optimizaciones.at(-1), 'ninguna optimización de los pesos registrada');
}

/** La línea de «Ajustes» de los pesos de FSRS. */
export function lineaDePesos(mundo: Mundo): LineaDePesos {
  return seccionDeParametros(mundo).pesos;
}

/** Qué se mueve y hasta dónde: el valor actual del parámetro pasa a `hasta`, un salto por encima o por debajo del actual. */
export interface PeticionDeMovimiento {
  readonly parametro: ParametroAjustable;
  readonly hasta: number;
  /** El día (a las 9:00) o el instante del bucle semanal que lo mueve; sin ella, cuando está el reloj. */
  readonly fecha?: DiaOInstante;
}

function esCasi(un: number, otro: number): boolean {
  return Math.abs(un - otro) < TOLERANCIA;
}

/** Los valores que se comparan ahora para el parámetro, con lo que lleva anotado cada uno. */
function comparadosDe(mundo: Mundo, parametro: ParametroAjustable): readonly number[] {
  return valoresComparados(mundo, { parametro, actual: actualDe(mundo, parametro) });
}

/**
 * Da una prueba a cada valor que no tiene ninguna, la que acierta todo para el valor de destino y la que lo falla todo para los
 * demás, con el mínimo de pruebas por valor rebajado a una mientras tanto. Devuelve si los valores se quedan por debajo del mínimo
 * de la configuración: entonces el bucle que mueve el valor tiene que correr con el mínimo rebajado a una prueba.
 */
export function darLosDatosJustos(mundo: Mundo, peticion: { parametro: ParametroAjustable; hasta: number }): boolean {
  const { parametro, hasta } = peticion;
  const comparados = comparadosDe(mundo, parametro);
  const minimo = parametroNumerico(mundo.parametros, MINIMO_DE_PRUEBAS);
  if (comparados.every((valor) => anotadoDe(mundo, { parametro, valor }).pruebas >= minimo)) {
    return false;
  }
  mundo.establecerParametro(MINIMO_DE_PRUEBAS, PRUEBAS_PARA_MOVER_DE_PRUEBA);
  for (const valor of comparados) {
    if (anotadoDe(mundo, { parametro, valor }).pruebas === 0) {
      anotarPruebas(mundo, {
        parametro,
        valor,
        pruebas: PRUEBAS_PARA_MOVER_DE_PRUEBA,
        acierto: esCasi(valor, hasta) ? 1 : 0,
      });
    }
  }
  mundo.establecerParametro(MINIMO_DE_PRUEBAS, minimo);
  return true;
}

/**
 * Ejecuta el bucle semanal que mueve el valor y comprueba que el valor actual pasó a `hasta`. Con `fecha` lo ejecuta ese día a
 * las 9:00 o en ese instante; sin ella, cuando está el reloj, y deja pasar después el tiempo del siguiente bucle. No da pruebas
 * a ningún valor: las que haya anotado el escenario. Falla si la aplicación no mueve el valor.
 */
export function ejecutarElMovimiento(mundo: Mundo, peticion: PeticionDeMovimiento): void {
  const { parametro, hasta, fecha } = peticion;
  ejecutarYTerminarElBucle(mundo, fecha);
  if (fecha === undefined) {
    esperarAlSiguienteBucle(mundo);
  }
  const estado = estadoDeUnParametro(mundo, parametro);
  esperarCasiIgual(estado.actual, hasta, `valor actual de ${parametro} tras el bucle semanal`);
  const movimiento: MovimientoDeParametro = presente(estado.movimientos.at(-1), `el movimiento de ${parametro}`);
  esperarCasiIgual(movimiento.hasta, hasta, `valor al que registra la aplicación el movimiento de ${parametro}`);
  mundo.planificador.actuales.set(parametro, hasta);
  mundo.planificador.movidos.add(parametro);
}

/**
 * El valor actual de la persona se mueve a `hasta`, un salto por encima o por debajo del actual (el de partida mientras no se
 * haya movido): se da el dato que falte a los valores que se comparan (si el escenario ya anotó pruebas suficientes, no se toca)
 * y se ejecuta el bucle semanal. Si hubo que dar datos, el bucle corre con el mínimo de pruebas rebajado a una, porque esos datos
 * son una prueba por valor. Con `fecha`, ese bucle es el de ese día o instante; si hace falta dar datos, se hacen antes, con
 * el reloj atrasado lo que haga falta para que acaben antes de esa fecha.
 */
export function moverValorActual(mundo: Mundo, peticion: PeticionDeMovimiento): void {
  const { parametro, hasta, fecha } = peticion;
  const comparados = comparadosDe(mundo, parametro);
  if (esCasi(actualDe(mundo, parametro), hasta) || !comparados.some((valor) => esCasi(valor, hasta))) {
    throw new Error(
      `${parametro} no puede pasar de ${String(actualDe(mundo, parametro))} a ${String(hasta)}: solo salta a ${comparados.join(', ')}`,
    );
  }
  if (fecha !== undefined) {
    const inicio = instanteDe(fecha).getTime() - (comparados.length + 1) * DURACION_DE_UNA_PRUEBA_MS;
    if (mundo.reloj.ahora().getTime() > inicio) {
      mundo.reloj.fijar(new Date(inicio));
    }
  }
  const minimo = parametroNumerico(mundo.parametros, MINIMO_DE_PRUEBAS);
  const conMinimoRebajado = darLosDatosJustos(mundo, { parametro, hasta });
  if (conMinimoRebajado) {
    mundo.establecerParametro(MINIMO_DE_PRUEBAS, PRUEBAS_PARA_MOVER_DE_PRUEBA);
  }
  ejecutarElMovimiento(mundo, peticion);
  if (conMinimoRebajado) {
    mundo.establecerParametro(MINIMO_DE_PRUEBAS, minimo);
  }
}
