import { describe, expect, it } from 'vitest';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { PropuestaDeNombreGuardada } from '../../../../src/aplicacion/mate/mesa.ts';
import {
  corregirLaPropuesta,
  filasDeLaRevision,
  MARCA_DE_LA_IA,
  nombresDeLosObjetivos,
  propuestasDeLaIa,
} from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
import { ICONOS_SUGERIDOS_POR_OBJETIVO } from '../../../../src/dominio/comun/unidades.ts';
import { ICONO_DE_RESPALDO, type ReglasDeNombre } from '../../../../src/dominio/mate/nombre-e-icono.ts';
import { CATALOGO_DE_PRUEBA } from '../../dominio/mate/catalogo-de-prueba.ts';
import { mesaDe, objetivo } from '../comun/revision-fabricas.ts';

// La parte de las propuestas que toca a la IA y a la persona (MATE-10.9 a 10.14, 10.16, 10.20): lo que se saca de la
// respuesta de la IA, las filas de la revisión, la corrección de una propuesta y el nombre con que se enseña cada objetivo.

const MAXIMO = 20;
const REGLAS: ReglasDeNombre = { maximo: MAXIMO, catalogo: CATALOGO_DE_PRUEBA };

/** Los sugeridos de `a1` cuando la IA no da ninguno: el resto de su ámbito y después los del siguiente. */
const SUGERIDOS_DE_A1 = ['a2', 'a3', 'a4', 'a5', 'a6', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6'];

const nombrado = (id: string): ObjetivoContenido => ({ ...objetivo(id), nombre: `Nombre de ${id}`, icono: 'd1' });

const propuesta = (id: string, resto: Partial<PropuestaDeNombreGuardada> = {}): PropuestaDeNombreGuardada => ({
  objetivo: id,
  nombre: `Propuesta de ${id}`,
  icono: 'a1',
  ...resto,
});

/** Lo que dice la IA de un objetivo. */
const dice = (id: unknown, nombre: unknown, icono: unknown): object => ({ id, nombre, icono });

const PEDIDOS = new Set(['O1', 'O2']);

describe('propuestasDeLaIa', () => {
  it.each([
    ['null', null],
    ['un texto', 'hola'],
    ['una lista', []],
    ['un objeto sin `objetivos`', {}],
    ['`objetivos` que no es una lista', { objetivos: 'O1' }],
    ['una lista de cosas que no son objetos', { objetivos: [null, 3, 'O1', ['O1']] }],
    ['objetivos con un `id` que no es texto', { objetivos: [dice(1, 'Nombre', 'a1'), {}] }],
  ])('@MATE-10.10 una respuesta sin forma (%s) no da nada', (_caso, respuesta) => {
    expect(propuestasDeLaIa(respuesta, PEDIDOS, REGLAS)).toStrictEqual({ propuestas: [], apartadas: [] });
  });

  it('@MATE-10.9 una propuesta válida lleva el nombre limpio, el icono y los sugeridos completados', () => {
    const respuesta = { objetivos: [dice('O1', '  Fracciones \n', 'a1')] };
    expect(propuestasDeLaIa(respuesta, PEDIDOS, REGLAS)).toStrictEqual({
      propuestas: [{ objetivo: 'O1', nombre: 'Fracciones', icono: 'a1', iconos_sugeridos: SUGERIDOS_DE_A1 }],
      apartadas: [],
    });
  });

  it('@MATE-10.16 los sugeridos que da la IA van primero y se completa hasta 11, sin el icono elegido', () => {
    const respuesta = {
      objetivos: [{ ...dice('O1', 'Fracciones', 'a1'), iconos_sugeridos: ['d3', 'a1', 'zz', 'd3', 'g2'] }],
    };
    const { propuestas } = propuestasDeLaIa(respuesta, PEDIDOS, REGLAS);
    const sugeridos = propuestas[0]?.iconos_sugeridos;
    expect(sugeridos?.slice(0, 2)).toStrictEqual(['d3', 'g2']);
    expect(sugeridos).toHaveLength(ICONOS_SUGERIDOS_POR_OBJETIVO);
    expect(sugeridos).not.toContain('a1');
  });

  it('@MATE-10.20 la propuesta nunca lleva `escrita_por_la_persona`', () => {
    const respuesta = { objetivos: [dice('O1', 'Fracciones', 'a1')] };
    expect(propuestasDeLaIa(respuesta, PEDIDOS, REGLAS).propuestas[0]).not.toHaveProperty('escrita_por_la_persona');
  });

  it('@MATE-10.7 un `id` que no se pidió se ignora, sin apartarlo', () => {
    const respuesta = { objetivos: [dice('O9', 'Fracciones', 'a1'), dice('O1', 'Decimales', 'a2')] };
    const { propuestas, apartadas } = propuestasDeLaIa(respuesta, PEDIDOS, REGLAS);
    expect(propuestas.map(({ objetivo: id }) => id)).toStrictEqual(['O1']);
    expect(apartadas).toStrictEqual([]);
  });

  it('@MATE-10.9 si un `id` sale varias veces, solo vale la primera', () => {
    const respuesta = { objetivos: [dice('O1', 'Primera', 'a1'), dice('O1', 'Segunda', 'a2')] };
    const { propuestas } = propuestasDeLaIa(respuesta, PEDIDOS, REGLAS);
    expect(propuestas.map(({ nombre }) => nombre)).toStrictEqual(['Primera']);
  });

  it('@MATE-10.10 si la primera de un `id` falla, se aparta y la repetida no la sustituye', () => {
    const respuesta = { objetivos: [dice('O1', 'Primera', 'cohete'), dice('O1', 'Segunda', 'a2')] };
    expect(propuestasDeLaIa(respuesta, PEDIDOS, REGLAS)).toStrictEqual({
      propuestas: [],
      apartadas: [{ objetivo: 'O1', motivo: 'su icono no está en el catálogo' }],
    });
  });

  it('@MATE-10.10 un nombre largo se aparta con el máximo configurado', () => {
    const respuesta = { objetivos: [dice('O1', 'Un nombre de 31 caracteres o más', 'a1')] };
    expect(propuestasDeLaIa(respuesta, PEDIDOS, REGLAS).apartadas).toStrictEqual([
      { objetivo: 'O1', motivo: `su nombre pasa de ${String(MAXIMO)} caracteres` },
    ]);
  });

  it('@MATE-10.10 un icono fuera del catálogo, o un SVG, se aparta', () => {
    const respuesta = { objetivos: [dice('O1', 'Fracciones', 'cohete'), dice('O2', 'Decimales', '<svg/>')] };
    expect(propuestasDeLaIa(respuesta, PEDIDOS, REGLAS).apartadas).toStrictEqual([
      { objetivo: 'O1', motivo: 'su icono no está en el catálogo' },
      { objetivo: 'O2', motivo: 'su icono no está en el catálogo' },
    ]);
  });

  it('@MATE-10.2 si falta el nombre o el icono, se aparta diciendo qué falta', () => {
    const respuesta = { objetivos: [dice('O1', '   ', 'a1'), dice('O2', 'Decimales', undefined)] };
    expect(propuestasDeLaIa(respuesta, PEDIDOS, REGLAS).apartadas).toStrictEqual([
      { objetivo: 'O1', motivo: 'le falta el nombre' },
      { objetivo: 'O2', motivo: 'le falta el icono' },
    ]);
  });

  it('@MATE-10.9 las válidas y las apartadas de una misma respuesta se separan', () => {
    const respuesta = { objetivos: [dice('O1', 'Fracciones', 'a1'), dice('O2', '', 'a1')] };
    const resultado = propuestasDeLaIa(respuesta, PEDIDOS, REGLAS);
    expect(resultado.propuestas.map(({ objetivo: id }) => id)).toStrictEqual(['O1']);
    expect(resultado.apartadas.map(({ objetivo: id }) => id)).toStrictEqual(['O2']);
  });
});

describe('filasDeLaRevision', () => {
  it('@MATE-10.14 un objetivo con nombre e icono y sin propuesta no sale', () => {
    expect(filasDeLaRevision(mesaDe({}, { objetivos: [nombrado('O1')] }))).toStrictEqual([]);
  });

  it('@MATE-10.14 un objetivo sin nombre ni icono y sin propuesta sale con nombre vacío, icono de respaldo y rejilla vacía', () => {
    const mesa = mesaDe({}, { objetivos: [objetivo('O1')] });
    expect(filasDeLaRevision(mesa)).toStrictEqual([
      {
        objetivo: 'O1',
        instruccion: 'Instrucción de O1',
        marca: '',
        nombre: '',
        icono: ICONO_DE_RESPALDO,
        rejilla: [],
      },
    ]);
  });

  it('@MATE-10.14 sin propuesta, conserva el nombre o el icono que ya tenía', () => {
    const soloNombre = { ...objetivo('O1'), nombre: 'Solo nombre' };
    const soloIcono = { ...objetivo('O2'), icono: 'g1' };
    const filas = filasDeLaRevision(mesaDe({}, { objetivos: [soloNombre, soloIcono] }));
    expect(filas.map(({ nombre, icono }) => [nombre, icono])).toStrictEqual([
      ['Solo nombre', ICONO_DE_RESPALDO],
      ['', 'g1'],
    ]);
  });

  it('@MATE-10.11 una propuesta de la IA sale con la marca y la rejilla: el icono y los sugeridos', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1', { iconos_sugeridos: SUGERIDOS_DE_A1 })] },
      { objetivos: [objetivo('O1')] },
    );
    expect(filasDeLaRevision(mesa)).toStrictEqual([
      {
        objetivo: 'O1',
        instruccion: '',
        marca: MARCA_DE_LA_IA,
        nombre: 'Propuesta de O1',
        icono: 'a1',
        rejilla: ['a1', ...SUGERIDOS_DE_A1],
      },
    ]);
  });

  it('@MATE-10.11 la instrucción solo va mientras la fila no tiene nombre: con nombre propuesto o aprobado va vacía', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1')] },
      { objetivos: [objetivo('O1'), nombrado('O2'), { ...objetivo('O3'), nombre: 'Solo nombre' }, objetivo('O4')] },
    );

    expect(filasDeLaRevision(mesa).map(({ objetivo: id, instruccion }) => [id, instruccion])).toStrictEqual([
      ['O1', ''],
      ['O3', ''],
      ['O4', 'Instrucción de O4'],
    ]);
  });

  it('@MATE-10.14 una propuesta con el nombre vacío conserva la instrucción para reconocer el objetivo', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1', { nombre: '' })] }, { objetivos: [objetivo('O1')] });

    expect(filasDeLaRevision(mesa)[0]?.instruccion).toBe('Instrucción de O1');
  });

  it('@MATE-10.12 una propuesta escrita por la persona no lleva la marca', () => {
    const escrita = propuesta('O1', { escrita_por_la_persona: true });
    const mesa = mesaDe({ propuestas_de_nombre: [escrita] }, { objetivos: [objetivo('O1')] });
    expect(filasDeLaRevision(mesa)[0]?.marca).toBe('');
  });

  it('@MATE-10.14 una propuesta sin sugeridos tiene la rejilla vacía', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, { objetivos: [objetivo('O1')] });
    expect(filasDeLaRevision(mesa)[0]?.rejilla).toStrictEqual([]);
  });

  it('@MATE-10.12 la propuesta manda sobre el nombre y el icono aprobados, que también salen', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, { objetivos: [nombrado('O1')] });
    expect(filasDeLaRevision(mesa).map(({ nombre, icono }) => [nombre, icono])).toStrictEqual([
      ['Propuesta de O1', 'a1'],
    ]);
  });

  it('@MATE-10.11 salen en el orden del aprobado y no las propuestas de objetivos que ya no están', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O9'), propuesta('O2'), propuesta('O1')] },
      { objetivos: [objetivo('O1'), nombrado('O3'), objetivo('O2')] },
    );
    expect(filasDeLaRevision(mesa).map(({ objetivo: id }) => id)).toStrictEqual(['O1', 'O2']);
  });
});

describe('corregirLaPropuesta', () => {
  const conPropuestaDeO1 = (resto: Partial<PropuestaDeNombreGuardada> = {}) =>
    mesaDe({ propuestas_de_nombre: [propuesta('O1', resto)] }, { objetivos: [objetivo('O1'), objetivo('O2')] });

  it('@MATE-10.12 rechaza con `objetivo_no_encontrado` si el aprobado no tiene ese objetivo', () => {
    const resultado = corregirLaPropuesta(conPropuestaDeO1(), { objetivo: 'O9', nombre: 'Nuevo' }, REGLAS);
    expect(resultado).toMatchObject({ ok: false, causa: 'objetivo_no_encontrado' });
  });

  it('@MATE-10.12 cambia el nombre, lo deja limpio y marca la propuesta como de la persona', () => {
    const mesa = conPropuestaDeO1();
    const resultado = corregirLaPropuesta(mesa, { objetivo: 'O1', nombre: '  Nuevo  ' }, REGLAS);
    expect(resultado).toStrictEqual({
      ok: true,
      valor: {
        ...mesa,
        borrador: {
          ...mesa.borrador,
          propuestas_de_nombre: [propuesta('O1', { nombre: 'Nuevo', escrita_por_la_persona: true })],
        },
      },
    });
  });

  it('@MATE-10.12 cambia el icono y mantiene el nombre de la propuesta', () => {
    const resultado = corregirLaPropuesta(conPropuestaDeO1(), { objetivo: 'O1', icono: 'g2' }, REGLAS);
    expect(resultado).toMatchObject({ ok: true });
    expect(propuestasDe(resultado)).toStrictEqual([propuesta('O1', { icono: 'g2', escrita_por_la_persona: true })]);
  });

  it('@MATE-10.14 sin propuesta previa parte del nombre y el icono del objetivo aprobado', () => {
    const mesa = mesaDe({}, { objetivos: [nombrado('O1')] });
    const resultado = corregirLaPropuesta(mesa, { objetivo: 'O1', icono: 'g1' }, REGLAS);
    expect(propuestasDe(resultado)).toStrictEqual([
      { objetivo: 'O1', nombre: 'Nombre de O1', icono: 'g1', escrita_por_la_persona: true },
    ]);
  });

  it('@MATE-10.14 sin propuesta ni icono, el icono es el de respaldo', () => {
    const mesa = mesaDe({}, { objetivos: [objetivo('O1')] });
    const resultado = corregirLaPropuesta(mesa, { objetivo: 'O1', nombre: 'Escrito' }, REGLAS);
    expect(propuestasDe(resultado)).toStrictEqual([
      { objetivo: 'O1', nombre: 'Escrito', icono: ICONO_DE_RESPALDO, escrita_por_la_persona: true },
    ]);
  });

  it('@MATE-10.14 sin propuesta ni nombre, rechaza por el nombre', () => {
    const mesa = mesaDe({}, { objetivos: [objetivo('O1')] });
    expect(corregirLaPropuesta(mesa, { objetivo: 'O1', icono: 'a1' }, REGLAS)).toStrictEqual({
      ok: false,
      campo: 'nombre',
      motivo: 'Le falta el nombre.',
    });
  });

  it('@MATE-10.12 un nombre vacío o largo se rechaza por el campo `nombre` y no cambia nada', () => {
    const mesa = conPropuestaDeO1();
    expect(corregirLaPropuesta(mesa, { objetivo: 'O1', nombre: '  ' }, REGLAS)).toStrictEqual({
      ok: false,
      campo: 'nombre',
      motivo: 'Le falta el nombre.',
    });
    expect(corregirLaPropuesta(mesa, { objetivo: 'O1', nombre: 'Un nombre demasiado largo' }, REGLAS)).toStrictEqual({
      ok: false,
      campo: 'nombre',
      motivo: `su nombre pasa de ${String(MAXIMO)} caracteres`,
    });
  });

  it('@MATE-10.12 un icono fuera del catálogo se rechaza por el campo `icono`', () => {
    expect(corregirLaPropuesta(conPropuestaDeO1(), { objetivo: 'O1', icono: 'cohete' }, REGLAS)).toStrictEqual({
      ok: false,
      campo: 'icono',
      motivo: 'su icono no está en el catálogo',
    });
  });

  it('@MATE-10.16 con sugeridos antes, siguen siendo 11 y no repiten el icono nuevo', () => {
    const mesa = conPropuestaDeO1({ iconos_sugeridos: SUGERIDOS_DE_A1 });
    const resultado = corregirLaPropuesta(mesa, { objetivo: 'O1', icono: 'a2' }, REGLAS);
    const sugeridos = propuestasDe(resultado)[0]?.iconos_sugeridos;
    expect(sugeridos).toHaveLength(ICONOS_SUGERIDOS_POR_OBJETIVO);
    expect(sugeridos).not.toContain('a2');
    expect(sugeridos).toContain('a1');
  });

  it('@MATE-10.14 sin sugeridos antes, sin sugeridos ahora', () => {
    const resultado = corregirLaPropuesta(conPropuestaDeO1(), { objetivo: 'O1', icono: 'a2' }, REGLAS);
    expect(propuestasDe(resultado)[0]).not.toHaveProperty('iconos_sugeridos');
  });

  it('@MATE-10.12 las propuestas de otros objetivos no cambian', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1'), propuesta('O2')] },
      { objetivos: [objetivo('O1'), objetivo('O2')] },
    );
    const resultado = corregirLaPropuesta(mesa, { objetivo: 'O1', nombre: 'Nuevo' }, REGLAS);
    expect(propuestasDe(resultado)[1]).toStrictEqual(propuesta('O2'));
  });
});

/** Las propuestas del borrador de un resultado aceptado. */
function propuestasDe(resultado: ReturnType<typeof corregirLaPropuesta>): readonly PropuestaDeNombreGuardada[] {
  if (!resultado.ok) {
    throw new Error(`Se esperaba aceptar y se rechazó: ${resultado.motivo}`);
  }
  return resultado.valor.borrador.propuestas_de_nombre ?? [];
}

describe('nombresDeLosObjetivos', () => {
  it('@MATE-10.12 la propuesta manda; si no, el nombre aprobado; y si no, el de respaldo', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1')] },
      {
        objetivos: [
          nombrado('O1'),
          nombrado('O2'),
          { ...objetivo('O3'), instruccion: 'Sumar fracciones con distinto denominador' },
        ],
      },
    );
    expect(nombresDeLosObjetivos(mesa, MAXIMO)).toStrictEqual([
      { objetivo: 'O1', nombre: 'Propuesta de O1', icono: 'a1' },
      { objetivo: 'O2', nombre: 'Nombre de O2', icono: 'd1' },
      { objetivo: 'O3', nombre: 'Sumar fracciones…', icono: ICONO_DE_RESPALDO },
    ]);
  });
});
