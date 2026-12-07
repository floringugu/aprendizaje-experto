import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { empezarExamenFinal } from '../../../../src/aplicacion/tare/escribir-examen.ts';
import type { ExamenEntregado } from '../../../../src/aplicacion/tare/estado-examen.ts';
import { abierta, cerrada, conPreguntas, examenValido } from '../../dominio/tare/examen-auxiliar.ts';
import {
  DOMINIO,
  EXAMEN_COMPROBADO,
  FIN_DEL_EXAMEN,
  INICIO,
  SOLO_C1_RESPONDIDA,
  UN_MILISEGUNDO,
  UN_MINUTO,
  dominarTodos,
  prepararExamen,
  respuestasDelEntregado,
  type Preparado,
} from './preparacion-examen.ts';

// El tiempo del examen corre aunque la aplicación esté cerrada: no hay temporizador, y cada caso entrega el examen en
// curso si ya se acabó su tiempo antes de hacer lo suyo (@TARE-2.10).

const PETICION = { dominio: DOMINIO };
const ANTES_DEL_FIN = new Date(FIN_DEL_EXAMEN.getTime() - UN_MILISEGUNDO);
const DESPUES_DEL_FIN = new Date(FIN_DEL_EXAMEN.getTime() + UN_MINUTO);

/** Un examen empezado en `INICIO`, con las cerradas `acertadas` bien respondidas (por defecto, solo la C1), y el reloj en `ahora`. */
function conExamenEnCurso(ahora: Date, acertadas: readonly string[] = ['C1']): Preparado {
  const preparado = prepararExamen();
  preparado.estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
  acertadas.forEach((id) => {
    preparado.estado.examen.responder(id, 'b');
  });
  preparado.fijarAhora(ahora);
  return preparado;
}

const idsDeLasPreguntas = ({ preguntas }: ExamenEntregado): string[] => preguntas.map(({ id }) => id);

type Invocacion = (preparado: Preparado) => unknown;

/** Los casos que, además de entregar por tiempo, no cambian nada más: ninguno entrega ni siembra por su cuenta. */
const CASOS_QUE_SOLO_CONSULTAN: readonly (readonly [string, Invocacion])[] = [
  ['consultarOfertaExamenFinal', ({ casos }) => casos.consultarOfertaExamenFinal(PETICION)],
  ['consultarExamenFinal', ({ casos }) => casos.consultarExamenFinal(PETICION)],
  [
    'responderPreguntaDelExamen',
    ({ casos }) => casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'C2', respuesta: 'b' }),
  ],
  ['consultarResultadoExamenFinal', ({ casos }) => casos.consultarResultadoExamenFinal(PETICION)],
];

const CASOS: readonly (readonly [string, Invocacion])[] = [
  ...CASOS_QUE_SOLO_CONSULTAN,
  ['entregarExamenFinal', ({ casos }) => casos.entregarExamenFinal(PETICION)],
  ['registrarExamenEntregado', ({ casos }) => casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas: [] })],
  [
    'empezarExamenFinal',
    ({ entorno, estado }) => {
      dominarTodos(estado);
      return empezarExamenFinal(entorno, PETICION);
    },
  ],
];

describe('el examen en curso se entrega solo cuando se acaba el tiempo', () => {
  it.each(CASOS)(
    '@TARE-2.10 %s entrega el examen en el instante exacto del fin, con lo respondido',
    async (_, invocar) => {
      const preparado = conExamenEnCurso(FIN_DEL_EXAMEN);
      await invocar(preparado);
      const [entregado] = preparado.estado.examen.entregados;
      expect(entregado?.entregadoEn).toStrictEqual(FIN_DEL_EXAMEN);
      expect(respuestasDelEntregado(entregado)).toStrictEqual(SOLO_C1_RESPONDIDA);
    },
  );

  it.each(CASOS)('@TARE-2.10 %s entrega el examen con la hora del reloj si ya pasó el fin', async (_, invocar) => {
    const preparado = conExamenEnCurso(DESPUES_DEL_FIN);
    await invocar(preparado);
    expect(preparado.estado.examen.entregados[0]?.entregadoEn).toStrictEqual(DESPUES_DEL_FIN);
  });

  it.each(CASOS_QUE_SOLO_CONSULTAN)(
    '@TARE-2.10 %s no entrega nada un milisegundo antes del fin',
    async (_, invocar) => {
      const preparado = conExamenEnCurso(ANTES_DEL_FIN);
      await invocar(preparado);
      expect(preparado.estado.examen.entregados).toHaveLength(0);
      expect(preparado.estado.examen.enCurso?.empezadoEn).toStrictEqual(INICIO);
    },
  );
});

describe('lo que dice cada caso al entregarse el examen por tiempo', () => {
  it('@TARE-2.10 consultarExamenFinal da el examen ya entregado, con las respuestas que había', () => {
    const { casos } = conExamenEnCurso(FIN_DEL_EXAMEN);
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: true, respuestas: 1, sinResponder: 3, corrigiendo: false }),
    );
  });

  it('@TARE-2.10 responderPreguntaDelExamen rechaza: ya no hay examen en curso, y la respuesta no se guarda', () => {
    const { casos, estado } = conExamenEnCurso(FIN_DEL_EXAMEN);
    const resultado = casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'C2', respuesta: 'b' });
    expect(resultado).toStrictEqual(rechazar('No hay ningún examen final en curso: empieza uno desde el dominio.'));
    expect(estado.examen.entregados[0]?.preguntas[1]?.respuesta).toBeUndefined();
  });

  it('@TARE-2.10 entregarExamenFinal rechaza: el examen ya se entregó solo, y no se entrega dos veces', async () => {
    const { casos, estado } = conExamenEnCurso(FIN_DEL_EXAMEN);
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado).toStrictEqual(rechazar('No hay ningún examen final en curso: empieza uno desde el dominio.'));
    expect(estado.examen.entregados).toHaveLength(1);
  });

  it('@TARE-2.10 consultarResultadoExamenFinal da el resultado del examen entregado por tiempo', () => {
    const { casos } = conExamenEnCurso(FIN_DEL_EXAMEN);
    const resultado = casos.consultarResultadoExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.acierto).toStrictEqual({ acertadas: 1, cuentan: 4 });
    expect(resultado.ok && resultado.valor.aprobado).toBe(false);
  });

  it('@TARE-2.10 registrarExamenEntregado deja primero el entregado por tiempo y después el sembrado', () => {
    const { casos, estado } = conExamenEnCurso(FIN_DEL_EXAMEN);
    const sembrada = [{ id: 'S1', objetivo: 'O1', enunciado: 'Enunciado de S1', resultado: 'acertada' }] as const;
    casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas: sembrada });
    expect(estado.examen.entregados.map(idsDeLasPreguntas)).toStrictEqual([['C1', 'C2', 'C3', 'A1'], ['S1']]);
    expect(estado.examen.enCurso).toBeUndefined();
  });
});

describe('empezar otro examen cuando el anterior se acaba', () => {
  it('@TARE-2.10 con el tiempo acabado se entrega el anterior y empieza uno nuevo, contado desde ahora', async () => {
    // Con C1, C2 y C3 acertadas (3 de 4, sobre el 0,7 de la prueba) el examen que se acaba de entregar está aprobado y
    // los objetivos siguen dominados: si se suspendiera, TARE-5 los quitaría y no se ofrecería otro.
    const preparado = conExamenEnCurso(FIN_DEL_EXAMEN, ['C1', 'C2', 'C3']);
    dominarTodos(preparado.estado);
    // Con otros enunciados: los del examen que se acaba de entregar no se pueden repetir.
    preparado.ia.respuestaExamen = conPreguntas(
      cerrada('N1', 'O1'),
      cerrada('N2', 'O2'),
      cerrada('N3', 'O3'),
      abierta('N4', 'O1'),
    );
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado.ok && resultado.valor.presentado).toBe(true);
    expect(preparado.estado.examen.entregados).toHaveLength(1);
    expect(preparado.estado.examen.enCurso?.empezadoEn).toStrictEqual(FIN_DEL_EXAMEN);
  });

  it('@TARE-2.10 un milisegundo antes del fin el examen sigue en curso: no se empieza otro ni se llama a la IA', async () => {
    const preparado = conExamenEnCurso(ANTES_DEL_FIN);
    dominarTodos(preparado.estado);
    preparado.ia.respuestaExamen = examenValido();
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado).toStrictEqual(rechazar('Ya hay un examen final en curso: termínalo antes de empezar otro.'));
    expect(preparado.ia.peticiones).toHaveLength(0);
    expect(preparado.estado.examen.entregados).toHaveLength(0);
  });
});
