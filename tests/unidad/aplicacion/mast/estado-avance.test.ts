import { describe, expect, it } from 'vitest';
import { AvanceDelDominio } from '../../../../src/aplicacion/mast/estado-avance.ts';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';

const DIA_1 = new Date('2026-03-02T10:00:00Z');
const DIA_2 = new Date('2026-03-09T10:00:00Z');
const DIA_3 = new Date('2026-03-30T10:00:00Z');

/** Un cambio de dominio de un objetivo: el acierto solo importa para que se vea qué cambio es cada uno. */
function cambio(fecha: Date, objetivo: string, dominado: boolean) {
  return { fecha, objetivo, dominado, acierto: dominado ? 0.9 : 0.8 };
}

/** Un avance que ya salió del diagnóstico, con los cambios de dominio dados, en orden. */
function avanceEn(fase: Fase, cambios: readonly ReturnType<typeof cambio>[] = []): AvanceDelDominio {
  const avance = new AvanceDelDominio();
  avance.cambiarFase(DIA_1, fase);
  cambios.forEach((cambioNuevo) => {
    avance.cambiarDominado(cambioNuevo);
  });
  return avance;
}

describe('AvanceDelDominio: la fase', () => {
  it('@DIAG-1.1 un dominio nuevo empieza en «diagnostico», sin ningún cambio registrado', () => {
    const avance = new AvanceDelDominio();
    expect(avance.fase).toBe('diagnostico');
    expect(avance.cambiosFase).toStrictEqual([]);
    expect(avance.cambiosDominado).toStrictEqual([]);
    expect(avance.dominados.size).toBe(0);
  });

  it('@MAST-6.1 cambiar de fase la cambia y registra la anterior, y los cambios salen en orden (cambios_fase.csv)', () => {
    const avance = new AvanceDelDominio();
    avance.cambiarFase(DIA_1, 'novato');
    expect(avance.fase).toBe('novato');
    avance.cambiarFase(DIA_2, 'intermedio');
    avance.cambiarFase(DIA_3, 'avanzado_experto');
    expect(avance.fase).toBe('avanzado_experto');
    expect(avance.cambiosFase).toStrictEqual([
      { fecha: DIA_1, anterior: 'diagnostico', nueva: 'novato' },
      { fecha: DIA_2, anterior: 'novato', nueva: 'intermedio' },
      { fecha: DIA_3, anterior: 'intermedio', nueva: 'avanzado_experto' },
    ]);
  });

  it('@MAST-6.1 cambiar a la fase en que ya está no registra nada (regla que la feature no cubre)', () => {
    const avance = new AvanceDelDominio();
    avance.cambiarFase(DIA_1, 'diagnostico');
    expect(avance.cambiosFase).toStrictEqual([]);
    avance.cambiarFase(DIA_1, 'novato');
    avance.cambiarFase(DIA_2, 'novato');
    expect(avance.cambiosFase).toStrictEqual([{ fecha: DIA_1, anterior: 'diagnostico', nueva: 'novato' }]);
  });
});

describe('AvanceDelDominio: los objetivos dominados', () => {
  it('@MAST-4.1 solo registra el cambio si el objetivo pasa de verdad a estar dominado o deja de estarlo', () => {
    const avance = avanceEn('novato');
    // O2 nunca estuvo dominado: no «pierde» nada.
    avance.cambiarDominado(cambio(DIA_1, 'O2', false));
    avance.cambiarDominado(cambio(DIA_1, 'O1', true));
    // Ya está dominado: dominarlo otra vez no cambia nada.
    avance.cambiarDominado(cambio(DIA_2, 'O1', true));
    avance.cambiarDominado(cambio(DIA_3, 'O1', false));
    // Ya lo perdió: perderlo otra vez no cambia nada.
    avance.cambiarDominado(cambio(DIA_3, 'O1', false));
    expect(avance.cambiosDominado).toStrictEqual([cambio(DIA_1, 'O1', true), cambio(DIA_3, 'O1', false)]);
  });

  it('@MAST-4.1 los cambios de varios objetivos salen en el orden en que pasaron (objetivos_dominados.csv)', () => {
    const avance = avanceEn('novato');
    avance.cambiarDominado(cambio(DIA_1, 'O1', true));
    avance.cambiarDominado(cambio(DIA_2, 'O2', true));
    avance.cambiarDominado(cambio(DIA_3, 'O1', false));
    expect(avance.cambiosDominado.map((registrado) => registrado.objetivo)).toStrictEqual(['O1', 'O2', 'O1']);
  });

  it('@MAST-4.1 los dominados salen del último cambio de cada objetivo', () => {
    const avance = avanceEn('novato', [cambio(DIA_1, 'O1', true), cambio(DIA_1, 'O2', true)]);
    expect(avance.dominados).toStrictEqual(new Set(['O1', 'O2']));
    avance.cambiarDominado(cambio(DIA_2, 'O1', false));
    expect(avance.dominados).toStrictEqual(new Set(['O2']));
    avance.cambiarDominado(cambio(DIA_3, 'O1', true));
    expect(avance.dominados).toStrictEqual(new Set(['O1', 'O2']));
  });

  it('@MAST-7.1 dominadoDesde da la fecha del último cambio si el objetivo está dominado', () => {
    const avance = avanceEn('novato', [cambio(DIA_1, 'O1', true), cambio(DIA_2, 'O2', true)]);
    expect(avance.dominadoDesde('O1')).toBe(DIA_1);
    expect(avance.dominadoDesde('O2')).toBe(DIA_2);
    avance.cambiarDominado(cambio(DIA_2, 'O1', false));
    avance.cambiarDominado(cambio(DIA_3, 'O1', true));
    expect(avance.dominadoDesde('O1')).toBe(DIA_3);
  });

  it('@MAST-7.1 dominadoDesde es undefined si el objetivo dejó de estar dominado o nunca lo estuvo', () => {
    const avance = avanceEn('novato', [cambio(DIA_1, 'O1', true), cambio(DIA_2, 'O1', false)]);
    expect(avance.dominadoDesde('O1')).toBeUndefined();
    expect(avance.dominadoDesde('O2')).toBeUndefined();
  });
});

describe('AvanceDelDominio: el dominio hasta una fecha', () => {
  it('@BUCL-4 dominadoDesde con `hasta` ignora los cambios posteriores: lo dominado después aparece sin dominar', () => {
    const avance = avanceEn('novato', [cambio(DIA_3, 'O1', true)]);
    expect(avance.dominadoDesde('O1')).toBe(DIA_3);
    expect(avance.dominadoDesde('O1', DIA_2)).toBeUndefined();
  });

  it('@BUCL-4 dominadoDesde con `hasta` cuenta el cambio de la misma fecha', () => {
    const avance = avanceEn('novato', [cambio(DIA_2, 'O1', true)]);
    expect(avance.dominadoDesde('O1', DIA_2)).toBe(DIA_2);
  });

  it('@BUCL-4 dominadoDesde con `hasta` da cómo estaba entonces: dominado antes de perderlo, o desde el último cambio anterior', () => {
    const avance = avanceEn('novato', [
      cambio(DIA_1, 'O1', true),
      cambio(DIA_2, 'O1', false),
      cambio(DIA_3, 'O1', true),
    ]);
    expect(avance.dominadoDesde('O1', DIA_1)).toBe(DIA_1);
    expect(avance.dominadoDesde('O1', DIA_2)).toBeUndefined();
    expect(avance.dominadoDesde('O1', DIA_3)).toBe(DIA_3);
    // Sin `hasta` es el de ahora, y los cambios de otros objetivos no se mezclan.
    expect(avance.dominadoDesde('O1')).toBe(DIA_3);
    expect(avance.dominadoDesde('O2', DIA_3)).toBeUndefined();
  });
});

describe('AvanceDelDominio: la ruta', () => {
  it('@DIAG-1.1 durante el diagnóstico todos los objetivos están cerrados, aunque haya alguno dominado', () => {
    const avance = new AvanceDelDominio();
    avance.cambiarDominado(cambio(DIA_1, 'O1', true));
    expect(avance.recorrerRuta(['O1', 'O2'])).toStrictEqual({
      estados: new Map([
        ['O1', 'cerrado'],
        ['O2', 'cerrado'],
      ]),
    });
  });

  it('@MAST-2.2 fuera del diagnóstico, sin dominar nada solo está abierto el primer objetivo', () => {
    expect(avanceEn('novato').recorrerRuta(['O1', 'O2', 'O3'])).toStrictEqual({
      estados: new Map([
        ['O1', 'abierto'],
        ['O2', 'cerrado'],
        ['O3', 'cerrado'],
      ]),
      actual: 'O1',
    });
  });

  it('@MAST-2.1 al dominar el actual se abre el siguiente, y solo ese', () => {
    const avance = avanceEn('novato', [cambio(DIA_1, 'O1', true)]);
    expect(avance.recorrerRuta(['O1', 'O2', 'O3'])).toStrictEqual({
      estados: new Map([
        ['O1', 'dominado'],
        ['O2', 'abierto'],
        ['O3', 'cerrado'],
      ]),
      actual: 'O2',
    });
  });

  it('@MAST-4.1 un objetivo dominado alguna vez y perdido no cierra el siguiente, y es el actual el más avanzado', () => {
    const avance = avanceEn('novato', [cambio(DIA_1, 'O1', true), cambio(DIA_2, 'O1', false)]);
    expect(avance.recorrerRuta(['O1', 'O2', 'O3'])).toStrictEqual({
      estados: new Map([
        ['O1', 'abierto'],
        ['O2', 'abierto'],
        ['O3', 'cerrado'],
      ]),
      actual: 'O2',
    });
  });
});

describe('AvanceDelDominio: los cambios que se guardan en progreso.json', () => {
  it('@PANT-2.1 un avance nuevo no lleva cambios, y cada cambio de fase o de dominado registrado suma uno', () => {
    const avance = new AvanceDelDominio();
    expect(avance.cambios).toBe(0);
    avance.cambiarFase(DIA_1, 'novato');
    expect(avance.cambios).toBe(1);
    avance.cambiarDominado(cambio(DIA_1, 'O1', true));
    avance.cambiarDominado(cambio(DIA_2, 'O2', true));
    avance.cambiarFase(DIA_2, 'intermedio');
    expect(avance.cambios).toBe(4);
  });

  it('@PANT-2.1 perder un objetivo dominado es otro cambio, y cuentan los dos tipos juntos (regla que la feature no cubre)', () => {
    const avance = avanceEn('novato', [cambio(DIA_1, 'O1', true), cambio(DIA_2, 'O1', false)]);
    expect(avance.cambios).toBe(avance.cambiosFase.length + avance.cambiosDominado.length);
    expect(avance.cambios).toBe(3);
  });

  it('@PANT-2.1 un cambio que no cambia nada no suma: no hay nada nuevo que guardar (regla que la feature no cubre)', () => {
    const avance = avanceEn('novato', [cambio(DIA_1, 'O1', true)]);
    expect(avance.cambios).toBe(2);
    avance.cambiarFase(DIA_2, 'novato');
    avance.cambiarDominado(cambio(DIA_2, 'O1', true));
    avance.cambiarDominado(cambio(DIA_2, 'O2', false));
    expect(avance.cambios).toBe(2);
  });
});
