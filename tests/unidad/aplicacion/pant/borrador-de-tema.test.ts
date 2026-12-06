import { describe, expect, it } from 'vitest';
import { leerBorrador, motivoDeClaves } from '../../../../src/aplicacion/pant/borrador-de-tema.ts';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';

// Lo que llega de fuera como borrador de un tema (PANT-5, PANT-7.4): en runtime puede ser cualquier cosa.

const VALIDO = borradorDeFabrica('Mar');

/** El rechazo de `leerBorrador`: el campo que falla, o `undefined` si el borrador vale. */
function campoQueFalla(valor: unknown): string | undefined {
  const lectura = leerBorrador(valor);
  return lectura.ok ? undefined : lectura.campo;
}

describe('leerBorrador (@PANT-5.2)', () => {
  it('un borrador bien formado vale y sale tal cual', () => {
    expect(leerBorrador(VALIDO)).toStrictEqual({ ok: true, valor: VALIDO });
  });

  it('la copia que devuelve solo lleva los campos del borrador, con los bloques en su orden', () => {
    const lectura = leerBorrador({ ...VALIDO, nombre: 'Bosque', css: 'x', bloques: { ...VALIDO.bloques } });
    expect(lectura.ok ? Object.keys(lectura.valor) : []).toStrictEqual(['base', 'fondo', 'acento', 'bloques']);
    expect(lectura.ok ? Object.keys(lectura.valor.bloques) : []).toStrictEqual([
      'melocoton',
      'menta',
      'cielo',
      'limon',
    ]);
  });

  it('lo que no es un objeto se rechaza con el campo «borrador»', () => {
    for (const valor of [undefined, null, 7, 'Mar', [VALIDO]]) {
      expect(campoQueFalla(valor)).toBe('borrador');
    }
  });

  it('una base que no es de fábrica, o que no es un texto, se rechaza con el campo «base»', () => {
    expect(campoQueFalla({ ...VALIDO, base: 'Cielo' })).toBe('base');
    expect(campoQueFalla({ ...VALIDO, base: 3 })).toBe('base');
    expect(campoQueFalla({ ...VALIDO, base: undefined })).toBe('base');
  });

  it('un fondo o un acento que no es #rrggbb se rechaza con su campo', () => {
    for (const color of ['rojo', '#fff', '#1D6A4F', '#1d6a4', '#1d6a4fa', '1d6a4f', 7, undefined]) {
      expect(campoQueFalla({ ...VALIDO, fondo: color })).toBe('fondo');
      expect(campoQueFalla({ ...VALIDO, acento: color })).toBe('acento');
    }
  });

  it('el fondo se mira antes que el acento y los bloques', () => {
    const todoMal = { ...VALIDO, fondo: 'x', acento: 'y', bloques: 'z' };
    expect(campoQueFalla(todoMal)).toBe('fondo');
    expect(campoQueFalla({ ...todoMal, fondo: VALIDO.fondo })).toBe('acento');
    expect(campoQueFalla({ ...todoMal, fondo: VALIDO.fondo, acento: VALIDO.acento })).toBe('bloques');
  });

  it('unos bloques que no son un objeto se rechazan con el campo «bloques»', () => {
    for (const bloques of [undefined, null, 'cielo', ['#ffffff']]) {
      expect(campoQueFalla({ ...VALIDO, bloques })).toBe('bloques');
    }
  });

  it('un color de bloque que no es #rrggbb se rechaza con el campo del bloque (@PANT-5.2)', () => {
    for (const bloque of ['melocoton', 'menta', 'cielo', 'limon'] as const) {
      const lectura = leerBorrador({ ...VALIDO, bloques: { ...VALIDO.bloques, [bloque]: 'verde' } });
      expect(lectura).toMatchObject({ ok: false, campo: `bloque-${bloque}` });
    }
  });

  it('un bloque de más o de menos se rechaza con el campo «bloques»', () => {
    expect(campoQueFalla({ ...VALIDO, bloques: { ...VALIDO.bloques, rosa: '#ffffff' } })).toBe('bloques');
    expect(campoQueFalla({ ...VALIDO, bloques: { melocoton: '#ffffff' } })).toMatch(/^bloque-/u);
  });

  it('el motivo de cada rechazo está en español y dice qué falla', () => {
    expect(leerBorrador({ ...VALIDO, acento: 'rojo' })).toStrictEqual({
      ok: false,
      campo: 'acento',
      motivo: 'El acento tiene que ser un color #rrggbb.',
    });
    expect(leerBorrador({ ...VALIDO, base: 'Cielo' })).toStrictEqual({
      ok: false,
      campo: 'base',
      motivo: 'La base tiene que ser uno de los temas de fábrica: Base, Mar, Arcilla o Prado.',
    });
  });
});

describe('motivoDeClaves', () => {
  it('con exactamente las claves esperadas, en cualquier orden, no hay motivo', () => {
    expect(motivoDeClaves({ b: 1, a: 2 }, ['a', 'b'], 'de prueba')).toBeUndefined();
  });

  it('dice las que faltan, las que sobran, o las dos cosas', () => {
    expect(motivoDeClaves({ a: 1 }, ['a', 'b'], 'de prueba')).toBe(
      'Las claves de prueba no son las que tocan: faltan b.',
    );
    expect(motivoDeClaves({ a: 1, b: 2, c: 3 }, ['a', 'b'], 'de prueba')).toBe(
      'Las claves de prueba no son las que tocan: sobran c.',
    );
    expect(motivoDeClaves({ a: 1, c: 3, d: 4 }, ['a', 'b'], 'de prueba')).toBe(
      'Las claves de prueba no son las que tocan: faltan b y sobran c, d.',
    );
  });

  it('una clave heredada, como toString, no cuenta como presente', () => {
    expect(motivoDeClaves({}, ['toString'], 'de prueba')).toContain('faltan toString');
  });
});
