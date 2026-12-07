import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { contraste, distancia } from '../../../src/dominio/pant/color.ts';

// PANT-13.1 sobre las maquetas de los rangos (ticket pant-maqueta-rangos): los colores de rango y de fase de
// `componentes/rangos.css`, el icono y la insignia de `componentes/iconos.css` y los nombres cortos de los objetivos.
// `comprobarTema` aún no tiene pares de rango ni de fase (los añade `pant-rangos`), así que esta prueba mide con `contraste` y
// `distancia`, las mismas funciones que usa esa comprobación.

const MAQUETAS = path.join(import.meta.dirname, '..', '..', '..', 'docs', 'areas', 'PANT', 'maquetas');
const leer = (ruta: string): string => readFileSync(path.join(MAQUETAS, ruta), 'utf8');

const CSS = leer('componentes/rangos.css');
const ICONOS = leer('componentes/iconos.css');
const TOKENS = leer('tokens.css');
const PAGINAS_DE_OBJETIVOS = ['progreso.html', 'progreso-biologia.html', 'tarjeta-rangos.html', 'bucle-paso-1.html'];
const PAGINAS_CON_ICONOS = [
  ...PAGINAS_DE_OBJETIVOS,
  'revision-icono.html',
  'revision-icono-todos.html',
  'catalogo-iconos.html',
  'material-aviso-iconos.html',
];
const SUGERIDOS = 12;
const AMBITOS = 15;
const ICONOS_POR_AMBITO = 4;
const NOMBRE_MAXIMO = 30;
const CONTRASTE_DE_FORMA = 3;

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

  it.each(CASOS)(
    'el texto, el icono y la insignia sobre cada color llegan a 4,5:1 en $tema, modo $modo',
    ({ modo }) => {
      for (const nombre of [...RANGOS, SIN_RANGO, ...FASES]) {
        expect(contraste(TINTA, color(nombre, modo)), `${nombre} en ${modo}`).toBeGreaterThanOrEqual(CONTRASTE_MINIMO);
      }
    },
  );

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

/** La `--superficie` de un tema: la del bloque `:root` (Base) o la de `:root[data-paleta='tema']`, en un modo. */
function superficie(tema: string, modo: Modo): string {
  const selector = tema === 'Base' ? ':root {' : `:root[data-paleta='${tema.toLowerCase()}'] {`;
  const bloque = TOKENS.slice(TOKENS.indexOf(selector));
  const par = /--superficie:\s*light-dark\((#[\da-f]{6}),\s*(#[\da-f]{6})\)/u.exec(bloque);
  expect(par, `--superficie de ${tema}`).not.toBeNull();
  return (modo === 'claro' ? par?.[1] : par?.[2]) ?? '#000000';
}

describe('el icono, la insignia y el nombre del objetivo', () => {
  it('iconos.css pinta el icono y el trazo de la insignia con la tinta, y rellena la insignia con el color del rango', () => {
    expect(ICONOS).toMatch(/\.tema\s*\{[^}]*color:\s*var\(--rango-tinta\)/u);
    expect(ICONOS).toMatch(/\.tema\s*\{[^}]*background:\s*var\(--color-rango,\s*var\(--rango-sin\)\)/u);
    expect(ICONOS).toMatch(/\.insignia\s*\{[\s\S]*?fill:\s*var\(--color-rango\)/u);
    expect(ICONOS).toMatch(/\.insignia\s*\{[\s\S]*?stroke:\s*var\(--rango-tinta\)/u);
  });

  it.each(CASOS)(
    'la insignia se ve sobre la superficie, por el relleno o por el contorno, en $tema, modo $modo',
    ({ tema, modo }) => {
      const fondo = superficie(tema, modo);
      for (const nombre of RANGOS) {
        const visible = Math.max(contraste(color(nombre, modo), fondo), contraste(TINTA, fondo));
        expect(visible, `${nombre} sobre la superficie`).toBeGreaterThanOrEqual(CONTRASTE_DE_FORMA);
      }
    },
  );

  it('los nombres de los objetivos miden 30 caracteres como mucho, alguno llega a 30 y ninguno es «O1»', () => {
    const largos: number[] = [];
    for (const pagina of PAGINAS_DE_OBJETIVOS) {
      const html = leer(pagina);
      expect(html, pagina).not.toMatch(/>O\d</u);
      const nombres = [...html.matchAll(/class="objetivo__nombre">([^<]*)</gu)].map(([, nombre = '']) => nombre);
      expect(nombres.length, pagina).toBeGreaterThan(0);
      for (const nombre of nombres) {
        expect(nombre.length, nombre).toBeLessThanOrEqual(NOMBRE_MAXIMO);
        largos.push(nombre.length);
      }
    }
    expect(Math.max(...largos)).toBe(NOMBRE_MAXIMO);
  });

  it.each(PAGINAS_CON_ICONOS)('todos los dibujos de %s van ocultos a los lectores de pantalla', (pagina) => {
    // La insignia lleva el `aria-hidden` en su `<span>`, y sus dibujos dentro; los demás, en el propio `<svg>`.
    const sinInsignias = leer(pagina).replaceAll(/<span class="insignia" aria-hidden="true">[\s\S]*?<\/span>/gu, '');
    const dibujos = [...sinInsignias.matchAll(/<svg\b[^>]*>/gu)];
    expect(dibujos.length, pagina).toBeGreaterThan(0);
    for (const [etiqueta = ''] of dibujos) {
      expect(etiqueta, pagina).toContain('aria-hidden="true"');
    }
  });

  it('la muestra tiene 15 ámbitos con 4 iconos como mínimo; «Ver todos» los repite todos, con uno marcado', () => {
    const muestra = leer('catalogo-iconos.html');
    const ambitos = muestra.split('<section').slice(1);
    expect(ambitos.length).toBe(AMBITOS);
    for (const ambito of ambitos) {
      expect(ambito.match(/<li>/gu)?.length ?? 0).toBeGreaterThanOrEqual(ICONOS_POR_AMBITO);
    }
    const todos = leer('revision-icono-todos.html');
    expect(todos.match(/<section/gu)?.length).toBe(AMBITOS);
    expect(todos.match(/type="radio"/gu)?.length).toBe(muestra.match(/<li>/gu)?.length);
    expect(todos.match(/ checked>/gu)?.length).toBe(1);
  });

  it('la revisión sugiere 12 iconos, con «Ver todos» debajo, y «Ver todos» lleva a la página del catálogo', () => {
    const revision = leer('revision-icono.html');
    expect(revision.match(/type="radio"/gu)?.length).toBe(SUGERIDOS);
    expect(revision).toMatch(/<a class="boton[^"]*" href="revision-icono-todos\.html">Ver todos<\/a>/u);
    expect(revision.indexOf('Ver todos')).toBeGreaterThan(revision.lastIndexOf('type="radio"'));
  });
});
