import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// La app del móvil (`movil/`) repite los colores de la web: sus temas son `movil/src/tema/paletas.ts` y los de la web,
// `tokens.css`. Se leen como texto, porque src/ y tests/ no importan de movil/. Si cambia un color en un lado, este
// test avisa de que falta el otro.

const RAIZ = path.join(import.meta.dirname, '..', '..', '..');
const TOKENS = readFileSync(path.join(RAIZ, 'src', 'interfaz', 'publico', 'estilo', 'tokens.css'), 'utf8');
const PALETAS = readFileSync(path.join(RAIZ, 'movil', 'src', 'tema', 'paletas.ts'), 'utf8');

type Colores = ReadonlyMap<string, string>;
type Modos = Readonly<{ claro: Colores; oscuro: Colores }>;

/** `--tinta-suave` es `tintaSuave`. */
const enCamello = (variable: string): string =>
  variable.slice(2).replace(/-(\w)/gu, (_, letra: string) => letra.toUpperCase());

/** `rgb(28 26 23 / 45%)` es `rgba(28, 26, 23, 0.45)`, y `#000` es `#000000`: lo que escribe `paletas.ts`. */
function paraLaApp(valor: string): string {
  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ (\d+)%\)$/u.exec(valor);
  if (rgb) return `rgba(${String(rgb[1])}, ${String(rgb[2])}, ${String(rgb[3])}, ${String(Number(rgb[4]) / 100)})`;
  return valor === '#000' ? '#000000' : valor;
}

/** Los dos valores de un `light-dark(claro, oscuro)`, ya como los escribe `paletas.ts`. */
function valoresDeLightDark(valores: string): readonly [string, string] {
  const [delClaro = '', delOscuro = ''] = valores.match(/rgb\([^)]*\)|#[\da-f]+/gu) ?? [];
  return [paraLaApp(delClaro), paraLaApp(delOscuro)];
}

/** Los colores de un tema de la web, en sus dos modos, con el velo opaco de «reducir transparencia» al final. */
function modosDeLaWeb(cuerpo: string): Modos {
  const claro = new Map<string, string>();
  const oscuro = new Map<string, string>();
  const [principal = '', transparencia = ''] = cuerpo.split('@media');
  for (const [, variable = '', valores = ''] of principal.matchAll(/(--[\w-]+):\s*light-dark\(([^;]+)\);/gu)) {
    [claro, oscuro].forEach((modo, indice) => modo.set(enCamello(variable), valoresDeLightDark(valores)[indice] ?? ''));
  }
  const [opacoClaro, opacoOscuro] = valoresDeLightDark(transparencia);
  claro.set('veloOpaco', opacoClaro);
  oscuro.set('veloOpaco', opacoOscuro);
  return { claro, oscuro };
}

/** Los colores de cada tema de la web: Base es el de `:root` y los otros se eligen con `data-paleta`. */
function coloresDeLaWeb(): ReadonlyMap<string, Modos> {
  const temas = [...TOKENS.matchAll(/^ {2}:root(?:\[data-paleta='(\w+)'\])? \{\n([\s\S]*?)\n {2}\}$/gmu)].map(
    ([, paleta = 'base', cuerpo = '']) => [paleta, modosDeLaWeb(cuerpo)] as const,
  );
  return new Map(temas);
}

/** Los colores de cada tema de la app, leídos del texto de `paletas.ts`. */
function coloresDeLaApp(): ReadonlyMap<string, Modos> {
  const temas = new Map<string, Modos>();
  const cuerpoDePaletas = PALETAS.slice(PALETAS.indexOf('export const PALETAS'));
  for (const [, paleta = '', cuerpo = ''] of cuerpoDePaletas.matchAll(/^ {2}(\w+): \{\n([\s\S]*?)\n {2}\},$/gmu)) {
    const modos = new Map<string, Map<string, string>>();
    for (const [, modo = '', colores = ''] of cuerpo.matchAll(/^ {4}(\w+): \{\n([\s\S]*?)\n {4}\},$/gmu)) {
      modos.set(
        modo,
        new Map([...colores.matchAll(/(\w+): '([^']+)',/gu)].map(([, nombre = '', valor = '']) => [nombre, valor])),
      );
    }
    temas.set(paleta, { claro: modos.get('claro') ?? new Map(), oscuro: modos.get('oscuro') ?? new Map() });
  }
  return temas;
}

describe('los temas de la app del móvil y los de la web', () => {
  const web = coloresDeLaWeb();
  const app = coloresDeLaApp();

  it('son los mismos cuatro temas', () => {
    expect([...web.keys()]).toEqual(['base', 'mar', 'arcilla', 'prado']);
    expect([...app.keys()]).toEqual([...web.keys()]);
  });

  for (const paleta of ['base', 'mar', 'arcilla', 'prado']) {
    for (const modo of ['claro', 'oscuro'] as const) {
      it(`${paleta} en ${modo} lleva los mismos colores`, () => {
        const deLaWeb = web.get(paleta)?.[modo] ?? new Map();
        expect(deLaWeb.size).toBeGreaterThan(20);
        expect(app.get(paleta)?.[modo]).toEqual(deLaWeb);
      });
    }
  }
});
