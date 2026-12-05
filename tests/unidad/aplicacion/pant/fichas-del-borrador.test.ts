import { describe, expect, it } from 'vitest';
import type { ItemContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { diagramaDeLaPieza, fichasDelBorrador } from '../../../../src/aplicacion/pant/fichas-del-borrador.ts';
import {
  FUENTE_BUENA,
  categoria,
  ejemplo,
  item,
  mesaDe,
  objetivo,
  tarea,
  tareaAntesDe,
} from '../comun/revision-fabricas.ts';

// Las fichas de la pantalla «Revisión del material» (ticket `pant-pantallas-material`): lógica pura sobre el borrador.

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';

const conRespuesta = (respuesta: unknown): ItemContenido => ({ ...item('I1'), respuesta }) as ItemContenido;

const respuestaDe = (pieza: ItemContenido): string | undefined => {
  const [ficha] = fichasDelBorrador(mesaDe({ items: [pieza] }).borrador);
  return ficha?.tipo === 'item' ? ficha.respuesta : undefined;
};

describe('fichasDelBorrador', () => {
  it('un borrador vacío no da ninguna ficha', () => {
    expect(fichasDelBorrador(mesaDe({}).borrador)).toStrictEqual([]);
  });

  it('da una ficha por pieza, en el orden de la revisión', () => {
    const borrador = mesaDe({
      objetivos: [objetivo('O1', [ejemplo('E1')]), objetivo('O2', [ejemplo('E2')])],
      ejemplos_resueltos: [{ ...ejemplo('E3'), objetivo: 'OA' }],
      items: [item('I1'), item('I2')],
      categorias: [categoria('C1')],
      tareas: [tarea('T1')],
    }).borrador;
    expect(fichasDelBorrador(borrador).map(({ tipo, id }) => `${tipo}:${id}`)).toStrictEqual([
      'objetivo:O1',
      'ejemplo:E1',
      'objetivo:O2',
      'ejemplo:E2',
      'ejemplo:E3',
      'item:I1',
      'item:I2',
      'categoria:C1',
      'tarea:T1',
    ]);
  });

  it('un objetivo lleva su instrucción como texto', () => {
    const [ficha] = fichasDelBorrador(mesaDe({ objetivos: [objetivo('O1')] }).borrador);
    expect(ficha).toStrictEqual({
      id: 'O1',
      tipo: 'objetivo',
      texto: 'Instrucción de O1',
      tieneDiagrama: false,
      tieneFuente: false,
    });
  });

  it('un ejemplo, dentro de su objetivo o aparte, lleva sus pasos en orden', () => {
    const conPasos = { ...ejemplo('E1'), pasos: ['Uno', 'Dos'] };
    const borrador = mesaDe({
      objetivos: [objetivo('O1', [conPasos])],
      ejemplos_resueltos: [{ ...conPasos, id: 'E2', objetivo: 'OA' }],
    }).borrador;
    const ejemplos = fichasDelBorrador(borrador).filter(({ tipo }) => tipo === 'ejemplo');
    expect(ejemplos).toStrictEqual([
      { id: 'E1', tipo: 'ejemplo', pasos: ['Uno', 'Dos'], tieneDiagrama: false, tieneFuente: false },
      { id: 'E2', tipo: 'ejemplo', pasos: ['Uno', 'Dos'], tieneDiagrama: false, tieneFuente: false },
    ]);
  });

  it('un ítem lleva el enunciado, la respuesta y el feedback', () => {
    const [ficha] = fichasDelBorrador(mesaDe({ items: [item('I1', FUENTE_BUENA)] }).borrador);
    expect(ficha).toStrictEqual({
      id: 'I1',
      tipo: 'item',
      texto: 'Enunciado de I1',
      respuesta: 'a',
      feedback: 'Feedback',
      tieneDiagrama: false,
      tieneFuente: true,
    });
  });

  it('una categoría lleva su descripción', () => {
    const [ficha] = fichasDelBorrador(mesaDe({ categorias: [categoria('C1')] }).borrador);
    expect(ficha).toStrictEqual({
      id: 'C1',
      tipo: 'categoria',
      texto: 'Descripción de C1',
      tieneDiagrama: false,
      tieneFuente: false,
    });
  });

  it('una tarea lleva `antesDe` solo si trae `antes_de`', () => {
    const borrador = mesaDe({ tareas: [tarea('T1'), tareaAntesDe('T2', 'T1')] }).borrador;
    const [sin, con] = fichasDelBorrador(borrador);
    expect(sin).toStrictEqual({
      id: 'T1',
      tipo: 'tarea',
      texto: 'Enunciado de T1',
      tieneDiagrama: false,
      tieneFuente: false,
    });
    expect(sin).not.toHaveProperty('antesDe');
    expect(con).toMatchObject({ id: 'T2', tipo: 'tarea', antesDe: 'T1' });
  });

  it('marca si la pieza trae fuente y si trae diagrama, objetivos y ejemplos', () => {
    const borrador = mesaDe({
      objetivos: [{ ...objetivo('O1', [{ ...ejemplo('E1'), diagrama: SVG }], FUENTE_BUENA), diagrama: SVG }],
      categorias: [categoria('C1', FUENTE_BUENA)],
    }).borrador;
    expect(
      fichasDelBorrador(borrador).map(({ id, tieneDiagrama, tieneFuente }) => [id, tieneDiagrama, tieneFuente]),
    ).toStrictEqual([
      ['O1', true, true],
      ['E1', true, false],
      ['C1', false, true],
    ]);
  });
});

describe('la respuesta de un ítem como texto', () => {
  it('con opciones, la correcta', () => {
    expect(respuestaDe(conRespuesta({ opciones: ['x', 'y'], correcta: 'y' }))).toBe('y');
  });

  it('escrita, las aceptadas separadas por « / »', () => {
    expect(respuestaDe(conRespuesta({ aceptadas: ['uno'] }))).toBe('uno');
    expect(respuestaDe(conRespuesta({ aceptadas: ['uno', 'one', '1'] }))).toBe('uno / one / 1');
  });

  it('numérica sin unidades, solo el valor', () => {
    expect(respuestaDe(conRespuesta({ valor: 9.81 }))).toBe('9.81');
  });

  it('numérica con unidades, el valor y las unidades separadas por « / »', () => {
    expect(respuestaDe(conRespuesta({ valor: 5, unidades: ['m/s', 'metros por segundo'] }))).toBe(
      '5 m/s / metros por segundo',
    );
    expect(respuestaDe(conRespuesta({ valor: 5, unidades: ['m'] }))).toBe('5 m');
  });
});

describe('diagramaDeLaPieza', () => {
  const borrador = mesaDe({
    objetivos: [{ ...objetivo('O1', [{ ...ejemplo('E1'), diagrama: SVG }]), diagrama: `${SVG}<!-- objetivo -->` }],
    items: [item('I1')],
  }).borrador;

  it('da el SVG de un objetivo y el de un ejemplo, sin tocarlo', () => {
    expect(diagramaDeLaPieza(borrador, 'O1')).toBe(`${SVG}<!-- objetivo -->`);
    expect(diagramaDeLaPieza(borrador, 'E1')).toBe(SVG);
  });

  it('da undefined si la pieza no trae diagrama o no existe', () => {
    expect(diagramaDeLaPieza(borrador, 'I1')).toBeUndefined();
    expect(diagramaDeLaPieza(borrador, 'NO-EXISTE')).toBeUndefined();
  });

  it('encuentra un ejemplo que va aparte', () => {
    const conAparte = mesaDe({ ejemplos_resueltos: [{ ...ejemplo('E9'), diagrama: SVG, objetivo: 'OA' }] }).borrador;
    expect(diagramaDeLaPieza(conAparte, 'E9')).toBe(SVG);
  });
});
