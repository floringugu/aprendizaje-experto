import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Las maquetas de PANT (ticket pant-maquetas) y su DESIGN.md: lo que se puede medir del §17.1 sin navegador.

const CARPETA = path.join(import.meta.dirname, '..', '..', '..', 'docs', 'areas', 'PANT');
const MAQUETAS = path.join(CARPETA, 'maquetas');
const ENTRADA = readFileSync(path.join(MAQUETAS, 'estilo.css'), 'utf8');

/** Los módulos del CSS, con su ruta desde la carpeta de las maquetas: todos menos el punto de entrada. */
const MODULOS = [
  ...readdirSync(MAQUETAS).filter((nombre) => nombre.endsWith('.css') && nombre !== 'estilo.css'),
  ...readdirSync(path.join(MAQUETAS, 'componentes')).map((nombre) => `componentes/${nombre}`),
].map((ruta) => ({ ruta, css: readFileSync(path.join(MAQUETAS, ruta), 'utf8') }));

const TOKENS = MODULOS.find(({ ruta }) => ruta === 'tokens.css')?.css ?? '';
const MEDIDAS = MODULOS.find(({ ruta }) => ruta === 'medidas.css')?.css ?? '';
const CSS = MODULOS.map(({ css }) => css).join('\n');
const DESIGN = readFileSync(path.join(CARPETA, 'DESIGN.md'), 'utf8');

type Modo = 'claro' | 'oscuro';
type Tabla = ReadonlyMap<string, Readonly<Record<Modo, string>>>;

/** Los cuatro temas base: Base es el de `:root` y los otros se eligen con `<html data-paleta="…">`. */
const TEMAS = ['base', 'mar', 'arcilla', 'prado'] as const;
type Tema = (typeof TEMAS)[number];

/** Las variables de color de cada tema con sus dos modos: `--nombre: light-dark(#claro, #oscuro);`. */
function coloresPorTema(): ReadonlyMap<string, Tabla> {
  const temas = new Map<string, Tabla>();
  for (const [, paleta = 'base', cuerpo = ''] of TOKENS.matchAll(
    /^ {2}:root(?:\[data-paleta='(\w+)'\])? \{\n([\s\S]*?)\n {2}\}$/gmu,
  )) {
    const encontrados = new Map<string, Record<Modo, string>>();
    // Sin el `@media` del final, que solo cambia el velo con «reducir transparencia».
    for (const [, nombre = '', claro = '', oscuro = ''] of cuerpo
      .replace(/@media[\s\S]*$/u, '')
      .matchAll(/(--[\w-]+):\s*light-dark\((#[\da-f]{6}),\s*(#[\da-f]{6})\);/gu)) {
      encontrados.set(nombre, { claro, oscuro });
    }
    temas.set(paleta, encontrados);
  }
  return temas;
}

const COLORES = coloresPorTema();

function colores(tema: Tema): Tabla {
  return COLORES.get(tema) ?? new Map();
}

function canal(valor: number): number {
  const s = valor / 255;
  return s <= 0.039_28 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** Luminancia relativa de WCAG 2.2. */
function luminancia(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

function contraste(a: string, b: string): number {
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((clara ?? 0) + 0.05) / ((oscura ?? 0) + 0.05);
}

const BLOQUES = ['--bloque-melocoton', '--bloque-menta', '--bloque-cielo', '--bloque-limon'];
const FONDOS_DE_TEXTO = ['--papel', '--superficie', ...BLOQUES];

/** Cada texto con los fondos sobre los que va en las maquetas. */
const PARES_DE_TEXTO: readonly (readonly [string, readonly string[]])[] = [
  ['--tinta', [...FONDOS_DE_TEXTO, '--pista']],
  ['--tinta-suave', FONDOS_DE_TEXTO],
  ['--boton-texto', ['--boton', '--boton-pulsado']],
  ['--pestana-activa-tinta', ['--pestana-activa']],
  ['--elegida-tinta', ['--elegida']],
  ['--acierto-tinta', ['--acierto']],
  ['--fallo-tinta', ['--fallo']],
  ['--error', ['--papel', '--superficie']],
];

/** Lo que no es texto pero hay que ver (WCAG 1.4.11): el foco y el borde de los controles, a 3:1. */
const PARES_DE_CONTROL: readonly (readonly [string, readonly string[]])[] = [
  ['--foco', [...FONDOS_DE_TEXTO, '--acierto', '--fallo']],
  ['--linea', FONDOS_DE_TEXTO],
  ['--boton', [...FONDOS_DE_TEXTO, '--acierto', '--fallo']],
  ['--pista-borde', FONDOS_DE_TEXTO],
  ['--elegida-tinta', ['--elegida']],
];

function paresConContraste(
  tema: Tema,
  pares: readonly (readonly [string, readonly string[]])[],
): { modo: Modo; texto: string; fondo: string; contraste: number }[] {
  const tabla = colores(tema);
  return pares.flatMap(([texto, fondos]) =>
    fondos.flatMap((fondo) =>
      (['claro', 'oscuro'] as const).map((modo) => {
        const a = tabla.get(texto)?.[modo] ?? '#000000';
        const b = tabla.get(fondo)?.[modo] ?? '#000000';
        return { modo, texto, fondo, contraste: contraste(a, b) };
      }),
    ),
  );
}

type Rgb = readonly [number, number, number];
type Matriz = readonly [Rgb, Rgb, Rgb];

/** Matrices de Machado, Oliveira y Fernandes (2009), con severidad 1, sobre el RGB lineal. */
const DEFICIENCIAS = {
  deuteranopia: [
    [0.367_322, 0.860_646, -0.227_968],
    [0.280_085, 0.672_501, 0.047_413],
    [-0.011_82, 0.042_94, 0.968_881],
  ],
  protanopia: [
    [0.152_286, 1.052_583, -0.204_868],
    [0.114_503, 0.786_281, 0.099_216],
    [-0.003_882, -0.048_116, 1.051_998],
  ],
} as const satisfies Record<string, Matriz>;

/** De RGB lineal a LMS, de ahí a la raíz cúbica y a OKLab (Ottosson). */
const A_LMS: Matriz = [
  [0.412_221_470_8, 0.536_332_536_3, 0.051_445_992_9],
  [0.211_903_498_2, 0.680_699_545_1, 0.107_396_956_6],
  [0.088_302_461_9, 0.281_718_837_6, 0.629_978_700_5],
];
const A_OKLAB: Matriz = [
  [0.210_454_255_3, 0.793_617_785, -0.004_072_046_8],
  [1.977_998_495_1, -2.428_592_205, 0.450_593_709_9],
  [0.025_904_037_1, 0.782_771_766_2, -0.808_675_766],
];

const VISIONES = ['normal', 'deuteranopia', 'protanopia'] as const;
type Vision = (typeof VISIONES)[number];

function multiplicar(matriz: Matriz, [x, y, z]: Rgb): Rgb {
  const [a, b, c] = matriz.map(([p, q, r]) => p * x + q * y + r * z);
  return [a ?? 0, b ?? 0, c ?? 0];
}

/** El color como lo ve cada visión, en OKLab. */
function oklab(hex: string, vision: Vision): Rgb {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => canal(Number.parseInt(hex.slice(i, i + 2), 16)));
  const visto = vision === 'normal' ? ([r, g, b] as const) : multiplicar(DEFICIENCIAS[vision], [r, g, b]);
  const [l, m, s] = multiplicar(A_LMS, visto.map((v) => Math.min(1, Math.max(0, v))) as unknown as Rgb);
  return multiplicar(A_OKLAB, [Math.cbrt(l), Math.cbrt(m), Math.cbrt(s)]);
}

/** La distancia entre dos colores en OKLab, por cien: por debajo de 3 casi se confunden. */
function distancia(a: string, b: string, vision: Vision): number {
  const [x, y] = [oklab(a, vision), oklab(b, vision)];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

/** Lo que no puede parecerse: el acierto y el fallo, y la opción elegida con el veredicto y con una sin elegir. */
const PARES_QUE_SE_DISTINGUEN: readonly (readonly [string, string])[] = [
  ['--acierto', '--fallo'],
  ['--elegida', '--acierto'],
  ['--elegida', '--fallo'],
  ['--elegida', '--superficie'],
];
const DISTANCIA_MINIMA = 8;

/** Las líneas de la sección de DESIGN.md de un tema: de su título al siguiente título. */
function seccionDeDesign(tema: Tema): string[] {
  const titulo = tema === 'base' ? '## Colores' : `### ${tema[0]?.toUpperCase() ?? ''}${tema.slice(1)}`;
  const lineas = DESIGN.split('\n');
  const desde = lineas.indexOf(titulo);
  expect(desde, titulo).toBeGreaterThanOrEqual(0);
  const siguiente = lineas.findIndex((linea, i) => i > desde && linea.startsWith('#'));
  return lineas.slice(desde, siguiente < 0 ? undefined : siguiente);
}

describe('los módulos del CSS', () => {
  const CAPAS = ['tokens', 'base', 'maquetacion', 'componentes'];

  /** La capa de cada módulo: la de su nombre, «componentes» si está en esa carpeta, y «tokens» para medidas.css. */
  function capa(ruta: string): string {
    if (ruta === 'medidas.css') return 'tokens';
    return ruta.startsWith('componentes/') ? 'componentes' : ruta.replace('.css', '');
  }

  it('estilo.css declara las capas en orden e importa todos los módulos, y nada más', () => {
    expect(ENTRADA).toContain(`@layer ${CAPAS.join(', ')};`);
    const importados = [...ENTRADA.matchAll(/@import url\('([^']+)'\);/gu)].map(([, ruta = '']) => ruta);
    expect(importados.toSorted()).toEqual(MODULOS.map(({ ruta }) => ruta).toSorted());
    const sinComentarios = ENTRADA.replaceAll(/\/\*[\s\S]*?\*\//gu, '');
    expect(sinComentarios.replaceAll(/@(?:layer|import)[^;]+;/gu, '').trim()).toBe('');
  });

  it('importa los módulos en el orden de sus capas', () => {
    const importados = [...ENTRADA.matchAll(/@import url\('([^']+)'\);/gu)].map(([, ruta = '']) => ruta);
    const indices = importados.map((ruta) => CAPAS.indexOf(capa(ruta)));
    expect(indices).toEqual(indices.toSorted((a, b) => a - b));
  });

  it.each(MODULOS)('$ruta mide como mucho 150 líneas', ({ css }) => {
    expect(css.trimEnd().split('\n').length).toBeLessThanOrEqual(150);
  });

  it.each(MODULOS)(
    '$ruta va entero dentro de su capa, para que unirlos dé lo mismo que importarlos',
    ({ ruta, css }) => {
      const sinComentarios = css.replaceAll(/\/\*[\s\S]*?\*\//gu, '').trim();
      expect(sinComentarios.startsWith(`@layer ${capa(ruta)} {`), ruta).toBe(true);
      // La llave que abre la capa solo se cierra en el último carácter.
      let profundidad = 0;
      const cierres = [...sinComentarios.matchAll(/[{}]/gu)].flatMap(({ 0: signo, index }) => {
        profundidad += signo === '{' ? 1 : -1;
        return profundidad === 0 ? [index] : [];
      });
      expect(cierres).toEqual([sinComentarios.length - 1]);
    },
  );
});

describe.each(TEMAS)('los colores del tema %s', (tema) => {
  it('declara cada color de los pares en los dos modos', () => {
    const tabla = colores(tema);
    for (const [texto, fondos] of [...PARES_DE_TEXTO, ...PARES_DE_CONTROL]) {
      for (const nombre of [texto, ...fondos]) {
        expect(tabla.has(nombre), nombre).toBe(true);
      }
    }
    for (const [uno, otro] of PARES_QUE_SE_DISTINGUEN) {
      expect(
        [uno, otro].every((nombre) => tabla.has(nombre)),
        `${uno} y ${otro}`,
      ).toBe(true);
    }
  });

  it('declara las mismas variables que Base', () => {
    expect([...colores(tema).keys()]).toEqual([...colores('base').keys()]);
  });

  it('cada texto llega a 4,5:1 sobre sus fondos, en claro y en oscuro', () => {
    for (const par of paresConContraste(tema, PARES_DE_TEXTO)) {
      expect(par.contraste, `${par.texto} sobre ${par.fondo} (${par.modo})`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('el foco y el borde de los controles llegan a 3:1', () => {
    for (const par of paresConContraste(tema, PARES_DE_CONTROL)) {
      expect(par.contraste, `${par.texto} sobre ${par.fondo} (${par.modo})`).toBeGreaterThanOrEqual(3);
    }
  });

  it('el acierto, el fallo y la opción elegida se distinguen con visión normal, deuteranopia y protanopia', () => {
    const tabla = colores(tema);
    for (const [uno, otro] of PARES_QUE_SE_DISTINGUEN) {
      for (const vision of VISIONES) {
        for (const modo of ['claro', 'oscuro'] as const) {
          const d = distancia(tabla.get(uno)?.[modo] ?? '#000000', tabla.get(otro)?.[modo] ?? '#000000', vision);
          expect(d, `${uno} y ${otro} (${vision}, ${modo})`).toBeGreaterThanOrEqual(DISTANCIA_MINIMA);
        }
      }
    }
  });

  it('DESIGN.md da cada color con sus dos valores', () => {
    const seccion = seccionDeDesign(tema);
    for (const [nombre, { claro, oscuro }] of colores(tema)) {
      const fila = seccion.find((linea) => linea.startsWith(`| \`${nombre}\``)) ?? '';
      expect(fila, nombre).toContain(`\`${claro}\``);
      expect(fila, nombre).toContain(`\`${oscuro}\``);
    }
  });

  it('no usa violeta ni lavanda', () => {
    for (const [nombre, valores] of colores(tema)) {
      for (const hex of Object.values(valores)) {
        const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
        // Violeta o lavanda: el azul y el rojo por encima del verde, con un tono que se note.
        const violaceo = b > g + 12 && r > g + 12;
        expect(violaceo, `${nombre} ${hex}`).toBe(false);
      }
    }
  });
});

describe('los temas base', () => {
  it('son cuatro, y solo Base se queda sin atributo', () => {
    expect([...COLORES.keys()].toSorted()).toEqual([...TEMAS].toSorted());
    expect(TOKENS).toMatch(/^ {2}:root \{$/mu);
    for (const tema of TEMAS.filter((nombre) => nombre !== 'base')) {
      expect(TOKENS).toContain(`:root[data-paleta='${tema}'] {`);
    }
  });

  it('un tema solo cambia los colores: la escala y las medidas están en un solo sitio', () => {
    expect(TOKENS).not.toMatch(/--(?:texto|radio|borde|tactil|hueco|margen|columna|muelle)/u);
    expect(MEDIDAS).toContain('--tactil: 44px;');
  });

  it('la opción elegida y la pestaña activa no usan los bloques de color', () => {
    const opciones = MODULOS.find(({ ruta }) => ruta === 'componentes/opciones.css')?.css ?? '';
    const pestanas = MODULOS.find(({ ruta }) => ruta === 'componentes/pestanas.css')?.css ?? '';
    expect(opciones).toContain('var(--elegida)');
    expect(opciones).not.toContain('--bloque-cielo');
    expect(pestanas).toContain('var(--pestana-activa)');
    expect(pestanas).not.toContain('--bloque-limon');
  });
});

describe('las preferencias del sistema y los tamaños de las maquetas', () => {
  it('lleva las consultas de reducir movimiento, reducir transparencia y más contraste', () => {
    expect(CSS).toContain('@media (prefers-reduced-motion: reduce)');
    expect(CSS).toContain('@media (prefers-reduced-transparency: reduce)');
    expect(CSS).toContain('@media (prefers-contrast: more)');
  });

  it('las transiciones entre pantallas solo van si no se pide reducir el movimiento', () => {
    expect(CSS).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*@view-transition/u);
  });

  it('la zona táctil mide 44 px y ningún control baja de ella', () => {
    expect(MEDIDAS).toContain('--tactil: 44px;');
    for (const [, alto = ''] of CSS.matchAll(/min-height:\s*(\d+)px/gu)) {
      expect(Number(alto)).toBeGreaterThanOrEqual(44);
    }
  });

  it('nada se inclina: no hay giros ni sesgos', () => {
    expect(CSS).not.toMatch(/rotate|skew/u);
  });
});

describe('las páginas de las maquetas', () => {
  const paginas = readdirSync(MAQUETAS).filter((nombre) => nombre.endsWith('.html'));

  it.each(paginas)('%s está en español, enlaza el estilo y no lleva JavaScript', (nombre) => {
    const html = readFileSync(path.join(MAQUETAS, nombre), 'utf8');
    expect(html).toContain('<html lang="es"');
    expect(html).toContain('<link rel="stylesheet" href="estilo.css">');
    expect(html).not.toMatch(/<script|\son\w+=/u);
  });

  it.each(paginas)('%s tiene un solo h1 y los títulos en orden', (nombre) => {
    const html = readFileSync(path.join(MAQUETAS, nombre), 'utf8');
    const niveles = [...html.matchAll(/<h([1-6])\b/gu)].map(([, nivel = '0']) => Number(nivel));
    expect(niveles.filter((nivel) => nivel === 1)).toHaveLength(1);
    expect(niveles[0]).toBe(1);
    for (const [i, nivel] of niveles.entries()) {
      expect(nivel - (niveles[i - 1] ?? 0), `${nombre}: h${String(nivel)} tras otro título`).toBeLessThanOrEqual(1);
    }
  });
});
