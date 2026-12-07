import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// La hoja que sirve el servidor (`src/interfaz/publico/estilo/`) es la de las maquetas de PANT
// (`docs/areas/PANT/maquetas/`): `maquetas.test.ts` mide el contraste y las medidas de esta, y aquí se comprueba que
// la servida no se aparta de ella. Solo se diferencian en dos cosas: la ruta de la fuente en `base.css` y el
// primer comentario de `estilo.css`.

const RAIZ = path.join(import.meta.dirname, '..', '..', '..');
const MAQUETAS = path.join(RAIZ, 'docs', 'areas', 'PANT', 'maquetas');
const SERVIDA = path.join(RAIZ, 'src', 'interfaz', 'publico', 'estilo');
const FUENTES = path.join(RAIZ, 'src', 'interfaz', 'publico', 'fuentes');

const FUENTE_EN_LA_MAQUETA = '../../../../src/interfaz/publico/fuentes/InterVariable.woff2';
// Relativa a `estilo/base.css`: hereda el prefijo `/v/<huella>/` de la hoja que la importa.
const FUENTE_SERVIDA = '../fuentes/InterVariable.woff2';

/** Los `.css` de una hoja, con su ruta desde la carpeta: los del primer nivel y los de `componentes/`. */
function ficherosCss(carpeta: string): string[] {
  const css = (subcarpeta: string): string[] =>
    readdirSync(path.join(carpeta, subcarpeta))
      .filter((nombre) => nombre.endsWith('.css'))
      .map((nombre) => path.posix.join(subcarpeta, nombre));
  return [...css('.'), ...css('componentes')].sort();
}

function leer(carpeta: string, ruta: string): string {
  return readFileSync(path.join(carpeta, ruta), 'utf8');
}

/** Sin el primer comentario `/* … *\/`, que en `estilo.css` dice de qué hoja es copia cada una. */
function sinElPrimerComentario(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//u, '');
}

describe('la hoja servida es la de las maquetas', () => {
  const ficheros = ficherosCss(MAQUETAS);

  it('tiene los mismos ficheros, también en componentes/', () => {
    expect(ficherosCss(SERVIDA)).toEqual(ficheros);
    expect(ficheros).toContain('tokens.css');
    expect(ficheros).toContain('componentes/boton.css');
  });

  it.each(ficheros.filter((ruta) => ruta !== 'base.css' && ruta !== 'estilo.css'))('%s es idéntico', (ruta) => {
    expect(leer(SERVIDA, ruta)).toBe(leer(MAQUETAS, ruta));
  });

  it('estilo.css es idéntico salvo el primer comentario', () => {
    const servida = leer(SERVIDA, 'estilo.css');
    expect(servida).toMatch(/^\s*\/\*/u);
    expect(sinElPrimerComentario(servida)).toBe(sinElPrimerComentario(leer(MAQUETAS, 'estilo.css')));
  });

  it('base.css es idéntico salvo la url de la fuente, que en el servidor es relativa (../fuentes/InterVariable.woff2)', () => {
    const servida = leer(SERVIDA, 'base.css');
    const maqueta = leer(MAQUETAS, 'base.css');
    expect(maqueta).toContain(`url('${FUENTE_EN_LA_MAQUETA}')`);
    expect(servida).toContain(`url('${FUENTE_SERVIDA}')`);
    // La única ruta con `../` es la de la fuente.
    expect(servida.match(/\.\.\//gu)).toHaveLength(1);
    expect(servida).toBe(maqueta.replace(FUENTE_EN_LA_MAQUETA, FUENTE_SERVIDA));
  });

  it('la fuente que pide está en la carpeta pública, donde la sirve el servidor', () => {
    expect(existsSync(path.join(FUENTES, 'InterVariable.woff2'))).toBe(true);
  });

  it('cada @import de estilo.css es un fichero de la hoja servida', () => {
    const importados = [...leer(SERVIDA, 'estilo.css').matchAll(/@import url\('([^']+)'\)/gu)].map(
      ([, ruta]) => ruta ?? '',
    );
    expect(importados.length).toBeGreaterThan(0);
    for (const ruta of importados) {
      expect(existsSync(path.join(SERVIDA, ruta)), ruta).toBe(true);
    }
  });
});
