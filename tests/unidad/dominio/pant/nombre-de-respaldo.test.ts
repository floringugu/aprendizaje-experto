import { describe, expect, it } from 'vitest';
import { nombreDeRespaldo, PUNTOS_SUSPENSIVOS } from '../../../../src/dominio/pant/nombre-de-respaldo.ts';

const LIMITE = 30;

/** Cuenta los caracteres como puntos de código, igual que la regla. */
function longitud(texto: string): number {
  return Array.from(texto).length;
}

describe('nombreDeRespaldo: instrucciones que caben', () => {
  it('@PANT-14.3 una instrucción corta se devuelve entera', () => {
    expect(nombreDeRespaldo('Deriva polinomios.', LIMITE)).toBe('Deriva polinomios.');
  });

  it('@PANT-14.3 una instrucción de exactamente el límite se devuelve entera', () => {
    const instruccion = 'Halla el límite de un cociente';
    expect(longitud(instruccion)).toBe(LIMITE);
    expect(nombreDeRespaldo(instruccion, LIMITE)).toBe(instruccion);
  });

  it('@PANT-14.3 una instrucción vacía o de solo espacios da el texto vacío', () => {
    expect(nombreDeRespaldo('', LIMITE)).toBe('');
    expect(nombreDeRespaldo('  \n\t ', LIMITE)).toBe('');
  });
});

describe('nombreDeRespaldo: normalización de espacios', () => {
  it('@PANT-14.3 saltos de línea, tabuladores y espacios seguidos pasan a uno y se quitan los de los extremos', () => {
    expect(nombreDeRespaldo('  Deriva\n\npolinomios \t de\tgrado   dos \n', LIMITE)).toBe(
      'Deriva polinomios de grado dos',
    );
  });

  it('@PANT-14.3 la longitud se mide tras normalizar los espacios', () => {
    // Con los espacios sobrantes pasaría de 30; normalizada tiene 30 y cabe entera.
    expect(nombreDeRespaldo('Halla  el\nlímite de un   cociente', LIMITE)).toBe('Halla el límite de un cociente');
  });
});

describe('nombreDeRespaldo: recorte por palabras', () => {
  it('@PANT-14.3 una instrucción de 31 caracteres se corta antes de la palabra que no cabe', () => {
    expect(nombreDeRespaldo('Halla el límite de un cociente.', LIMITE)).toBe('Halla el límite de un…');
  });

  it('@PANT-14.3 una instrucción larga se corta en la última palabra que cabe', () => {
    const larga = 'Calcula la derivada de un producto de dos funciones con la regla del producto.';
    expect(nombreDeRespaldo(larga, LIMITE)).toBe('Calcula la derivada de un…');
  });

  it('@PANT-14.3 la palabra que cabe justo con «…» entra', () => {
    // Con límite 8, «uno dos» (7) + «…» = 8 cabe justo.
    const resultado = nombreDeRespaldo('uno dos tres', 8);
    expect(resultado).toBe('uno dos…');
    expect(longitud(resultado)).toBe(8);
  });

  it('@PANT-14.3 la palabra que se pasa por uno no entra', () => {
    // Con límite 7, «uno dos» (7) + «…» = 8 se pasa por uno: solo queda «uno».
    const resultado = nombreDeRespaldo('uno dos tres', 7);
    expect(resultado).toBe('uno…');
    expect(longitud(resultado)).toBe(4);
  });

  it('@PANT-14.3 el resultado recortado nunca pasa del límite ni deja un espacio antes de «…»', () => {
    const larga = 'Calcula la derivada de un producto de dos funciones con la regla del producto.';
    for (let limite = 1; limite < longitud(larga); limite += 1) {
      const resultado = nombreDeRespaldo(larga, limite);
      expect(longitud(resultado)).toBeLessThanOrEqual(limite);
      expect(resultado.endsWith(PUNTOS_SUSPENSIVOS)).toBe(true);
      expect(resultado.endsWith(` ${PUNTOS_SUSPENSIVOS}`)).toBe(false);
    }
  });
});

describe('nombreDeRespaldo: palabra que no cabe', () => {
  it('@PANT-14.3 si la primera palabra no cabe con «…», se corta dentro de ella', () => {
    expect(nombreDeRespaldo('Electroencefalografía básica', 10)).toBe('Electroen…');
  });

  it('@PANT-14.3 una palabra sola de exactamente el límite se queda entera', () => {
    expect(nombreDeRespaldo('abcde', 5)).toBe('abcde');
  });

  it('@PANT-14.3 una palabra de exactamente el límite con más texto detrás se corta dentro', () => {
    expect(nombreDeRespaldo('abcde fgh', 5)).toBe('abcd…');
  });

  it('@PANT-14.3 con límite 1 y más de un carácter el resultado es solo «…»', () => {
    expect(nombreDeRespaldo('ab', 1)).toBe('…');
    expect(nombreDeRespaldo('a b', 1)).toBe('…');
    expect(nombreDeRespaldo('a', 1)).toBe('a');
  });
});

describe('nombreDeRespaldo: puntos de código', () => {
  it('@PANT-14.3 un emoji o una letra fuera del plano básico cuenta como un carácter', () => {
    expect(nombreDeRespaldo('😀😀😀', 3)).toBe('😀😀😀');
    expect(nombreDeRespaldo('𝒳𝒳𝒳', 3)).toBe('𝒳𝒳𝒳');
  });

  it('@PANT-14.3 al cortar dentro de una palabra no se parte un punto de código', () => {
    expect(nombreDeRespaldo('😀😀😀😀 hola', 3)).toBe('😀😀…');
    expect(nombreDeRespaldo('𝒳𝒳𝒳𝒳𝒳', 4)).toBe('𝒳𝒳𝒳…');
  });

  it('@PANT-14.3 al cortar por palabras los puntos de código cuentan uno', () => {
    expect(nombreDeRespaldo('😀 𝒳 hola', 6)).toBe('😀 𝒳…');
  });
});

describe('nombreDeRespaldo: límite no válido', () => {
  it('@PANT-14.3 un límite que no es un entero de 1 o más lanza RangeError', () => {
    for (const limite of [0, -1, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => nombreDeRespaldo('texto', limite)).toThrow(RangeError);
    }
  });
});
