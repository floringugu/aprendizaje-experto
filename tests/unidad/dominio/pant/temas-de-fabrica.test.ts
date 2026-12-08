import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BLOQUES,
  borradorDeFabrica,
  COLORES_DE_RANGO,
  coloresDeFabrica,
  esTemaBase,
  MODOS,
  NOMBRES_DE_COLOR,
  NOMBRES_DE_COLOR_DE_RANGO,
  TEMAS_BASE,
} from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import type { NombreDeColorDeRango } from '../../../../src/dominio/pant/tipos-de-tema.ts';

// Los cuatro temas de fábrica como datos del dominio (PANT-4) y su coincidencia con `tokens.css`, que es lo que ve la persona.

const TOKENS = readFileSync(
  path.join(import.meta.dirname, '..', '..', '..', '..', 'src', 'interfaz', 'publico', 'estilo', 'tokens.css'),
  'utf8',
);

const RANGOS = readFileSync(
  path.join(
    import.meta.dirname,
    '..',
    '..',
    '..',
    '..',
    'src',
    'interfaz',
    'publico',
    'estilo',
    'componentes',
    'rangos.css',
  ),
  'utf8',
);

/** Lo que declara `tokens.css` para un tema: Base es `:root` y los demás se eligen con `data-paleta`. */
function declaradoPor(tema: string): Map<string, { claro: string; oscuro: string }> {
  const selector = tema === 'Base' ? ':root' : `:root[data-paleta='${tema.toLowerCase()}']`;
  const desde = TOKENS.indexOf(`${selector} {`);
  const cuerpo = TOKENS.slice(desde, TOKENS.indexOf('\n  }', desde));
  return new Map(
    [...cuerpo.matchAll(/--([\w-]+): light-dark\((#[\da-f]{6}), (#[\da-f]{6})\);/gu)].map(
      ([, nombre = '', claro = '', oscuro = '']) => [nombre, { claro, oscuro }],
    ),
  );
}

describe('los temas de fábrica', () => {
  it('son Base, Mar, Arcilla y Prado, con cuatro bloques y dos modos', () => {
    expect(TEMAS_BASE).toEqual(['Base', 'Mar', 'Arcilla', 'Prado']);
    expect(BLOQUES).toEqual(['melocoton', 'menta', 'cielo', 'limon']);
    expect(MODOS).toEqual(['claro', 'oscuro']);
    expect(NOMBRES_DE_COLOR).toHaveLength(25);
  });

  it.each(TEMAS_BASE)('%s coincide con las variables de tokens.css, color a color', (tema) => {
    const declarado = declaradoPor(tema);
    const colores = coloresDeFabrica(tema);
    expect([...declarado.keys()].filter((nombre) => nombre !== 'velo').sort()).toEqual([...NOMBRES_DE_COLOR].sort());
    for (const nombre of NOMBRES_DE_COLOR) {
      expect(colores[nombre]).toEqual(declarado.get(nombre));
    }
  });

  it('el borrador de un tema de fábrica lleva el papel, el botón y los bloques del modo claro', () => {
    expect(borradorDeFabrica('Mar')).toEqual({
      base: 'Mar',
      fondo: '#d0f1f5',
      acento: '#04596b',
      bloques: { melocoton: '#fec8b3', menta: '#a2ebd3', cielo: '#aeddfc', limon: '#f7e890' },
    });
  });

  it('reconoce el nombre de un tema de fábrica', () => {
    expect(esTemaBase('Prado')).toBe(true);
    expect(esTemaBase('prado')).toBe(false);
    expect(esTemaBase('Bosque')).toBe(false);
  });

  it('PANT-13.1: los temas de fábrica siguen con los 25 colores, sin los de los rangos ni los de las fases', () => {
    for (const tema of TEMAS_BASE) {
      expect(Object.keys(coloresDeFabrica(tema)).sort()).toEqual([...NOMBRES_DE_COLOR].sort());
    }
  });
});

describe('los colores de los rangos y de las fases (PANT-13.1)', () => {
  /** Lo que declara `rangos.css`: cada color con sus dos modos, y la tinta, que es una sola para los dos. */
  function declaradoPorRangos(): { colores: Map<string, { claro: string; oscuro: string }>; tinta: string } {
    const colores = new Map(
      [...RANGOS.matchAll(/--([\w-]+): light-dark\((#[\da-f]{6}), (#[\da-f]{6})\);/gu)].map(
        ([, nombre = '', claro = '', oscuro = '']) => [nombre, { claro, oscuro }],
      ),
    );
    return { colores, tinta: /--rango-tinta: (#[\da-f]{6});/u.exec(RANGOS)?.[1] ?? '' };
  }

  it('son 18: cada rango, el gris de «sin rango» y cada fase, con su tinta', () => {
    expect(NOMBRES_DE_COLOR_DE_RANGO).toHaveLength(18);
    expect(NOMBRES_DE_COLOR_DE_RANGO.filter((nombre) => nombre.endsWith('-tinta'))).toHaveLength(9);
    expect(Object.keys(COLORES_DE_RANGO)).toEqual([...NOMBRES_DE_COLOR_DE_RANGO]);
  });

  it('coinciden con rangos.css, y la tinta es la misma en claro y en oscuro', () => {
    const { colores: declarado, tinta } = declaradoPorRangos();
    // `--rango-sin` de la hoja se llama `sin-rango` en el tema, como lo escribe `ColorDeRango`.
    const nombreEnLaHoja = (nombre: string): string => (nombre === 'sin-rango' ? 'rango-sin' : nombre);
    const sinTinta = NOMBRES_DE_COLOR_DE_RANGO.filter((nombre) => !nombre.endsWith('-tinta'));
    expect(sinTinta).toHaveLength(9);
    expect([...declarado.keys()].sort()).toEqual(sinTinta.map(nombreEnLaHoja).sort());
    expect(tinta).toMatch(/^#[\da-f]{6}$/u);
    for (const nombre of sinTinta) {
      expect(COLORES_DE_RANGO[nombre], nombre).toEqual(declarado.get(nombreEnLaHoja(nombre)));
      expect(COLORES_DE_RANGO[`${nombre}-tinta` as NombreDeColorDeRango], `${nombre}-tinta`).toEqual({
        claro: tinta,
        oscuro: tinta,
      });
    }
  });
});
