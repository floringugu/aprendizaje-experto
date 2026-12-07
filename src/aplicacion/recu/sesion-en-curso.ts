// La sesión en curso de cada dominio y lo que queda por presentar de ella, con los ítems que vuelven
// (RECU-6). Se guarda al iniciarla, cambia con cada intento registrado y se olvida al terminarla o al
// iniciar otra: lo que queda por volver no pasa a la siguiente (@RECU-6.7).
//
// El reintento no se comprueba contra la sesión: un ítem se puede responder como `reintento` aunque no
// le toque volver, y entonces se registra sin cambiar la sesión. Lo hacen así los escenarios de otras
// áreas que solo necesitan un intento con ese contexto (MAST-1.8, PLAN-1.5).
import type { EntradaInicial } from '../../dominio/recu/reintentos.ts';
import {
  colaInicial,
  colaTrasNoContar,
  colaTrasResponder,
  esEjemploPendiente,
  esAutoexplicacionPendiente,
  esInstruccionPendiente,
} from '../../dominio/recu/reintentos.ts';
import { loQueQuedaDelDiagnostico } from '../diag/diagnostico.ts';
import type { Entorno } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import type { IntentoNuevo } from '../diag/estado-respuestas.ts';
import type { SesionEnCurso } from './estado-sesion.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import { diagnosticoPendiente, enDominioSegunLaRegla } from '../diag/regla-del-diagnostico.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';
import type { EjemploPresentado, ElementoSesion, Sesion } from '../comun/sesiones.ts';
import { QUE_HACE_CADA_CONTEXTO } from '../comun/sesiones.ts';

const SIN_SESION = 'No hay ninguna sesión en curso.';

/** La sesión recién iniciada, con todo por presentar en su orden y ningún ítem que vuelva todavía. */
export function sesionEnCursoDe(sesion: Sesion): SesionEnCurso {
  const entradas = sesion.elementos.flatMap((elemento): EntradaInicial[] => {
    switch (elemento.tipo) {
      case 'item':
        return [elemento.item.id];
      case 'ejemplo':
        return [{ ejemplo: elemento.ejemplo.id }];
      case 'instruccion':
        return [{ instruccion: elemento.instruccion.objetivo }];
      case 'autoexplicacion':
        return [{ autoexplicacion: elemento.objetivo }];
      default:
        return [];
    }
  });
  return { sesion, cola: colaInicial(entradas) };
}

type ElementoItem = Extract<ElementoSesion, { tipo: 'item' }>;
type ElementoInstruccion = Extract<ElementoSesion, { tipo: 'instruccion' }>;
type ElementoAutoexplicacion = Extract<ElementoSesion, { tipo: 'autoexplicacion' }>;

/**
 * Lo que queda en la cola, cada cosa tal como se presentó al iniciar la sesión: los ítems, con su `previo`
 * y con `reintento` los que vuelven, los ejemplos que aún no se han estudiado, las instrucciones y las autoexplicaciones
 * que aún no se han escrito. Un ítem
 * y un ejemplo pueden llevar el mismo id, y por eso se buscan aparte.
 */
function elementosPorPresentar({ sesion, cola }: SesionEnCurso): readonly ElementoSesion[] {
  const items = new Map<string, ElementoItem>();
  const ejemplos = new Map<string, EjemploPresentado>();
  const instrucciones = new Map<string, ElementoInstruccion>();
  const autoexplicaciones = new Map<string, ElementoAutoexplicacion>();
  sesion.elementos.forEach((elemento) => {
    if (elemento.tipo === 'item') {
      items.set(elemento.item.id, elemento);
    } else if (elemento.tipo === 'ejemplo') {
      ejemplos.set(elemento.ejemplo.id, elemento.ejemplo);
    } else if (elemento.tipo === 'instruccion') {
      instrucciones.set(elemento.instruccion.objetivo, elemento);
    } else {
      autoexplicaciones.set(elemento.objetivo, elemento);
    }
  });
  return cola.pendientes.flatMap((pendiente): ElementoSesion[] => {
    if (esEjemploPendiente(pendiente)) {
      const ejemplo = ejemplos.get(pendiente.ejemplo);
      return ejemplo === undefined ? [] : [{ tipo: 'ejemplo', ejemplo }];
    }
    if (esInstruccionPendiente(pendiente)) {
      const instruccion = instrucciones.get(pendiente.instruccion);
      return instruccion === undefined ? [] : [instruccion];
    }
    if (esAutoexplicacionPendiente(pendiente)) {
      const autoexplicacion = autoexplicaciones.get(pendiente.autoexplicacion);
      return autoexplicacion === undefined ? [] : [autoexplicacion];
    }
    const elemento = items.get(pendiente.item);
    if (elemento === undefined) {
      return [];
    }
    // `reintento: undefined` no vale con `exactOptionalPropertyTypes`: la propiedad solo está si vuelve.
    return [pendiente.reintento ? { ...elemento, reintento: true } : elemento];
  });
}

/**
 * Mientras el diagnóstico está pendiente, la sesión en curso es él: sus ítems sin responder, y ninguno
 * vuelve (@RECU-6.8). Después, la última sesión iniciada: lo que queda en su cola, en orden, que son sus
 * ítems por presentar, con los que vuelven marcados con `reintento` (@RECU-6.1), y sus ejemplos resueltos,
 * que siguen ahí hasta que la persona los estudie (`estudiarEjemplo`, AYUD). Sin ninguna sesión en curso, rechaza.
 */
export function consultarSesion(entorno: Entorno, peticion: PeticionDominio): Resultado<Sesion> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    if (diagnosticoPendiente(situacion.estado)) {
      return aceptar(loQueQuedaDelDiagnostico(situacion));
    }
    const sesionActual = situacion.estado.sesion.enCurso;
    if (sesionActual === undefined) {
      return rechazar(SIN_SESION);
    }
    const { tipo, intercalada } = sesionActual.sesion;
    return aceptar({ tipo, intercalada, elementos: elementosPorPresentar(sesionActual) });
  });
}

/**
 * La persona deja la sesión en curso, aunque queden ítems por volver (@RECU-6.7). Rechaza mientras el
 * diagnóstico está pendiente, que no se deja así, y si no hay ninguna sesión en curso.
 */
export function terminarSesion(entorno: Entorno, peticion: PeticionDominio): Resultado<null> {
  return enDominioSegunLaRegla(entorno, { dominio: peticion.dominio, lado: 'tras_el_diagnostico' }, ({ estado }) => {
    if (estado.sesion.enCurso === undefined) {
      return rechazar(SIN_SESION);
    }
    estado.sesion.cambiar(undefined);
    return aceptar(null);
  });
}

/**
 * La sesión en curso tras una respuesta que no cuenta: una pregunta abierta con la nota dudosa, o que la IA no
 * pudo corregir. El ítem sale de la cola como tras un intento, pero no vuelve ni suma aciertos (@RECU-7.6,
 * @RECU-7.8). Sin sesión en curso, o en un contexto que no es de una sesión, no cambia nada.
 */
export function sesionTrasNoContar(
  sesionActual: SesionEnCurso | undefined,
  respuesta: Pick<IntentoNuevo, 'item' | 'contexto'>,
): SesionEnCurso | undefined {
  const clase = QUE_HACE_CADA_CONTEXTO[respuesta.contexto].clase;
  if (sesionActual === undefined || clase === undefined) {
    return sesionActual;
  }
  return { ...sesionActual, cola: colaTrasNoContar(sesionActual.cola, respuesta.item, clase === 'reintento') };
}

/**
 * La sesión en curso tal como queda tras el intento, sin guardarla: quien registra el intento la guarda
 * después, y así lo que puede fallar (leer la configuración) va antes de tocar el estado. Lee
 * `items_entre_intento_y_reintento` y `aciertos_para_cerrar_item_en_sesion` en cada intento que cuenta,
 * para que un cambio en la configuración cuente enseguida (@RECU-6.9), y solo entonces: sin sesión en
 * curso, o con un intento que no cuenta, no los lee ni cambia nada.
 */
export function sesionTrasElIntento(
  entorno: Entorno,
  sesionActual: SesionEnCurso | undefined,
  intento: Pick<IntentoNuevo, 'item' | 'contexto' | 'correcta'>,
): SesionEnCurso | undefined {
  const clase = QUE_HACE_CADA_CONTEXTO[intento.contexto].clase;
  if (sesionActual === undefined || clase === undefined) {
    return sesionActual;
  }
  const parametros = entorno.dependencias.leerParametros();
  const reglas = {
    separacion: parametroNumerico(parametros, 'items_entre_intento_y_reintento'),
    aciertosParaCerrar: parametroNumerico(parametros, 'aciertos_para_cerrar_item_en_sesion'),
  };
  const respuesta = { item: intento.item, correcta: intento.correcta, clase };
  return { sesion: sesionActual.sesion, cola: colaTrasResponder(sesionActual.cola, respuesta, reglas) };
}
