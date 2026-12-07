import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { contraste, distancia } from '../../../src/dominio/pant/color.ts';

// PANT-13.1 sobre las maquetas de los rangos (ticket pant-maqueta-rangos): los colores de rango y de fase de
// `componentes/rangos.css`. `comprobarTema` aún no tiene pares de rango ni de fase (los añade `pant-rangos`), así que esta prueba
// mide con `contraste` y `distancia`, las mismas funciones que usa esa comprobación.

const CSS = readFileSync(
  path.join(import.meta.dirname, '..', '..', '..', 'docs', 'areas', 'PANT', 'maquetas', 'componentes', 'rangos.css'),
  'utf8',
);

type Modo = 'claro' | 'oscuro';
const MODOS: readonly Modo[] = ['claro', 'oscuro'];
/** Los colores de rango y de fase no cambian de un tema base a otro, pero la prueba lo dice por cada uno. */
const TEMAS = ['Base', 'Mar', 'Arcilla', 'Prado'] as const;
const VISIONES = ['normal', 'deuteranopia', 'protanopia'] as const;
const CONTRASTE_MINIMO = 4.5;
const DISTANCIA_MINIMA = 8;

const RANGOS = ['bronce', 'plata', 'oro', 'diamante'].map((nombre) => `--rango-${nombre}`);
const FASES = ['novato', 'intermedio', 'avanzado', 'experto'].map((nombre) => `--fase-${nombre}`);
const SIN_RANGO = '--rango-sin';

const VARIABLES = new Map(
  [...CSS.matchAll(/(--(?:rango|fase)-[\w-]+):\s*light-dark\((#[\da-f]{6}),\s*(#[\da-f]{6})\);/gu)].map(
    ([, nombre = '', claro = '', oscuro = '']) => [nombre, { claro, oscuro }] as const,
  ),
);
const TINTA = /--rango-tinta:\s*(#[\da-f]{6});/u.exec(CSS)?.[1] ?? '';

function color(nombre: string, modo: Modo): string {
  const valor = VARIABLES.get(nombre)?.[modo];
  expect(valor, `${nombre} en ${modo}`).toBeDefined();
  return valor ?? '#000000';
}

/** Cada par distinto de un grupo. */
function pares(grupo: readonly string[]): (readonly [string, string])[] {
  return grupo.flatMap((uno, i) => grupo.slice(i + 1).map((otro) => [uno, otro] as const));
}

/** Todos los pares del grupo se separan por la distancia mínima, con cada visión. */
function seDistinguen(grupo: readonly string[], modo: Modo): void {
  for (const [uno, otro] of pares(grupo)) {
    for (const vision of VISIONES) {
      const lejos = distancia(color(uno, modo), color(otro, modo), vision);
      expect(lejos, `${uno} y ${otro} (${vision})`).toBeGreaterThanOrEqual(DISTANCIA_MINIMA);
    }
  }
}

const CASOS = TEMAS.flatMap((tema) => MODOS.map((modo) => ({ tema, modo })));

describe('los colores de rango y de fase de las maquetas', () => {
  it('rangos.css da los cuatro rangos, el gris, las cuatro fases y la tinta, cada uno con sus dos modos', () => {
    for (const nombre of [...RANGOS, SIN_RANGO, ...FASES]) {
      expect(VARIABLES.has(nombre), nombre).toBe(true);
    }
    expect(VARIABLES.size).toBe(RANGOS.length + 1 + FASES.length);
    expect(TINTA).toMatch(/^#[\da-f]{6}$/u);
  });

  it.each(CASOS)('el texto sobre cada color llega a 4,5:1 en $tema, modo $modo', ({ modo }) => {
    for (const nombre of [...RANGOS, SIN_RANGO, ...FASES]) {
      expect(contraste(TINTA, color(nombre, modo)), `${nombre} en ${modo}`).toBeGreaterThanOrEqual(CONTRASTE_MINIMO);
    }
  });

  it.each(CASOS)('los rangos y el gris de «sin rango» se distinguen en $tema, modo $modo', ({ modo }) => {
    seDistinguen([...RANGOS, SIN_RANGO], modo);
  });

  it.each(CASOS)('las cuatro fases, con Experto, se distinguen en $tema, modo $modo', ({ modo }) => {
    seDistinguen(FASES, modo);
  });

  it('ningún color es violeta (azul y rojo por encima del verde)', () => {
    for (const [nombre, modos] of VARIABLES) {
      for (const modo of MODOS) {
        const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => Number.parseInt(modos[modo].slice(i, i + 2), 16));
        expect(b > g + 12 && r > g + 12, `${nombre} en ${modo}`).toBe(false);
      }
    }
  });
});
