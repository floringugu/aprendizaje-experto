import { afterEach, describe, expect, it } from 'vitest';
import { aceptar, rechazar, rechazarPorCausa } from '../../../../../src/aplicacion/comun/resultado.ts';
import {
  apuntarElAvisoDeSubida,
  apuntarLoAnadido,
  fragmentoDe,
  gastarElAvisoDeSubida,
  gastarLosAnadidos,
  resultadoDeAnadir,
} from '../../../../../src/interfaz/pantallas/material/anadidos.ts';
import type { ResultadoDeAnadir } from '../../../../../src/interfaz/pantallas/material/vista.ts';

// Lo que Material apunta de lo añadido (PANT, `pant-anadir-archivos`): por dominio y origen, y el aviso global de una
// subida que no añadió nada. La memoria es del módulo: cada prueba usa su dominio.

const fichero = (nombre: string): ResultadoDeAnadir => ({ origen: 'fichero', ok: true, nombre, paginasSinTexto: [] });
const direccion = (url: string): ResultadoDeAnadir => ({ origen: 'url', ok: false, motivo: 'Mal', url });

afterEach(() => {
  gastarElAvisoDeSubida();
});

describe('apuntarLoAnadido y gastarLosAnadidos', () => {
  it('guarda los resultados de un origen en su orden y gastarlos los borra', () => {
    apuntarLoAnadido('anadidos-a', [fichero('a.pdf'), fichero('b.pdf')]);
    expect(gastarLosAnadidos('anadidos-a')).toEqual([fichero('a.pdf'), fichero('b.pdf')]);
    expect(gastarLosAnadidos('anadidos-a')).toEqual([]);
  });

  it('una subida nueva sustituye a los ficheros anteriores y deja la URL', () => {
    apuntarLoAnadido('anadidos-b', [fichero('a.pdf'), fichero('b.pdf')]);
    apuntarLoAnadido('anadidos-b', [direccion('https://e.org')]);
    apuntarLoAnadido('anadidos-b', [fichero('c.pdf')]);
    expect(gastarLosAnadidos('anadidos-b')).toEqual([direccion('https://e.org'), fichero('c.pdf')]);
  });

  it('una URL nueva sustituye a la anterior y deja los ficheros', () => {
    apuntarLoAnadido('anadidos-c', [fichero('a.pdf'), fichero('b.pdf')]);
    apuntarLoAnadido('anadidos-c', [direccion('https://uno.org')]);
    apuntarLoAnadido('anadidos-c', [direccion('https://dos.org')]);
    expect(gastarLosAnadidos('anadidos-c')).toEqual([fichero('a.pdf'), fichero('b.pdf'), direccion('https://dos.org')]);
  });

  it('una lista vacía no cambia nada', () => {
    apuntarLoAnadido('anadidos-d', [fichero('a.pdf')]);
    apuntarLoAnadido('anadidos-d', []);
    expect(gastarLosAnadidos('anadidos-d')).toEqual([fichero('a.pdf')]);
  });

  it('cada dominio guarda lo suyo', () => {
    apuntarLoAnadido('anadidos-e', [fichero('a.pdf')]);
    expect(gastarLosAnadidos('anadidos-f')).toEqual([]);
    expect(gastarLosAnadidos('anadidos-e')).toEqual([fichero('a.pdf')]);
  });
});

describe('el aviso de una subida que no añadió nada', () => {
  it('se gasta al leerlo: sale una vez', () => {
    apuntarElAvisoDeSubida('No se ha añadido nada.');
    expect(gastarElAvisoDeSubida()).toBe('No se ha añadido nada.');
    expect(gastarElAvisoDeSubida()).toBeUndefined();
  });

  it('el último aviso apuntado sustituye al anterior', () => {
    apuntarElAvisoDeSubida('Uno');
    apuntarElAvisoDeSubida('Dos');
    expect(gastarElAvisoDeSubida()).toBe('Dos');
  });

  it('no es de ningún dominio: gastar los añadidos de un dominio no lo toca', () => {
    apuntarElAvisoDeSubida('Uno');
    gastarLosAnadidos('anadidos-g');
    expect(gastarElAvisoDeSubida()).toBe('Uno');
  });
});

describe('resultadoDeAnadir', () => {
  it('el éxito lleva el nombre y las páginas sin texto', () => {
    expect(resultadoDeAnadir('fichero', 'a.pdf', aceptar({ paginasSinTexto: [3] }))).toEqual({
      origen: 'fichero',
      ok: true,
      nombre: 'a.pdf',
      paginasSinTexto: [3],
    });
  });

  it('el rechazo de un fichero lleva el nombre del fichero', () => {
    expect(resultadoDeAnadir('fichero', 'a.pdf', rechazar('Mal.'))).toEqual({
      origen: 'fichero',
      ok: false,
      motivo: 'Mal.',
      nombre: 'a.pdf',
    });
  });

  it('el rechazo de un fichero sin nombre no lleva nombre', () => {
    expect(resultadoDeAnadir('fichero', '', rechazar('Elige un fichero.'))).toEqual({
      origen: 'fichero',
      ok: false,
      motivo: 'Elige un fichero.',
    });
  });

  it('un fichero de tipo no admitido dice «Solo se admiten PDF, PPTX y DOCX.», sin la URL', () => {
    const resultado = rechazarPorCausa('tipo_no_admitido', 'Solo se admiten PDF, PPTX, DOCX y URL.');
    expect(resultadoDeAnadir('fichero', 'a.txt', resultado)).toMatchObject({
      motivo: 'Solo se admiten PDF, PPTX y DOCX.',
    });
  });

  it('el rechazo de una URL la conserva y no cambia el motivo', () => {
    const resultado = rechazarPorCausa('tipo_no_admitido', 'Solo se admiten PDF, PPTX, DOCX y URL.');
    expect(resultadoDeAnadir('url', 'https://e.org', resultado)).toEqual({
      origen: 'url',
      ok: false,
      motivo: 'Solo se admiten PDF, PPTX, DOCX y URL.',
      url: 'https://e.org',
    });
  });
});

describe('fragmentoDe', () => {
  it('con ficheros es siempre el resumen, haya o no rechazos', () => {
    expect(fragmentoDe([fichero('a.pdf')])).toBe('#anadido-ficheros');
    expect(fragmentoDe([{ origen: 'fichero', ok: false, motivo: 'Mal' }])).toBe('#anadido-ficheros');
    expect(fragmentoDe([fichero('a.pdf'), { origen: 'fichero', ok: false, motivo: 'Mal', nombre: 'b.pdf' }])).toBe(
      '#anadido-ficheros',
    );
  });

  it('con una URL es el aviso del éxito o el error del campo', () => {
    expect(fragmentoDe([{ origen: 'url', ok: true, nombre: 'https://e.org', paginasSinTexto: [] }])).toBe('#anadido');
    expect(fragmentoDe([direccion('https://e.org')])).toBe('#error-direccion');
  });
});
