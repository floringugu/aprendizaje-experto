import { describe, expect, it } from 'vitest';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import {
  juntarTrozos,
  maximoDePaginas,
  redactadoEnTexto,
  textoDeLasPaginas,
  trozoARedactar,
  trozoPropuesto,
  type TrozoDePaginas,
} from '../../../../src/aplicacion/mate/trozos-de-paginas.ts';

const MAXIMO = 20;

/** Los parámetros con solo el máximo de páginas por borrador, con el valor que se quiera. */
function parametrosCon(valor: unknown): ParametrosJson {
  return { maximo_paginas_por_borrador: { valor } };
}

/** El trozo aceptado; si el resultado es un rechazo, el test falla con su motivo. */
function trozoAceptado(resultado: Resultado<TrozoDePaginas>): TrozoDePaginas {
  if (!resultado.ok) {
    throw new Error(`Se esperaba un trozo y se rechazó: ${resultado.motivo}`);
  }
  return resultado.valor;
}

/** El rechazo con su campo y su motivo; si el resultado es un trozo, el test falla. */
function rechazoDe(resultado: Resultado<TrozoDePaginas>): {
  readonly campo: string | undefined;
  readonly motivo: string;
} {
  if (resultado.ok) {
    throw new Error('Se esperaba un rechazo y se aceptó un trozo');
  }
  return { campo: resultado.campo, motivo: resultado.motivo };
}

function trozo(desde: number, hasta: number): TrozoDePaginas {
  return { desde, hasta };
}

describe('maximoDePaginas', () => {
  it('devuelve el valor del parámetro', () => {
    expect(maximoDePaginas(parametrosCon(MAXIMO))).toBe(MAXIMO);
  });

  it('lanza si el parámetro falta', () => {
    expect(() => maximoDePaginas({})).toThrow('maximo_paginas_por_borrador');
  });

  it('lanza si el parámetro no es un número', () => {
    expect(() => maximoDePaginas(parametrosCon('veinte'))).toThrow('maximo_paginas_por_borrador');
  });

  it.each([0, -3, 2.5])('lanza si el parámetro es %s, que no es un entero de 1 o más', (valor) => {
    expect(() => maximoDePaginas(parametrosCon(valor))).toThrow('no es un entero de 1 o más');
  });

  it('acepta 1, el menor valor posible', () => {
    expect(maximoDePaginas(parametrosCon(1))).toBe(1);
  });
});

describe('trozoARedactar', () => {
  it('@MATE-2.19 sin desde ni hasta y con total igual al máximo vale el documento entero', () => {
    expect(trozoAceptado(trozoARedactar({}, MAXIMO, MAXIMO))).toEqual({ desde: 1, hasta: MAXIMO });
  });

  it('@MATE-2.19 sin desde ni hasta y con total menor que el máximo vale el documento entero', () => {
    expect(trozoAceptado(trozoARedactar({}, 7, MAXIMO))).toEqual({ desde: 1, hasta: 7 });
  });

  it('sin desde ni hasta y con total mayor que el máximo rechaza con el campo desde y explica el máximo', () => {
    const rechazo = rechazoDe(trozoARedactar({}, 21, MAXIMO));

    expect(rechazo.campo).toBe('desde');
    expect(rechazo.motivo).toContain('21 páginas');
    expect(rechazo.motivo).toContain('el máximo es de 20 por borrador');
  });

  it('con solo desde rechaza con el campo hasta, que es el que falta', () => {
    const rechazo = rechazoDe(trozoARedactar({ desde: 1 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('hasta');
    expect(rechazo.motivo).toContain('Faltan las páginas');
  });

  it('con solo hasta rechaza con el campo desde, que es el que falta', () => {
    const rechazo = rechazoDe(trozoARedactar({ hasta: 10 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('desde');
    expect(rechazo.motivo).toContain('Faltan las páginas');
  });

  it('con desde y hasta dentro del documento vale ese trozo', () => {
    expect(trozoAceptado(trozoARedactar({ desde: 5, hasta: 12 }, 60, MAXIMO))).toEqual({ desde: 5, hasta: 12 });
  });

  it('@MATE-2.21 el límite exacto, máximo páginas, vale', () => {
    expect(trozoAceptado(trozoARedactar({ desde: 21, hasta: 40 }, 60, MAXIMO))).toEqual({ desde: 21, hasta: 40 });
  });

  it('un trozo de una sola página vale', () => {
    expect(trozoAceptado(trozoARedactar({ desde: 3, hasta: 3 }, 60, MAXIMO))).toEqual({ desde: 3, hasta: 3 });
  });

  it('un trozo que llega justo a la última página vale', () => {
    expect(trozoAceptado(trozoARedactar({ desde: 51, hasta: 60 }, 60, MAXIMO))).toEqual({ desde: 51, hasta: 60 });
  });

  it.each([0, -1, 61, 2.5])('@MATE-2.21 desde = %s, fuera del documento, rechaza con el campo desde', (desde) => {
    const rechazo = rechazoDe(trozoARedactar({ desde, hasta: 10 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('desde');
    expect(rechazo.motivo).toContain('el documento va de la página 1 a la 60');
  });

  it.each([0, -1, 61, 2.5])('@MATE-2.21 hasta = %s, fuera del documento, rechaza con el campo hasta', (hasta) => {
    const rechazo = rechazoDe(trozoARedactar({ desde: 5, hasta }, 60, MAXIMO));

    expect(rechazo.campo).toBe('hasta');
    expect(rechazo.motivo).toContain('el documento va de la página 1 a la 60');
  });

  it('con los dos fuera del documento señala desde, el primero', () => {
    const rechazo = rechazoDe(trozoARedactar({ desde: 0, hasta: 99 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('desde');
    expect(rechazo.motivo).toContain('el documento va de la página 1 a la 60');
  });

  it('@MATE-2.36 desde mayor que hasta rechaza con el campo desde', () => {
    const rechazo = rechazoDe(trozoARedactar({ desde: 30, hasta: 10 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('desde');
    expect(rechazo.motivo).toContain('«desde» es mayor que «hasta»');
  });

  it('@MATE-2.21 más de máximo páginas rechaza con el campo hasta y dice el máximo', () => {
    const rechazo = rechazoDe(trozoARedactar({ desde: 1, hasta: 21 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('hasta');
    expect(rechazo.motivo).toContain('el máximo es de 20 páginas por borrador');
  });

  it('el máximo que se compara es el que se pasa, no uno fijo', () => {
    const rechazo = rechazoDe(trozoARedactar({ desde: 1, hasta: 6 }, 60, 5));

    expect(rechazo.campo).toBe('hasta');
    expect(rechazo.motivo).toContain('el máximo es de 5 páginas por borrador');
  });

  it('comprueba primero lo de fuera del documento: un trozo fuera y al revés dice que está fuera', () => {
    const rechazo = rechazoDe(trozoARedactar({ desde: 99, hasta: 10 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('desde');
    expect(rechazo.motivo).toContain('el documento va de la página 1 a la 60');
  });

  it('comprueba lo de al revés antes que lo de largo: no se llega a contar las páginas', () => {
    // Al revés y, si se contara con valor absoluto, también largo: debe decir que es al revés.
    const rechazo = rechazoDe(trozoARedactar({ desde: 50, hasta: 1 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('desde');
    expect(rechazo.motivo).toContain('«desde» es mayor que «hasta»');
  });

  it('un trozo largo con un número fuera del documento dice que está fuera, no que es largo', () => {
    const rechazo = rechazoDe(trozoARedactar({ desde: 1, hasta: 99 }, 60, MAXIMO));

    expect(rechazo.campo).toBe('hasta');
    expect(rechazo.motivo).toContain('el documento va de la página 1 a la 60');
  });
});

describe('juntarTrozos', () => {
  it('1–20 y 21–40 se juntan en 1–40', () => {
    expect(juntarTrozos([trozo(1, 20)], trozo(21, 40))).toEqual([trozo(1, 40)]);
  });

  it('@MATE-2.25 dos trozos que se solapan se juntan en uno', () => {
    expect(juntarTrozos([trozo(1, 20)], trozo(10, 30))).toEqual([trozo(1, 30)]);
  });

  it('dos trozos separados quedan como dos', () => {
    expect(juntarTrozos([trozo(1, 20)], trozo(41, 50))).toEqual([trozo(1, 20), trozo(41, 50)]);
  });

  it('el resultado va en orden de páginas aunque el nuevo sea anterior', () => {
    expect(juntarTrozos([trozo(41, 50)], trozo(1, 20))).toEqual([trozo(1, 20), trozo(41, 50)]);
  });

  it('lo redactado en desorden sale ordenado', () => {
    expect(juntarTrozos([trozo(41, 50), trozo(1, 5)], trozo(21, 30))).toEqual([
      trozo(1, 5),
      trozo(21, 30),
      trozo(41, 50),
    ]);
  });

  it('con nada redactado, el resultado es solo el trozo nuevo', () => {
    expect(juntarTrozos([], trozo(5, 9))).toEqual([trozo(5, 9)]);
  });

  it('un trozo nuevo que une a otros dos los junta en uno', () => {
    expect(juntarTrozos([trozo(1, 20), trozo(31, 50)], trozo(21, 30))).toEqual([trozo(1, 50)]);
  });

  it('un trozo contenido en otro no lo acorta: queda el trozo grande', () => {
    expect(juntarTrozos([trozo(1, 40)], trozo(10, 20))).toEqual([trozo(1, 40)]);
  });

  it('un trozo que contiene a otro deja el trozo grande', () => {
    expect(juntarTrozos([trozo(10, 20)], trozo(1, 40))).toEqual([trozo(1, 40)]);
  });

  it('no cambia la lista de lo redactado', () => {
    const redactados = [trozo(41, 50), trozo(1, 20)];

    juntarTrozos(redactados, trozo(21, 40));

    expect(redactados).toEqual([trozo(41, 50), trozo(1, 20)]);
  });
});

describe('redactadoEnTexto', () => {
  it('@MATE-2.25 escribe los trozos con rayita corta, coma y espacio', () => {
    expect(redactadoEnTexto([trozo(1, 20), trozo(41, 50)])).toBe('1–20, 41–50');
  });

  it('con un solo trozo no lleva coma', () => {
    expect(redactadoEnTexto([trozo(1, 20)])).toBe('1–20');
  });

  it('con nada redactado es el texto vacío', () => {
    expect(redactadoEnTexto([])).toBe('');
  });
});

describe('trozoPropuesto', () => {
  it('@MATE-2.26 sin nada redactado propone de la 1 al máximo', () => {
    expect(trozoPropuesto([], 60, MAXIMO)).toEqual(trozo(1, 20));
  });

  it('con 1–20 redactadas propone 21–40', () => {
    expect(trozoPropuesto([trozo(1, 20)], 60, MAXIMO)).toEqual(trozo(21, 40));
  });

  it('@MATE-2.26 con 1–20 y 31–50 redactadas propone 21–30, sin pisar lo ya redactado', () => {
    expect(trozoPropuesto([trozo(1, 20), trozo(31, 50)], 60, MAXIMO)).toEqual(trozo(21, 30));
  });

  it('con un hueco al principio propone ese hueco', () => {
    expect(trozoPropuesto([trozo(11, 30)], 60, MAXIMO)).toEqual(trozo(1, 10));
  });

  it('con un documento corto que no llega al máximo propone hasta la última página', () => {
    expect(trozoPropuesto([], 7, MAXIMO)).toEqual(trozo(1, 7));
  });

  it('con lo que queda por redactar menor que el máximo propone solo lo que queda', () => {
    expect(trozoPropuesto([trozo(1, 20)], 27, MAXIMO)).toEqual(trozo(21, 27));
  });

  it('con todo el documento redactado propone de la 1 al máximo', () => {
    expect(trozoPropuesto([trozo(1, 60)], 60, MAXIMO)).toEqual(trozo(1, 20));
  });

  it('con todo redactado en un documento corto propone de la 1 a la última página', () => {
    expect(trozoPropuesto([trozo(1, 7)], 7, MAXIMO)).toEqual(trozo(1, 7));
  });

  it('con lo redactado desde la 1 hasta total propone de la 1 al mínimo entre total y máximo', () => {
    expect(trozoPropuesto([trozo(1, 30)], 30, MAXIMO)).toEqual(trozo(1, 20));
  });

  it('con lo redactado al final propone desde el principio', () => {
    expect(trozoPropuesto([trozo(41, 60)], 60, MAXIMO)).toEqual(trozo(1, 20));
  });

  it('con un hueco mayor que el máximo propone solo el máximo', () => {
    expect(trozoPropuesto([trozo(1, 5), trozo(50, 60)], 60, MAXIMO)).toEqual(trozo(6, 25));
  });
});

describe('textoDeLasPaginas', () => {
  const PAGINAS = ['uno', 'dos', 'tres', 'cuatro', 'cinco'];

  it('@MATE-2.20 pone «--- Página N ---» delante de cada página y las separa con una línea en blanco', () => {
    expect(textoDeLasPaginas(PAGINAS, trozo(1, 2))).toBe('--- Página 1 ---\nuno\n\n--- Página 2 ---\ndos');
  });

  it('@MATE-2.22 el número de página es el del documento entero, no el del trozo', () => {
    expect(textoDeLasPaginas(PAGINAS, trozo(3, 4))).toBe('--- Página 3 ---\ntres\n\n--- Página 4 ---\ncuatro');
  });

  it('un trozo de una sola página no lleva línea en blanco de separación', () => {
    expect(textoDeLasPaginas(PAGINAS, trozo(5, 5))).toBe('--- Página 5 ---\ncinco');
  });

  it('conserva los saltos de línea del texto de cada página', () => {
    expect(textoDeLasPaginas(['a\nb', 'c'], trozo(1, 2))).toBe('--- Página 1 ---\na\nb\n\n--- Página 2 ---\nc');
  });
});
