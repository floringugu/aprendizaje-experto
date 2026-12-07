import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DIBUJOS } from '../../../../src/interfaz/iconos/dibujos.ts';

// Los dibujos de los iconos de los objetivos (PANT-11, PANT-12, MATE-10): el código tiene un dibujo por cada id del catálogo
// y son los de la maqueta, byte a byte. El color y el grosor del trazo los pone `iconoDeObjetivo` (y el CSS), no el dibujo.

const RAIZ = resolve(import.meta.dirname, '../../../..');
const leer = (ruta: string): string => readFileSync(join(RAIZ, ruta), 'utf8');

const IDS_DE_ICONOS = [...DIBUJOS.keys()];

interface Ambito {
  readonly iconos: readonly { readonly id: string }[];
}

const idsDelCatalogo = (
  JSON.parse(leer('config/parametros/catalogo_iconos_objetivo.json')) as { valor: readonly Ambito[] }
).valor.flatMap((a) => a.iconos.map((i) => i.id));

const NOMBRES_DE_MARCAS = [
  'apple',
  'google',
  'microsoft',
  'android',
  'whatsapp',
  'telegram',
  'duolingo',
  'anki',
  'github',
  'youtube',
  'twitter',
  'facebook',
  'instagram',
  'linux',
];
// `g` agrupa los trazos que se giran juntos (la maqueta lo usa en cuatro dibujos).
const ETIQUETAS_PERMITIDAS = new Set(['path', 'circle', 'rect', 'ellipse', 'line', 'polyline', 'polygon', 'g']);

/** Los dibujos de la maqueta, por id, en el orden en que salen. */
function dibujosDeLaMaqueta(): [string, string][] {
  const html = leer('docs/areas/PANT/maquetas/catalogo-iconos.html');
  const patron = /<svg data-icono="([^"]*)" viewBox="0 0 24 24" aria-hidden="true">(.*?)<\/svg>/gu;
  return [...html.matchAll(patron)].map((m) => [m[1] ?? '', m[2] ?? '']);
}

describe('los ids de los dibujos', () => {
  it('son los del catálogo, en su orden: ni un id sin dibujo ni un dibujo sin id', () => {
    for (const id of idsDelCatalogo)
      expect(IDS_DE_ICONOS, `al catálogo le sobra «${id}»: no tiene dibujo`).toContain(id);
    for (const id of IDS_DE_ICONOS) expect(idsDelCatalogo, `el dibujo «${id}» no está en el catálogo`).toContain(id);
    expect(IDS_DE_ICONOS).toEqual(idsDelCatalogo);
    expect(DIBUJOS.size).toBe(idsDelCatalogo.length);
  });
});

describe('los dibujos y la maqueta', () => {
  it('cada dibujo es idéntico, byte a byte, al de la maqueta, y la maqueta no tiene más ni menos', () => {
    const maqueta = dibujosDeLaMaqueta();
    expect(maqueta.length).toBe(IDS_DE_ICONOS.length);
    for (const [id, trazos] of maqueta) {
      expect(DIBUJOS.get(id), `el dibujo «${id}» difiere del de la maqueta`).toBe(trazos);
    }
  });
});

describe('la forma de los dibujos', () => {
  it('ninguno está vacío ni lleva color, estilo ni grosor propios', () => {
    for (const [id, trazos] of DIBUJOS) {
      expect(trazos.trim(), `«${id}» está vacío`).not.toBe('');
      expect(trazos, id).not.toMatch(/\b(?:fill|stroke|style|stroke-width)=/u);
    }
  });

  it('solo usan las etiquetas permitidas, y todas bien formadas', () => {
    for (const [id, trazos] of DIBUJOS) {
      const etiquetas = [...trazos.matchAll(/<\/?([a-z]+)/gu)].map((m) => m[1] ?? '');
      expect(etiquetas.length, id).toBeGreaterThan(0);
      for (const etiqueta of etiquetas) expect(ETIQUETAS_PERMITIDAS, `«${id}» usa <${etiqueta}>`).toContain(etiqueta);
      expect(trazos, id).not.toContain('<svg');
    }
  });

  it('no nombran ninguna marca, ni ellos ni el código que los pone', () => {
    const texto = ([...DIBUJOS.values()].join('\n') + leer('src/interfaz/iconos/icono.ts')).toLowerCase();
    for (const marca of NOMBRES_DE_MARCAS) expect(texto, marca).not.toContain(marca);
  });
});

describe('el casco redibujado', () => {
  it('ya no es el semicírculo viejo y lleva su visera ancha', () => {
    const casco = DIBUJOS.get('casco') ?? '';
    expect(casco).not.toContain('M5 17a7 7 0 0 1 14 0z');
    expect(casco).toMatch(/<rect\b[^>]*\bwidth="19"/u);
  });
});
