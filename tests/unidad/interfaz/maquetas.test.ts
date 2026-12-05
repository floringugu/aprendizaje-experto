import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Las maquetas de PANT (ticket pant-maquetas) y su DESIGN.md: lo que se puede medir del §17.1 sin navegador.

const CARPETA = path.join(import.meta.dirname, '..', '..', '..', 'docs', 'areas', 'PANT');
const MAQUETAS = path.join(CARPETA, 'maquetas');
const CSS = readFileSync(path.join(MAQUETAS, 'estilo.css'), 'utf8');
const DESIGN = readFileSync(path.join(CARPETA, 'DESIGN.md'), 'utf8');

type Tema = 'claro' | 'oscuro';

/** Las variables de color con sus dos temas: `--nombre: light-dark(#claro, #oscuro);`. */
function colores(): ReadonlyMap<string, Readonly<Record<Tema, string>>> {
  const encontrados = new Map<string, Record<Tema, string>>();
  for (const [, nombre = '', claro = '', oscuro = ''] of CSS.matchAll(
    /(--[\w-]+):\s*light-dark\((#[\da-f]{6}),\s*(#[\da-f]{6})\);/gu,
  )) {
    encontrados.set(nombre, { claro, oscuro });
  }
  return encontrados;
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

const FONDOS_DE_TEXTO = [
  '--papel',
  '--superficie',
  '--bloque-melocoton',
  '--bloque-menta',
  '--bloque-cielo',
  '--bloque-limon',
];

/** Cada texto con los fondos sobre los que va en las maquetas. */
const PARES_DE_TEXTO: readonly (readonly [string, readonly string[]])[] = [
  ['--tinta', FONDOS_DE_TEXTO],
  ['--tinta-suave', FONDOS_DE_TEXTO],
  ['--boton-texto', ['--boton']],
  ['--acierto-tinta', ['--acierto']],
  ['--fallo-tinta', ['--fallo']],
  ['--error', ['--papel', '--superficie']],
];

/** Lo que no es texto pero hay que ver (WCAG 1.4.11): el foco y el borde de los controles, a 3:1. */
const PARES_DE_CONTROL: readonly (readonly [string, readonly string[]])[] = [
  ['--foco', ['--papel', '--superficie']],
  ['--linea', ['--papel', '--superficie']],
];

function paresConContraste(
  pares: readonly (readonly [string, readonly string[]])[],
): { tema: Tema; texto: string; fondo: string; contraste: number }[] {
  const tabla = colores();
  return pares.flatMap(([texto, fondos]) =>
    fondos.flatMap((fondo) =>
      (['claro', 'oscuro'] as const).map((tema) => {
        const a = tabla.get(texto)?.[tema] ?? '#000000';
        const b = tabla.get(fondo)?.[tema] ?? '#000000';
        return { tema, texto, fondo, contraste: contraste(a, b) };
      }),
    ),
  );
}

describe('los colores de las maquetas', () => {
  it('declara cada color de los pares en los dos temas', () => {
    const tabla = colores();
    for (const [texto, fondos] of [...PARES_DE_TEXTO, ...PARES_DE_CONTROL]) {
      for (const nombre of [texto, ...fondos]) {
        expect(tabla.has(nombre), nombre).toBe(true);
      }
    }
  });

  it('cada texto llega a 4,5:1 sobre sus fondos, en claro y en oscuro', () => {
    for (const par of paresConContraste(PARES_DE_TEXTO)) {
      expect(par.contraste, `${par.texto} sobre ${par.fondo} (${par.tema})`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('el foco y el borde de los controles llegan a 3:1', () => {
    for (const par of paresConContraste(PARES_DE_CONTROL)) {
      expect(par.contraste, `${par.texto} sobre ${par.fondo} (${par.tema})`).toBeGreaterThanOrEqual(3);
    }
  });

  it('DESIGN.md da cada color con sus dos valores', () => {
    for (const [nombre, { claro, oscuro }] of colores()) {
      const fila = DESIGN.split('\n').find((linea) => linea.startsWith(`| \`${nombre}\``)) ?? '';
      expect(fila, nombre).toContain(`\`${claro}\``);
      expect(fila, nombre).toContain(`\`${oscuro}\``);
    }
  });

  it('no usa violeta ni lavanda', () => {
    for (const [nombre, valores] of colores()) {
      for (const hex of Object.values(valores)) {
        const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
        // Violeta o lavanda: el azul y el rojo por encima del verde, con un tono que se note.
        const violaceo = b > g + 12 && r > g + 12;
        expect(violaceo, `${nombre} ${hex}`).toBe(false);
      }
    }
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
    expect(CSS).toContain('--tactil: 44px;');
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
