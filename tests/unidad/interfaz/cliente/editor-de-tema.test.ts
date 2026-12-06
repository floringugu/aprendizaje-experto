import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aplazar,
  CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA,
  consultaDeLaRevision,
  consultaDelEditor,
  direccionDeLaRevision,
  direccionDeLaVistaPrevia,
} from '../../../../src/interfaz/cliente/editor-de-tema.ts';

// La parte del editor de un tema personal que no necesita DOM (@PANT-5.3, @PANT-6.4): qué se pide al servidor y cuándo.

describe('CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA', () => {
  it('es el campo del interruptor claro/oscuro del editor', () => {
    expect(CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA).toBe('modo-de-la-vista-previa');
  });
});

describe('consultaDeLaRevision', () => {
  it('lleva todos los campos en su orden, también el modo de la vista previa', () => {
    expect(
      consultaDeLaRevision([
        ['base', 'Mar'],
        [CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA, 'oscuro'],
        ['acento', '#04596b'],
      ]),
    ).toBe('base=Mar&modo-de-la-vista-previa=oscuro&acento=%2304596b');
  });

  it('si el modo viene repetido, vale el último', () => {
    expect(
      consultaDeLaRevision([
        [CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA, 'claro'],
        [CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA, 'oscuro'],
      ]),
    ).toBe('modo-de-la-vista-previa=oscuro');
  });

  it('no junta otros campos repetidos y sin campos es la cadena vacía', () => {
    expect(
      consultaDeLaRevision([
        ['nombre', 'a'],
        ['nombre', 'b'],
      ]),
    ).toBe('nombre=a&nombre=b');
    expect(consultaDeLaRevision([])).toBe('');
  });
});

describe('consultaDelEditor', () => {
  it('une los campos en su orden, con el nombre y el valor codificados', () => {
    expect(
      consultaDelEditor([
        ['base', 'Mar'],
        ['nombre', 'Mi tema & «yo»'],
        ['fondo', '#d0f1f5'],
      ]),
    ).toBe('base=Mar&nombre=Mi+tema+%26+%C2%AByo%C2%BB&fondo=%23d0f1f5');
  });

  it('deja fuera el campo del modo de la vista previa, sea cual sea su valor o su sitio', () => {
    expect(
      consultaDelEditor([
        [CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA, 'oscuro'],
        ['base', 'Mar'],
        [CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA, 'claro'],
        ['acento', '#04596b'],
      ]),
    ).toBe('base=Mar&acento=%2304596b');
  });

  it('conserva un campo con valor vacío, y sin campos es la cadena vacía', () => {
    expect(consultaDelEditor([['nombre', '']])).toBe('nombre=');
    expect(consultaDelEditor([])).toBe('');
  });

  it('un campo que solo se parece al del modo no se quita', () => {
    expect(consultaDelEditor([['modo-de-la-vista', 'x']])).toBe('modo-de-la-vista=x');
  });

  it('vale con cualquier iterable, como las entradas de un FormData', () => {
    const formulario = new Map([['base', 'Prado']]);
    expect(consultaDelEditor(formulario.entries())).toBe('base=Prado');
  });
});

describe('las direcciones', () => {
  it('la hoja de la vista previa es /temas/vista-previa.css con la consulta', () => {
    expect(direccionDeLaVistaPrevia('base=Mar&fondo=%23d0f1f5')).toBe(
      '/temas/vista-previa.css?base=Mar&fondo=%23d0f1f5',
    );
  });

  it('la revisión es /temas/editar con la consulta', () => {
    expect(direccionDeLaRevision('base=Mar&fondo=%23d0f1f5')).toBe('/temas/editar?base=Mar&fondo=%23d0f1f5');
  });

  it('con la consulta vacía acaban en el signo de pregunta', () => {
    expect(direccionDeLaVistaPrevia('')).toBe('/temas/vista-previa.css?');
    expect(direccionDeLaRevision('')).toBe('/temas/editar?');
  });
});

describe('aplazar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('no ejecuta la acción hasta que pasa la pausa, y la ejecuta una vez', () => {
    const accion = vi.fn();
    const aplazada = aplazar(accion, 300);
    aplazada();
    vi.advanceTimersByTime(299);
    expect(accion).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(accion).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    expect(accion).toHaveBeenCalledTimes(1);
  });

  it('cada llamada reinicia la espera: una ráfaga pide una sola vez', () => {
    const accion = vi.fn();
    const aplazada = aplazar(accion, 300);
    aplazada();
    vi.advanceTimersByTime(200);
    aplazada();
    vi.advanceTimersByTime(200);
    aplazada();
    vi.advanceTimersByTime(299);
    expect(accion).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(accion).toHaveBeenCalledTimes(1);
  });

  it('después de ejecutarse, otra llamada vuelve a esperar y a ejecutar', () => {
    const accion = vi.fn();
    const aplazada = aplazar(accion, 50);
    aplazada();
    vi.advanceTimersByTime(50);
    aplazada();
    vi.advanceTimersByTime(50);
    expect(accion).toHaveBeenCalledTimes(2);
  });

  it('sin ninguna llamada no ejecuta nada', () => {
    const accion = vi.fn();
    aplazar(accion, 10);
    vi.advanceTimersByTime(100);
    expect(accion).not.toHaveBeenCalled();
  });

  it('dos funciones aplazadas no se pisan entre sí', () => {
    const una = vi.fn();
    const otra = vi.fn();
    const aplazadaUna = aplazar(una, 10);
    const aplazadaOtra = aplazar(otra, 10);
    aplazadaUna();
    aplazadaOtra();
    vi.advanceTimersByTime(10);
    expect(una).toHaveBeenCalledTimes(1);
    expect(otra).toHaveBeenCalledTimes(1);
  });
});
