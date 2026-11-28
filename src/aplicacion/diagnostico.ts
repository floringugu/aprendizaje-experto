import type { EntradaDiagnostico } from '../dominio/diagnostico.ts';
import { evaluarDiagnostico, pasosRetiradosIniciales, problemasIntercalables } from '../dominio/diagnostico.ts';
import { sinReservados } from '../dominio/transferencia.ts';
import { intercalarPorTurnos } from '../dominio/turnos.ts';
import type { ContenidoDominio, ItemContenido } from './contenido.ts';
import { itemsDelObjetivo } from './contenido.ts';
import type { AperturaDominio, ResultadoDiagnostico } from './dominio.ts';
import type { Entorno, Situacion } from './estado.ts';
import { diagnosticoPendiente, enDominio, MOTIVO_DIAGNOSTICO_TERMINADO } from './estado.ts';
import { parametroNumerico } from './parametros.ts';
import type { PeticionDominio } from './peticiones.ts';
import { presentar } from './presentacion.ts';
import type { ParametrosJson } from './puertos.ts';
import type { Resultado } from './resultado.ts';
import { aceptar, rechazar } from './resultado.ts';
import type { Sesion } from './sesiones.ts';

/**
 * Solo los ítems que el autor marcó para el diagnóstico, en el orden del contenido. Un reservado no
 * entra aunque esté marcado: solo se presenta donde se mide la transferencia (@MAST-8.1).
 */
function itemsDeDiagnostico(contenido: ContenidoDominio): readonly ItemContenido[] {
  return sinReservados(contenido.items).filter((item) => item.diagnostico);
}

/**
 * Solo ítems, sin ejemplos resueltos ni preguntas sobre lo que la persona cree saber (@DIAG-1.2), y
 * mezclados por turnos entre objetivos para que el orden no delate el tipo de problema (@DIAG-1.3).
 */
function sesionDeDiagnostico(contenido: ContenidoDominio): Sesion {
  const items = itemsDeDiagnostico(contenido);
  const porObjetivo = contenido.objetivos.map((objetivo) => itemsDelObjetivo(items, objetivo.id));
  return {
    tipo: 'diagnostico',
    intercalada: false,
    elementos: intercalarPorTurnos(porObjetivo).map((item) => ({ tipo: 'item', item: presentar(item) })),
  };
}

/**
 * Lo que queda del diagnóstico pendiente: sus ítems sin responder, en el mismo orden. Un ítem fallado no
 * vuelve, porque el diagnóstico mide y no enseña (@RECU-6.8).
 */
export function loQueQuedaDelDiagnostico(situacion: Situacion): Sesion {
  const sesion = sesionDeDiagnostico(situacion.contenido);
  const respondidos = situacion.estado.respuestas.ultimoIntentoDeCadaItem('diagnostico');
  const elementos = sesion.elementos.filter(
    (elemento) => elemento.tipo === 'item' && !respondidos.has(elemento.item.id),
  );
  return { ...sesion, elementos };
}

/** Al abrir un dominio nuevo, lo primero es el diagnóstico (@DIAG-1.1). */
export function abrirDominio(entorno: Entorno, peticion: PeticionDominio): Resultado<AperturaDominio> {
  return enDominio<AperturaDominio>(entorno, peticion.dominio, ({ contenido, estado }) => {
    if (!diagnosticoPendiente(estado)) {
      return aceptar({ diagnosticoPendiente: false });
    }
    return aceptar({ diagnosticoPendiente: true, diagnostico: sesionDeDiagnostico(contenido) });
  });
}

function entradaDelDiagnostico(situacion: Situacion, parametros: ParametrosJson): EntradaDiagnostico {
  const { contenido, estado } = situacion;
  const items = itemsDeDiagnostico(contenido);
  return {
    objetivos: contenido.objetivos.map((objetivo) => ({
      id: objetivo.id,
      items: itemsDelObjetivo(items, objetivo.id).map((item) => item.id),
    })),
    problemasIntercalables: problemasIntercalables(items, contenido.categorias),
    respuestas: estado.respuestas.ultimoIntentoDeCadaItem('diagnostico'),
    umbralDominio: parametroNumerico(parametros, 'umbral_dominio'),
  };
}

/** Los pasos que el diagnóstico retira de los ejemplos resueltos de cada objetivo (@DIAG-2.5). */
function pasosRetiradosTrasDiagnostico(
  contenido: ContenidoDominio,
  resultado: ResultadoDiagnostico,
): ReadonlyMap<string, number> {
  return new Map(
    contenido.objetivos.map((objetivo) => {
      const dominado = resultado.objetivosDominados.includes(objetivo.id);
      const pasosDeCadaEjemplo = objetivo.ejemplos_resueltos.map((ejemplo) => ejemplo.pasos.length);
      return [objetivo.id, pasosRetiradosIniciales(dominado, pasosDeCadaEjemplo)];
    }),
  );
}

/** El acierto de cada objetivo que el diagnóstico deja dominado. */
function aciertoDeLosDominados(resultado: ResultadoDiagnostico): ReadonlyMap<string, number> {
  const aciertos = Object.entries(resultado.aciertoPorObjetivo);
  return new Map(aciertos.filter(([objetivo]) => resultado.objetivosDominados.includes(objetivo)));
}

/**
 * Deja lo que decide el diagnóstico en el estado: olvida lo que estaba en curso (una respuesta sin
 * confianza ya no cuenta), registra la fase y los objetivos dominados con la fecha de hoy y fija los
 * pasos retirados de cada objetivo.
 */
function cerrarDiagnostico(situacion: Situacion, resultado: ResultadoDiagnostico, fecha: Date): void {
  const { estado } = situacion;
  estado.respuestas.olvidarLoQueEstaEnCurso();
  estado.avance.cambiarFase(fecha, resultado.fase);
  aciertoDeLosDominados(resultado).forEach((acierto, objetivo) => {
    estado.avance.cambiarDominado({ fecha, objetivo, dominado: true, acierto });
  });
  estado.ayuda.fijar(pasosRetiradosTrasDiagnostico(situacion.contenido, resultado));
}

/**
 * Corrige el diagnóstico con el último intento de cada ítem y deja a la persona en su fase y su ruta.
 * Si la persona deja algún ítem de un objetivo sin responder, ese objetivo no tiene acierto medido y
 * no queda dominado. La fase y los objetivos dominados se registran con la fecha de hoy, como
 * cualquier otro cambio, así que las pruebas de retención de esos objetivos se cuentan desde hoy.
 */
export function terminarDiagnostico(entorno: Entorno, peticion: PeticionDominio): Resultado<ResultadoDiagnostico> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    if (!diagnosticoPendiente(situacion.estado)) {
      return rechazar(MOTIVO_DIAGNOSTICO_TERMINADO);
    }
    const resultado = evaluarDiagnostico(entradaDelDiagnostico(situacion, entorno.dependencias.leerParametros()));
    cerrarDiagnostico(situacion, resultado, entorno.dependencias.reloj.ahora());
    return aceptar(resultado);
  });
}
