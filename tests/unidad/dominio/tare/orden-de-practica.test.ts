import { describe, expect, it } from 'vitest';
import { siguienteTareaPorPracticar } from '../../../../src/dominio/tare/orden-de-practica.ts';

describe('siguienteTareaPorPracticar', () => {
  const ids = ['T1', 'T2', 'T3', 'T4'];

  it('da la primera del orden cuando no se ha practicado ninguna', () => {
    expect(siguienteTareaPorPracticar(ids, new Set())).toBe('T1');
  });

  it('da la que sigue a las practicadas (TARE-1.4)', () => {
    expect(siguienteTareaPorPracticar(ids, new Set(['T1', 'T2']))).toBe('T3');
  });

  it('da la primera sin practicar aunque haya otra posterior practicada', () => {
    expect(siguienteTareaPorPracticar(ids, new Set(['T1', 'T3']))).toBe('T2');
  });

  it('no cuenta un id practicado que ya no está en el contenido', () => {
    expect(siguienteTareaPorPracticar(ids, new Set(['T9']))).toBe('T1');
  });

  it('da undefined cuando todas están practicadas', () => {
    expect(siguienteTareaPorPracticar(ids, new Set(ids))).toBeUndefined();
  });

  it('da undefined si no hay tareas', () => {
    expect(siguienteTareaPorPracticar([], new Set())).toBeUndefined();
  });
});
