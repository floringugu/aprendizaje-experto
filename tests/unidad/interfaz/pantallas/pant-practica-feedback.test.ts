import { describe, expect, it } from 'vitest';
import type { Feedback } from '../../../../src/aplicacion/comun/sesiones.ts';
import { cuerpoDelFeedback, frasesDelFalloNumerico } from '../../../../src/interfaz/pantallas/pant-practica.ts';
import { DOMINIO_DE_PRUEBA } from './peticion-de-prueba.ts';
import {
  cabecera,
  feedbackDe,
  guardadoDe,
  ITEM_CON_OPCIONES,
  ITEM_NUMERICO_CON_UNIDAD,
  RARO,
  RARO_ESCAPADO,
} from './practica-de-prueba.ts';

// El feedback de la Sesión de práctica (PANT, `pant-pantallas`): la banda de `practica-acierto.html` y
// `practica-fallo.html` y las frases que explican el fallo de un numérico (RECU-5.9 a RECU-5.13).

type Fallo = NonNullable<Feedback['numerico']>;

const MARCA = '<span class="opcion__marca" aria-hidden="true"></span>';
const SIGNO_DE_ACIERTO =
  '<span class="banda__signo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
const SIGNO_DE_FALLO =
  '<span class="banda__signo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg></span>';
const ENUNCIADO =
  '<p class="etiqueta texto-suave">Pregunta</p><h2 class="enunciado" id="enunciado">Enunciado de I1</h2>';
const BOTON_SIGUIENTE =
  '<div class="botones"><a class="boton" href="/practica?dominio=ficticio&amp;instruccion=vista" data-precarga>Pasar al siguiente ítem</a></div></section>';

describe('frasesDelFalloNumerico: lo que falla (RECU-5.9, RECU-5.11)', () => {
  it.each<[string, Fallo, string]>([
    ['el valor', { valor: 'distinto' }, 'El valor no es el esperado.'],
    ['la unidad', { unidad: 'distinta' }, 'La unidad no es la esperada.'],
    ['el valor y la unidad', { valor: 'distinto', unidad: 'distinta' }, 'El valor y la unidad no son los esperados.'],
    ['falta la unidad', { unidad: 'falta' }, 'Falta la unidad.'],
    ['sobra la unidad', { unidad: 'sobra' }, 'Sobra la unidad.'],
    [
      'el valor y falta la unidad',
      { valor: 'distinto', unidad: 'falta' },
      'El valor no es el esperado y falta la unidad.',
    ],
    [
      'el valor y sobra la unidad',
      { valor: 'distinto', unidad: 'sobra' },
      'El valor no es el esperado y sobra la unidad.',
    ],
  ])('si falla %s, una sola frase', (_que, fallo, frase) => {
    expect(frasesDelFalloNumerico(fallo, '9,81 m/s²')).toStrictEqual([frase]);
  });

  it('con el valor ilegible, «No se entiende como un número.», sin mirar la unidad (RECU-5.10)', () => {
    expect(frasesDelFalloNumerico({ valor: 'ilegible' }, '9,81')).toStrictEqual(['No se entiende como un número.']);
    expect(frasesDelFalloNumerico({ valor: 'ilegible', unidad: 'falta' }, '9,81')).toStrictEqual([
      'No se entiende como un número.',
    ]);
  });

  it('si no falla ni el valor ni la unidad, sin frases', () => {
    expect(frasesDelFalloNumerico({}, '9,81')).toStrictEqual([]);
  });
});

describe('frasesDelFalloNumerico: el margen (RECU-5.12)', () => {
  const margen = (fallo: Fallo, correcta = '9,81 m/s²') => frasesDelFalloNumerico(fallo, correcta);

  it.each<[number, string]>([
    [0.01, '1'],
    [0.005, '0,5'],
    // 0,07 × 100 no da 7 exacto en coma flotante: el redondeo a dos decimales lo arregla.
    [0.07, '7'],
    [0.0125, '1,25'],
    [0.0333, '3,33'],
    [0.00123, '0,12'],
    [0.1, '10'],
  ])('un margen de %s sale como «%s %»', (relativo, texto) => {
    expect(margen({ valor: 'distinto', margen: relativo })).toStrictEqual([
      'El valor no es el esperado.',
      `Se acepta un margen del ${texto} % sobre «9,81 m/s²».`,
    ]);
  });

  it('con margen 0 o negativo la frase no sale', () => {
    expect(margen({ valor: 'distinto', margen: 0 })).toStrictEqual(['El valor no es el esperado.']);
    expect(margen({ valor: 'distinto', margen: -0.01 })).toStrictEqual(['El valor no es el esperado.']);
  });

  it('sin margen la frase no sale', () => {
    expect(margen({ valor: 'distinto' })).toStrictEqual(['El valor no es el esperado.']);
  });

  it('nombra la respuesta correcta que se le da', () => {
    expect(margen({ margen: 0.01 }, '3')).toStrictEqual(['Se acepta un margen del 1 % sobre «3».']);
  });
});

describe('frasesDelFalloNumerico: el formato y el orden (RECU-5.10)', () => {
  it('con formato, el texto tal cual, detrás de lo que falla', () => {
    expect(frasesDelFalloNumerico({ valor: 'ilegible', formato: 'Escribe 9,81 o 9.81.' }, '9,81')).toStrictEqual([
      'No se entiende como un número.',
      'Escribe 9,81 o 9.81.',
    ]);
  });

  it('primero lo que falla, luego el margen y al final el formato', () => {
    expect(frasesDelFalloNumerico({ valor: 'distinto', margen: 0.02, formato: 'F' }, '5')).toStrictEqual([
      'El valor no es el esperado.',
      'Se acepta un margen del 2 % sobre «5».',
      'F',
    ]);
  });

  it('no escapa nada: lo escapa quien las pone en el HTML', () => {
    expect(frasesDelFalloNumerico({ margen: 0.01, formato: '<b>' }, RARO)).toStrictEqual([
      `Se acepta un margen del 1 % sobre «${RARO}».`,
      '<b>',
    ]);
  });
});

describe('cuerpoDelFeedback: un acierto (RECU-2.1)', () => {
  const html = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, guardadoDe('a', feedbackDe(true)));

  it('es el <main> con banda, la pregunta con las opciones cerradas y, detrás, la banda de acierto', () => {
    expect(html).toBe(
      `<main class="pantalla pantalla--sin-pestanas pantalla--con-banda">${cabecera('practica')}` +
        `<div class="pregunta">${ENUNCIADO}<ul class="opciones opciones--cerradas" aria-label="Respuestas">` +
        `<li><div class="opcion opcion--correcta opcion--elegida">${MARCA}a<span class="opcion__nota">Tu respuesta · Correcta</span></div></li>` +
        `<li><div class="opcion">${MARCA}b</div></li></ul></div></main>` +
        '<section class="banda banda--acierto" role="status" aria-labelledby="titulo-banda" tabindex="-1">' +
        `<h2 class="banda__titulo" id="titulo-banda">${SIGNO_DE_ACIERTO}Tu respuesta es correcta</h2>` +
        '<p>La respuesta correcta es «a».</p><p class="banda__feedback">Porque a cumple la regla R1.</p>' +
        BOTON_SIGUIENTE,
    );
  });

  it('la banda lleva tabindex="-1" para que el cliente le dé el foco, y el enunciado, su id una sola vez', () => {
    expect(html).toContain('role="status" aria-labelledby="titulo-banda" tabindex="-1">');
    expect(html.match(/tabindex/g)).toHaveLength(1);
    expect(html.match(/id="enunciado"/g)).toHaveLength(1);
  });

  it('el enlace al siguiente ítem lleva data-precarga, la marca de la regla de Speculation-Rules', () => {
    expect(html.match(/data-precarga/g)).toHaveLength(1);
    expect(html).toContain(
      'href="/practica?dominio=ficticio&amp;instruccion=vista" data-precarga>Pasar al siguiente ítem</a>',
    );
  });
});

describe('cuerpoDelFeedback: un fallo (RECU-2.1)', () => {
  it('marca la correcta, la elegida como fallada y la banda de fallo, que también dice la correcta', () => {
    expect(cuerpoDelFeedback(DOMINIO_DE_PRUEBA, guardadoDe('b', feedbackDe(false)))).toBe(
      `<main class="pantalla pantalla--sin-pestanas pantalla--con-banda">${cabecera('practica')}` +
        `<div class="pregunta">${ENUNCIADO}<ul class="opciones opciones--cerradas" aria-label="Respuestas">` +
        `<li><div class="opcion opcion--correcta">${MARCA}a<span class="opcion__nota">Correcta</span></div></li>` +
        `<li><div class="opcion opcion--fallada opcion--elegida">${MARCA}b<span class="opcion__nota">Tu respuesta</span></div></li>` +
        '</ul></div></main><section class="banda banda--fallo" role="status" aria-labelledby="titulo-banda" tabindex="-1">' +
        `<h2 class="banda__titulo" id="titulo-banda">${SIGNO_DE_FALLO}Tu respuesta es incorrecta</h2>` +
        '<p>La respuesta correcta es «a».</p><p class="banda__feedback">Porque a cumple la regla R1.</p>' +
        BOTON_SIGUIENTE,
    );
  });

  it('la banda de fallo también lleva tabindex="-1"', () => {
    const html = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, guardadoDe('b', feedbackDe(false)));
    expect(html).toContain('class="banda banda--fallo" role="status" aria-labelledby="titulo-banda" tabindex="-1">');
  });

  it('un fallo de opciones solo lleva la respuesta correcta y la explicación, sin frases de fallo numérico', () => {
    const html = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, guardadoDe('b', feedbackDe(false)));
    expect(html.match(/<p>/g)).toHaveLength(1);
    expect(html).not.toContain('El valor no es el esperado');
  });

  it('el feedback del diagnóstico lleva la cabecera del diagnóstico', () => {
    const html = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, guardadoDe('a', feedbackDe(true), 'diagnostico'));
    expect(html).toContain(cabecera('diagnostico'));
    expect(html).not.toContain('Sesión de práctica');
  });
});

describe('cuerpoDelFeedback: un ítem numérico', () => {
  const respuestaCorrecta = '9,81 m/s²';
  const guardado = (feedback: Feedback) => ({
    item: ITEM_NUMERICO_CON_UNIDAD,
    respuesta: '9,7 m/s²',
    feedback,
    sesion: 'practica' as const,
  });
  const fallo = feedbackDe(false, { respuestaCorrecta, numerico: { valor: 'distinto', margen: 0.01 } });

  it('enseña «Tu respuesta: …» en lugar de las opciones, y cada frase del fallo en su <p>, antes de la explicación', () => {
    const html = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, guardado(fallo));
    expect(html).toContain(
      '<h2 class="enunciado" id="enunciado">¿Cuánto vale g?</h2><p>Tu respuesta: 9,7 m/s²</p></div></main>',
    );
    expect(html).not.toContain('<ul class="opciones');
    expect(html).toContain(
      '<p>La respuesta correcta es «9,81 m/s²».</p><p>El valor no es el esperado.</p>' +
        '<p>Se acepta un margen del 1 % sobre «9,81 m/s²».</p><p class="banda__feedback">Porque a cumple la regla R1.</p>',
    );
  });

  it('un numérico correcto no lleva frases de fallo, aunque el feedback traiga el detalle', () => {
    const acierto = feedbackDe(true, { respuestaCorrecta, numerico: { valor: 'distinto' } });
    const html = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, guardado(acierto));
    expect(html).toContain('<p>La respuesta correcta es «9,81 m/s²».</p><p class="banda__feedback">');
    expect(html).toContain('class="banda banda--acierto"');
  });

  it('un numérico incorrecto sin detalle numérico solo lleva la respuesta correcta y la explicación', () => {
    const html = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, guardado(feedbackDe(false, { respuestaCorrecta })));
    expect(html).toContain('<p>La respuesta correcta es «9,81 m/s²».</p><p class="banda__feedback">');
  });
});

describe('cuerpoDelFeedback: el escapado', () => {
  it('escapa el enunciado, las opciones, la respuesta, la correcta, la explicación y las frases', () => {
    const item = { ...ITEM_CON_OPCIONES, enunciado: RARO, opciones: [RARO, 'x'] };
    const feedback = feedbackDe(false, { respuestaCorrecta: RARO, explicacion: RARO });
    const html = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, { item, respuesta: 'x', feedback, sesion: 'practica' });
    expect(html).not.toContain(RARO);
    // El enunciado, la opción (con su nota «Correcta»), la correcta de la banda y la explicación.
    expect(html.split(RARO_ESCAPADO)).toHaveLength(5);
    expect(html).toContain(`<p>La respuesta correcta es «${RARO_ESCAPADO}».</p>`);
    const numerico = cuerpoDelFeedback(DOMINIO_DE_PRUEBA, {
      item: ITEM_NUMERICO_CON_UNIDAD,
      respuesta: RARO,
      feedback: feedbackDe(false, { numerico: { valor: 'ilegible', formato: RARO } }),
      sesion: 'practica',
    });
    expect(numerico).not.toContain(RARO);
    expect(numerico).toContain(`<p>Tu respuesta: ${RARO_ESCAPADO}</p>`);
    expect(numerico).toContain(`<p>${RARO_ESCAPADO}</p><p class="banda__feedback">`);
  });

  it('codifica el dominio en el enlace y lo escapa para el atributo', () => {
    const html = cuerpoDelFeedback(RARO, guardadoDe('a', feedbackDe(true)));
    expect(html).toContain('href="/practica?dominio=a%3C%22%26&#39;%3Eb&amp;instruccion=vista" data-precarga');
    expect(html).not.toContain(RARO);
  });
});
