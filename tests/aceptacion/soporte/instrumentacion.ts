import type { ContextoRespuesta } from '../../../src/aplicacion/comun/sesiones.ts';
import { dominarObjetivo, problemasIntercalables, responder } from './acciones.ts';
import { presente } from './comprobar.ts';
import { hayResultado, pedirEtapa, plan, recuperar, responderEnLaPrueba } from './experimento.ts';
import { estadoDeLaEtiqueta } from './experimento-resultado.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { anotarAntesDeAbrir, pantallasVistas, verLaPantalla } from './pantalla-de-calibracion.ts';
import { responderReintento } from './reintentos.ts';

// Cómo se llega a responder un ítem en cada contexto de respuestas.csv (INST-1.3).

const DIAS_HASTA_EL_REPASO = 8;
const ITEM_DE_PRUEBA = 'I1';
const OBJETIVO_DE_PRUEBA = 'O1';
const MS_DE_ESTUDIO = 1000;
const CONFIANZA_EN_LA_PRUEBA = 50;

/** Una frase de la columna «dónde» del escenario y lo que hace la persona para responder un ítem ahí. */
export interface DondeResponde {
  readonly frase: string;
  /** Falso solo en el diagnóstico: antes de hacerlo no hay diagnóstico previo y lo hace el propio paso. */
  readonly diagnosticoPrevio: boolean;
  /** Deja respondido un ítem; el contexto de su fila de respuestas.csv lo comprueba el «Entonces». */
  readonly responder: (actual: Mundo) => void;
}

/** La persona responde un ítem acertado con ese contexto, sin más preparación. */
function enElContexto(contexto: ContextoRespuesta): DondeResponde['responder'] {
  return (actual) => {
    actual.contenido().asegurarItem(ITEM_DE_PRUEBA);
    responder(actual, { item: ITEM_DE_PRUEBA, correcta: true, contexto });
  };
}

function enElDiagnostico(actual: Mundo): void {
  actual.contenido().agregarItem({ id: ITEM_DE_PRUEBA, objetivo: OBJETIVO_DE_PRUEBA, diagnostico: true });
  aceptado(actual.listo().abrirDominio({ dominio: actual.dominio }));
  responder(actual, { item: ITEM_DE_PRUEBA, correcta: true, contexto: 'diagnostico' });
}

function enUnRepaso(actual: Mundo): void {
  enElContexto('practica')(actual);
  actual.reloj.avanzarDias(DIAS_HASTA_EL_REPASO);
  responder(actual, { item: ITEM_DE_PRUEBA, correcta: true, contexto: 'repaso' });
}

/** Un problema intercalable de la mezcla; el reservado es de otra categoría con grupo y no lo practica nadie. */
function enUnaSesionIntercalada(reservado: boolean): DondeResponde['responder'] {
  return (actual) => {
    const contenido = actual.contenido();
    contenido.asegurarItemsPorObjetivo(1);
    contenido.hacerIntercalables(1);
    const problema = presente(
      reservado ? contenido.agregarReservadosIntercalables(1)[0] : problemasIntercalables(actual)[0],
      'un problema para la sesión intercalada',
    );
    responder(actual, { item: problema.id, correcta: true, contexto: 'intercalado' });
  };
}

/** El objetivo se domina y, pasado el plazo, la prueba de retención incluye un ítem suyo, reservado o no. */
function enUnaPruebaDeRetencion(reservado: boolean): DondeResponde['responder'] {
  return (actual) => {
    const contenido = actual.contenido();
    contenido.asegurarItemsPorObjetivo(1);
    if (reservado) {
      contenido.agregarItems(OBJETIVO_DE_PRUEBA, 1, { reservado: true });
    }
    dominarObjetivo(actual, OBJETIVO_DE_PRUEBA);
    actual.reloj.avanzarDias(DIAS_HASTA_EL_REPASO);
    const deLaPrueba = reservado ? contenido.reservados(OBJETIVO_DE_PRUEBA) : contenido.itemsDe(OBJETIVO_DE_PRUEBA);
    const item = presente(deLaPrueba[0], 'un ítem para la prueba de retención');
    responder(actual, { item: item.id, correcta: true, contexto: 'retencion' });
  };
}

/** La persona falla el ítem y, en la misma sesión, la aplicación se lo vuelve a presentar y lo acierta. */
function enUnReintento(actual: Mundo): void {
  actual.contenido().asegurarItem(ITEM_DE_PRUEBA);
  responder(actual, { item: ITEM_DE_PRUEBA, correcta: false });
  responderReintento(actual, { item: ITEM_DE_PRUEBA, correcta: true });
}

function enElEstudioDeLaMitadRecuperada(actual: Mundo): void {
  actual.contenido().asegurarItem(ITEM_DE_PRUEBA);
  recuperar(actual, { item: ITEM_DE_PRUEBA, ms: MS_DE_ESTUDIO });
}

function enLaPruebaDeUnExperimento(actual: Mundo): void {
  actual.contenido().asegurarItem(ITEM_DE_PRUEBA);
  responderEnLaPrueba(actual, { item: ITEM_DE_PRUEBA, correcta: true, confianza: CONFIANZA_EN_LA_PRUEBA });
}

/** Las 12 filas del esquema de INST-1.3, en el orden del escenario. */
export const DONDE_SE_RESPONDE: readonly DondeResponde[] = [
  { frase: 'en el diagnóstico', diagnosticoPrevio: false, responder: enElDiagnostico },
  { frase: 'en una sesión de práctica', diagnosticoPrevio: true, responder: enElContexto('practica') },
  { frase: 'en un repaso programado', diagnosticoPrevio: true, responder: enUnRepaso },
  {
    frase: 'no reservado en una sesión intercalada',
    diagnosticoPrevio: true,
    responder: enUnaSesionIntercalada(false),
  },
  { frase: 'en una prueba de retención', diagnosticoPrevio: true, responder: enUnaPruebaDeRetencion(false) },
  // Exploración y prepregunta son de AYUD y sus pasos aún no existen: la aplicación recibe el contexto, como la interfaz.
  { frase: 'en un intento de exploración', diagnosticoPrevio: true, responder: enElContexto('exploracion') },
  { frase: 'en una prepregunta', diagnosticoPrevio: true, responder: enElContexto('prepregunta') },
  { frase: 'en un reintento de la misma sesión', diagnosticoPrevio: true, responder: enUnReintento },
  {
    frase: 'reservado de tipo «problema» en una sesión intercalada',
    diagnosticoPrevio: true,
    responder: enUnaSesionIntercalada(true),
  },
  { frase: 'reservado en una prueba de retención', diagnosticoPrevio: true, responder: enUnaPruebaDeRetencion(true) },
  {
    frase: 'en el estudio de la mitad recuperada de un experimento',
    diagnosticoPrevio: true,
    responder: enElEstudioDeLaMitadRecuperada,
  },
  { frase: 'en la prueba de un experimento', diagnosticoPrevio: true, responder: enLaPruebaDeUnExperimento },
];

// Las tarjetas que la persona abre y su registro (INST-1.12 a INST-1.14).

/**
 * La persona abre la tarjeta de un ítem, en el instante dicho si lo hay. Con un resultado de experimento que
 * enseñar (CALI-11.9), la tarjeta es la de ese resultado y no la del bucle; si no, la primera vez antes ve la pantalla del bucle.
 */
export function abrirLaTarjeta(actual: Mundo, peticion: { readonly item: string; readonly en?: Date }): void {
  actual.listo();
  if (peticion.en !== undefined) {
    actual.reloj.fijar(peticion.en);
  }
  if (!hayResultado(actual) && pantallasVistas(actual).length === 0) {
    verLaPantalla(actual, false);
  }
  anotarAntesDeAbrir(actual);
  actual.ultimoResultado = actual.aplicacion().abrirTarjeta({ dominio: actual.dominio, item: peticion.item });
}

/** El experimento terminado de O2 enseña una tarjeta de ese ítem y estado, que no es la de un bucle. */
export function conTarjetaEnElResultado(actual: Mundo, peticion: { item: string; etiqueta: string }): void {
  const datos = plan(actual);
  datos.lugares.set(peticion.item, 'cualquiera');
  if (estadoDeLaEtiqueta(peticion.etiqueta) === 'fallada_en_la_prueba') {
    datos.fallan.add(peticion.item);
  }
  pedirEtapa(actual, 'terminado');
}
