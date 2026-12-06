import { describe, expect, it } from 'vitest';
import {
  formaDeLaRespuesta,
  piezaCorregida,
  valoresDeLaPieza,
} from '../../../../../src/interfaz/pantallas/material/formulario-de-correccion.ts';
import {
  aparte,
  cambiando,
  CATEGORIA,
  conFuente,
  dentro,
  deItem,
  ITEM_ESCRITO,
  ITEM_NUMERICO,
  ITEM_NUMERICO_SIN_UNIDADES,
  ITEM_OPCIONES,
  OBJETIVO,
  respuestaDe,
  RUBRICA,
  TAREA,
  TAREA_ANTES_DE,
  TODAS,
} from './piezas-del-formulario.ts';

import { item } from '../../../aplicacion/comun/revision-fabricas.ts';

// El formulario de «Corregir una pieza» (decisión 10 de `pant-pantallas-material`): de la pieza a los campos y de los
// campos a la pieza que se manda a `corregirPieza`. Es lógica pura. El rechazo, en `control-del-rechazo.test.ts`.

describe('formaDeLaRespuesta', () => {
  it('distingue las tres formas de la respuesta de un ítem', () => {
    expect(formaDeLaRespuesta(ITEM_OPCIONES)).toBe('opciones');
    expect(formaDeLaRespuesta(ITEM_ESCRITO)).toBe('aceptadas');
    expect(formaDeLaRespuesta(ITEM_NUMERICO)).toBe('numerica');
  });

  it('da undefined en una pieza que no es un ítem', () => {
    expect([OBJETIVO, dentro(), aparte(), CATEGORIA, TAREA].map(formaDeLaRespuesta)).toStrictEqual(
      Array(5).fill(undefined),
    );
  });
});

describe('valoresDeLaPieza', () => {
  it('un objetivo: la instrucción en texto', () => {
    expect(valoresDeLaPieza(OBJETIVO)).toStrictEqual({ texto: 'Instrucción de O1' });
  });

  it('un ejemplo: un paso por línea', () => {
    const pendiente = dentro({ id: 'E1', pasos: ['Primero', 'Segundo'] });
    expect(valoresDeLaPieza(pendiente)).toStrictEqual({ pasos: 'Primero\nSegundo' });
  });

  it('un ítem reservado marca la casilla con on', () => {
    expect(valoresDeLaPieza(deItem({ ...item('I1'), reservado: true }))).toMatchObject({ reservado: 'on' });
  });

  it('un ítem de opciones: enunciado, feedback, reservado vacío, opciones por líneas y correcta', () => {
    expect(valoresDeLaPieza(ITEM_OPCIONES)).toStrictEqual({
      texto: 'Enunciado de I1',
      feedback: 'Feedback',
      reservado: '',
      opciones: 'a\nb',
      correcta: 'a',
    });
  });

  it('un ítem escrito y uno numérico: las aceptadas, el valor con String y las unidades por líneas', () => {
    expect(valoresDeLaPieza(ITEM_ESCRITO)).toMatchObject({ aceptadas: 'uno\none' });
    expect(valoresDeLaPieza(ITEM_NUMERICO)).toMatchObject({ valor: '2.5', unidades: 'm\nmetros' });
    expect(valoresDeLaPieza(ITEM_NUMERICO_SIN_UNIDADES)).toMatchObject({ valor: '0.5', unidades: '' });
  });

  it('una tarea: el enunciado y antes_de, vacío si no lo trae', () => {
    expect(valoresDeLaPieza(TAREA)).toStrictEqual({ texto: 'Enunciado de T1', antes_de: '' });
    expect(valoresDeLaPieza(TAREA_ANTES_DE)).toStrictEqual({ texto: 'Enunciado de T2', antes_de: 'T1' });
  });

  it('una categoría: la descripción en texto, y la cita solo si la pieza la trae', () => {
    expect(valoresDeLaPieza(conFuente(CATEGORIA))).toStrictEqual({
      texto: 'Descripción de C1',
      documento: 'apuntes.pdf',
      lugar: 'página 12',
      fragmento: 'buena',
    });
    // Sin cita en la pieza, solo está la descripción de la categoría, como texto.
    expect(valoresDeLaPieza(CATEGORIA)).toStrictEqual({ texto: 'Descripción de C1' });
  });
});

describe('piezaCorregida: ida y vuelta', () => {
  it.each(TODAS)('con los valores de %s sin tocar da la pieza original', (_nombre, pendiente) => {
    expect(piezaCorregida(pendiente, valoresDeLaPieza(pendiente))).toStrictEqual(pendiente.pieza);
  });

  it('con una cita también da la pieza original', () => {
    for (const [, pendiente] of TODAS) {
      const citada = conFuente(pendiente);
      expect(piezaCorregida(citada, valoresDeLaPieza(citada))).toStrictEqual(citada.pieza);
    }
  });
});

describe('piezaCorregida: cada campo editado se cambia y lo demás se conserva', () => {
  it('un objetivo: la instrucción; el id, los ejemplos y el diagrama quedan', () => {
    expect(piezaCorregida(OBJETIVO, cambiando(OBJETIVO, { texto: 'Otra' }))).toStrictEqual({
      ...OBJETIVO.pieza,
      instruccion: 'Otra',
    });
  });

  it('un ejemplo: los pasos; un ejemplo aparte conserva su objetivo', () => {
    expect(piezaCorregida(dentro(), { pasos: 'Uno\nDos' })).toStrictEqual({ id: 'E1', pasos: ['Uno', 'Dos'] });
    expect(piezaCorregida(aparte(), { pasos: 'Uno' })).toStrictEqual({ id: 'E2', objetivo: 'O0', pasos: ['Uno'] });
  });

  it('un ítem de opciones: enunciado, feedback, opciones y correcta; id, objetivo, categoria, tipo y diagnostico quedan', () => {
    const valores = cambiando(ITEM_OPCIONES, { texto: 'P', feedback: 'F', opciones: 'x\ny\nz', correcta: 'y' });
    expect(piezaCorregida(ITEM_OPCIONES, valores)).toStrictEqual({
      ...ITEM_OPCIONES.pieza,
      enunciado: 'P',
      feedback: 'F',
      respuesta: { opciones: ['x', 'y', 'z'], correcta: 'y' },
    });
  });

  it('un ítem de respuesta escrita: las aceptadas', () => {
    expect(piezaCorregida(ITEM_ESCRITO, cambiando(ITEM_ESCRITO, { aceptadas: 'tres' }))).toStrictEqual({
      ...ITEM_ESCRITO.pieza,
      respuesta: { aceptadas: ['tres'] },
    });
  });

  it('un ítem numérico: valor y unidades; la tolerancia queda', () => {
    const valores = cambiando(ITEM_NUMERICO, { valor: '7', unidades: 'km' });
    expect(respuestaDe(piezaCorregida(ITEM_NUMERICO, valores))).toStrictEqual({
      valor: 7,
      unidades: ['km'],
      tolerancia: 0.1,
    });
  });

  it('una categoría: la descripción; el grupo queda', () => {
    expect(piezaCorregida(CATEGORIA, { texto: 'Nueva' })).toStrictEqual({
      id: 'C1',
      descripcion: 'Nueva',
      grupo_parecidas: 'G1',
    });
  });

  it('una tarea: el enunciado y antes_de; la rúbrica queda', () => {
    expect(piezaCorregida(TAREA, { texto: 'E', antes_de: 'T9' })).toStrictEqual({
      id: 'T1',
      enunciado: 'E',
      rubrica: RUBRICA,
      antes_de: 'T9',
    });
  });

  it('la cita: documento, lugar y fragmento', () => {
    const citada = conFuente(CATEGORIA);
    const valores = cambiando(citada, { documento: 'otro.pdf', lugar: 'página 3', fragmento: 'cita nueva' });
    expect(piezaCorregida(citada, valores)).toMatchObject({
      fuente: { documento: 'otro.pdf', lugar: 'página 3', fragmento: 'cita nueva' },
    });
  });
});

describe('piezaCorregida: los casos de borde', () => {
  it('reservado: con on, true; con vacío o con otra cosa, la propiedad no está', () => {
    const marcado = piezaCorregida(ITEM_OPCIONES, cambiando(ITEM_OPCIONES, { reservado: 'on' }));
    expect(marcado).toMatchObject({ reservado: true });
    const eraReservado = deItem({ ...item('I1'), reservado: true });
    expect(piezaCorregida(eraReservado, { reservado: '' })).not.toHaveProperty('reservado');
    for (const reservado of ['', 'true', 'ON']) {
      const pieza = piezaCorregida(ITEM_OPCIONES, cambiando(ITEM_OPCIONES, { reservado }));
      expect(pieza).not.toHaveProperty('reservado');
    }
  });

  it('antes_de vacío o en blanco quita la propiedad', () => {
    for (const antesDe of ['', '   ']) {
      const pieza = piezaCorregida(TAREA_ANTES_DE, cambiando(TAREA_ANTES_DE, { antes_de: antesDe }));
      expect(pieza).not.toHaveProperty('antes_de');
    }
  });

  it('los textos van sin espacios de los lados', () => {
    const pieza = piezaCorregida(
      ITEM_OPCIONES,
      cambiando(ITEM_OPCIONES, { texto: '  P  ', feedback: '\tF\n', correcta: ' a ' }),
    );
    expect(pieza).toMatchObject({ enunciado: 'P', feedback: 'F', respuesta: { correcta: 'a' } });
  });

  it('las listas se parten por \\n y por \\r\\n, sin espacios de los lados y sin líneas vacías', () => {
    const pasos = piezaCorregida(dentro(), { pasos: ' Uno \r\n\r\n  \r\nDos\n\nTres \r\n' });
    expect(pasos).toMatchObject({ pasos: ['Uno', 'Dos', 'Tres'] });
    const opciones = piezaCorregida(ITEM_OPCIONES, cambiando(ITEM_OPCIONES, { opciones: ' a \n\n b\r\n' }));
    expect(respuestaDe(opciones)).toStrictEqual({ opciones: ['a', 'b'], correcta: 'a' });
  });

  it('unidades sin ninguna línea quita la propiedad', () => {
    for (const unidades of ['', '  \n \r\n']) {
      const pieza = piezaCorregida(ITEM_NUMERICO, cambiando(ITEM_NUMERICO, { unidades }));
      expect(respuestaDe(pieza)).toStrictEqual({ valor: 2.5, tolerancia: 0.1 });
    }
  });

  it('el valor admite coma o punto decimal y espacios de los lados', () => {
    for (const [escrito, numero] of [
      ['1,5', 1.5],
      ['1.5', 1.5],
      [' -3 ', -3],
      ['0', 0],
      ['+2,5', 2.5],
    ] as const) {
      const pieza = piezaCorregida(ITEM_NUMERICO, cambiando(ITEM_NUMERICO, { valor: escrito }));
      expect(respuestaDe(pieza)).toMatchObject({ valor: numero });
    }
  });

  it('un valor en hexadecimal (0x10) se manda como texto, no como 16', () => {
    const pieza = piezaCorregida(ITEM_NUMERICO, cambiando(ITEM_NUMERICO, { valor: '0x10' }));
    expect(respuestaDe(pieza)).toMatchObject({ valor: '0x10' });
  });

  it('un valor en notación científica (1e3) se manda como texto, no como 1000', () => {
    const pieza = piezaCorregida(ITEM_NUMERICO, cambiando(ITEM_NUMERICO, { valor: '1e3' }));
    expect(respuestaDe(pieza)).toMatchObject({ valor: '1e3' });
  });

  it('un valor vacío o que no es un número decimal finito se manda como texto, para que corregirPieza lo rechace', () => {
    for (const escrito of ['', '   ', 'abc', '1,2,3', 'Infinity', '1 2', '.5', '5.', '--1', '1'.repeat(400)]) {
      const pieza = piezaCorregida(ITEM_NUMERICO, cambiando(ITEM_NUMERICO, { valor: escrito }));
      expect(respuestaDe(pieza)).toMatchObject({ valor: escrito.trim() });
    }
  });

  it('un campo que falta en los valores vale vacío', () => {
    expect(piezaCorregida(TAREA_ANTES_DE, {})).toStrictEqual({
      id: 'T2',
      enunciado: '',
      rubrica: RUBRICA,
    });
    expect(piezaCorregida(ITEM_ESCRITO, {})).toMatchObject({
      respuesta: { aceptadas: [] },
      enunciado: '',
      feedback: '',
    });
  });

  it('la fuente solo está si la pieza ya la traía, aunque lleguen sus campos', () => {
    const sinCita = piezaCorregida(CATEGORIA, cambiando(CATEGORIA, { documento: 'd', lugar: 'l', fragmento: 'f' }));
    expect(sinCita).not.toHaveProperty('fuente');
    const citada = conFuente(CATEGORIA);
    const pieza = piezaCorregida(citada, cambiando(citada, { documento: ' d ', lugar: ' l ', fragmento: ' f ' }));
    expect(pieza).toMatchObject({ fuente: { documento: 'd', lugar: 'l', fragmento: 'f' } });
  });
});
