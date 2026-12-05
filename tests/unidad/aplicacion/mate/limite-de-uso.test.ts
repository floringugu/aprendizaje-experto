import { describe, expect, it } from 'vitest';
import { LimiteDeUsoDeLaIa } from '../../../../src/aplicacion/mate/limite-de-uso.ts';

describe('LimiteDeUsoDeLaIa', () => {
  it('es un Error con nombre propio y el mensaje del límite, sin nada de la salida de claude', () => {
    const error = new LimiteDeUsoDeLaIa();
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('LimiteDeUsoDeLaIa');
    expect(error.message).toBe('Claude Code ha llegado a su límite de uso.');
    expect(error.cause).toBeUndefined();
  });
});
