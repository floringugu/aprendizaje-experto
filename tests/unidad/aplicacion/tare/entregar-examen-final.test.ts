import { describe, expect, it } from 'vitest';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { abiertaComprobada, cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';
import {
  DOMINIO,
  EXAMEN_COMPROBADO,
  INICIO,
  SOLO_C1_RESPONDIDA,
  UN_MINUTO,
  dominarTodos,
  prepararExamen,
  respuestasDelEntregado,
} from './preparacion-examen.ts';

const PETICION = { dominio: DOMINIO };
const SIN_EXAMEN_EN_CURSO = {
  ok: false,
  motivo: 'No hay ningún examen final en curso: empieza uno desde el dominio.',
};

/** Un examen con cuatro cerradas de O1 y 90 minutos: con 3 aciertos hay un 0,75, entre el 0,7 de la prueba y el 0,85 real. */
const CUATRO_CERRADAS = examenComprobado(
  [modelo({ documento: 'parcial-2024.pdf', minutos: 90 })],
  { minutos: 90, propuesta_por_la_ia: false },
  ['C1', 'C2', 'C3', 'C4'].map((id) => cerradaComprobada(id, 'O1')),
);

describe('responderPreguntaDelExamen', () => {
  it('@TARE-2.10 guarda la respuesta a una pregunta del examen en curso', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    const resultado = casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'C1', respuesta: 'b' });
    expect(resultado).toStrictEqual(aceptar(null));
    expect(estado.examen.enCurso?.respuestas).toStrictEqual(new Map([['C1', 'b']]));
  });

  it('@TARE-2.10 la última respuesta a una pregunta sustituye a la anterior, también en una abierta', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'A1', respuesta: 'Primer intento' });
    casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'A1', respuesta: 'Segundo intento' });
    expect(estado.examen.enCurso?.respuestas).toStrictEqual(new Map([['A1', 'Segundo intento']]));
  });

  it('@TARE-2.10 sin examen en curso rechaza y no guarda nada', () => {
    const { casos, estado } = prepararExamen();
    const resultado = casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'C1', respuesta: 'b' });
    expect(resultado).toStrictEqual(SIN_EXAMEN_EN_CURSO);
    expect(estado.examen.cambios).toBe(0);
  });

  it('@TARE-2.10 con el examen ya entregado rechaza: ya no hay examen en curso', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.registrar({ entregadoEn: INICIO, preguntas: [] });
    const resultado = casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'C1', respuesta: 'b' });
    expect(resultado).toStrictEqual(SIN_EXAMEN_EN_CURSO);
  });

  it('@TARE-2.10 una pregunta que no es del examen en curso se rechaza señalando el campo `pregunta`, sin guardarla', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    const resultado = casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'I1', respuesta: 'b' });
    expect(resultado).toStrictEqual({
      ok: false,
      campo: 'pregunta',
      motivo: 'La pregunta «I1» no es del examen en curso.',
    });
    expect(estado.examen.enCurso?.respuestas.size).toBe(0);
    expect(estado.examen.cambios).toBe(1);
  });

  it('@TARE-2.10 una pregunta de un examen anterior tampoco vale para el que está en curso', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(CUATRO_CERRADAS, INICIO);
    estado.examen.entregar({ entregadoEn: INICIO, preguntas: [] });
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    const resultado = casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'C4', respuesta: 'b' });
    expect(resultado.ok).toBe(false);
  });
});

describe('entregarExamenFinal', () => {
  it('@TARE-4.1 corrige las cerradas solas, deja las abiertas respondidas como dudosas y da el resultado', async () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    // C1 acertada, C2 fallada, C3 sin responder (fallada) y A1 abierta respondida (dudosa).
    estado.examen.responder('C1', 'b');
    estado.examen.responder('C2', 'a');
    estado.examen.responder('A1', 'Mi argumento');
    expect(await casos.entregarExamenFinal(PETICION)).toStrictEqual(
      aceptar({
        corrigiendo: false,
        aprobado: false,
        acierto: { acertadas: 1, cuentan: 3 },
        aciertoParaAprobar: 70,
        preguntas: [
          { id: 'C1', objetivo: 'O1', tipo: 'cerrada', resultado: 'acertada', respondida: true },
          { id: 'C2', objetivo: 'O2', tipo: 'cerrada', resultado: 'fallada', respondida: true },
          { id: 'C3', objetivo: 'O3', tipo: 'cerrada', resultado: 'fallada', respondida: false },
          { id: 'A1', objetivo: 'O1', tipo: 'abierta', resultado: 'dudosa', respondida: true },
        ],
        objetivosFallados: ['O2', 'O3'],
      }),
    );
  });

  it('@TARE-4.4 el acierto mínimo sale del parámetro acierto_examen_final: 3 de 4 aprueba con el 0,7 de la prueba', async () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(CUATRO_CERRADAS, INICIO);
    ['C1', 'C2', 'C3'].forEach((id) => {
      estado.examen.responder(id, 'b');
    });
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.aprobado).toBe(true);
    expect(resultado.ok && resultado.valor.acierto).toStrictEqual({ acertadas: 3, cuentan: 4 });
    expect(resultado.ok && resultado.valor.objetivosFallados).toStrictEqual([]);
  });

  it('@TARE-2.10 el examen en curso pasa a entregado con la hora del reloj y con lo que respondió', async () => {
    const { casos, estado, fijarAhora } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    estado.examen.responder('C1', 'b');
    const entrega = new Date(INICIO.getTime() + UN_MINUTO);
    fijarAhora(entrega);
    await casos.entregarExamenFinal(PETICION);
    expect(estado.examen.enCurso).toBeUndefined();
    expect(estado.examen.entregados).toHaveLength(1);
    expect(estado.examen.entregados[0]?.entregadoEn).toStrictEqual(entrega);
    expect(respuestasDelEntregado(estado.examen.entregados[0])).toStrictEqual(SOLO_C1_RESPONDIDA);
  });

  it('@TARE-2.10 sin examen en curso rechaza, aunque haya entregados, y no guarda nada', async () => {
    const { casos, estado } = prepararExamen();
    estado.examen.registrar({ entregadoEn: INICIO, preguntas: [] });
    expect(await casos.entregarExamenFinal(PETICION)).toStrictEqual(SIN_EXAMEN_EN_CURSO);
    expect(estado.examen.entregados).toHaveLength(1);
    expect(estado.examen.cambios).toBe(1);
  });

  it('@TARE-2.10 entregar dos veces rechaza la segunda: ya no hay examen en curso', async () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    await casos.entregarExamenFinal(PETICION);
    expect(await casos.entregarExamenFinal(PETICION)).toStrictEqual(SIN_EXAMEN_EN_CURSO);
    expect(estado.examen.entregados).toHaveLength(1);
  });
});

describe('consultarResultadoExamenFinal', () => {
  it('@TARE-4.4 da el resultado del último examen entregado, que es el que acaba de dar entregarExamenFinal', async () => {
    const { casos, estado } = prepararExamen();
    estado.examen.registrar({ entregadoEn: INICIO, preguntas: [] });
    estado.examen.empezar(CUATRO_CERRADAS, INICIO);
    estado.examen.responder('C1', 'b');
    estado.examen.responder('C2', 'b');
    const entregado = await casos.entregarExamenFinal(PETICION);
    expect(casos.consultarResultadoExamenFinal(PETICION)).toStrictEqual(entregado);
    expect(entregado.ok && entregado.valor.acierto).toStrictEqual({ acertadas: 2, cuentan: 4 });
  });

  it('@TARE-4.4 sin ningún examen entregado rechaza, y un examen en curso no cuenta', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    expect(casos.consultarResultadoExamenFinal(PETICION)).toStrictEqual({
      ok: false,
      motivo: 'Aún no has entregado ningún examen final.',
    });
  });

  it('@TARE-4.4 sin preguntas que cuenten no se aprueba', async () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(
      examenComprobado([modelo()], { minutos: 90, propuesta_por_la_ia: false }, [abiertaComprobada('A1', 'O1')]),
      INICIO,
    );
    estado.examen.responder('A1', 'Mi argumento');
    await casos.entregarExamenFinal(PETICION);
    const resultado = casos.consultarResultadoExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.aprobado).toBe(false);
    expect(resultado.ok && resultado.valor.acierto).toStrictEqual({ acertadas: 0, cuentan: 0 });
    expect(resultado.ok && resultado.valor.objetivosFallados).toStrictEqual([]);
  });
});

describe('registrarExamenEntregado', () => {
  const SEMBRADAS = [
    { id: 'S1', objetivo: 'O1', enunciado: 'Enunciado de S1', resultado: 'acertada' },
    { id: 'S2', objetivo: 'O1', enunciado: 'Enunciado de S2', resultado: 'acertada' },
    { id: 'S3', objetivo: 'O2', enunciado: 'Enunciado de S3', resultado: 'fallada' },
    { id: 'S4', objetivo: 'O3', enunciado: 'Enunciado de S4', resultado: 'dudosa' },
  ] as const;

  it('@TARE-5.1 deja el examen sembrado como entregado ahora, con sus preguntas como cerradas respondidas', () => {
    const { casos, estado, fijarAhora } = prepararExamen();
    const ahora = new Date(INICIO.getTime() + UN_MINUTO);
    fijarAhora(ahora);
    casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas: SEMBRADAS });
    expect(estado.examen.entregados).toStrictEqual([
      {
        entregadoEn: ahora,
        preguntas: SEMBRADAS.map((pregunta) => ({ ...pregunta, tipo: 'cerrada', respuesta: '' })),
      },
    ]);
    expect(estado.examen.cambios).toBe(1);
  });

  it('@TARE-5.1 da su resultado con el acierto mínimo del parámetro, sin contar las dudosas', () => {
    const { casos } = prepararExamen();
    expect(casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas: SEMBRADAS })).toStrictEqual(
      aceptar({
        corrigiendo: false,
        aprobado: false,
        acierto: { acertadas: 2, cuentan: 3 },
        aciertoParaAprobar: 70,
        // Una pregunta sembrada cuenta como respondida: su respuesta es `''`, que no es `undefined`.
        preguntas: SEMBRADAS.map(({ id, objetivo, resultado }) => ({
          id,
          objetivo,
          tipo: 'cerrada',
          resultado,
          respondida: true,
        })),
        objetivosFallados: ['O2'],
      }),
    );
  });

  it('@TARE-5.1 un examen sembrado cuyo acierto llega al mínimo sale aprobado, y consultarlo da lo mismo', () => {
    const { casos } = prepararExamen();
    const preguntas = SEMBRADAS.map((pregunta) => ({ ...pregunta, resultado: 'acertada' as const }));
    const resultado = casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas });
    expect(resultado.ok && resultado.valor.aprobado).toBe(true);
    expect(casos.consultarResultadoExamenFinal(PETICION)).toStrictEqual(resultado);
  });

  it('@TARE-5.1 no toca el examen en curso y queda como el más reciente de los entregados', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.registrar({ entregadoEn: INICIO, preguntas: [] });
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas: SEMBRADAS });
    expect(estado.examen.enCurso?.examen).toBe(EXAMEN_COMPROBADO);
    expect(estado.examen.entregados).toHaveLength(2);
    expect(estado.examen.entregados[1]?.preguntas.map(({ id }) => id)).toStrictEqual(['S1', 'S2', 'S3', 'S4']);
  });

  it('@TARE-5.1 aplica TARE-5: el objetivo fallado deja de estar dominado y los demás siguen', () => {
    const { casos, estado } = prepararExamen();
    dominarTodos(estado);
    casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas: SEMBRADAS });
    expect([...estado.avance.dominados]).toStrictEqual(['O1', 'O3']);
  });

  it('@TARE-5.1 un examen aprobado no quita el dominio de ningún objetivo, aunque uno quede por debajo del mínimo', () => {
    const { casos, estado } = prepararExamen();
    dominarTodos(estado);
    // 3 de 4 con el 0,7 de la prueba: aprobado, aunque O2 (su única pregunta, fallada) quede en 0.
    const resultados = ['acertada', 'acertada', 'fallada', 'acertada'] as const;
    const preguntas = SEMBRADAS.map((pregunta, posicion) => ({
      ...pregunta,
      resultado: resultados[posicion] ?? 'fallada',
    }));
    const resultado = casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas });
    expect(resultado.ok && resultado.valor.objetivosFallados).toStrictEqual(['O2']);
    expect(resultado.ok && resultado.valor.aprobado).toBe(true);
    expect([...estado.avance.dominados]).toStrictEqual(['O1', 'O2', 'O3']);
  });
});
