import { describe, expect, it } from 'vitest';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ResultadoDelExamen } from '../../../../src/aplicacion/tare/examen-final.ts';
import { conExamenRespondido, niveles } from './correccion-auxiliar.ts';
import { DOMINIO, FIN_DEL_EXAMEN } from './preparacion-examen.ts';

// Lo que enseña la pantalla del resultado del examen (TARE-4): el acierto con el que se aprueba, para los textos de
// la regla, y si cada pregunta se respondió, para no confundir «Sin responder» con «Fallada».

const PETICION = { dominio: DOMINIO };

/** Cada pregunta del resultado como `[id, resultado, respondida]`, en su orden; nada si se rechazó. */
const notasYRespondidas = (resultado: Resultado<ResultadoDelExamen>) =>
  resultado.ok ? resultado.valor.preguntas.map(({ id, resultado: nota, respondida }) => [id, nota, respondida]) : [];

describe('ResultadoDelExamen.aciertoParaAprobar', () => {
  it('@TARE-4.4 es el acierto de la configuración en porcentaje entero: el 0,7 del examen es 70', async () => {
    const { casos } = conExamenRespondido([]);
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.aciertoParaAprobar).toBe(70);
  });

  it('@TARE-4.4 cambia con la configuración: con el 0,9 es 90', async () => {
    const { casos } = conExamenRespondido([], { acierto_examen_final: { valor: 0.9 } });
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.aciertoParaAprobar).toBe(90);
  });

  it('@TARE-4.4 también lo da la consulta del resultado, y lee la configuración en cada consulta', async () => {
    const parametros = { acierto_examen_final: { valor: 0.7 } };
    const { casos } = conExamenRespondido([], parametros);
    await casos.entregarExamenFinal(PETICION);
    const antes = casos.consultarResultadoExamenFinal(PETICION);
    expect(antes.ok && antes.valor.aciertoParaAprobar).toBe(70);
    parametros.acierto_examen_final = { valor: 0.9 };
    const despues = casos.consultarResultadoExamenFinal(PETICION);
    expect(despues.ok && despues.valor.aciertoParaAprobar).toBe(90);
  });

  it('@TARE-2.10 un examen que espera a la IA también lo lleva', () => {
    const { casos, fijarAhora } = conExamenRespondido(['P4']);
    fijarAhora(FIN_DEL_EXAMEN);
    const resultado = casos.consultarResultadoExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.corrigiendo).toBe(true);
    expect(resultado.ok && resultado.valor.aciertoParaAprobar).toBe(70);
  });
});

describe('ResultadoDelExamen.preguntas[].respondida', () => {
  it('@TARE-2.10 una pregunta sin responder sale fallada con `respondida: false`', async () => {
    const { casos } = conExamenRespondido([]);
    const resultado = await casos.entregarExamenFinal(PETICION);
    const p4 = resultado.ok ? resultado.valor.preguntas.find(({ id }) => id === 'P4') : undefined;
    expect(p4).toStrictEqual({ id: 'P4', objetivo: 'O2', tipo: 'abierta', resultado: 'fallada', respondida: false });
  });

  it('@TARE-4.2 una pregunta respondida sale con `respondida: true`, sea cual sea su resultado', async () => {
    const { casos, ia } = conExamenRespondido(['P4']);
    ia.pasadaDe = niveles(1, 1, 1);
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(notasYRespondidas(resultado)).toStrictEqual([
      ['P1', 'acertada', true],
      ['P4', 'fallada', true],
      ['P5', 'fallada', false],
    ]);
  });

  it('@TARE-2.10 en un examen por corregir, la abierta respondida sale `corrigiendo` y respondida; la otra, sin responder', () => {
    const { casos, fijarAhora } = conExamenRespondido(['P4']);
    fijarAhora(FIN_DEL_EXAMEN);
    const resultado = casos.consultarResultadoExamenFinal(PETICION);
    expect(notasYRespondidas(resultado)).toStrictEqual([
      ['P1', 'acertada', true],
      ['P4', 'corrigiendo', true],
      ['P5', 'fallada', false],
    ]);
  });

  it('@TARE-5 un examen sembrado con registrarExamenEntregado cuenta como respondido', () => {
    const { casos } = conExamenRespondido([]);
    const resultado = casos.registrarExamenEntregado({
      dominio: DOMINIO,
      preguntas: [{ id: 'S1', objetivo: 'O1', enunciado: 'Enunciado de S1', resultado: 'fallada' }],
    });
    expect(resultado.ok && resultado.valor.preguntas.map(({ respondida }) => respondida)).toStrictEqual([true]);
  });
});
