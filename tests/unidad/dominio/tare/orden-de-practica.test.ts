import { describe, expect, it } from 'vitest';
import { siguienteTareaPorPracticar } from '../../../../src/dominio/tare/orden-de-practica.ts';

describe('siguienteTareaPorPracticar', () => {
  const tareas = ['T1', 'T2', 'T3', 'T4'].map((id) => ({ id }));

  it('@TARE-1.4 da la primera del orden cuando no se ha practicado ninguna', () => {
    expect(siguienteTareaPorPracticar(tareas, new Set())?.id).toBe('T1');
  });

  it('@TARE-1.4 da la que sigue a las practicadas', () => {
    expect(siguienteTareaPorPracticar(tareas, new Set(['T1', 'T2']))?.id).toBe('T3');
  });

  it('@TARE-1.4 da la primera sin practicar aunque haya otra posterior practicada', () => {
    expect(siguienteTareaPorPracticar(tareas, new Set(['T1', 'T3']))?.id).toBe('T2');
  });

  it('@TARE-1.4 no cuenta un id practicado que ya no está en el contenido', () => {
    expect(siguienteTareaPorPracticar(tareas, new Set(['T9']))?.id).toBe('T1');
  });

  it('@TARE-1.4 da undefined cuando todas están practicadas', () => {
    expect(siguienteTareaPorPracticar(tareas, new Set(tareas.map(({ id }) => id)))).toBeUndefined();
  });

  it('@TARE-1.4 da undefined si no hay tareas', () => {
    expect(siguienteTareaPorPracticar<{ readonly id: string }>([], new Set())).toBeUndefined();
  });
});
