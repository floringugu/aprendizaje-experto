import { describe, expect, it } from 'vitest';
import type { AjusteAyuda } from '../../../../src/aplicacion/bucl/bucle.ts';
import { type BucleGuardado, type BucleNuevo, BucleDelDominio } from '../../../../src/aplicacion/bucl/estado-bucle.ts';

const INICIO = new Date('2026-03-02T09:00:00Z');
const AJUSTES: AjusteAyuda[] = [{ objetivo: 'O1', pasosRetiradosAntes: 1, pasosRetiradosDespues: 2 }];

/** Un bucle por empezar, con cada campo distinto de los demás. */
function nuevo(): BucleNuevo {
  return { inicio: INICIO, desde: 4, hasta: 9, ajustes: AJUSTES };
}

describe('BucleDelDominio', () => {
  it('@BUCL-3.1 al principio no hay bucle, ni intención, ni cambios, ni nada en curso', () => {
    const bucle = new BucleDelDominio();
    expect(bucle.ultimo).toBeUndefined();
    expect(bucle.intencion).toBeUndefined();
    expect(bucle.cambios).toBe(0);
    expect(bucle.enCurso).toBeUndefined();
  });

  it('@BUCL-2.1 empezar guarda el bucle tal cual, en el primer paso, y queda en curso', () => {
    const bucle = new BucleDelDominio();
    const empezado = bucle.empezar(nuevo());
    const esperado = {
      inicio: INICIO,
      desde: 4,
      hasta: 9,
      paso: 'resultados',
      ajustes: AJUSTES,
      tarjetasEnsenadas: [],
    };
    expect(bucle.ultimo).toStrictEqual(esperado);
    expect(bucle.enCurso).toStrictEqual(esperado);
    expect(empezado).toStrictEqual(esperado);
    expect(bucle.cambios).toBe(1);
  });

  it('@BUCL-2.1 empezar no se deja cambiar por el array de ajustes que se le pasó', () => {
    const ajustes = [...AJUSTES];
    const bucle = new BucleDelDominio();
    bucle.empezar({ inicio: INICIO, desde: 0, hasta: 1, ajustes });
    ajustes.push({ objetivo: 'O2', pasosRetiradosAntes: 0, pasosRetiradosDespues: 1 });
    expect(bucle.ultimo?.ajustes).toStrictEqual(AJUSTES);
  });

  it('@BUCL-2.1 irAlPaso cambia solo el paso del último bucle y suma un cambio', () => {
    const bucle = new BucleDelDominio();
    bucle.empezar(nuevo());
    bucle.irAlPaso('repasos');
    expect(bucle.ultimo).toStrictEqual({
      inicio: INICIO,
      desde: 4,
      hasta: 9,
      paso: 'repasos',
      ajustes: AJUSTES,
      tarjetasEnsenadas: [],
    });
    expect(bucle.enCurso).toBeDefined();
    expect(bucle.cambios).toBe(2);
  });

  it('@BUCL-2.1 irAlPaso sin ningún bucle no inventa uno ni cuenta cambio', () => {
    const bucle = new BucleDelDominio();
    bucle.irAlPaso('calibracion');
    expect(bucle.ultimo).toBeUndefined();
    expect(bucle.cambios).toBe(0);
  });

  it('@BUCL-3.1 terminar deja el bucle sin paso, guarda la intención y suma un cambio', () => {
    const bucle = new BucleDelDominio();
    bucle.empezar(nuevo());
    bucle.terminar('si llega el lunes, entonces repaso');
    expect(bucle.ultimo).toStrictEqual({
      inicio: INICIO,
      desde: 4,
      hasta: 9,
      paso: undefined,
      ajustes: AJUSTES,
      tarjetasEnsenadas: [],
    });
    expect(bucle.intencion).toBe('si llega el lunes, entonces repaso');
    expect(bucle.enCurso).toBeUndefined();
    expect(bucle.cambios).toBe(2);
  });

  it('@BUCL-3.1 terminar sin ningún bucle solo guarda la intención', () => {
    const bucle = new BucleDelDominio();
    bucle.terminar('si X, entonces Y');
    expect(bucle.ultimo).toBeUndefined();
    expect(bucle.intencion).toBe('si X, entonces Y');
    expect(bucle.cambios).toBe(1);
  });

  it('@BUCL-3.2 empezar un bucle nuevo conserva la intención anterior y sustituye al bucle', () => {
    const bucle = new BucleDelDominio();
    bucle.empezar(nuevo());
    bucle.terminar('intención de la semana 1');
    const siguiente = new Date('2026-03-09T09:00:00Z');
    bucle.empezar({ inicio: siguiente, desde: 9, hasta: 15, ajustes: [] });
    expect(bucle.intencion).toBe('intención de la semana 1');
    expect(bucle.ultimo).toStrictEqual({
      inicio: siguiente,
      anterior: nuevo().inicio,
      desde: 9,
      hasta: 15,
      paso: 'resultados',
      ajustes: [],
      tarjetasEnsenadas: [],
    });
    expect(bucle.enCurso).toBeDefined();
    expect(bucle.cambios).toBe(3);
  });

  it('@BUCL-3.2 `anterior` es el inicio del bucle que se sustituye, no el de los anteriores a ese', () => {
    const bucle = new BucleDelDominio();
    const segundoInicio = new Date('2026-03-09T09:00:00Z');
    const terceroInicio = new Date('2026-03-16T09:00:00Z');
    expect(bucle.empezar(nuevo())).not.toHaveProperty('anterior');
    expect(bucle.empezar({ ...nuevo(), inicio: segundoInicio }).anterior).toStrictEqual(INICIO);
    // El segundo no se terminó: el tercero lo sustituye igual y apunta al inicio del segundo.
    expect(bucle.empezar({ ...nuevo(), inicio: terceroInicio }).anterior).toStrictEqual(segundoInicio);
  });

  it('@BUCL-3.2 un bucle sin terminar se sustituye por uno nuevo desde el primer paso', () => {
    const bucle = new BucleDelDominio();
    bucle.empezar(nuevo());
    bucle.irAlPaso('ajuste_ayuda');
    bucle.empezar({ inicio: INICIO, desde: 9, hasta: 12, ajustes: [] });
    expect(bucle.ultimo?.paso).toBe('resultados');
    expect(bucle.ultimo?.desde).toBe(9);
    expect(bucle.cambios).toBe(3);
  });

  it('@PANT-2 restaurar pone lo guardado tal cual, sin contar un cambio', () => {
    const guardado: BucleGuardado = {
      inicio: INICIO,
      desde: 2,
      hasta: 7,
      paso: 'calibracion',
      ajustes: AJUSTES,
      tarjetas: 'O1',
      tarjetasEnsenadas: ['O1'],
    };
    const bucle = new BucleDelDominio();
    bucle.restaurar(guardado, 'si X, entonces Y');
    expect(bucle.ultimo).toStrictEqual(guardado);
    expect(bucle.intencion).toBe('si X, entonces Y');
    expect(bucle.enCurso).toBeDefined();
    expect(bucle.cambios).toBe(0);
  });

  it('@BUCL-3.2 restaurar conserva `anterior`, y el bucle siguiente apunta al restaurado', () => {
    const anterior = new Date('2026-02-23T09:00:00Z');
    const bucle = new BucleDelDominio();
    bucle.restaurar(
      { inicio: INICIO, anterior, desde: 2, hasta: 7, paso: undefined, ajustes: [], tarjetasEnsenadas: [] },
      undefined,
    );
    expect(bucle.ultimo?.anterior).toStrictEqual(anterior);
    const siguiente = bucle.empezar({ ...nuevo(), inicio: new Date('2026-03-09T09:00:00Z') });
    expect(siguiente.anterior).toStrictEqual(INICIO);
  });

  it('@PANT-2 restaurar un bucle terminado no lo deja en curso, y restaurar sin nada lo vacía', () => {
    const bucle = new BucleDelDominio();
    bucle.restaurar(
      { inicio: INICIO, desde: 2, hasta: 7, paso: undefined, ajustes: [], tarjetasEnsenadas: [] },
      undefined,
    );
    expect(bucle.enCurso).toBeUndefined();
    expect(bucle.intencion).toBeUndefined();
    bucle.empezar(nuevo());
    bucle.restaurar(undefined, undefined);
    expect(bucle.ultimo).toBeUndefined();
    expect(bucle.enCurso).toBeUndefined();
    expect(bucle.cambios).toBe(1);
  });

  it('@CALI-5.9 empezar con tarjetas guarda el objetivo y lo suma a lo ya enseñado', () => {
    const bucle = new BucleDelDominio();
    const empezado = bucle.empezar({ ...nuevo(), tarjetas: 'O1' });
    expect(empezado.tarjetas).toBe('O1');
    expect(empezado.tarjetasEnsenadas).toStrictEqual(['O1']);
  });

  it('@CALI-5.9 tarjetasEnsenadas se acumula de un bucle al siguiente, en el orden en que salieron', () => {
    const bucle = new BucleDelDominio();
    bucle.empezar({ ...nuevo(), tarjetas: 'O1' });
    bucle.terminar('si X, entonces Y');
    const segundo = bucle.empezar({ ...nuevo(), tarjetas: 'O2' });
    expect(segundo.tarjetasEnsenadas).toStrictEqual(['O1', 'O2']);
    expect(bucle.ultimo?.tarjetasEnsenadas).toStrictEqual(['O1', 'O2']);
  });

  it('@CALI-5.9 un bucle sin tarjetas conserva lo enseñado y no guarda `tarjetas`', () => {
    const bucle = new BucleDelDominio();
    bucle.empezar({ ...nuevo(), tarjetas: 'O1' });
    const siguiente = bucle.empezar(nuevo());
    expect(siguiente.tarjetasEnsenadas).toStrictEqual(['O1']);
    expect('tarjetas' in siguiente).toBe(false);
  });

  it('@CALI-5.9 sustituir un bucle sin terminar conserva lo enseñado, y la lista guardada no se cambia desde fuera', () => {
    const bucle = new BucleDelDominio();
    const primero = bucle.empezar({ ...nuevo(), tarjetas: 'O1' });
    const segundo = bucle.empezar({ ...nuevo(), tarjetas: 'O2' });
    expect(segundo.tarjetasEnsenadas).toStrictEqual(['O1', 'O2']);
    // El bucle sustituido conserva su propia lista: `empezar` copia, no comparte.
    expect(primero.tarjetasEnsenadas).toStrictEqual(['O1']);
  });
});
