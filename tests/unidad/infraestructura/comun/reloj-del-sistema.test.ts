import { describe, expect, it } from 'vitest';
import { crearRelojDelSistema } from '../../../../src/infraestructura/comun/reloj-del-sistema.ts';

// El reloj de producción: se prueba contra el reloj de verdad, con un margen.

describe('crearRelojDelSistema', () => {
  it('da la hora de ahora, como una fecha nueva en cada llamada', () => {
    const reloj = crearRelojDelSistema();
    const antes = Date.now();
    const ahora = reloj.ahora();
    const despues = Date.now();
    expect(ahora).toBeInstanceOf(Date);
    expect(ahora.getTime()).toBeGreaterThanOrEqual(antes);
    expect(ahora.getTime()).toBeLessThanOrEqual(despues);
    expect(reloj.ahora()).not.toBe(ahora);
  });
});
