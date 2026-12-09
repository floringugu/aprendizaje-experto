import { describe, expect, it } from 'vitest';
import {
  criterioDeLaConsulta,
  dominioYTarea,
  rutaDeLaTarea,
} from '../../../../../src/interfaz/pantallas/tare/consulta.ts';

// Lo que comparten las pantallas de las tareas de práctica y la corrección del examen al leer la consulta (ticket
// `tare-practica-pantallas`; TARE-1.9 para el criterio, TARE-1.1 para la tarea).

describe('criterioDeLaConsulta', () => {
  it.each([
    ['criterio=3', 3],
    ['criterio=-2', -2],
    ['criterio=0', 0],
  ])('%s da el entero %i, sin acotarlo (TARE-1.9)', (consulta, esperado) => {
    expect(criterioDeLaConsulta(new URLSearchParams(consulta))).toBe(esperado);
  });

  it.each(['', 'criterio=', 'criterio=1.5', 'criterio=abc', 'criterio=2x', 'criterio=%202'])(
    'sin criterio o con algo que no es un entero (%j) da el primero (TARE-1.9)',
    (consulta) => {
      expect(criterioDeLaConsulta(new URLSearchParams(consulta))).toBe(1);
    },
  );
});

describe('dominioYTarea', () => {
  it('lee los dos parámetros (TARE-1.1)', () => {
    expect(dominioYTarea(new URLSearchParams('dominio=Micro%201&tarea=T2&otro=x'))).toEqual({
      dominio: 'Micro 1',
      tarea: 'T2',
    });
  });

  it.each(['', 'dominio=d', 'tarea=T1'])('si falta alguno (%j) da undefined (TARE-1.1)', (consulta) => {
    expect(dominioYTarea(new URLSearchParams(consulta))).toBeUndefined();
  });

  it('un valor vacío cuenta como dado (TARE-1.1)', () => {
    expect(dominioYTarea(new URLSearchParams('dominio=&tarea='))).toEqual({ dominio: '', tarea: '' });
  });
});

describe('rutaDeLaTarea', () => {
  it('escribe la ruta con el dominio y la tarea (TARE-1.1)', () => {
    expect(rutaDeLaTarea('/tarea', { dominio: 'micro', tarea: 'T1' })).toBe('/tarea?dominio=micro&tarea=T1');
  });

  it('codifica el dominio y la tarea con caracteres que rompen la consulta (TARE-1.1)', () => {
    expect(rutaDeLaTarea('/tarea', { dominio: 'Micro 1&2', tarea: 'T#1 ñ' })).toBe(
      '/tarea?dominio=Micro%201%262&tarea=T%231%20%C3%B1',
    );
  });

  it('añade cada extra con su valor codificado, en orden (TARE-1.2)', () => {
    const ruta = rutaDeLaTarea('/tarea/correccion', { dominio: 'd', tarea: 't' }, { criterio: '2', error: 'a b' });
    expect(ruta).toBe('/tarea/correccion?dominio=d&tarea=t&criterio=2&error=a%20b');
  });

  it('no escapa para HTML: el ampersand queda tal cual (TARE-1.1)', () => {
    expect(rutaDeLaTarea('/x', { dominio: 'd', tarea: 't' }, { a: 'b' })).not.toContain('&amp;');
  });
});
