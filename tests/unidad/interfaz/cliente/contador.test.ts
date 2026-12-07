// Tests del contador del examen en el navegador, sin DOM: los segundos que quedan y su texto `H:MM:SS`.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  contar,
  segundosQueQuedanHasta,
  textoDelContador,
  type ContadorEnPantalla,
} from '../../../../src/interfaz/cliente/contador.ts';

const TERMINA = '2026-12-07T10:00:00.000Z';
const FIN_MS = Date.parse(TERMINA);

describe('segundosQueQuedanHasta', () => {
  it('con el final a una hora justa, 3600', () => {
    expect(segundosQueQuedanHasta(TERMINA, FIN_MS - 3_600_000)).toBe(3600);
  });

  it('redondea hacia arriba: con una fracción de segundo por delante todavía queda 1', () => {
    expect(segundosQueQuedanHasta(TERMINA, FIN_MS - 1)).toBe(1);
    expect(segundosQueQuedanHasta(TERMINA, FIN_MS - 1500)).toBe(2);
  });

  it('en el instante final, 0', () => {
    expect(segundosQueQuedanHasta(TERMINA, FIN_MS)).toBe(0);
  });

  it('ya pasado el final, 0 y nunca negativo', () => {
    expect(segundosQueQuedanHasta(TERMINA, FIN_MS + 1)).toBe(0);
    expect(segundosQueQuedanHasta(TERMINA, FIN_MS + 86_400_000)).toBe(0);
  });

  it('una fecha ilegible o vacía da 0', () => {
    expect(segundosQueQuedanHasta('mañana por la tarde', FIN_MS)).toBe(0);
    expect(segundosQueQuedanHasta('', FIN_MS)).toBe(0);
  });
});

describe('textoDelContador', () => {
  it('con horas: 4360 es «1:12:40»', () => {
    expect(textoDelContador(4360)).toBe('1:12:40');
  });

  it('con ceros a la izquierda en minutos y segundos: 2885 es «0:48:05»', () => {
    expect(textoDelContador(2885)).toBe('0:48:05');
  });

  it('0 es «0:00:00»', () => {
    expect(textoDelContador(0)).toBe('0:00:00');
  });

  it('las horas no llevan cero a la izquierda ni se acotan a 24', () => {
    expect(textoDelContador(3600)).toBe('1:00:00');
    expect(textoDelContador(36_000)).toBe('10:00:00');
    expect(textoDelContador(360_000)).toBe('100:00:00');
  });

  it('un segundo y 59 minutos con 59 segundos son los extremos de cada cifra', () => {
    expect(textoDelContador(1)).toBe('0:00:01');
    expect(textoDelContador(3599)).toBe('0:59:59');
  });

  it('un valor con fracción se trunca', () => {
    expect(textoDelContador(59.9)).toBe('0:00:59');
  });

  it('un valor negativo o que no es finito se toma por 0', () => {
    expect(textoDelContador(-5)).toBe('0:00:00');
    expect(textoDelContador(Number.NaN)).toBe('0:00:00');
    expect(textoDelContador(Number.POSITIVE_INFINITY)).toBe('0:00:00');
  });
});

describe('contar', () => {
  const PASO_MS = 1000;
  const doble = (termina?: string): ContadorEnPantalla => ({
    dataset: termina === undefined ? {} : { termina },
    textContent: 'del servidor',
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIN_MS - 3 * PASO_MS);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('repinta cada segundo con lo que queda y, al llegar a 0, para y avisa una sola vez', () => {
    const contador = doble(TERMINA);
    const alAcabar = vi.fn();
    contar([contador], alAcabar);
    expect(contador.textContent).toBe('del servidor');
    vi.advanceTimersByTime(PASO_MS);
    expect(contador.textContent).toBe('0:00:02');
    vi.advanceTimersByTime(PASO_MS);
    expect(contador.textContent).toBe('0:00:01');
    expect(alAcabar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(PASO_MS);
    expect(contador.textContent).toBe('0:00:00');
    expect(alAcabar).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5 * PASO_MS);
    expect(alAcabar).toHaveBeenCalledTimes(1);
  });

  it('cuenta cada elemento por separado', () => {
    const corto = doble(TERMINA);
    const largo = doble(new Date(FIN_MS + 10 * PASO_MS).toISOString());
    const alAcabar = vi.fn();
    contar([corto, largo], alAcabar);
    vi.advanceTimersByTime(3 * PASO_MS);
    expect(corto.textContent).toBe('0:00:00');
    expect(largo.textContent).toBe('0:00:10');
    expect(alAcabar).toHaveBeenCalledTimes(1);
  });

  it('sin data-termina, o con uno ilegible, deja el texto del servidor y no recarga', () => {
    const sin = doble();
    const ilegible = doble('no es una fecha');
    const alAcabar = vi.fn();
    contar([sin, ilegible], alAcabar);
    vi.advanceTimersByTime(10 * PASO_MS);
    expect(sin.textContent).toBe('del servidor');
    expect(ilegible.textContent).toBe('del servidor');
    expect(alAcabar).not.toHaveBeenCalled();
  });
});
