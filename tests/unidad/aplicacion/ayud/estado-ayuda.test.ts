import { describe, expect, it } from 'vitest';
import { PasosRetirados } from '../../../../src/aplicacion/ayud/estado-ayuda.ts';

describe('PasosRetirados', () => {
  it('@DIAG-2.5 mientras no se ha fijado nada, ningún objetivo tiene pasos retirados', () => {
    expect(new PasosRetirados().pasosRetiradosDe('O1')).toBe(0);
  });

  it('@DIAG-2.5 fijar da a cada objetivo del mapa sus pasos retirados', () => {
    const ayuda = new PasosRetirados();
    ayuda.fijar(
      new Map([
        ['O1', 2],
        ['O2', 0],
      ]),
    );
    expect(ayuda.pasosRetiradosDe('O1')).toBe(2);
    expect(ayuda.pasosRetiradosDe('O2')).toBe(0);
  });

  it('@DIAG-2.5 fijar cambia solo los objetivos del mapa y deja los demás como estaban (regla que la feature no cubre)', () => {
    const ayuda = new PasosRetirados();
    ayuda.fijar(
      new Map([
        ['O1', 2],
        ['O2', 3],
      ]),
    );
    ayuda.fijar(new Map([['O1', 1]]));
    expect(ayuda.pasosRetiradosDe('O1')).toBe(1);
    expect(ayuda.pasosRetiradosDe('O2')).toBe(3);
    expect(ayuda.pasosRetiradosDe('O3')).toBe(0);
  });

  it('@DIAG-2.5 un segundo fijar sustituye lo fijado antes, también si vuelve a 0 (regla que la feature no cubre)', () => {
    const ayuda = new PasosRetirados();
    ayuda.fijar(new Map([['O1', 3]]));
    ayuda.fijar(new Map([['O1', 0]]));
    expect(ayuda.pasosRetiradosDe('O1')).toBe(0);
  });
});
