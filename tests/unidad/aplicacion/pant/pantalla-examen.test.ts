import { describe, expect, it } from 'vitest';
import type {
  CodigoDeFalta,
  ExamenPresentado,
  ResultadoDelExamen,
} from '../../../../src/aplicacion/tare/examen-final.ts';
import {
  etiquetaDePregunta,
  filasDeLasPreguntas,
  filasDeLosObjetivos,
  fraseDeLaDuracion,
  posicionDeLaPregunta,
  resumenDelExamen,
  segundosQueQuedan,
  textoDeLaFalta,
  textoDelTiempo,
} from '../../../../src/aplicacion/pant/pantalla-examen.ts';

// El modelo de las pantallas del examen final (ticket `tare-examen-pantallas`): las cuentas y los textos que hacen
// las funciones de `pantalla-examen.ts`. El reloj cuenta desde que la persona empezó (TARE-2.10).

type PreguntaDelResultado = ResultadoDelExamen['preguntas'][number];

function pregunta(id: string, objetivo: string, resultado: PreguntaDelResultado['resultado']): PreguntaDelResultado {
  return { id, objetivo, tipo: 'cerrada', resultado, respondida: true };
}

function resultadoDePrueba(
  preguntas: readonly PreguntaDelResultado[],
  objetivosFallados: readonly string[] = [],
): ResultadoDelExamen {
  return {
    corrigiendo: false,
    aprobado: false,
    acierto: { acertadas: 0, cuentan: 0 },
    aciertoParaAprobar: 85,
    preguntas,
    objetivosFallados,
  };
}

describe('etiquetaDePregunta', () => {
  it('antepone una P a la posición', () => {
    expect(etiquetaDePregunta(1)).toBe('P1');
    expect(etiquetaDePregunta(12)).toBe('P12');
  });
});

describe('segundosQueQuedan', () => {
  const empezadoEn = '2026-12-01T10:00:00.000Z';
  const ahoraA = (milisegundos: number): Date => new Date(Date.parse(empezadoEn) + milisegundos);

  it('con el examen recién empezado quedan todos los minutos en segundos', () => {
    expect(segundosQueQuedan(empezadoEn, 90, ahoraA(0))).toBe(5400);
  });

  it('resta lo transcurrido', () => {
    expect(segundosQueQuedan(empezadoEn, 1, ahoraA(15_000))).toBe(45);
  });

  it('redondea hacia arriba la fracción de segundo que queda', () => {
    expect(segundosQueQuedan(empezadoEn, 1, ahoraA(15_001))).toBe(45);
    expect(segundosQueQuedan(empezadoEn, 1, ahoraA(59_999))).toBe(1);
  });

  it('llega a 0 justo al acabarse el tiempo', () => {
    expect(segundosQueQuedan(empezadoEn, 1, ahoraA(60_000))).toBe(0);
  });

  it('no baja de 0 cuando el tiempo ya se pasó', () => {
    expect(segundosQueQuedan(empezadoEn, 1, ahoraA(120_000))).toBe(0);
    expect(Object.is(segundosQueQuedan(empezadoEn, 1, ahoraA(60_500)), 0)).toBe(true);
  });

  it('con una fecha que no es una fecha devuelve 0', () => {
    expect(segundosQueQuedan('no es una fecha', 90, ahoraA(0))).toBe(0);
    expect(segundosQueQuedan('', 90, ahoraA(0))).toBe(0);
  });
});

describe('textoDelTiempo', () => {
  it('escribe horas sin ceros a la izquierda y minutos y segundos con dos cifras', () => {
    expect(textoDelTiempo(4360)).toBe('1:12:40');
    expect(textoDelTiempo(2885)).toBe('0:48:05');
    expect(textoDelTiempo(0)).toBe('0:00:00');
  });

  it('pasa de una unidad a la siguiente en 60 y en 3600', () => {
    expect(textoDelTiempo(59)).toBe('0:00:59');
    expect(textoDelTiempo(60)).toBe('0:01:00');
    expect(textoDelTiempo(3599)).toBe('0:59:59');
    expect(textoDelTiempo(3600)).toBe('1:00:00');
    expect(textoDelTiempo(36_000)).toBe('10:00:00');
  });

  it('toma por 0 un valor negativo o que no es finito', () => {
    expect(textoDelTiempo(-5)).toBe('0:00:00');
    expect(textoDelTiempo(Number.NaN)).toBe('0:00:00');
    expect(textoDelTiempo(Number.POSITIVE_INFINITY)).toBe('0:00:00');
  });

  it('descarta los decimales', () => {
    expect(textoDelTiempo(61.9)).toBe('0:01:01');
  });
});

describe('resumenDelExamen', () => {
  it('cuenta las preguntas, las cerradas, las abiertas y los minutos', () => {
    const examen: ExamenPresentado = {
      preguntas: [
        { id: 'a', objetivo: 'o1', tipo: 'cerrada', enunciado: 'x', opciones: ['1', '2'] },
        { id: 'b', objetivo: 'o1', tipo: 'abierta', enunciado: 'y', opciones: [] },
        { id: 'c', objetivo: 'o2', tipo: 'cerrada', enunciado: 'z', opciones: ['1', '2'] },
      ],
      modelos: [],
      duracion: { minutos: 75, origen: 'modelo' },
      empezadoEn: '2026-12-01T10:00:00.000Z',
    };
    expect(resumenDelExamen(examen)).toEqual({ preguntas: 3, cerradas: 2, abiertas: 1, minutos: 75 });
  });

  it('con un examen sin preguntas da todo a 0', () => {
    const examen: ExamenPresentado = {
      preguntas: [],
      modelos: [],
      duracion: { minutos: 10, origen: 'ia' },
      empezadoEn: '2026-12-01T10:00:00.000Z',
    };
    expect(resumenDelExamen(examen)).toEqual({ preguntas: 0, cerradas: 0, abiertas: 0, minutos: 10 });
  });
});

describe('fraseDeLaDuracion', () => {
  it('de un modelo con documento, lo nombra', () => {
    expect(fraseDeLaDuracion({ minutos: 90, origen: 'modelo', documento: 'parcial-2024.pdf' })).toBe(
      'Dura 90 minutos porque es lo que dura parcial-2024.pdf.',
    );
  });

  it('de un modelo sin documento, habla de sus modelos', () => {
    expect(fraseDeLaDuracion({ minutos: 90, origen: 'modelo' })).toBe(
      'Dura 90 minutos porque es lo que duran sus modelos.',
    );
  });

  it('propuesta por la IA con el número de preguntas, lo dice', () => {
    expect(fraseDeLaDuracion({ minutos: 60, origen: 'ia', preguntas: 10 })).toBe(
      'Dura 60 minutos: es la duración que propone la IA para 10 preguntas, porque sus modelos no dicen cuánto duran.',
    );
  });

  it('propuesta por la IA sin el número de preguntas, habla de este examen', () => {
    expect(fraseDeLaDuracion({ minutos: 60, origen: 'ia' })).toBe(
      'Dura 60 minutos: es la duración que propone la IA para este examen, porque sus modelos no dicen cuánto duran.',
    );
  });
});

describe('textoDeLaFalta', () => {
  it('nombra el objetivo de la falta sin pregunta de objetivo', () => {
    expect(textoDeLaFalta({ codigo: 'sin_pregunta_de_objetivo', objetivo: 'derivadas' })).toBe(
      'No tiene ninguna pregunta de «derivadas».',
    );
  });

  it('sin objetivo en la falta, dice «uno de los objetivos»', () => {
    expect(textoDeLaFalta({ codigo: 'sin_pregunta_de_objetivo' })).toBe(
      'No tiene ninguna pregunta de uno de los objetivos.',
    );
  });

  const textos: readonly (readonly [Exclude<CodigoDeFalta, 'sin_pregunta_de_objetivo'>, string])[] = [
    [
      'abiertas_fuera_de_proporcion',
      'Tiene un número de preguntas abiertas que no sigue la proporción de sus modelos.',
    ],
    ['sin_modelo_citado', 'No cita ningún examen de modelo.'],
    ['sin_duracion', 'No dice cuánto dura.'],
    ['abierta_sin_respuesta_de_referencia', 'Tiene una pregunta abierta sin respuesta de referencia.'],
    ['abierta_sin_ejemplo_de_nivel', 'Tiene una pregunta abierta sin el ejemplo de uno de sus niveles.'],
    ['criterio_sin_nivel_que_basta', 'Tiene una pregunta abierta con un criterio que no dice qué nivel basta.'],
    ['repite_enunciado_del_contenido', 'Una de sus preguntas tiene el mismo enunciado que una del contenido.'],
    [
      'repite_enunciado_de_examen_anterior',
      'Una de sus preguntas tiene el mismo enunciado que una pregunta de un examen anterior.',
    ],
    ['formato_no_valido', 'No tiene el formato que se espera.'],
    ['sin_modelos', 'No hay exámenes de modelo.'],
  ];

  it.each(textos)('escribe el texto de %s', (codigo, texto) => {
    expect(textoDeLaFalta({ codigo })).toBe(texto);
  });

  it('el texto no cambia por llevar una pregunta', () => {
    expect(textoDeLaFalta({ codigo: 'formato_no_valido', pregunta: 'q1' })).toBe('No tiene el formato que se espera.');
  });
});

describe('filasDeLasPreguntas', () => {
  it('da una fila por pregunta, en su orden, con etiqueta y marca de cada resultado', () => {
    const resultado = resultadoDePrueba([
      pregunta('a', 'o1', 'acertada'),
      pregunta('b', 'o2', 'fallada'),
      { id: 'c', objetivo: 'o3', tipo: 'abierta', resultado: 'dudosa', respondida: true },
      { id: 'd', objetivo: 'o4', tipo: 'abierta', resultado: 'corrigiendo', respondida: true },
    ]);
    expect(filasDeLasPreguntas(resultado)).toEqual([
      { id: 'a', etiqueta: 'P1', objetivo: 'o1', tipo: 'cerrada', marca: { texto: 'Acertada', clase: 'hecho' } },
      { id: 'b', etiqueta: 'P2', objetivo: 'o2', tipo: 'cerrada', marca: { texto: 'Fallada', clase: 'fallo' } },
      {
        id: 'c',
        etiqueta: 'P3',
        objetivo: 'o3',
        tipo: 'abierta',
        marca: { texto: 'Nota dudosa: no cuenta para el aprobado', clase: 'aviso' },
      },
      { id: 'd', etiqueta: 'P4', objetivo: 'o4', tipo: 'abierta', marca: { texto: 'Corrigiendo…', clase: 'aviso' } },
    ]);
  });

  it('sin preguntas no da filas', () => {
    expect(filasDeLasPreguntas(resultadoDePrueba([]))).toEqual([]);
  });

  it('una pregunta sin responder, cerrada o abierta, es «Sin responder» en rojo y no «Fallada» (TARE-2.10)', () => {
    const resultado = resultadoDePrueba([
      { ...pregunta('a', 'o1', 'fallada'), respondida: false },
      { id: 'b', objetivo: 'o2', tipo: 'abierta', resultado: 'fallada', respondida: false },
      { id: 'c', objetivo: 'o3', tipo: 'abierta', resultado: 'fallada', respondida: true },
    ]);
    const marcas = filasDeLasPreguntas(resultado).map((fila) => fila.marca);
    expect(marcas).toEqual([
      { texto: 'Sin responder', clase: 'fallo' },
      { texto: 'Sin responder', clase: 'fallo' },
      { texto: 'Fallada', clase: 'fallo' },
    ]);
  });

  it('sin responder solo cambia la marca de las falladas: una acertada o por corregir conserva la suya (TARE-2.10)', () => {
    const resultado = resultadoDePrueba([
      { ...pregunta('a', 'o1', 'acertada'), respondida: false },
      { id: 'b', objetivo: 'o2', tipo: 'abierta', resultado: 'corrigiendo', respondida: false },
    ]);
    const textos = filasDeLasPreguntas(resultado).map((fila) => fila.marca.texto);
    expect(textos).toEqual(['Acertada', 'Corrigiendo…']);
  });
});

describe('filasDeLosObjetivos', () => {
  it('sigue el orden de la primera aparición y cuenta acertadas, las que cuentan y dudosas', () => {
    const resultado = resultadoDePrueba(
      [
        pregunta('a', 'segundo', 'fallada'),
        pregunta('b', 'primero', 'acertada'),
        pregunta('c', 'segundo', 'acertada'),
        pregunta('d', 'primero', 'dudosa'),
        pregunta('e', 'segundo', 'acertada'),
      ],
      ['segundo'],
    );
    expect(filasDeLosObjetivos(resultado)).toEqual([
      { objetivo: 'segundo', acertadas: 2, cuentan: 3, dudosas: 0, porcentaje: 67, vuelveAPractica: true },
      { objetivo: 'primero', acertadas: 1, cuentan: 1, dudosas: 1, porcentaje: 100, vuelveAPractica: false },
    ]);
  });

  it('con 0 preguntas que cuentan el porcentaje es 0', () => {
    const resultado = resultadoDePrueba([pregunta('a', 'o1', 'dudosa'), pregunta('b', 'o1', 'corrigiendo')]);
    expect(filasDeLosObjetivos(resultado)).toEqual([
      { objetivo: 'o1', acertadas: 0, cuentan: 0, dudosas: 1, porcentaje: 0, vuelveAPractica: false },
    ]);
  });

  it('una pregunta corrigiendo no cuenta ni es dudosa', () => {
    const resultado = resultadoDePrueba([pregunta('a', 'o1', 'acertada'), pregunta('b', 'o1', 'corrigiendo')]);
    expect(filasDeLosObjetivos(resultado)).toEqual([
      { objetivo: 'o1', acertadas: 1, cuentan: 1, dudosas: 0, porcentaje: 100, vuelveAPractica: false },
    ]);
  });

  it('redondea el porcentaje al entero más cercano', () => {
    const resultado = resultadoDePrueba([
      pregunta('a', 'o1', 'acertada'),
      pregunta('b', 'o1', 'fallada'),
      pregunta('c', 'o1', 'fallada'),
    ]);
    expect(filasDeLosObjetivos(resultado)[0]?.porcentaje).toBe(33);
    const casiTodo = resultadoDePrueba([
      pregunta('a', 'o1', 'acertada'),
      pregunta('b', 'o1', 'acertada'),
      pregunta('c', 'o1', 'fallada'),
    ]);
    expect(filasDeLosObjetivos(casiTodo)[0]?.porcentaje).toBe(67);
  });

  it('un objetivo con todas falladas tiene 0 por ciento', () => {
    const resultado = resultadoDePrueba([pregunta('a', 'o1', 'fallada')], ['o1']);
    expect(filasDeLosObjetivos(resultado)[0]).toMatchObject({ acertadas: 0, cuentan: 1, porcentaje: 0 });
  });

  it('sin preguntas no da filas', () => {
    expect(filasDeLosObjetivos(resultadoDePrueba([]))).toEqual([]);
  });
});

describe('posicionDeLaPregunta', () => {
  const resultado = resultadoDePrueba([pregunta('a', 'o1', 'acertada'), pregunta('b', 'o1', 'fallada')]);

  it('cuenta desde 1', () => {
    expect(posicionDeLaPregunta(resultado, 'a')).toBe(1);
    expect(posicionDeLaPregunta(resultado, 'b')).toBe(2);
  });

  it('con un id que no es suyo, undefined', () => {
    expect(posicionDeLaPregunta(resultado, 'z')).toBeUndefined();
  });
});
