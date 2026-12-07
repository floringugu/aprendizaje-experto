import { describe, expect, it } from 'vitest';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { empezarExamenFinal } from '../../../../src/aplicacion/tare/escribir-examen.ts';
import { conExamenRespondido, EXAMEN_CON_ABIERTAS, niveles } from './correccion-auxiliar.ts';
import {
  DOMINIO,
  FIN_DEL_EXAMEN,
  INICIO,
  UN_MINUTO,
  dominarTodos,
  prepararExamen,
  type Preparado,
} from './preparacion-examen.ts';

// Un examen que se entrega solo al acabarse el tiempo con abiertas respondidas espera a la IA (TARE-2.10, TARE-4):
// mientras tanto no es un entregado, y `corregirExamenFinalPendiente` lo corrige al volver a abrir la aplicación.

const PETICION = { dominio: DOMINIO };
const MAS_TARDE = new Date(FIN_DEL_EXAMEN.getTime() + 60 * UN_MINUTO);

/**
 * Un examen empezado en `INICIO` con la cerrada P1 acertada y la abierta P4 respondida (la P5 sin responder), con el
 * reloj en el instante del fin: la primera llamada que se haga lo entrega por tiempo.
 */
function conExamenAcabado(parametros: ParametrosJson = {}): Preparado {
  const preparado = conExamenRespondido(['P4'], parametros);
  preparado.fijarAhora(FIN_DEL_EXAMEN);
  return preparado;
}

describe('un examen entregado por tiempo con abiertas respondidas espera a la IA', () => {
  it('@TARE-2.10 queda por corregir, con la fecha del fin y sus respuestas, y no entre los entregados', () => {
    const { casos, estado } = conExamenAcabado();
    casos.consultarExamenFinal(PETICION);
    expect(estado.examen.enCurso).toBeUndefined();
    expect(estado.examen.entregados).toStrictEqual([]);
    expect(estado.examen.porCorregir).toStrictEqual({
      examen: EXAMEN_CON_ABIERTAS,
      empezadoEn: INICIO,
      respuestas: new Map([
        ['P1', 'b'],
        ['P4', 'Respuesta a P4'],
      ]),
      entregadoEn: FIN_DEL_EXAMEN,
    });
  });

  it('@TARE-2.10 dejarlo por corregir es un cambio más, que se guarda: no se corrige ni se entrega nada', () => {
    const { casos, estado, ia } = conExamenAcabado();
    const antes = estado.examen.cambios;
    casos.consultarExamenFinal(PETICION);
    casos.consultarExamenFinal(PETICION);
    expect(estado.examen.cambios).toBe(antes + 1);
    expect(ia.correcciones).toHaveLength(0);
  });

  it('@TARE-2.10 con solo cerradas respondidas se entrega ya, sin esperar: no hay nada que corregir con la IA', () => {
    const { casos, estado } = conExamenAcabado();
    estado.examen.restaurar(
      { examen: EXAMEN_CON_ABIERTAS, empezadoEn: INICIO, respuestas: new Map([['P1', 'b']]) },
      [],
    );
    casos.consultarExamenFinal(PETICION);
    expect(estado.examen.porCorregir).toBeUndefined();
    expect(estado.examen.entregados).toHaveLength(1);
  });

  it('@TARE-2.10 consultarExamenFinal dice que se entregó, cuántas respondió y que se está corrigiendo', () => {
    const { casos } = conExamenAcabado();
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: true, respuestas: 2, sinResponder: 1, corrigiendo: true }),
    );
  });

  it('@TARE-2.10 consultarResultadoExamenFinal da `corrigiendo`, sin aprobar ni objetivos fallados, y cuenta lo ya corregido', () => {
    const { casos } = conExamenAcabado();
    expect(casos.consultarResultadoExamenFinal(PETICION)).toStrictEqual(
      aceptar({
        corrigiendo: true,
        aprobado: false,
        // P1 acertada y P5 sin responder (fallada); la abierta P4, que espera a la IA, no cuenta todavía.
        acierto: { acertadas: 1, cuentan: 2 },
        aciertoParaAprobar: 70,
        preguntas: [
          { id: 'P1', objetivo: 'O1', tipo: 'cerrada', resultado: 'acertada', respondida: true },
          { id: 'P4', objetivo: 'O2', tipo: 'abierta', resultado: 'corrigiendo', respondida: true },
          { id: 'P5', objetivo: 'O3', tipo: 'abierta', resultado: 'fallada', respondida: false },
        ],
        objetivosFallados: [],
      }),
    );
  });

  it('@TARE-2.10 un examen por corregir no cambia el estado de los objetivos: ninguno deja de estar dominado', () => {
    const { casos, estado } = conExamenAcabado();
    dominarTodos(estado);
    casos.consultarResultadoExamenFinal(PETICION);
    expect([...estado.avance.dominados]).toStrictEqual(['O1', 'O2', 'O3']);
  });

  it('@TARE-2.10 responder y entregar rechazan: ya no hay examen en curso', async () => {
    const { casos } = conExamenAcabado();
    const sinExamen = rechazar('No hay ningún examen final en curso: empieza uno desde el dominio.');
    expect(casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'P5', respuesta: 'b' })).toStrictEqual(
      sinExamen,
    );
    expect(await casos.entregarExamenFinal(PETICION)).toStrictEqual(sinExamen);
  });

  it('@TARE-2.10 no se empieza otro examen mientras el anterior se corrige, y la IA no recibe ninguna petición', async () => {
    const { entorno, estado, ia } = conExamenAcabado();
    dominarTodos(estado);
    ia.respuestaExamen = null;
    const resultado = await empezarExamenFinal(entorno, PETICION);
    expect(resultado).toStrictEqual(
      rechazar('El examen final anterior aún se está corrigiendo: espera a su resultado.'),
    );
    expect(ia.peticiones).toHaveLength(0);
  });
});

describe('corregirExamenFinalPendiente', () => {
  it('@TARE-2.10 sin examen por corregir acepta y no hace nada: ni pide a la IA ni cambia el estado', async () => {
    const { casos, estado, ia } = prepararExamen();
    expect(await casos.corregirExamenFinalPendiente(PETICION)).toStrictEqual(aceptar(null));
    expect(ia.correcciones).toHaveLength(0);
    expect(estado.examen.cambios).toBe(0);
  });

  it('@TARE-2.10 con un examen en curso al que aún le queda tiempo no hace nada', async () => {
    const { casos, estado, ia, fijarAhora } = conExamenAcabado();
    fijarAhora(new Date(FIN_DEL_EXAMEN.getTime() - UN_MINUTO));
    expect(await casos.corregirExamenFinalPendiente(PETICION)).toStrictEqual(aceptar(null));
    expect(estado.examen.enCurso).toBeDefined();
    expect(ia.correcciones).toHaveLength(0);
  });

  it('@TARE-4.2 corrige las abiertas respondidas con la IA y pasa el examen a los entregados, con la fecha de su entrega', async () => {
    const { casos, estado, ia, fijarAhora } = conExamenAcabado();
    casos.consultarExamenFinal(PETICION);
    // Se vuelve a abrir la aplicación una hora después: el examen se entregó al acabarse el tiempo, no ahora.
    fijarAhora(MAS_TARDE);
    ia.pasadaDe = niveles(2, 2, 1);
    expect(await casos.corregirExamenFinalPendiente(PETICION)).toStrictEqual(aceptar(null));
    expect(estado.examen.porCorregir).toBeUndefined();
    expect(estado.examen.entregados).toHaveLength(1);
    expect(estado.examen.entregados[0]?.entregadoEn).toStrictEqual(FIN_DEL_EXAMEN);
    expect(estado.examen.entregados[0]?.preguntas.map(({ id, resultado }) => [id, resultado])).toStrictEqual([
      ['P1', 'acertada'],
      ['P4', 'acertada'],
      ['P5', 'fallada'],
    ]);
    expect(ia.correcciones).toHaveLength(3);
  });

  it('@TARE-4.4 después de corregirlo, el resultado ya no está corrigiendo y cuenta la abierta', async () => {
    const { casos, ia } = conExamenAcabado();
    casos.consultarExamenFinal(PETICION);
    ia.pasadaDe = niveles(2, 2, 1);
    await casos.corregirExamenFinalPendiente(PETICION);
    const resultado = casos.consultarResultadoExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.corrigiendo).toBe(false);
    expect(resultado.ok && resultado.valor.acierto).toStrictEqual({ acertadas: 2, cuentan: 3 });
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: true, respuestas: 2, sinResponder: 1, corrigiendo: false }),
    );
  });

  it('@TARE-5.1 aplica TARE-5: si queda suspendido, su objetivo fallado deja de estar dominado en la fecha de su entrega', async () => {
    const { casos, estado, ia, fijarAhora } = conExamenAcabado();
    dominarTodos(estado);
    casos.consultarExamenFinal(PETICION);
    fijarAhora(MAS_TARDE);
    // P4 (de O2) con la mediana 1: fallada; con P5 sin responder, 1 de 3 suspende con el 0,7 de la prueba.
    ia.pasadaDe = niveles(1, 1, 1);
    await casos.corregirExamenFinalPendiente(PETICION);
    expect([...estado.avance.dominados]).toStrictEqual(['O1']);
    expect(estado.avance.cambiosDominado.at(-1)).toStrictEqual({
      fecha: FIN_DEL_EXAMEN,
      objetivo: 'O3',
      dominado: false,
      acierto: 0,
    });
  });

  it('@TARE-4.3 sin IA configurada las abiertas respondidas quedan dudosas y el examen se entrega igualmente', async () => {
    const { casos, estado, quitarLaIa } = conExamenAcabado();
    casos.consultarExamenFinal(PETICION);
    quitarLaIa();
    await casos.corregirExamenFinalPendiente(PETICION);
    expect(estado.examen.entregados[0]?.preguntas.map(({ resultado }) => resultado)).toStrictEqual([
      'acertada',
      'dudosa',
      'fallada',
    ]);
  });

  it('@TARE-4.2 las cifras de la corrección salen de la configuración, como al entregar', async () => {
    const { casos, ia } = conExamenAcabado({ correcciones_por_pregunta_abierta: { valor: 2 } });
    casos.consultarExamenFinal(PETICION);
    ia.pasadaDe = niveles(2, 2);
    await casos.corregirExamenFinalPendiente(PETICION);
    expect(ia.correcciones).toHaveLength(2);
  });

  it('@TARE-2.10 dos llamadas a la vez corrigen el examen una sola vez: el mismo examen no se entrega dos veces', async () => {
    const { casos, estado, ia } = conExamenAcabado();
    casos.consultarExamenFinal(PETICION);
    ia.pasadaDe = niveles(2, 2, 2, 2, 2, 2);
    const resultados = await Promise.all([
      casos.corregirExamenFinalPendiente(PETICION),
      casos.corregirExamenFinalPendiente(PETICION),
    ]);
    expect(resultados).toStrictEqual([aceptar(null), aceptar(null)]);
    expect(estado.examen.entregados).toHaveLength(1);
  });

  it('@TARE-2 rechaza un dominio que no existe, igual que los demás casos', async () => {
    const { casos } = prepararExamen();
    const esperado = casos.consultarOfertaExamenFinal({ dominio: 'no-existe' });
    expect(esperado.ok).toBe(false);
    expect(await casos.corregirExamenFinalPendiente({ dominio: 'no-existe' })).toStrictEqual(esperado);
  });
});
