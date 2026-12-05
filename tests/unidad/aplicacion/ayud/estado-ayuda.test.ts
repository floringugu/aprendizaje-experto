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

describe('PasosRetirados: lo que se guarda en progreso.json', () => {
  it('@PANT-2.1 sin fijar nada no hay cambios ni pasos, y cada fijar suma uno, aunque deje lo que había', () => {
    const ayuda = new PasosRetirados();
    expect(ayuda.cambios).toBe(0);
    expect([...ayuda.todos]).toStrictEqual([]);
    ayuda.fijar(new Map([['O1', 2]]));
    expect(ayuda.cambios).toBe(1);
    ayuda.fijar(new Map([['O1', 2]]));
    ayuda.fijar(new Map());
    expect(ayuda.cambios).toBe(3);
  });

  it('@PANT-2.1 todos da los pasos de cada objetivo fijado, en el orden en que se fijó por primera vez', () => {
    const ayuda = new PasosRetirados();
    ayuda.fijar(
      new Map([
        ['O2', 1],
        ['O1', 2],
      ]),
    );
    ayuda.fijar(
      new Map([
        ['O3', 0],
        ['O1', 4],
      ]),
    );
    expect([...ayuda.todos]).toStrictEqual([
      ['O2', 1],
      ['O1', 4],
      ['O3', 0],
    ]);
  });

  it('@PANT-2.1 pedir los pasos de un objetivo no suma ni los cambia (regla que la feature no cubre)', () => {
    const ayuda = new PasosRetirados();
    ayuda.fijar(new Map([['O1', 2]]));
    ayuda.pasosRetiradosDe('O1');
    ayuda.pasosRetiradosDe('O9');
    expect(ayuda.cambios).toBe(1);
    expect([...ayuda.todos]).toStrictEqual([['O1', 2]]);
  });
});
