import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// La app del móvil (`movil/`) repite las medidas de la web: `movil/src/tema/medidas.ts` y `medidas.css`. Se leen como
// texto (con el formato de Prettier, que es el del repositorio), porque src/ y tests/ no importan de movil/. Si cambia
// un valor en un lado, este test avisa de que falta el otro. Los colores no se repiten: la app los saca del dominio.

const RAIZ = path.join(import.meta.dirname, '..', '..', '..');
const MEDIDAS_WEB = readFileSync(path.join(RAIZ, 'src', 'interfaz', 'publico', 'estilo', 'medidas.css'), 'utf8');
const MEDIDAS_APP = readFileSync(path.join(RAIZ, 'movil', 'src', 'tema', 'medidas.ts'), 'utf8');

describe('las medidas de la app del móvil y las de la web', () => {
  /** `--radio-bloque: 22px;` es 22. */
  const medidaDeLaWeb = (variable: string): number =>
    Number(new RegExp(`${variable}:\\s*(\\d+(?:\\.\\d+)?)px;`, 'u').exec(MEDIDAS_WEB)?.[1]);
  /** `export const RADIO_BLOQUE = 22;` es 22. */
  const medidaDeLaApp = (constante: string): number =>
    Number(new RegExp(`export const ${constante} = (\\d+(?:\\.\\d+)?);`, 'u').exec(MEDIDAS_APP)?.[1]);

  it.each([
    ['--radio-control', 'RADIO_CONTROL'],
    ['--radio-bloque', 'RADIO_BLOQUE'],
    ['--borde', 'BORDE'],
    ['--alto-pestanas', 'ALTO_DE_PESTANAS'],
  ])('%s es %s', (variable, constante) => {
    expect(medidaDeLaWeb(variable)).toBeGreaterThan(0);
    expect(medidaDeLaApp(constante)).toBe(medidaDeLaWeb(variable));
  });

  it('la columna de 30 rem son 480 px', () => {
    expect(MEDIDAS_WEB).toMatch(/--columna:\s*30rem;/u);
    expect(medidaDeLaApp('ANCHO_DE_COLUMNA')).toBe(30 * 16);
  });

  it('el margen y el título fluidos son los clamp() de la web (`movil/tests/tema.test.ts` prueba sus valores)', () => {
    expect(MEDIDAS_WEB).toContain('--margen: clamp(14px, 3vw + 8px, 20px);');
    expect(MEDIDAS_WEB).toContain('--texto-h1: clamp(1.625rem, 1rem + 3.9vw, 2rem);');
  });
});
