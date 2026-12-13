import type { FalloNumerico } from '../../dominio/recu/correccion.ts';
import { esCorrecta, falloNumerico, respuestaMostrada } from '../../dominio/recu/correccion.ts';
import { confianzaEnLaEscala } from '../../dominio/cali/intentos.ts';
import type { EscalaDeConfianza } from '../../dominio/cali/intentos.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { esReservado } from '../../dominio/mast/transferencia.ts';
import type { ItemCerrado, ItemValidado } from '../comun/contenido.ts';
import { esAbierto } from '../comun/contenido.ts';
import { registrarIntentoYReevaluar } from '../mast/criterio-dominio.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import type { IntentoNuevo, RespuestaPendiente } from '../diag/estado-respuestas.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import { repasoTrasElIntento } from '../plan/planificador.ts';
import { presentar } from './presentacion.ts';
import { motivoDeLaRegla } from '../diag/regla-del-diagnostico.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';
import { sesionTrasElIntento } from './sesion-en-curso.ts';
import type {
  CasosDeSesiones,
  ContextoRespuesta,
  Feedback,
  ItemPresentado,
  RespuestaRecogida,
} from '../comun/sesiones.ts';

// Las peticiones de cada caso de uso, sacadas de su firma en `CasosDeSesiones`.
type PeticionItem = Parameters<CasosDeSesiones['presentarItem']>[0];
type PeticionRespuesta = Parameters<CasosDeSesiones['responderItem']>[0];
type PeticionConfianza = Parameters<CasosDeSesiones['declararConfianza']>[0];

/** Una pregunta abierta tiene sus propios casos (`preguntas-abiertas.ts`): su corrección es de la IA y asíncrona. */
const SE_RESPONDE_COMO_ABIERTA = (item: string): string =>
  `El ítem ${item} es una pregunta abierta: se responde con responderPreguntaAbierta.`;

export function buscarItem(situacion: Situacion, id: string): ItemValidado | undefined {
  return situacion.contenido.items.find((item) => item.id === id);
}

/**
 * Mientras el diagnóstico está pendiente solo se responden sus ítems; después ya no se responde
 * ninguno como parte del diagnóstico (@DIAG-1.1). Un reservado no es del diagnóstico aunque esté
 * marcado para él (@MAST-8.1), y se responde una sola vez (@MAST-8.5).
 */
function motivoParaNoResponder(
  situacion: Situacion,
  item: ItemValidado,
  contexto: ContextoRespuesta,
): string | undefined {
  const motivoDelDiagnostico = motivoDeLaRegla(
    situacion.estado,
    contexto === 'diagnostico' ? 'en_el_diagnostico' : 'tras_el_diagnostico',
  );
  if (motivoDelDiagnostico !== undefined) {
    return motivoDelDiagnostico;
  }
  if (contexto === 'diagnostico' && (!item.diagnostico || esReservado(item))) {
    return `El ítem ${item.id} no forma parte del diagnóstico.`;
  }
  if (esReservado(item) && situacion.estado.respuestas.ultimoIntentoDeCadaItem().has(item.id)) {
    return `El ítem ${item.id} ya se ha presentado: es un caso nuevo y se presenta una sola vez.`;
  }
  return undefined;
}

export function itemQueSePuedeResponder(situacion: Situacion, peticion: PeticionItem): Resultado<ItemValidado> {
  const item = buscarItem(situacion, peticion.item);
  if (item === undefined) {
    return rechazar(`No existe el ítem ${peticion.item}.`);
  }
  const motivo = motivoParaNoResponder(situacion, item, peticion.contexto);
  return motivo === undefined ? aceptar(item) : rechazar(motivo);
}

/**
 * El contexto decide si el ítem se puede responder, pero no cómo se ve: se presenta igual en la
 * práctica, en los repasos y en las pruebas de retención (@RECU-4.1). El ítem que se presenta queda
 * en curso (`marcarEnCurso`): hasta su feedback no se abre su fuente (@MATE-7.1).
 */
export function presentarItem(entorno: Entorno, peticion: PeticionItem): Resultado<ItemPresentado> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const item = itemQueSePuedeResponder(situacion, peticion);
    if (!item.ok) {
      return item;
    }
    // Solo si se acepta: un rechazo no presenta nada, así que tampoco deja nada en curso.
    situacion.estado.respuestas.marcarEnCurso(item.valor.id);
    return aceptar(presentar(item.valor));
  });
}

/**
 * Corrige la respuesta con lo que el ítem da por bueno. Un ítem numérico (su respuesta lleva `valor`) se
 * corrige con `falloNumerico` y con el margen del parámetro `tolerancia_numerica_relativa`, que se lee
 * solo para esos ítems; el resto, con `esCorrecta`. `numerico` solo viene si el ítem es numérico y la
 * respuesta falla: es lo que el feedback añade tal cual (@RECU-5.11).
 */
function corregir(
  entorno: Entorno,
  respuesta: string,
  esperada: ItemCerrado['respuesta'],
): { readonly correcta: boolean; readonly numerico?: FalloNumerico } {
  // `valor` solo está en la respuesta numérica; comprobarlo estrecha el tipo para poder llamar a `falloNumerico`.
  if ('valor' in esperada) {
    // El parámetro se lee aquí y no antes: un ítem que no es numérico no depende de él.
    const tolerancia = parametroNumerico(entorno.dependencias.leerParametros(), 'tolerancia_numerica_relativa');
    const fallo = falloNumerico(respuesta, esperada, tolerancia);
    // Sin fallo no hay clave `numerico`: el feedback de un acierto no lleva nada que corregir (@RECU-5.11).
    return fallo === undefined ? { correcta: true } : { correcta: false, numerico: fallo };
  }
  return { correcta: esCorrecta(respuesta, esperada) };
}

/**
 * Guarda la respuesta sin corregirla: la corrección llega después de declarar la confianza. Un reintento
 * no la pide: se corrige y se registra ya, sin confianza, y el feedback sale con la respuesta (@RECU-6.3).
 */
export function responderItem(entorno: Entorno, peticion: PeticionRespuesta): Resultado<RespuestaRecogida> {
  return enDominio<RespuestaRecogida>(entorno, peticion.dominio, (situacion) => {
    const item = itemQueSePuedeResponder(situacion, peticion);
    if (!item.ok) {
      return item;
    }
    if (esAbierto(item.valor)) {
      return rechazar(SE_RESPONDE_COMO_ABIERTA(item.valor.id));
    }
    const fecha = entorno.dependencias.reloj.ahora();
    if (peticion.contexto === 'reintento') {
      const respuesta = { item: item.valor, fecha, contexto: peticion.contexto, respuesta: peticion.respuesta };
      return aceptar({ esperandoConfianza: false, feedback: corregirYRegistrar(entorno, situacion, respuesta) });
    }
    situacion.estado.respuestas.guardarRespuesta(item.valor.id, {
      fecha,
      contexto: peticion.contexto,
      respuesta: peticion.respuesta,
    });
    return aceptar({ esperandoConfianza: true });
  });
}

/** Una respuesta lista para corregir, con la fecha y el contexto en que se respondió. */
interface RespuestaACorregir extends RespuestaPendiente {
  readonly item: ItemCerrado;
  /** Solo si se pidió: un reintento no la pide (@RECU-6.3). */
  readonly confianza?: number;
}

/** Un intento ya corregido, listo para registrar: del ítem, con la fecha y el contexto en que se respondió. */
export interface IntentoCorregido {
  readonly item: ItemValidado;
  readonly fecha: Date;
  readonly contexto: ContextoRespuesta;
  readonly correcta: boolean;
  /** Solo si se pidió: un reintento no la pide (@RECU-6.3). */
  readonly confianza?: number;
}

/**
 * Registra el intento, lo cuenta en la sesión en curso (RECU-6) y programa su repaso (PLAN). Lo comparten los
 * ítems cerrados y las preguntas abiertas (RECU-7.5): un intento es el mismo, lo corrija el contenido o la IA.
 * El intento de un reservado se registra como `transferencia`, sea cual sea el contexto en que se
 * respondió (@MAST-8.4, @INTE-5.4). La sesión que queda y el repaso que deja el intento se calculan antes
 * de tocar el estado, para que un parámetro que falte no deje el intento registrado y la sesión o el
 * repaso sin cambiar.
 */
export function registrarIntento(entorno: Entorno, situacion: Situacion, corregido: IntentoCorregido): void {
  const { item } = corregido;
  const intento: IntentoNuevo = sinIndefinidos({
    fecha: corregido.fecha,
    contexto: esReservado(item) ? 'transferencia' : corregido.contexto,
    item: item.id,
    objetivo: item.objetivo,
    correcta: corregido.correcta,
    confianza: corregido.confianza,
  });
  const sesion = sesionTrasElIntento(entorno, situacion.estado.sesion.enCurso, intento);
  const repaso = repasoTrasElIntento(entorno, situacion, { intento, item });
  registrarIntentoYReevaluar(entorno, situacion, intento);
  situacion.estado.sesion.cambiar(sesion);
  if (repaso !== undefined) {
    situacion.estado.repasos.programar(item.id, repaso);
  }
}

/**
 * Corrige la respuesta comparándola con el contenido, registra el intento (`registrarIntento`) y devuelve
 * el feedback. El feedback sale siempre, acierte o falle (@RECU-2.1), y su explicación es el `feedback`
 * del autor tal cual (@RECU-2.2); en un ítem numérico fallado dice además qué parte falla (@RECU-5.11);
 * en un reintento es el mismo (@RECU-6.3).
 */
function corregirYRegistrar(entorno: Entorno, situacion: Situacion, respuesta: RespuestaACorregir): Feedback {
  const { item } = respuesta;
  const correccion = corregir(entorno, respuesta.respuesta, item.respuesta);
  registrarIntento(
    entorno,
    situacion,
    sinIndefinidos({
      item,
      fecha: respuesta.fecha,
      contexto: respuesta.contexto,
      correcta: correccion.correcta,
      confianza: respuesta.confianza,
    }),
  );
  return { ...correccion, respuestaCorrecta: respuestaMostrada(item.respuesta), explicacion: item.feedback };
}

/** La escala de `escala_confianza`; falla si el parámetro falta o no lleva `minimo` y `maximo` numéricos. */
function escalaDeConfianza(entorno: Entorno): EscalaDeConfianza {
  const valor: unknown = entorno.dependencias.leerParametros()['escala_confianza']?.valor;
  const { minimo, maximo, unidad } = (typeof valor === 'object' && valor !== null ? valor : {}) as Record<
    string,
    unknown
  >;
  if (typeof minimo !== 'number' || typeof maximo !== 'number') {
    throw new Error('El parámetro «escala_confianza» de config/parametros/ falta o no lleva «minimo» y «maximo»');
  }
  return typeof unidad === 'string' ? { minimo, maximo, unidad } : { minimo, maximo };
}

/**
 * El rechazo de una confianza fuera de la escala configurada (@CALI-1.2), o `undefined` si cabe. Lo comparten
 * `declararConfianza` y `declararConfianzaEnPreguntaAbierta`: la regla vive en un solo sitio.
 */
export function rechazoDeConfianzaFueraDeEscala(entorno: Entorno, confianza: number): Resultado<never> | undefined {
  const escala = escalaDeConfianza(entorno);
  if (confianzaEnLaEscala(confianza, escala)) return undefined;
  const unidad = escala.unidad === undefined ? '' : ` ${escala.unidad}`;
  return rechazar(`La confianza va de ${String(escala.minimo)} a ${String(escala.maximo)}${unidad}.`);
}

/**
 * Corrige la respuesta pendiente y registra el intento con la confianza declarada. La confianza no
 * cambia la corrección (@DIAG-1.2) ni cuenta para el dominio: solo se guarda (@MAST-3.1). Una fuera de la
 * escala configurada se rechaza y la respuesta sigue pendiente (@CALI-1.2). Un reservado se gasta al declarar
 * la confianza, no al presentarlo (@MAST-8.6).
 */
export function declararConfianza(entorno: Entorno, peticion: PeticionConfianza): Resultado<Feedback> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const pendiente = situacion.estado.respuestas.respuestaPendiente(peticion.item);
    const item = buscarItem(situacion, peticion.item);
    if (pendiente === undefined || item === undefined) {
      return rechazar(`Primero hay que responder el ítem ${peticion.item}.`);
    }
    if (esAbierto(item)) {
      return rechazar(SE_RESPONDE_COMO_ABIERTA(item.id));
    }
    const fueraDeEscala = rechazoDeConfianzaFueraDeEscala(entorno, peticion.confianza);
    if (fueraDeEscala !== undefined) return fueraDeEscala;
    return aceptar(corregirYRegistrar(entorno, situacion, { ...pendiente, item, confianza: peticion.confianza }));
  });
}
