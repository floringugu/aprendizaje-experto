import { proximoBucle } from '../../dominio/bucl/calendario.ts';
import { aciertoPorObjetivo } from '../../dominio/bucl/semana.ts';
import { aciertoEnProblemas, ajustarPasosRetirados } from '../../dominio/ayud/ajuste.ts';
import type { OrigenDeRespuesta, RespuestaDeLaSemana } from '../../dominio/ayud/ajuste.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { PASOS_DEL_BUCLE } from '../../dominio/bucl/pasos.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import { parametroNumerico, parametroTexto } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import type { ContextoRespuesta } from '../comun/sesiones.ts';
import { QUE_HACE_CADA_CONTEXTO } from '../comun/sesiones.ts';
import type { Intento } from '../diag/estado-respuestas.ts';
import { consultarRepasos } from '../plan/repasos.ts';
import { nombreEIconoDeCadaObjetivo } from '../mate/nombres-del-contenido.ts';
import type { AjusteAyuda, ResultadoBucle } from './bucle.ts';
import { calibracionDelBucle, objetivoDeLasTarjetas } from './calibracion.ts';
import { cambiosDeRango } from './cambios-de-rango.ts';
import type { BucleEnCurso } from './estado-bucle.ts';

// Lo que hace un bucle semanal al empezar y lo que presenta (BUCL-2, BUCL-3). Decisiones en «## Diseño» de
// docs/tickets/bucl.md.

/** Cuándo terminó el diagnóstico: el primer cambio de fase que sale de él; `undefined` si todavía no ha terminado. */
export function finDelDiagnostico({ estado }: Situacion): Date | undefined {
  return estado.avance.cambiosFase.find((cambio) => cambio.anterior === 'diagnostico')?.fecha;
}

/**
 * El día con el que el paso 1 compara el rango de hoy: el inicio del bucle anterior o, en el primero, el fin del
 * diagnóstico (BUCL-4.4); `undefined` sin ninguno de los dos.
 */
function diaDeEntonces(situacion: Situacion, bucle: BucleEnCurso): Date | undefined {
  return bucle.anterior ?? finDelDiagnostico(situacion);
}

/** El número de intentos del diagnóstico: la semana del primer bucle empieza justo después (BUCL-1.3). */
function primerIntentoTrasElDiagnostico(intentos: readonly Intento[]): number {
  // Sin intentos de diagnóstico `findLastIndex` da -1 y la semana empieza en el primer intento.
  return intentos.findLastIndex((intento) => intento.contexto === 'diagnostico') + 1;
}

/**
 * De dónde cuenta una respuesta para el ajuste: la exploración y la prepregunta, por su contexto; un intento del
 * ítem, solo si el ítem es un problema (@AYUD-2.1, @AYUD-5.6, @AYUD-8.12). Los hechos y los reintentos no entran.
 */
function origenDeLaRespuesta(contexto: ContextoRespuesta, esProblema: boolean): OrigenDeRespuesta | undefined {
  const origen = QUE_HACE_CADA_CONTEXTO[contexto].origenEnElBucle;
  if (origen === 'exploracion' || origen === 'prepregunta') return origen;
  return origen === 'intento' && esProblema ? 'problema' : undefined;
}

/** Todas las respuestas de la semana a los ítems del objetivo, cada una con su origen. */
function respuestasDelObjetivo(
  { contenido }: Situacion,
  objetivo: string,
  semana: readonly Intento[],
): readonly RespuestaDeLaSemana[] {
  const problemas = new Set(contenido.items.filter((item) => item.tipo === 'problema').map((item) => item.id));
  return semana
    .filter((intento) => intento.objetivo === objetivo)
    .flatMap((intento) => {
      const origen = origenDeLaRespuesta(intento.contexto, problemas.has(intento.item));
      return origen === undefined ? [] : [{ correcta: intento.correcta, origen }];
    });
}

/** Un ajuste del paso 3 con el acierto en problemas de la semana que lo decidió. */
type AjusteConAcierto = AjusteAyuda & { readonly aciertoSemana: number };

/** Paso 3: los pasos retirados que cambian de cada objetivo con las respuestas de la semana. */
function ajustesDeLaSemana(
  entorno: Entorno,
  situacion: Situacion,
  semana: readonly Intento[],
): readonly AjusteConAcierto[] {
  const parametros = entorno.dependencias.leerParametros();
  const umbralRetiradaAyuda = parametroNumerico(parametros, 'umbral_retirada_ayuda');
  const pasosRetiradosPorAjuste = parametroNumerico(parametros, 'pasos_retirados_por_ajuste');
  return situacion.contenido.objetivos.flatMap((objetivo): AjusteConAcierto[] => {
    const antes = situacion.estado.ayuda.pasosRetiradosDe(objetivo.id);
    const respuestas = respuestasDelObjetivo(situacion, objetivo.id, semana);
    const despues = ajustarPasosRetirados({
      pasosRetirados: antes,
      // El mayor número de pasos de sus ejemplos; sin ejemplos, 0 (no hay nada que retirar).
      pasosTotales: Math.max(0, ...objetivo.ejemplos_resueltos.map((ejemplo) => ejemplo.pasos.length)),
      respuestas,
      umbralRetiradaAyuda,
      pasosRetiradosPorAjuste,
    });
    const aciertoSemana = aciertoEnProblemas(respuestas);
    // Sin problemas no cambia nada, así que si los pasos cambian `aciertoSemana` no es `undefined`.
    return despues === antes || aciertoSemana === undefined
      ? []
      : [{ objetivo: objetivo.id, pasosRetiradosAntes: antes, pasosRetiradosDespues: despues, aciertoSemana }];
  });
}

/**
 * Guarda los pasos que cambian con una sola llamada a `fijar` y apunta cada cambio, con la fecha del bucle y el
 * acierto de la semana, para `cambios_ayuda.csv`; si no cambia ninguno, no hace nada. `fecha` es el `inicio` del
 * bucle, que `empezarBucle` lee una sola vez: así el reloj no puede dar dos horas distintas al mismo bucle.
 */
function guardarAjustes(situacion: Situacion, ajustes: readonly AjusteConAcierto[], fecha: Date): void {
  if (ajustes.length === 0) return;
  const { ayuda } = situacion.estado;
  ayuda.fijar(new Map(ajustes.map((ajuste) => [ajuste.objetivo, ajuste.pasosRetiradosDespues])));
  ayuda.registrarCambios(ajustes.map((ajuste) => ({ fecha, ...ajuste })));
}

/**
 * Empieza un bucle en `situacion` y lo devuelve ya guardado, en el paso 1:
 * - Su semana son los intentos desde el bucle anterior (`ultimo.hasta`) o, si no hay ninguno, desde el
 *   siguiente al último intento de contexto `diagnostico`; acaba en el último intento registrado.
 * - Paso 3: para cada objetivo del contenido llama una vez a `ajustarPasosRetirados` (con
 *   `umbral_retirada_ayuda` y `pasos_retirados_por_ajuste`; `pasosTotales` es el mayor número de pasos de sus
 *   ejemplos resueltos, 0 si no tiene) con todas las respuestas de la semana a sus ítems: origen `exploracion` o
 *   `prepregunta` según el contexto; `problema` si el contexto es un intento del ítem y el ítem es un problema;
 *   las demás (hechos, reintentos) no entran. Los objetivos cuyos pasos cambian se guardan con una sola llamada a
 *   `estado.ayuda.fijar` (ninguna llamada si no cambia ninguno) y salen en `ajustes` con el antes y el después.
 * - Paso 2: `tarjetas` es `objetivoDeLasTarjetas` (el objetivo cuyas tarjetas enseñará el paso 2, si lo hay); el bucle
 *   lo guarda y lo suma a `tarjetasEnsenadas`.
 * - `inicio` es la hora del reloj.
 */
export function empezarBucle(entorno: Entorno, situacion: Situacion): BucleEnCurso {
  const { bucle, respuestas } = situacion.estado;
  const inicio = entorno.dependencias.reloj.ahora();
  const desde = bucle.ultimo?.hasta ?? primerIntentoTrasElDiagnostico(respuestas.intentos);
  const hasta = respuestas.intentos.length;
  const ajustes = ajustesDeLaSemana(entorno, situacion, respuestas.intentos.slice(desde, hasta));
  guardarAjustes(situacion, ajustes, inicio);
  const tarjetas = objetivoDeLasTarjetas(entorno, situacion);
  return bucle.empezar({
    inicio,
    desde,
    hasta,
    // El bucle guarda el antes y el después; el acierto de la semana ya está en `estado.ayuda`.
    ajustes: ajustes.map(({ objetivo, pasosRetiradosAntes, pasosRetiradosDespues }) => ({
      objetivo,
      pasosRetiradosAntes,
      pasosRetiradosDespues,
    })),
    ...sinIndefinidos({ tarjetas }),
  });
}

/** Paso 4: con FSRS, cada tarjeta se recalcula con la retención de ahora; SM-2 no depende de la configuración. */
function recalcularRepasos(entorno: Entorno, { estado }: Situacion): void {
  const parametros = entorno.dependencias.leerParametros();
  if (parametroTexto(parametros, 'planificador_algoritmo', 'principal') !== 'fsrs') return;
  const retencionObjetivo = parametroNumerico(parametros, 'retencion_objetivo_fsrs');
  const ahora = entorno.dependencias.reloj.ahora();
  // Copia: `programar` cambia el mapa que se está recorriendo.
  for (const [item, repaso] of [...estado.repasos.todos]) {
    if (repaso.fsrs === undefined) continue;
    const salida = entorno.dependencias.planificadorFsrs.recalcular({ tarjeta: repaso.fsrs, retencionObjetivo, ahora });
    estado.repasos.programar(item, { ...repaso, fsrs: salida.tarjeta, fecha: salida.proximoRepaso });
  }
}

/** Lo que el paso 4 enseña: la ventana de la periodicidad y los repasos que caen dentro, el último día incluido. */
function repasosDeLaVentana(entorno: Entorno, peticion: PeticionDominio): Resultado<ResultadoBucle['repasos']> {
  const ventanaDias = parametroNumerico(entorno.dependencias.leerParametros(), 'periodicidad_bucle_dias');
  const repasos = consultarRepasos(entorno, peticion);
  if (!repasos.ok) return repasos;
  // `proximoBucle` es solo «fecha + días», lo que se necesita para el borde de la ventana.
  const limite = proximoBucle(entorno.dependencias.reloj.ahora(), ventanaDias).getTime();
  const cantidad = repasos.valor.filter((repaso) => repaso.fecha.getTime() <= limite).length;
  return aceptar({ ventanaDias, cantidad });
}

/** Paso 5: pide la intención y recuerda el sueño; ofrece confirmar la anterior si la hay. */
function revisionDelPlan(intencionAnterior: string | undefined): ResultadoBucle['revisionPlan'] {
  return {
    pideIntencion: true,
    formatoIntencion: 'si X, entonces Y',
    recordatorioSueno: true,
    puedeConfirmarAnterior: intencionAnterior !== undefined,
    ...sinIndefinidos({ intencionAnterior }),
  };
}

/** Los cinco pasos del bucle, a partir de su semana fijada al empezar. */
function presentar(
  situacion: Situacion,
  bucle: BucleEnCurso,
  partesCalculadas: Pick<ResultadoBucle, 'calibracion' | 'repasos'> & {
    readonly cambiosDeRango: Readonly<Record<string, string>>;
    readonly nombres: Readonly<Record<string, string>>;
  },
): ResultadoBucle {
  const { estado } = situacion;
  const semana = estado.respuestas.intentos.slice(bucle.desde, bucle.hasta);
  // El acierto del paso 1 solo cuenta intentos del ítem: ni exploración, ni prepreguntas, ni reintentos (BUCL-2.4, 2.7).
  const delItem = semana.filter((intento) => QUE_HACE_CADA_CONTEXTO[intento.contexto].origenEnElBucle === 'intento');
  return {
    pasos: PASOS_DEL_BUCLE,
    pasoActual: bucle.paso,
    resultados: {
      aciertoSinAyudaPorObjetivo: aciertoPorObjetivo(delItem),
      cambiosDeRangoPorObjetivo: partesCalculadas.cambiosDeRango,
      nombresPorObjetivo: partesCalculadas.nombres,
      pideAutoevaluacion: false,
    },
    calibracion: partesCalculadas.calibracion,
    ajustes: bucle.ajustes,
    repasos: partesCalculadas.repasos,
    revisionPlan: revisionDelPlan(estado.bucle.intencion),
  };
}

/**
 * `ejecutarBucle`: empieza un bucle si no hay uno en curso y presenta el que hay. Antes de presentarlo
 * recalcula los repasos (paso 4): si `planificador_algoritmo.principal` es `fsrs`, cada repaso con tarjeta de FSRS se
 * recalcula con `PlanificadorFsrs.recalcular` y `retencion_objetivo_fsrs` en `ahora`, y se guarda con
 * `estado.repasos.programar` conservando lo demás; con otro algoritmo no se recalcula nada. El resultado:
 * - `pasos` en orden y `pasoActual` el del bucle en curso;
 * - paso 1: `aciertoSinAyudaPorObjetivo` de los intentos de la semana cuyo contexto es un intento del ítem
 *   (`QUE_HACE_CADA_CONTEXTO[...].origenEnElBucle === 'intento'`), `cambiosDeRangoPorObjetivo` (`cambiosDeRango`, desde el `anterior`
 *   del bucle o, en el primero, desde el fin del diagnóstico; sin ninguno, vacío), `nombresPorObjetivo` (el nombre con que
 *   se enseña cada objetivo del contenido, `nombreEIconoDeCadaObjetivo`) y `pideAutoevaluacion: false`;
 * - paso 2: `calibracionDelBucle` (`calibracion.ts`): confianza media, acierto y diferencia de la semana, y las
 *   tarjetas del objetivo que fijó el bucle o, si no, las siluetas;
 * - paso 3: los `ajustes` guardados con el bucle, sin repetirlos;
 * - paso 4: `ventanaDias` es `periodicidad_bucle_dias` y `cantidad` los repasos de `consultarRepasos` con fecha
 *   hasta `ahora + ventanaDias`, esta incluida;
 * - paso 5: `pideIntencion: true`, `formatoIntencion: 'si X, entonces Y'`, `recordatorioSueno: true`,
 *   `intencionAnterior` (la de `estado.bucle.intencion`, solo si la hay) y `puedeConfirmarAnterior` si la hay.
 */
export function ejecutarBucle(entorno: Entorno, peticion: PeticionDominio): Resultado<ResultadoBucle> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    // Un bucle en curso no repite el paso 3: usa los ajustes guardados con él.
    const bucle = situacion.estado.bucle.enCurso ?? empezarBucle(entorno, situacion);
    // Los repasos se recalculan siempre, antes de contarlos: la configuración puede haber cambiado (BUCL-2.3).
    recalcularRepasos(entorno, situacion);
    const repasos = repasosDeLaVentana(entorno, peticion);
    if (!repasos.ok) return repasos;
    const { objetivos } = situacion.contenido;
    const nombreDe = nombreEIconoDeCadaObjetivo(entorno.dependencias, peticion.dominio, objetivos);
    const calibracion = calibracionDelBucle(entorno, situacion, { bucle, nombreDe: (id) => nombreDe(id).nombre });
    const entonces = diaDeEntonces(situacion, bucle);
    const cambios =
      entonces === undefined
        ? aceptar({})
        : cambiosDeRango(entorno, situacion, { dominio: peticion.dominio, entonces });
    if (!cambios.ok) return cambios;
    const nombres = Object.fromEntries(objetivos.map(({ id }) => [id, nombreDe(id).nombre]));
    return aceptar(
      presentar(situacion, bucle, { calibracion, repasos: repasos.valor, cambiosDeRango: cambios.valor, nombres }),
    );
  });
}
