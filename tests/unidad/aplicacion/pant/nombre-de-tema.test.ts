import { describe, expect, it } from 'vitest';
import { nombreDeFicheroSeguro, rechazoDeNombre } from '../../../../src/aplicacion/pant/nombre-de-tema.ts';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';

// El nombre de un tema personal (@PANT-5.8, @PANT-5.9, @PANT-8.4, @PANT-8.9) y el de su fichero de descarga (@PANT-7.1).

const TEMAS = {
  elegido: 'Base',
  personales: [
    { nombre: 'Bosque', borrador: borradorDeFabrica('Mar') },
    { nombre: 'Duna', borrador: borradorDeFabrica('Arcilla') },
  ],
};

describe('rechazoDeNombre', () => {
  it('un nombre libre vale', () => {
    expect(rechazoDeNombre(TEMAS, 'Selva', undefined)).toBeUndefined();
  });

  it('un nombre vacío se rechaza con sin_nombre (@PANT-5.8, @PANT-8.9)', () => {
    expect(rechazoDeNombre(TEMAS, '', undefined)).toStrictEqual({
      ok: false,
      causa: 'sin_nombre',
      motivo: 'El tema necesita un nombre.',
    });
  });

  it('el de un tema personal se rechaza con nombre_repetido (@PANT-5.9)', () => {
    expect(rechazoDeNombre(TEMAS, 'Duna', undefined)).toStrictEqual({
      ok: false,
      causa: 'nombre_repetido',
      motivo: 'Ya hay un tema llamado «Duna».',
    });
  });

  it('el de un tema de fábrica también, cualquiera de los cuatro', () => {
    for (const nombre of ['Base', 'Mar', 'Arcilla', 'Prado']) {
      expect(rechazoDeNombre(TEMAS, nombre, undefined)).toMatchObject({ ok: false, causa: 'nombre_repetido' });
    }
  });

  it('el nombre del tema que se reemplaza vale, pero el de otro no (@PANT-8.4)', () => {
    expect(rechazoDeNombre(TEMAS, 'Bosque', 'Bosque')).toBeUndefined();
    expect(rechazoDeNombre(TEMAS, 'Bosque', 'Duna')).toMatchObject({ causa: 'nombre_repetido' });
  });

  it('un tema de fábrica no se puede reemplazar por el nombre de otro de fábrica', () => {
    expect(rechazoDeNombre(TEMAS, 'Mar', 'Duna')).toMatchObject({ causa: 'nombre_repetido' });
  });

  it('distingue mayúsculas de minúsculas', () => {
    expect(rechazoDeNombre(TEMAS, 'bosque', undefined)).toBeUndefined();
    expect(rechazoDeNombre(TEMAS, 'base', undefined)).toBeUndefined();
  });
});

describe('nombreDeFicheroSeguro', () => {
  it('un nombre sencillo es el del fichero con .json', () => {
    expect(nombreDeFicheroSeguro('Bosque')).toBe('Bosque.json');
    expect(nombreDeFicheroSeguro('Tema_2-b')).toBe('Tema_2-b.json');
  });

  it('los espacios y los signos pasan a un solo «_», sin sobrar al principio ni al final', () => {
    expect(nombreDeFicheroSeguro('Bosque de noche')).toBe('Bosque_de_noche.json');
    expect(nombreDeFicheroSeguro('  Bosque!!  ')).toBe('Bosque.json');
    expect(nombreDeFicheroSeguro('a   b')).toBe('a_b.json');
  });

  it('las tildes se quitan y la eñe queda como n', () => {
    expect(nombreDeFicheroSeguro('Selva ñandú')).toBe('Selva_nandu.json');
  });

  it('nada de barras, de barras invertidas ni de «..»: no puede salir de la carpeta de descargas', () => {
    for (const nombre of ['../../etc/passwd', '..\\..\\x', 'a/b', 'a\\b', '..', '.json', 'a..b']) {
      const fichero = nombreDeFicheroSeguro(nombre);
      expect(fichero).toMatch(/^[A-Za-z0-9_-]+\.json$/u);
      expect(fichero).not.toContain('..');
    }
    expect(nombreDeFicheroSeguro('../../etc/passwd')).toBe('etc_passwd.json');
  });

  it('un nombre sin ninguna letra ni número se llama «tema»', () => {
    for (const nombre of ['', '///', '...', '😀', '«»']) {
      expect(nombreDeFicheroSeguro(nombre)).toBe('tema.json');
    }
  });
});
