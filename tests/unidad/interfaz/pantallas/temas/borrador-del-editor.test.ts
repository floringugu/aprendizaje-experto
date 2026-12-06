import { describe, expect, it } from 'vitest';
import type { BorradorDeTema, CampoEditable } from '../../../../../src/aplicacion/pant/temas.ts';
import { borradorDeFabrica } from '../../../../../src/dominio/pant/temas-de-fabrica.ts';
import {
  borradorDeLosParametros,
  CAMPO_DE_LA_BASE,
  CAMPO_DEL_NOMBRE,
  CAMPO_DEL_REEMPLAZO,
  CAMPOS_DE_COLOR,
  colorDelCampo,
  conElColor,
  conElModo,
  modoDeLosParametros,
  parametrosDelEditor,
} from '../../../../../src/interfaz/pantallas/temas/borrador-del-editor.ts';

// El borrador que viaja en la URL y en el cuerpo del formulario del editor (@PANT-5.2, @PANT-5.3, @PANT-6.4).

/** Un borrador con un color distinto en cada campo, para ver que cada uno va a su sitio. */
const PARTIDA: BorradorDeTema = {
  base: 'Mar',
  fondo: '#111111',
  acento: '#222222',
  bloques: { melocoton: '#333333', menta: '#444444', cielo: '#555555', limon: '#666666' },
};

describe('los nombres de los campos', () => {
  it('son base, nombre y reemplaza', () => {
    expect(CAMPO_DE_LA_BASE).toBe('base');
    expect(CAMPO_DEL_NOMBRE).toBe('nombre');
    expect(CAMPO_DEL_REEMPLAZO).toBe('reemplaza');
  });

  it('los de color son el fondo, el acento y los cuatro bloques, en ese orden', () => {
    expect(CAMPOS_DE_COLOR).toEqual([
      'fondo',
      'acento',
      'bloque-melocoton',
      'bloque-menta',
      'bloque-cielo',
      'bloque-limon',
    ]);
  });
});

describe('colorDelCampo', () => {
  it.each([
    ['fondo', '#111111'],
    ['acento', '#222222'],
    ['bloque-melocoton', '#333333'],
    ['bloque-menta', '#444444'],
    ['bloque-cielo', '#555555'],
    ['bloque-limon', '#666666'],
  ] as const)('el campo %s es %s', (campo, color) => {
    expect(colorDelCampo(PARTIDA, campo)).toBe(color);
  });
});

describe('conElColor', () => {
  it.each([
    ['fondo', { fondo: '#abcdef' }],
    ['acento', { acento: '#abcdef' }],
    ['bloque-melocoton', { bloques: { ...PARTIDA.bloques, melocoton: '#abcdef' } }],
    ['bloque-menta', { bloques: { ...PARTIDA.bloques, menta: '#abcdef' } }],
    ['bloque-cielo', { bloques: { ...PARTIDA.bloques, cielo: '#abcdef' } }],
    ['bloque-limon', { bloques: { ...PARTIDA.bloques, limon: '#abcdef' } }],
  ] as const)('cambia solo el campo %s', (campo, cambio) => {
    expect(conElColor(PARTIDA, campo, '#abcdef')).toEqual({ ...PARTIDA, ...cambio });
  });

  it('no toca el borrador de partida', () => {
    conElColor(PARTIDA, 'bloque-cielo', '#abcdef');
    expect(PARTIDA.bloques.cielo).toBe('#555555');
  });
});

describe('borradorDeLosParametros', () => {
  const desde = (consulta: string): BorradorDeTema => borradorDeLosParametros(new URLSearchParams(consulta), PARTIDA);

  it.each([
    ['fondo', 'fondo=%23abcdef'],
    ['acento', 'acento=%23abcdef'],
    ['bloque-melocoton', 'bloque-melocoton=%23abcdef'],
    ['bloque-menta', 'bloque-menta=%23abcdef'],
    ['bloque-cielo', 'bloque-cielo=%23abcdef'],
    ['bloque-limon', 'bloque-limon=%23abcdef'],
  ] as const)('un %s válido cambia solo ese campo (@PANT-5.3)', (campo: CampoEditable, consulta) => {
    expect(desde(consulta)).toEqual(conElColor(PARTIDA, campo, '#abcdef'));
  });

  it('con los seis colores cambia los seis, y la base sigue siendo la de la partida', () => {
    const borrador = desde(
      'fondo=%23010101&acento=%23020202&bloque-melocoton=%23030303&bloque-menta=%23040404&bloque-cielo=%23050505&bloque-limon=%23060606&base=Prado',
    );
    expect(borrador).toEqual({
      base: 'Mar',
      fondo: '#010101',
      acento: '#020202',
      bloques: { melocoton: '#030303', menta: '#040404', cielo: '#050505', limon: '#060606' },
    });
  });

  it('sin ningún parámetro devuelve la partida tal cual', () => {
    expect(desde('')).toEqual(PARTIDA);
  });

  it('un campo que falta se queda como estaba y los demás cambian', () => {
    expect(desde('acento=%23abcdef').fondo).toBe('#111111');
  });

  it('acepta mayúsculas y las pasa a minúsculas, que es como la aplicación guarda los colores', () => {
    expect(desde('fondo=%23ABCDEF&acento=%23aBcDeF').fondo).toBe('#abcdef');
    expect(desde('fondo=%23ABCDEF&acento=%23aBcDeF').acento).toBe('#abcdef');
  });

  it('acepta los dígitos del 0 al 9 y las letras de la a a la f, y nada más', () => {
    expect(desde('fondo=%23098afF').fondo).toBe('#098aff');
    expect(desde('fondo=%23ggggg0').fondo).toBe('#111111');
    expect(desde('fondo=%23abcdeg').fondo).toBe('#111111');
  });

  it.each([
    ['sin la almohadilla', 'fondo=abcdef'],
    ['con cinco dígitos', 'fondo=%23abcde'],
    ['con siete dígitos', 'fondo=%23abcdef0'],
    ['con tres dígitos, como #abc', 'fondo=%23abc'],
    ['con un espacio delante', 'fondo=+%23abcdef'],
    ['con un espacio detrás', 'fondo=%23abcdef+'],
    ['con un salto de línea detrás', 'fondo=%23abcdef%0A'],
    ['con algo delante', 'fondo=x%23abcdef'],
    ['vacío', 'fondo='],
    ['con un nombre de color', 'fondo=red'],
  ])('un color %s no cambia el campo (@PANT-5.2)', (_caso, consulta) => {
    expect(desde(consulta)).toEqual(PARTIDA);
  });

  it('un color no válido no impide que cambien los válidos', () => {
    expect(desde('fondo=nada&acento=%23abcdef')).toEqual({ ...PARTIDA, acento: '#abcdef' });
  });

  it('usa el primer valor de un campo repetido', () => {
    expect(desde('fondo=%23abcdef&fondo=%23fedcba').fondo).toBe('#abcdef');
  });
});

describe('parametrosDelEditor', () => {
  it('lleva base, nombre, reemplaza y los seis colores, en ese orden', () => {
    expect(parametrosDelEditor({ ...PARTIDA, base: 'Mar' }, 'Bosque', 'Antiguo').toString()).toBe(
      'base=Mar&nombre=Bosque&reemplaza=Antiguo&fondo=%23111111&acento=%23222222&bloque-melocoton=%23333333&bloque-menta=%23444444&bloque-cielo=%23555555&bloque-limon=%23666666',
    );
  });

  it('sin nombre no lleva el campo nombre', () => {
    expect(parametrosDelEditor({ ...PARTIDA, base: 'Prado' }, '', 'Antiguo').has('nombre')).toBe(false);
    expect(parametrosDelEditor({ ...PARTIDA, base: 'Prado' }, '', 'Antiguo').get('reemplaza')).toBe('Antiguo');
  });

  it('sin reemplaza no lleva el campo reemplaza', () => {
    const parametros = parametrosDelEditor({ ...PARTIDA, base: 'Prado' }, 'Bosque', undefined);
    expect(parametros.has('reemplaza')).toBe(false);
    expect(parametros.toString()).toBe(
      'base=Prado&nombre=Bosque&fondo=%23111111&acento=%23222222&bloque-melocoton=%23333333&bloque-menta=%23444444&bloque-cielo=%23555555&bloque-limon=%23666666',
    );
  });

  it('un reemplaza vacío se lleva tal cual: quien lo manda decide si lo hay', () => {
    expect(parametrosDelEditor({ ...PARTIDA, base: 'Base' }, 'x', '').get('reemplaza')).toBe('');
  });

  it('la base es la del borrador que se describe', () => {
    expect(parametrosDelEditor({ ...PARTIDA, base: 'Arcilla' }, 'x', undefined).get('base')).toBe('Arcilla');
  });

  it('el nombre y el tema que se reemplaza llevan lo que escribió la persona, también con símbolos', () => {
    const parametros = parametrosDelEditor({ ...PARTIDA, base: 'Mar' }, 'A&B <c> "d"', "Mi 'tema'");
    expect(parametros.get('nombre')).toBe('A&B <c> "d"');
    expect(parametros.get('reemplaza')).toBe("Mi 'tema'");
  });

  it('no lleva el campo del modo', () => {
    expect(parametrosDelEditor({ ...PARTIDA, base: 'Mar' }, 'x', undefined).has('modo-de-la-vista-previa')).toBe(false);
  });

  it('con los parámetros se recupera el mismo borrador (ida y vuelta)', () => {
    const borrador = borradorDeFabrica('Arcilla');
    const parametros = parametrosDelEditor(borrador, 'x', undefined);
    expect(borradorDeLosParametros(parametros, PARTIDA)).toEqual({ ...borrador, base: 'Mar' });
  });
});

describe('conElModo', () => {
  it('añade el modo al final, detrás de los seis colores', () => {
    const parametros = parametrosDelEditor({ ...PARTIDA, base: 'Mar' }, 'Bosque', 'Antiguo');
    expect(conElModo(parametros, 'oscuro').toString()).toBe(
      'base=Mar&nombre=Bosque&reemplaza=Antiguo&fondo=%23111111&acento=%23222222&bloque-melocoton=%23333333&bloque-menta=%23444444&bloque-cielo=%23555555&bloque-limon=%23666666&modo-de-la-vista-previa=oscuro',
    );
    expect(conElModo(parametros, 'claro').get('modo-de-la-vista-previa')).toBe('claro');
  });

  it('no cambia los parámetros que recibe y sustituye un modo que ya traían', () => {
    const parametros = parametrosDelEditor(PARTIDA, 'x', undefined);
    const antes = parametros.toString();
    const oscuro = conElModo(parametros, 'oscuro');
    expect(parametros.toString()).toBe(antes);
    expect(conElModo(oscuro, 'claro').getAll('modo-de-la-vista-previa')).toEqual(['claro']);
  });

  it('el modo no cambia el borrador que se recupera de los parámetros', () => {
    const parametros = conElModo(parametrosDelEditor(PARTIDA, 'x', undefined), 'oscuro');
    expect(borradorDeLosParametros(parametros, PARTIDA)).toEqual(PARTIDA);
  });
});

describe('modoDeLosParametros', () => {
  it.each([
    ['oscuro', 'modo-de-la-vista-previa=oscuro', 'oscuro'],
    ['claro', 'modo-de-la-vista-previa=claro', 'claro'],
    ['vacío', 'modo-de-la-vista-previa=', 'claro'],
    ['ausente', 'base=Mar', 'claro'],
    ['basura', 'modo-de-la-vista-previa=morado', 'claro'],
    ['oscuro en mayúsculas', 'modo-de-la-vista-previa=OSCURO', 'claro'],
    ['oscuro con un espacio', 'modo-de-la-vista-previa=oscuro+', 'claro'],
  ] as const)('con el modo %s da %s', (_caso, consulta, esperado) => {
    expect(modoDeLosParametros(new URLSearchParams(consulta))).toBe(esperado);
  });

  it('usa el primer valor de un campo repetido', () => {
    expect(
      modoDeLosParametros(new URLSearchParams('modo-de-la-vista-previa=oscuro&modo-de-la-vista-previa=claro')),
    ).toBe('oscuro');
  });

  it('lo que escribe conElModo se lee igual (ida y vuelta)', () => {
    const sinModo = parametrosDelEditor(PARTIDA, '', undefined);
    expect(modoDeLosParametros(conElModo(sinModo, 'oscuro'))).toBe('oscuro');
    expect(modoDeLosParametros(conElModo(sinModo, 'claro'))).toBe('claro');
    expect(modoDeLosParametros(sinModo)).toBe('claro');
  });
});
