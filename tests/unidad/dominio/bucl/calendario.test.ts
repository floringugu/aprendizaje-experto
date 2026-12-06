import { describe, expect, it } from 'vitest';
import { proximoBucle, tocaElBucle } from '../../../../src/dominio/bucl/calendario.ts';

const BASE = new Date('2026-03-02T09:00:00Z');

describe('proximoBucle', () => {
  it('@BUCL-1.1 suma exactamente los días de la periodicidad, con la hora', () => {
    expect(proximoBucle(BASE, 7).toISOString()).toBe('2026-03-09T09:00:00.000Z');
    expect(proximoBucle(BASE, 3).toISOString()).toBe('2026-03-05T09:00:00.000Z');
  });

  it('@BUCL-1.1 no cambia la fecha de base', () => {
    proximoBucle(BASE, 7);
    expect(BASE.toISOString()).toBe('2026-03-02T09:00:00.000Z');
  });
});

describe('tocaElBucle', () => {
  it('@BUCL-1.1 con 7 días no toca justo antes, sí justo al cumplirse y sí después', () => {
    expect(tocaElBucle(BASE, new Date('2026-03-08T09:00:00Z'), 7)).toBe(false);
    expect(tocaElBucle(BASE, new Date('2026-03-09T08:59:59.999Z'), 7)).toBe(false);
    expect(tocaElBucle(BASE, new Date('2026-03-09T09:00:00Z'), 7)).toBe(true);
    expect(tocaElBucle(BASE, new Date('2026-03-09T09:00:00.001Z'), 7)).toBe(true);
    expect(tocaElBucle(BASE, new Date('2026-04-01T09:00:00Z'), 7)).toBe(true);
  });

  it('@BUCL-1.4 con 3 días toca el 5 de marzo, no el 4', () => {
    expect(tocaElBucle(BASE, new Date('2026-03-04T09:00:00Z'), 3)).toBe(false);
    expect(tocaElBucle(BASE, new Date('2026-03-05T09:00:00Z'), 3)).toBe(true);
  });

  it('@BUCL-1.1 antes de la base no toca', () => {
    expect(tocaElBucle(BASE, new Date('2026-03-01T09:00:00Z'), 7)).toBe(false);
  });
});
