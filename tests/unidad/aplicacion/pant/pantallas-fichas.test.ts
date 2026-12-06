import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import {
  categoria,
  codificar,
  ejemplo,
  escribirMesa,
  item,
  mesaDe,
  objetivo,
  tarea,
} from '../comun/revision-fabricas.ts';

// Los casos `fichasDelBorrador`, `diagramaDeLaPieza` y `piezaDelBorrador` de la pantalla «Revisión del material», con ficheros en memoria.

const DOMINIO = 'ficticio';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';

function entorno() {
  const { ficheros } = ficherosEnMemoria();
  const app = crearAplicacion(dependenciasDePrueba(ficheros, () => ({})));
  return { app, ficheros };
}

/** Un borrador con un objetivo con diagrama (O1), un ítem sin él (I1), una categoría y una tarea. */
const BORRADOR = {
  objetivos: [{ ...objetivo('O1'), diagrama: SVG }],
  items: [item('I1')],
  categorias: [categoria('C1')],
  tareas: [tarea('T1')],
};

describe('fichasDelBorrador', () => {
  it('con un dominio que no se puede poner en una ruta rechaza con el campo dominio, sin leer nada', () => {
    const { app } = entorno();
    expect(app.fichasDelBorrador({ dominio: '../secreto' })).toMatchObject({ ok: false, campo: 'dominio' });
    expect(app.diagramaDeLaPieza({ dominio: 'Con Mayúsculas', pieza: 'O1' })).toMatchObject({
      ok: false,
      campo: 'dominio',
    });
  });

  it('sin fichero de borrador da una lista vacía', () => {
    const { app, ficheros } = entorno();
    // Solo el aprobado: el borrador no existe y `leerMesa` lo da vacío.
    ficheros.escribir(`contenido/${DOMINIO}.json`, codificar(mesaDe({}).aprobado));
    expect(app.fichasDelBorrador({ dominio: DOMINIO })).toStrictEqual({ ok: true, valor: [] });
  });

  it('da una ficha por pieza pendiente, en el orden de la revisión', () => {
    const { app, ficheros } = entorno();
    escribirMesa(ficheros, mesaDe(BORRADOR), DOMINIO);
    const resultado = app.fichasDelBorrador({ dominio: DOMINIO });
    expect(resultado.ok ? resultado.valor.map(({ tipo, id }) => `${tipo}:${id}`) : resultado).toStrictEqual([
      'objetivo:O1',
      'item:I1',
      'categoria:C1',
      'tarea:T1',
    ]);
  });

  it('rechaza como la revisión si un id se repite entre el borrador y el aprobado', () => {
    const { app, ficheros } = entorno();
    escribirMesa(ficheros, mesaDe({ items: [item('I1')] }, { items: [item('I1')] }), DOMINIO);
    const resultado = app.fichasDelBorrador({ dominio: DOMINIO });
    expect(resultado).toMatchObject({ ok: false, causa: 'id_repetido' });
    expect(resultado.ok ? '' : resultado.motivo).toContain('I1');
  });
});

describe('diagramaDeLaPieza', () => {
  it('da el SVG de una pieza pendiente que lo trae, tal cual', () => {
    const { app, ficheros } = entorno();
    escribirMesa(ficheros, mesaDe(BORRADOR), DOMINIO);
    expect(app.diagramaDeLaPieza({ dominio: DOMINIO, pieza: 'O1' })).toStrictEqual({ ok: true, valor: SVG });
  });

  it('da el SVG de un ejemplo que va dentro de un objetivo', () => {
    const { app, ficheros } = entorno();
    const borrador = { objetivos: [objetivo('O1', [{ ...ejemplo('E1'), diagrama: SVG }])] };
    escribirMesa(ficheros, mesaDe(borrador), DOMINIO);
    expect(app.diagramaDeLaPieza({ dominio: DOMINIO, pieza: 'E1' })).toStrictEqual({ ok: true, valor: SVG });
  });

  it('rechaza con sin_diagrama una pieza que existe pero no lo trae', () => {
    const { app, ficheros } = entorno();
    escribirMesa(ficheros, mesaDe(BORRADOR), DOMINIO);
    expect(app.diagramaDeLaPieza({ dominio: DOMINIO, pieza: 'I1' })).toMatchObject({
      ok: false,
      causa: 'sin_diagrama',
    });
  });
});

describe('piezaDelBorrador', () => {
  /** Un borrador con un objetivo con un ejemplo dentro (E1), un ejemplo aparte (E2) y un ítem, una categoría y una tarea. */
  const BORRADOR_CON_EJEMPLOS = {
    ...BORRADOR,
    objetivos: [objetivo('O1', [ejemplo('E1')])],
    ejemplos_resueltos: [{ ...ejemplo('E2'), objetivo: 'O0' }],
  };

  it('con un dominio que no se puede poner en una ruta rechaza con el campo dominio, sin leer nada', () => {
    const { app } = entorno();
    expect(app.piezaDelBorrador({ dominio: '../secreto', pieza: 'I1' })).toMatchObject({
      ok: false,
      campo: 'dominio',
    });
  });

  it('da una pieza que existe tal como está guardada, con su tipo', () => {
    const { app, ficheros } = entorno();
    escribirMesa(ficheros, mesaDe(BORRADOR_CON_EJEMPLOS), DOMINIO);
    expect(app.piezaDelBorrador({ dominio: DOMINIO, pieza: 'I1' })).toStrictEqual({
      ok: true,
      valor: { tipo: 'item', pieza: item('I1') },
    });
    expect(app.piezaDelBorrador({ dominio: DOMINIO, pieza: 'O1' })).toStrictEqual({
      ok: true,
      valor: { tipo: 'objetivo', pieza: objetivo('O1', [ejemplo('E1')]) },
    });
  });

  it('da un ejemplo dentro de su objetivo con aparte false y uno que va aparte con aparte true', () => {
    const { app, ficheros } = entorno();
    escribirMesa(ficheros, mesaDe(BORRADOR_CON_EJEMPLOS), DOMINIO);
    expect(app.piezaDelBorrador({ dominio: DOMINIO, pieza: 'E1' })).toStrictEqual({
      ok: true,
      valor: { tipo: 'ejemplo', pieza: ejemplo('E1'), objetivo: 'O1', aparte: false },
    });
    expect(app.piezaDelBorrador({ dominio: DOMINIO, pieza: 'E2' })).toStrictEqual({
      ok: true,
      valor: { tipo: 'ejemplo', pieza: { ...ejemplo('E2'), objetivo: 'O0' }, objetivo: 'O0', aparte: true },
    });
  });
});

// Las dos lecturas de una pieza del borrador rechazan igual: la que no está pendiente y el id repetido.
describe.each(['diagramaDeLaPieza', 'piezaDelBorrador'] as const)('%s: rechazos de la pieza', (caso) => {
  it('rechaza con pieza_no_encontrada una pieza que no está en el borrador, aunque esté aprobada', () => {
    const { app, ficheros } = entorno();
    escribirMesa(ficheros, mesaDe(BORRADOR, { items: [item('I9')] }), DOMINIO);
    for (const pieza of ['NO-EXISTE', 'I9']) {
      expect(app[caso]({ dominio: DOMINIO, pieza })).toMatchObject({ ok: false, causa: 'pieza_no_encontrada' });
    }
  });

  it('rechaza como la revisión si el id se repite', () => {
    const { app, ficheros } = entorno();
    escribirMesa(ficheros, mesaDe({ items: [item('I1')] }, { items: [item('I1')] }), DOMINIO);
    expect(app[caso]({ dominio: DOMINIO, pieza: 'I1' })).toMatchObject({ ok: false, causa: 'id_repetido' });
  });
});
