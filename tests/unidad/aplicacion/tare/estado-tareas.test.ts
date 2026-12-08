import { describe, expect, it } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { TareasDelDominio } from '../../../../src/aplicacion/tare/estado-tareas.ts';
import type { CorreccionDeTarea } from '../../../../src/aplicacion/tare/tareas.ts';

describe('TareasDelDominio', () => {
  it('@TARE-1.1 al principio no hay ninguna tarea practicada ni cambios', () => {
    const tareas = new TareasDelDominio();
    expect([...tareas.practicadas]).toStrictEqual([]);
    expect(tareas.cambios).toBe(0);
  });

  it('@TARE-1.1 marcar guarda las tareas en el orden en que se practicaron y cuenta un cambio por cada una', () => {
    const tareas = new TareasDelDominio();
    tareas.marcar('T2');
    tareas.marcar('T1');
    expect([...tareas.practicadas]).toStrictEqual(['T2', 'T1']);
    expect(tareas.cambios).toBe(2);
  });

  it('@TARE-1.1 marcar una tarea ya practicada no cambia nada ni cuenta un cambio', () => {
    const tareas = new TareasDelDominio();
    tareas.marcar('T1');
    tareas.marcar('T2');
    tareas.marcar('T1');
    expect([...tareas.practicadas]).toStrictEqual(['T1', 'T2']);
    expect(tareas.cambios).toBe(2);
  });

  it('@TARE-1.1 restaurar pone las tareas guardadas, en su orden, sin contar un cambio', () => {
    const tareas = new TareasDelDominio();
    tareas.restaurar(['T3', 'T1']);
    expect([...tareas.practicadas]).toStrictEqual(['T3', 'T1']);
    expect(tareas.cambios).toBe(0);
  });

  it('@TARE-1.1 restaurar sustituye lo que había, y después marcar sigue contando', () => {
    const tareas = new TareasDelDominio();
    tareas.marcar('T9');
    tareas.restaurar(['T1']);
    tareas.marcar('T2');
    expect([...tareas.practicadas]).toStrictEqual(['T1', 'T2']);
    expect(tareas.cambios).toBe(2);
  });

  it('@TARE-1.1 restaurar copia la lista: cambiarla después no cambia las practicadas', () => {
    const tareas = new TareasDelDominio();
    const guardadas = ['T1'];
    tareas.restaurar(guardadas);
    guardadas.push('T2');
    expect([...tareas.practicadas]).toStrictEqual(['T1']);
  });

  it('@TARE-1.1 restaurar ignora los repetidos: una tarea no se practica dos veces', () => {
    const tareas = new TareasDelDominio();
    tareas.restaurar(['T1', 'T2', 'T1']);
    expect([...tareas.practicadas]).toStrictEqual(['T1', 'T2']);
  });

  it('@TARE-1.1 marcar sube los cambios de la persona (PANT-2)', () => {
    const persona = new EstadoPersona();
    const antes = persona.cambios;
    persona.estadoDe('ficticio').tareas.marcar('T1');
    expect(persona.cambios).toBe(antes + 1);
  });
});

describe('TareasDelDominio: las correcciones de la IA (TARE-1.9, TARE-1.10)', () => {
  const correccion: CorreccionDeTarea = {
    tarea: 'T1',
    criterios: [],
    respuestaDeReferencia: 'Ref',
    avisos: ['la_nota_de_la_ia_puede_tener_errores'],
  };

  it('@TARE-1.9 sin guardar nada, correccionDe no tiene corrección', () => {
    expect(new TareasDelDominio().correccionDe('T1')).toBeUndefined();
  });

  it('@TARE-1.9 guardarCorreccion guarda la corrección de su tarea y correccionDe la devuelve', () => {
    const tareas = new TareasDelDominio();
    tareas.guardarCorreccion(correccion);
    expect(tareas.correccionDe('T1')).toStrictEqual(correccion);
    expect(tareas.correccionDe('T2')).toBeUndefined();
  });

  it('@TARE-1.9 guardar otra vez la corrección de la tarea sustituye la anterior', () => {
    const tareas = new TareasDelDominio();
    tareas.guardarCorreccion(correccion);
    tareas.guardarCorreccion({ ...correccion, respuestaDeReferencia: 'Otra' });
    expect(tareas.correccionDe('T1')?.respuestaDeReferencia).toBe('Otra');
  });

  it('@TARE-1.10 guardar una corrección no marca la tarea como practicada ni cuenta un cambio', () => {
    const tareas = new TareasDelDominio();
    tareas.guardarCorreccion(correccion);
    expect([...tareas.practicadas]).toStrictEqual([]);
    expect(tareas.cambios).toBe(0);
  });
});
