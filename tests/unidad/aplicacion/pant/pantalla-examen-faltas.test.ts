import { describe, expect, it } from 'vitest';
import type { CodigoDeFalta } from '../../../../src/aplicacion/tare/examen-final.ts';
import { textoDeLaFalta } from '../../../../src/aplicacion/pant/pantalla-examen.ts';

// Las líneas de «Lo que le falta» (TARE-2.7): `textoDeLaFalta` con y sin los números y la fecha de la falta.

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
    // Sin los números de la falta, el texto sin cifras (TARE-2.7).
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

  it('abiertas fuera de proporción con los números los escribe (TARE-2.7)', () => {
    expect(textoDeLaFalta({ codigo: 'abiertas_fuera_de_proporcion', abiertas: 6, minimo: 3, maximo: 5 })).toBe(
      'Tiene 6 preguntas abiertas, y con la proporción de sus modelos debería tener entre 3 y 5.',
    );
  });

  it('abiertas fuera de proporción con una sola abierta va en singular (TARE-2.7)', () => {
    expect(textoDeLaFalta({ codigo: 'abiertas_fuera_de_proporcion', abiertas: 1, minimo: 3, maximo: 5 })).toBe(
      'Tiene 1 pregunta abierta, y con la proporción de sus modelos debería tener entre 3 y 5.',
    );
  });

  it('abiertas fuera de proporción con 0 abiertas dice «0 preguntas abiertas» (TARE-2.7)', () => {
    expect(textoDeLaFalta({ codigo: 'abiertas_fuera_de_proporcion', abiertas: 0, minimo: 1, maximo: 3 })).toBe(
      'Tiene 0 preguntas abiertas, y con la proporción de sus modelos debería tener entre 1 y 3.',
    );
  });

  it('abiertas fuera de proporción con algún número sin dar cae al texto sin cifras (TARE-2.7)', () => {
    const sinCifras = 'Tiene un número de preguntas abiertas que no sigue la proporción de sus modelos.';
    expect(textoDeLaFalta({ codigo: 'abiertas_fuera_de_proporcion', abiertas: 6, minimo: 3 })).toBe(sinCifras);
    expect(textoDeLaFalta({ codigo: 'abiertas_fuera_de_proporcion', abiertas: 6, maximo: 5 })).toBe(sinCifras);
    expect(textoDeLaFalta({ codigo: 'abiertas_fuera_de_proporcion', minimo: 3, maximo: 5 })).toBe(sinCifras);
  });

  it('el enunciado repetido de un examen anterior con fecha la dice en español (TARE-2.7)', () => {
    expect(textoDeLaFalta({ codigo: 'repite_enunciado_de_examen_anterior', examenDel: '2026-03-05' })).toBe(
      'Una de sus preguntas tiene el mismo enunciado que una del examen del 5 de marzo de 2026.',
    );
  });

  it('el texto no cambia por llevar una pregunta', () => {
    expect(textoDeLaFalta({ codigo: 'formato_no_valido', pregunta: 'q1' })).toBe('No tiene el formato que se espera.');
  });
});
