// El criterio de dominio aplicado a la persona (MAST): si cada objetivo está dominado, en qué fase
// está y qué puede hacer con cada objetivo. Las reglas son del dominio; este módulo las aplica a su
// estado y registra cada cambio con la fecha en que ocurre.
//
// Quien registra un intento llama a `registrarIntentoYReevaluar`, y el objetivo del intento se
// reevalúa en ese momento, sin esperar a que nadie lo pida: así un repaso fallado quita el dominio
// aunque nadie llame a `evaluarObjetivo` (@MAST-4.1).
import { aciertoSinAyuda } from '../../dominio/mast/acierto.ts';
import type { EvaluacionDominio } from '../../dominio/mast/criterio-dominio.ts';
import { evaluarDominio } from '../../dominio/mast/criterio-dominio.ts';
import { intentosCuentanDesde } from '../../dominio/tare/examen-final.ts';
import { problemasIntercalables } from '../../dominio/diag/diagnostico.ts';
import { faseTrasDominio, faseTrasProblemas } from '../../dominio/mast/fases.ts';
import { todosLosObjetivosDominados } from '../../dominio/mast/ruta.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { evaluarTransferencia, sinReservados } from '../../dominio/mast/transferencia.ts';
import { itemsDelObjetivo } from '../comun/contenido.ts';
import type { CasosDeDominio, EvaluacionFase, EvaluacionObjetivo, ObjetivoConsultado } from './dominio.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio, recorridoDeRuta } from '../comun/estado.ts';
import type { IntentoNuevo } from '../diag/estado-respuestas.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { ParametrosJson } from '../comun/puertos.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import { diagnosticoPendiente, enDominioSegunLaRegla } from '../diag/regla-del-diagnostico.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';

// La petición, sacada de la firma del caso de uso.
type PeticionObjetivo = Parameters<CasosDeDominio['evaluarObjetivo']>[0];

/** Lo que hace falta para decidir ahora si un objetivo está dominado y fechar el cambio. */
interface UmbralYMomento {
  readonly umbral: number;
  readonly ahora: Date;
  /** Por objetivo, desde qué instante cuentan sus intentos (TARE-5); un objetivo que no está cuenta con todos. */
  readonly cuentanDesde: ReadonlyMap<string, Date>;
}

/**
 * Por objetivo, desde qué instante cuentan sus intentos (TARE-5): los posteriores al último examen final suspendido
 * que lo falló, con `acierto_examen_final`. Sin exámenes entregados no hay ninguno suspendido: el mapa va vacío y el
 * acierto mínimo no se lee.
 */
export function intentosQueCuentanDesde(
  parametros: ParametrosJson,
  { estado }: Situacion,
  hasta?: Date,
): ReadonlyMap<string, Date> {
  // Con `hasta`, solo los exámenes entregados en esa fecha o antes: los de después no existían (BUCL-4).
  const entregados = estado.examen.entregados.filter(
    (examen) => hasta === undefined || examen.entregadoEn.getTime() <= hasta.getTime(),
  );
  return entregados.length === 0
    ? new Map()
    : intentosCuentanDesde(entregados, parametroNumerico(parametros, 'acierto_examen_final'));
}

/**
 * Los ítems no reservados del objetivo y el último intento de cada uno, solo con los que cuentan desde
 * `corte.cuentanDesde` (@MAST-1.2, @MAST-1.8, @MAST-4.2, TARE-5) y, si se da `corte.hasta`, hasta esa fecha incluida. Es la misma
 * selección para decidir el dominio y para calcular el rango (MAST-9, MAST-10), hoy o en otra fecha (BUCL-4).
 */
export function itemsEIntentosDelObjetivo(
  { contenido, estado }: Situacion,
  objetivo: string,
  corte: { readonly cuentanDesde: ReadonlyMap<string, Date>; readonly hasta?: Date | undefined },
): { readonly items: readonly string[]; readonly ultimoIntento: ReadonlyMap<string, boolean> } {
  return {
    items: itemsDelObjetivo(sinReservados(contenido.items), objetivo).map((item) => item.id),
    ultimoIntento: estado.respuestas.ultimoIntentoDeCadaItem(undefined, corte.cuentanDesde.get(objetivo), corte.hasta),
  };
}

/**
 * El umbral y el acierto mínimo del examen final se leen en cada evaluación, para que un cambio en la configuración
 * cuente enseguida (@MAST-5.1). Todo se lee antes de tocar el estado, porque leer la configuración puede fallar.
 */
function leerUmbralYMomento(entorno: Entorno, situacion: Situacion): UmbralYMomento {
  const parametros = entorno.dependencias.leerParametros();
  return {
    umbral: parametroNumerico(parametros, 'umbral_dominio'),
    ahora: entorno.dependencias.reloj.ahora(),
    cuentanDesde: intentosQueCuentanDesde(parametros, situacion),
  };
}

/**
 * Decide si el objetivo está dominado con el último intento de cada uno de sus ítems no reservados,
 * sea cual sea el contexto (@MAST-7.2, @MAST-8.2), y solo los posteriores al último examen final suspendido que lo
 * falló (`intentosCuentanDesde` con `acierto_examen_final`, TARE-5), salvo los que no son intentos del ítem: un
 * reintento acertado no devuelve el dominio que quitó el fallo (@MAST-1.8, @MAST-4.2). Registra el
 * cambio, si lo hay, y con él la fase: dominar el último objetivo pasa de novato a intermedio
 * (@MAST-6.1), y perder uno no devuelve a ninguna fase anterior (@MAST-6.3).
 */
function reevaluarObjetivo(situacion: Situacion, objetivo: string, momento: UmbralYMomento): EvaluacionDominio {
  const { contenido, estado } = situacion;
  const evaluacion = evaluarDominio({
    ...itemsEIntentosDelObjetivo(situacion, objetivo, { cuentanDesde: momento.cuentanDesde }),
    umbral: momento.umbral,
    dominadoAntes: estado.avance.dominados.has(objetivo),
  });
  // Sin acierto medido el objetivo sigue como estaba: no hay ningún cambio que registrar.
  if (evaluacion.aciertoSinAyuda !== undefined) {
    estado.avance.cambiarDominado({
      fecha: momento.ahora,
      objetivo,
      dominado: evaluacion.dominado,
      acierto: evaluacion.aciertoSinAyuda,
    });
  }
  const ids = contenido.objetivos.map((candidato) => candidato.id);
  const todosDominados = todosLosObjetivosDominados(ids, estado.avance.dominados);
  estado.avance.cambiarFase(momento.ahora, faseTrasDominio(estado.avance.fase, todosDominados));
  return evaluacion;
}

/**
 * Registra el intento y reevalúa su objetivo. Lo que puede fallar (leer la configuración) va antes
 * de tocar el estado, para no dejar un intento registrado sin evaluar. Durante el diagnóstico no se
 * reevalúa nada: el diagnóstico lo decide todo al terminar.
 */
export function registrarIntentoYReevaluar(entorno: Entorno, situacion: Situacion, intento: IntentoNuevo): void {
  const momento = leerUmbralYMomento(entorno, situacion);
  const { estado } = situacion;
  estado.respuestas.registrarIntento({ ...intento, pasosRetirados: estado.ayuda.pasosRetiradosDe(intento.objetivo) });
  if (!diagnosticoPendiente(estado)) {
    reevaluarObjetivo(situacion, intento.objetivo, momento);
  }
}

/** Recalcula si el objetivo está dominado y dice cuántos ítems le faltan por responder (@MAST-1.3). */
export function evaluarObjetivo(entorno: Entorno, peticion: PeticionObjetivo): Resultado<EvaluacionObjetivo> {
  return enDominioSegunLaRegla(entorno, { dominio: peticion.dominio, lado: 'tras_el_diagnostico' }, (situacion) => {
    if (!situacion.contenido.objetivos.some((candidato) => candidato.id === peticion.objetivo)) {
      return rechazar(`No existe el objetivo ${peticion.objetivo}.`);
    }
    return aceptar(reevaluarObjetivo(situacion, peticion.objetivo, leerUmbralYMomento(entorno, situacion)));
  });
}

/**
 * De intermedio se pasa a avanzado/experto solo aquí, con el último intento intercalado de cada
 * problema intercalable que se practica (@MAST-6.2, @MAST-6.4) y con la transferencia a los
 * problemas reservados (@MAST-6.7). Responder problemas no cambia la fase hasta evaluarla. Si en la
 * fase intermedia faltan reservados para medir la transferencia, se avisa y se ofrece pedir más
 * (@MAST-6.9, @MAST-6.11, @MAST-6.13).
 */
export function evaluarFase(entorno: Entorno, peticion: PeticionDominio): Resultado<EvaluacionFase> {
  return enDominioSegunLaRegla(
    entorno,
    { dominio: peticion.dominio, lado: 'tras_el_diagnostico' },
    ({ contenido, estado }) => {
      const parametros = entorno.dependencias.leerParametros();
      const problemas = problemasIntercalables(sinReservados(contenido.items), contenido.categorias);
      const acierto = aciertoSinAyuda(problemas, estado.respuestas.ultimoIntentoDeCadaItem('intercalado'));
      const transferencia = evaluarTransferencia({
        items: contenido.items,
        categorias: contenido.categorias,
        ultimoIntento: estado.respuestas.ultimoIntentoDeCadaItem(),
        umbral: parametroNumerico(parametros, 'umbral_transferencia'),
        minimo: parametroNumerico(parametros, 'minimo_problemas_reservados'),
      });
      const fase = faseTrasProblemas(estado.avance.fase, {
        aciertoProblemas: acierto,
        umbralPasoAAvanzado: parametroNumerico(parametros, 'umbral_paso_a_avanzado'),
        transferenciaSuperada: transferencia.superada,
      });
      estado.avance.cambiarFase(entorno.dependencias.reloj.ahora(), fase);
      const faltan = fase === 'intermedio' && transferencia.faltanCasosNuevos;
      return aceptar(
        sinIndefinidos({
          fase,
          aciertoProblemasSinPista: acierto,
          aciertoProblemasReservados: transferencia.acierto,
          ...(faltan ? { faltanCasosNuevos: true, ofrecePedirMasReservados: true } : {}),
        }),
      );
    },
  );
}

/**
 * Lo único que se puede hacer con un objetivo es practicarlo, y solo cuando está abierto o dominado:
 * no hay forma de darlo por dominado, saltarlo ni declarar que ya se sabe (@MAST-3.2).
 */
export function consultarObjetivo(entorno: Entorno, peticion: PeticionObjetivo): Resultado<ObjetivoConsultado> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const objetivo = situacion.contenido.objetivos.find((candidato) => candidato.id === peticion.objetivo);
    if (objetivo === undefined) {
      return rechazar(`No existe el objetivo ${peticion.objetivo}.`);
    }
    const cerrado = recorridoDeRuta(situacion).estados.get(objetivo.id) === 'cerrado';
    return aceptar({
      objetivo: objetivo.id,
      instruccion: objetivo.instruccion,
      acciones: cerrado ? [] : ['practicar'],
    });
  });
}
