import { describe, expect, it } from 'vitest';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { incorporarEntrega } from '../../../../src/aplicacion/mate/redaccion.ts';
import {
  CATALOGO_DE_PRUEBA,
  entregaCon,
  ICONO_DE_PRUEBA,
  itemReservado,
  objetivoEntregado,
  REGLAS_DE_NOMBRE,
  SUGERIDOS_DE_PRUEBA,
} from './redaccion-fabricas.ts';
import { ejemplo, mesaDe, objetivo } from '../comun/revision-fabricas.ts';

// El nombre y el icono de un objetivo que entrega la IA (MATE-10): qué se aparta del borrador y con qué fallo, y
// cómo quedan los que entran.

const mesa = mesaDe({}, { objetivos: [objetivo('O1')] });

/** Un objetivo de la IA con ese nombre e icono; sin ellos si se pasa `undefined` (la propiedad no viene). */
function objetivoCon(nombre: unknown, icono: unknown, id = 'O2'): unknown {
  return {
    ...objetivo(id),
    ...(nombre === undefined ? {} : { nombre }),
    ...(icono === undefined ? {} : { icono }),
  };
}

/** Incorpora una entrega con esos objetivos a la mesa de prueba. */
const incorporar = (...objetivos: unknown[]) =>
  incorporarEntrega(mesa, entregaCon({ objetivos }), { reglas: REGLAS_DE_NOMBRE });

describe('incorporarEntrega: nombre del objetivo', () => {
  it('@MATE-10.1 un objetivo sin nombre se aparta con «nombre» y sin motivo, y no entra en el borrador', () => {
    const resultado = incorporar(objetivoCon(undefined, ICONO_DE_PRUEBA));
    expect(resultado.apartadas).toStrictEqual([{ falta: 'nombre' }]);
    expect(resultado.borrador.objetivos).toStrictEqual([]);
  });

  it.each<[string, unknown]>([
    ['en blanco', '   '],
    ['vacío', ''],
    ['que no es un texto', 5],
  ])('@MATE-10.1 un nombre %s se aparta con «nombre» y sin motivo', (_, nombre) => {
    expect(incorporar(objetivoCon(nombre, ICONO_DE_PRUEBA)).apartadas).toStrictEqual([{ falta: 'nombre' }]);
  });

  it('@MATE-10.2 un nombre de más de 30 caracteres se aparta con «nombre» y el motivo, sin la pieza', () => {
    const largo = 'a'.repeat(31);
    const resultado = incorporar(objetivoCon(largo, ICONO_DE_PRUEBA));
    expect(resultado.apartadas).toStrictEqual([{ falta: 'nombre', motivo: 'su nombre pasa de 30 caracteres' }]);
    expect(resultado.borrador.objetivos).toStrictEqual([]);
  });

  it('@MATE-10.2 un nombre de justo 30 caracteres entra', () => {
    const resultado = incorporar(objetivoCon('a'.repeat(30), ICONO_DE_PRUEBA));
    expect(resultado.apartadas).toStrictEqual([]);
    expect(resultado.borrador.objetivos).toHaveLength(1);
  });

  it('@MATE-10.1 el nombre se cuenta sin los espacios de los extremos, y se guarda sin ellos', () => {
    const resultado = incorporar(objetivoCon(`  ${'a'.repeat(30)}  `, ICONO_DE_PRUEBA));
    expect(resultado.apartadas).toStrictEqual([]);
    expect(resultado.borrador.objetivos.map(({ nombre }) => nombre)).toStrictEqual(['a'.repeat(30)]);
  });

  it('@MATE-10.1 el nombre limpio es el que queda en el borrador, con lo demás del objetivo igual', () => {
    const resultado = incorporar(objetivoCon('  Límites de funciones  ', ICONO_DE_PRUEBA));
    expect(resultado.borrador.objetivos).toStrictEqual([
      {
        ...objetivo('O2'),
        nombre: 'Límites de funciones',
        icono: ICONO_DE_PRUEBA,
        iconos_sugeridos: SUGERIDOS_DE_PRUEBA,
      },
    ]);
  });
});

describe('incorporarEntrega: icono del objetivo', () => {
  it('@MATE-10.1 un objetivo sin icono se aparta con «icono» y sin motivo, y no entra en el borrador', () => {
    const resultado = incorporar(objetivoCon('Límites', undefined));
    expect(resultado.apartadas).toStrictEqual([{ falta: 'icono' }]);
    expect(resultado.borrador.objetivos).toStrictEqual([]);
  });

  it('@MATE-10.10 un icono que no es del catálogo se aparta con «icono» y el motivo', () => {
    const resultado = incorporar(objetivoCon('Límites', 'no-esta'));
    expect(resultado.apartadas).toStrictEqual([{ falta: 'icono', motivo: 'su icono no está en el catálogo' }]);
    expect(resultado.borrador.objetivos).toStrictEqual([]);
  });

  it('@MATE-10.10 un SVG en vez de un id del catálogo se aparta igual', () => {
    const resultado = incorporar(objetivoCon('Límites', '<svg><circle r="1"/></svg>'));
    expect(resultado.apartadas).toStrictEqual([{ falta: 'icono', motivo: 'su icono no está en el catálogo' }]);
  });

  it('@MATE-10.1 con nombre e icono malos a la vez, se aparta una sola vez y por el nombre', () => {
    const resultado = incorporar(objetivoCon(undefined, 'no-esta'));
    expect(resultado.apartadas).toStrictEqual([{ falta: 'nombre' }]);
  });
});

describe('incorporarEntrega: el objetivo apartado y el válido', () => {
  it('@MATE-10.15 el apartado no entra en el borrador y el válido sí, cada uno en su sitio', () => {
    const resultado = incorporar(objetivoCon(undefined, ICONO_DE_PRUEBA, 'O2'), objetivoCon('Derivadas', 'i2', 'O3'));
    expect(resultado.apartadas).toStrictEqual([{ falta: 'nombre' }]);
    expect(resultado.borrador.objetivos.map(({ id, nombre }) => ({ id, nombre }))).toStrictEqual([
      { id: 'O3', nombre: 'Derivadas' },
    ]);
  });

  it('@MATE-10.15 las apartadas llevan solo «falta» y «motivo», sin la pieza ni su nombre', () => {
    const resultado = incorporar(
      objetivoCon('a'.repeat(31), ICONO_DE_PRUEBA, 'O2'),
      objetivoCon('Derivadas', 'no-esta', 'O3'),
      objetivoCon(undefined, ICONO_DE_PRUEBA, 'O4'),
    );
    expect(resultado.apartadas).toStrictEqual([
      { falta: 'nombre', motivo: 'su nombre pasa de 30 caracteres' },
      { falta: 'icono', motivo: 'su icono no está en el catálogo' },
      { falta: 'nombre' },
    ]);
    for (const apartada of resultado.apartadas) {
      expect(Object.keys(apartada)).not.toContain('pieza');
    }
  });

  it('@MATE-10.15 un objetivo con un fallo de formato se aparta con su fallo del formato, aunque no tenga nombre', () => {
    const sinInstruccion = { ...(objetivoCon(undefined, undefined) as ObjetivoContenido), instruccion: '' };
    expect(incorporar(sinInstruccion).apartadas).toStrictEqual([{ falta: 'instruccion' }]);
  });

  it('@MATE-10.15 un objetivo que no es un objeto se aparta por su formato, no por el nombre', () => {
    expect(incorporar('no soy un objetivo').apartadas).toStrictEqual([{ falta: 'id' }]);
  });
});

describe('incorporarEntrega: iconos sugeridos del objetivo', () => {
  const idsDelCatalogo = CATALOGO_DE_PRUEBA.flatMap(({ iconos }) => iconos.map(({ id }) => id));

  it('@MATE-10.16 sin sugeridos de la IA, se completan a 11 con los del ámbito del elegido, sin el elegido', () => {
    const resultado = incorporar(objetivoCon('Límites', 'i1'));
    expect(resultado.borrador.objetivos[0]?.iconos_sugeridos).toStrictEqual(SUGERIDOS_DE_PRUEBA);
    expect(resultado.borrador.objetivos[0]?.iconos_sugeridos).toHaveLength(11);
  });

  it('@MATE-10.16 lo que dice la IA va primero, depurado, y el resto se completa', () => {
    const dicho = ['b1', 'no-esta', 'b1', 'i1', 'i5'];
    const resultado = incorporar({ ...(objetivoCon('Límites', 'i1') as object), iconos_sugeridos: dicho });
    expect(resultado.borrador.objetivos[0]?.iconos_sugeridos).toStrictEqual([
      'b1',
      'i5',
      'i2',
      'i3',
      'i4',
      'i6',
      'i7',
      'i8',
      'i9',
      'i10',
      'i11',
    ]);
  });

  it('@MATE-10.16 con un icono de otro ámbito, primero se completa con el suyo y luego con los demás', () => {
    const resultado = incorporar(objetivoCon('Límites', 'b1'));
    expect(resultado.borrador.objetivos[0]?.iconos_sugeridos).toStrictEqual([
      'b2',
      'i1',
      'i2',
      'i3',
      'i4',
      'i5',
      'i6',
      'i7',
      'i8',
      'i9',
      'i10',
    ]);
  });

  it('@MATE-10.16 los sugeridos son siempre del catálogo y no incluyen el elegido', () => {
    const resultado = incorporar({ ...(objetivoCon('Límites', 'i3') as object), iconos_sugeridos: 'no es una lista' });
    const sugeridos = resultado.borrador.objetivos[0]?.iconos_sugeridos ?? [];
    expect(sugeridos).toHaveLength(11);
    expect(sugeridos).not.toContain('i3');
    expect(sugeridos.every((id) => idsDelCatalogo.includes(id))).toBe(true);
  });

  it('@MATE-10.16 los iconos sugeridos de un objetivo apartado no aparecen en ningún sitio', () => {
    const resultado = incorporar({ ...(objetivoCon(undefined, 'i1') as object), iconos_sugeridos: ['i2'] });
    expect(resultado.borrador.objetivos).toStrictEqual([]);
  });
});

describe('incorporarEntrega: con reservadosDe no se piden nombres', () => {
  it('@MATE-10.15 al pedir más reservados, los objetivos sin nombre ni icono se ignoran sin apartarlos', () => {
    const entrega = entregaCon({
      objetivos: [objetivoCon(undefined, undefined, 'O5')],
      items: [itemReservado('I2')],
    });
    const resultado = incorporarEntrega(mesa, entrega, { reglas: REGLAS_DE_NOMBRE, reservadosDe: 'O1' });
    expect(resultado.apartadas).toStrictEqual([]);
    expect(resultado.borrador.objetivos).toStrictEqual([]);
    expect(resultado.borrador.items.map(({ id }) => id)).toStrictEqual(['I2']);
  });

  it('@MATE-10.15 un ítem reservado se lee sin pedirle nombre ni icono a nada (los ítems no los tienen)', () => {
    const resultado = incorporarEntrega(mesa, entregaCon({ items: [itemReservado('I2')] }), {
      reglas: REGLAS_DE_NOMBRE,
      reservadosDe: 'O1',
    });
    expect(resultado.apartadas).toStrictEqual([]);
    expect(resultado.borrador.items).toStrictEqual([itemReservado('I2')]);
  });
});

describe('incorporarEntrega: el objetivo con nombre conserva lo demás', () => {
  it('@MATE-10.1 los ejemplos de dentro, la fuente y el resto del objetivo pasan tal cual', () => {
    const entregado = { ...objetivoEntregado('O2', [ejemplo('E1')]), diagrama: '<svg></svg>' };
    const resultado = incorporar(entregado);
    expect(resultado.borrador.objetivos).toStrictEqual([entregado]);
  });
});
