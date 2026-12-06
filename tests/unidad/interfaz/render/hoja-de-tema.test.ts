import { describe, expect, it } from 'vitest';
import { NOMBRES_DE_COLOR } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import {
  hojaDeLaVistaPrevia,
  hojaDelTema,
  paletaDelTema,
  RUTA_DE_LA_HOJA_DEL_TEMA,
} from '../../../../src/interfaz/render/hoja-de-tema.ts';
import { temaDeFabrica, temaPersonal } from './tema-de-prueba.ts';

// El tema elegido en la página (@PANT-4.3, @PANT-4.5): el atributo `data-paleta` y la hoja de un tema personal.

describe('RUTA_DE_LA_HOJA_DEL_TEMA', () => {
  it('es /tema.css', () => {
    expect(RUTA_DE_LA_HOJA_DEL_TEMA).toBe('/tema.css');
  });
});

describe('paletaDelTema', () => {
  it('Base no lleva paleta: es el CSS de :root (@PANT-4.2)', () => {
    expect(paletaDelTema(temaDeFabrica('Base'))).toBeUndefined();
  });

  it.each([
    ['Mar', 'mar'],
    ['Arcilla', 'arcilla'],
    ['Prado', 'prado'],
  ] as const)('el tema de fábrica %s es la paleta %s (@PANT-4.3)', (nombre, paleta) => {
    expect(paletaDelTema(temaDeFabrica(nombre))).toBe(paleta);
  });

  it('un tema personal toma la paleta de su base, y el nombre no cuenta (@PANT-4.5)', () => {
    expect(paletaDelTema(temaPersonal('Bosque', 'Prado'))).toBe('prado');
    expect(paletaDelTema(temaPersonal('Arcilla', 'Mar'))).toBe('mar');
  });

  it('un tema personal que parte de Base no lleva paleta', () => {
    expect(paletaDelTema(temaPersonal('Bosque', 'Base'))).toBeUndefined();
  });
});

describe('hojaDelTema', () => {
  it.each(['Base', 'Mar', 'Arcilla', 'Prado'] as const)(
    'un tema de fábrica (%s) no necesita hoja (@PANT-4.3)',
    (nombre) => {
      expect(hojaDelTema(temaDeFabrica(nombre))).toBe('');
    },
  );

  it('un tema personal es una sola regla :root con sus 25 colores en light-dark (@PANT-4.5)', () => {
    const tema = temaPersonal('Bosque', 'Mar');
    const hoja = hojaDelTema(tema);
    expect(hoja.startsWith(':root{')).toBe(true);
    expect(hoja.endsWith(';}')).toBe(true);
    expect(hoja.match(/:root/g)).toHaveLength(1);
    expect(NOMBRES_DE_COLOR).toHaveLength(25);
    const esperadas = NOMBRES_DE_COLOR.map((nombre) => {
      const { claro, oscuro } = tema.colores[nombre];
      return `--${nombre}: light-dark(${claro}, ${oscuro});`;
    });
    expect(hoja).toBe(`:root{${esperadas.join('')}}`);
  });

  it('cada variable lleva colores #rrggbb', () => {
    const hoja = hojaDelTema(temaPersonal('Bosque', 'Arcilla'));
    const variables = [...hoja.matchAll(/--([\w-]+): light-dark\((#[\da-f]{6}), (#[\da-f]{6})\);/g)];
    expect(variables).toHaveLength(25);
    expect(variables.map(([, nombre]) => nombre)).toEqual([...NOMBRES_DE_COLOR]);
  });

  it('el nombre del tema, que es de la persona, no aparece en la hoja', () => {
    const hoja = hojaDelTema(temaPersonal('Mi <tema> "raro"', 'Mar'));
    expect(hoja).not.toContain('raro');
    expect(hoja).not.toContain('<');
    expect(hoja).not.toContain('"');
  });

  it('la base de un tema personal no cambia la hoja: los colores son los suyos', () => {
    const colores = temaPersonal('Bosque', 'Mar').colores;
    const hoja = hojaDelTema({ nombre: 'Bosque', base: 'Prado', personal: true, colores });
    expect(hoja).toBe(hojaDelTema(temaPersonal('Bosque', 'Mar')));
  });
});

describe('hojaDeLaVistaPrevia', () => {
  /** Las 25 variables de un tema, tal como las declara la hoja. */
  function variablesDe(tema: ReturnType<typeof temaPersonal>): string {
    return NOMBRES_DE_COLOR.map((nombre) => {
      const { claro, oscuro } = tema.colores[nombre];
      return `--${nombre}: light-dark(${claro}, ${oscuro});`;
    }).join('');
  }

  it('es una sola regla .vista-previa con los 25 colores del tema en light-dark (@PANT-5.3)', () => {
    const tema = temaPersonal('Vista', 'Mar');
    expect(hojaDeLaVistaPrevia(tema)).toBe(`.vista-previa{${variablesDe(tema)}}`);
  });

  it('lleva las mismas variables que la hoja del tema, pero acotadas a la vista previa y no a :root', () => {
    const tema = temaPersonal('Vista', 'Prado');
    const hoja = hojaDeLaVistaPrevia(tema);
    expect(hoja).not.toContain(':root');
    expect(hojaDelTema(tema).replace(':root{', '.vista-previa{')).toBe(hoja);
  });

  it.each(['Base', 'Mar', 'Arcilla', 'Prado'] as const)(
    'un tema que no es personal (%s) también da hoja, con sus colores (@PANT-5.3)',
    (nombre) => {
      const hoja = hojaDeLaVistaPrevia(temaDeFabrica(nombre));
      expect(hoja.startsWith('.vista-previa{--papel: light-dark(')).toBe(true);
      expect(hoja.match(/light-dark\(/g)).toHaveLength(NOMBRES_DE_COLOR.length);
      expect(hoja.endsWith(';}')).toBe(true);
    },
  );

  it('el nombre del tema, que es de la persona, no aparece en la hoja', () => {
    const hoja = hojaDeLaVistaPrevia(temaPersonal('Mi <tema> "raro"', 'Mar'));
    expect(hoja).not.toContain('raro');
    expect(hoja).not.toContain('<');
  });
});
