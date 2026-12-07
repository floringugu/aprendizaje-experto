import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// El catálogo de iconos de los objetivos (MATE-10, ticket arnes-catalogo-iconos) y sus dibujos en la maqueta: cada id del
// catálogo tiene su dibujo en `catalogo-iconos.html` y no sobra ninguno, para que `impl-icono-objetivo-pant` copie los
// dibujos sin perder ninguno. «Ver todos» (`revision-icono-todos.html`) enseña el mismo catálogo, en el mismo orden.

const RAIZ = resolve(import.meta.dirname, '../../..');
const leer = (ruta: string): string => readFileSync(join(RAIZ, 'docs/areas/PANT/maquetas', ruta), 'utf8');

interface Icono {
  readonly id: string;
  readonly tema: string;
}
interface Ambito {
  readonly ambito: string;
  readonly iconos: readonly Icono[];
}

const catalogo = (
  JSON.parse(readFileSync(join(RAIZ, 'config/parametros/catalogo_iconos_objetivo.json'), 'utf8')) as {
    valor: readonly Ambito[];
  }
).valor;
const ids = catalogo.flatMap((a) => a.iconos.map((i) => i.id));

const AMBITOS = [
  'Matemáticas',
  'Física',
  'Química',
  'Biología',
  'Medicina',
  'Ingeniería',
  'Informática',
  'Economía y empresa',
  'Derecho',
  'Filosofía',
  'Historia y geografía',
  'Lenguas y literatura',
  'Arte y música',
  'Psicología y educación',
  'Tema general',
];
const IDS_DE_LAS_FEATURES = ['limites', 'derivadas', 'cadena', 'tema-general'];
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

/** Los ids de los dibujos de la muestra, en su orden y por ámbitos. */
function dibujosDeLaMuestra(): { ambito: string; ids: string[] }[] {
  return leer('catalogo-iconos.html')
    .split('<section')
    .slice(1)
    .map((seccion) => ({
      ambito: /<h2[^>]*>([^<]*)<\/h2>/u.exec(seccion)?.[1] ?? '',
      ids: [...seccion.matchAll(/<svg data-icono="([^"]*)"/gu)].map((m) => m[1] ?? ''),
    }));
}

describe('el catálogo de iconos de los objetivos', () => {
  it('tiene unos 150 iconos en los 15 ámbitos de la decisión 6, en su orden, con «Tema general» al final', () => {
    expect(catalogo.map((a) => a.ambito)).toEqual(AMBITOS);
    expect(ids.length).toBeGreaterThanOrEqual(140);
    expect(ids.length).toBeLessThanOrEqual(160);
    for (const a of catalogo) expect(a.iconos.length, a.ambito).toBeGreaterThanOrEqual(4);
  });

  it('lleva ids únicos, en minúsculas, sin tildes y con guiones, y los cuatro que usan las features', () => {
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/u);
    for (const id of IDS_DE_LAS_FEATURES) expect(ids).toContain(id);
    for (const antiguo of ['limite', 'derivada', 'carpeta']) expect(ids).not.toContain(antiguo);
  });

  it('da a cada icono un tema con texto, y no nombra ninguna marca', () => {
    for (const a of catalogo) {
      for (const i of a.iconos) {
        expect(i.tema.trim(), i.id).not.toBe('');
        expect(i.tema, i.id).toBe(i.tema.trim());
      }
    }
    const texto = (
      JSON.stringify(catalogo) +
      leer('catalogo-iconos.html') +
      leer('revision-icono-todos.html')
    ).toLowerCase();
    for (const marca of NOMBRES_DE_MARCAS) expect(texto, marca).not.toContain(marca);
  });
});

describe('los dibujos del catálogo en la maqueta', () => {
  it('cada id del catálogo tiene su dibujo en la muestra, y no sobra ninguno, por ámbitos y en orden', () => {
    const dibujos = dibujosDeLaMuestra();
    expect(dibujos.map((d) => d.ambito)).toEqual(AMBITOS);
    for (const [n, ambito] of catalogo.entries()) {
      expect(dibujos[n]?.ids, ambito.ambito).toEqual(ambito.iconos.map((i) => i.id));
    }
    expect(dibujos.flatMap((d) => d.ids)).toEqual(ids);
  });

  it('«Ver todos» ofrece un botón por id del catálogo, en su orden, y la revisión solo sugiere ids del catálogo', () => {
    const valores = (pagina: string): string[] =>
      [...leer(pagina).matchAll(/type="radio" name="[^"]*" value="([^"]*)"/gu)].map((m) => m[1] ?? '');
    expect(valores('revision-icono-todos.html')).toEqual(ids);
    for (const id of valores('revision-icono.html')) expect(ids, id).toContain(id);
  });

  it('el dibujo de «Ver todos» es el de la muestra, id por id', () => {
    const dibujo = (html: string): string[] =>
      [...html.matchAll(/<svg[^>]*>(.*?)<\/svg>/gu)]
        .map((m) => m[1] ?? '')
        .filter((d) => !d.startsWith('<path d="M15 5l-7'));
    const muestra = dibujo(leer('catalogo-iconos.html'));
    const todos = dibujo(leer('revision-icono-todos.html'));
    expect(muestra.length).toBe(ids.length);
    expect(todos.slice(0, ids.length)).toEqual(muestra);
  });

  it('todos los dibujos son del mismo trazo y de la misma retícula: 24 × 24, sin colores propios ni estilos', () => {
    for (const pagina of ['catalogo-iconos.html', 'revision-icono-todos.html']) {
      const html = leer(pagina);
      const dibujos = [...html.matchAll(/<svg\b[^>]*>/gu)].map((m) => m[0]);
      expect(dibujos.length, pagina).toBeGreaterThanOrEqual(ids.length);
      for (const d of dibujos) expect(d, pagina).toContain('viewBox="0 0 24 24"');
      expect(html, pagina).not.toMatch(/\b(?:fill|stroke|style|stroke-width)=/u);
    }
  });
});
