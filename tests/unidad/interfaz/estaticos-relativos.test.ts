import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Los estáticos se sirven bajo `/v/<huella>/…` (PANT, «El servidor»). Lo que un `.css` o un módulo importa por dentro
// tiene que ser relativo para heredar ese prefijo: una ruta que empezara por `/` saltaría a la raíz, sin versión,
// y se quedaría guardada en el móvil para siempre.

const INTERFAZ = path.join(import.meta.dirname, '..', '..', '..', 'src', 'interfaz');
const PUBLICO = path.join(INTERFAZ, 'publico');
const CLIENTE = path.join(INTERFAZ, 'cliente');

/** Las rutas absolutas de los ficheros de `carpeta` con la extensión dada, también los de sus subcarpetas. */
function ficherosCon(carpeta: string, extension: string): string[] {
  return readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile() && entrada.name.endsWith(extension))
    .map((entrada) => path.join(entrada.parentPath, entrada.name))
    .sort();
}

/** Lo que va entre comillas en cada coincidencia de `patron` sobre `texto`: el primer grupo que haya cogido algo. */
function referenciasEn(texto: string, patron: RegExp): string[] {
  return [...texto.matchAll(patron)].map(
    // Un grupo que no participa en la coincidencia queda `undefined`, aunque TypeScript lo tipe como `string`.
    ([, ...grupos]: (string | undefined)[]) => grupos.find((grupo) => grupo !== undefined) ?? '',
  );
}

function referenciasDe(fichero: string, patron: RegExp): string[] {
  return referenciasEn(readFileSync(fichero, 'utf8'), patron);
}

/**
 * Las importaciones de un módulo, con la ruta en el grupo 1: `import … from '…'` y `export … from '…'` (con `from`),
 * `import '…'` (sin `from`) e `import('…')` (dinámico).
 */
const IMPORTACIONES =
  /^\s*(?:import|export)\b[^;'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]/gmu;

const css = ficherosCon(PUBLICO, '.css');
const modulos = ficherosCon(CLIENTE, '.ts');

describe('los estáticos solo se refieren entre sí con rutas relativas', () => {
  it('hay hojas y módulos que mirar', () => {
    expect(css.length).toBeGreaterThan(0);
    expect(modulos.length).toBeGreaterThan(0);
  });

  it.each(css.map((fichero) => [path.relative(INTERFAZ, fichero), fichero]))(
    'cada @import y cada url(...) de %s es relativo',
    (_nombre, fichero) => {
      const importados = referenciasDe(fichero, /@import\s+url\(\s*['"]?([^'")\s]+)/gu);
      const urls = referenciasDe(fichero, /url\(\s*['"]?([^'")\s]+)/gu);
      for (const referencia of [...importados, ...urls]) {
        // Un `data:` no es una ruta del servidor.
        if (!referencia.startsWith('data:')) {
          expect(referencia.startsWith('/'), `${referencia} no debe empezar por /`).toBe(false);
        }
      }
    },
  );

  it.each(modulos.map((fichero) => [path.relative(INTERFAZ, fichero), fichero]))(
    'cada import de %s es relativo',
    (_nombre, fichero) => {
      const importados = referenciasDe(fichero, IMPORTACIONES);
      for (const referencia of importados) {
        expect(referencia.startsWith('/'), `${referencia} no debe empezar por /`).toBe(false);
      }
    },
  );

  it('el patrón de los import encuentra los de un módulo con imports (no pasa en vacío)', () => {
    const total = modulos.flatMap((fichero) => referenciasDe(fichero, IMPORTACIONES));
    expect(total.length).toBeGreaterThan(0);
    expect(total.every((referencia) => referencia.startsWith('.'))).toBe(true);
  });

  it('el patrón de los import ve también los de sin from y los dinámicos', () => {
    const texto = [
      "import { a } from '/uno.ts';",
      "export { b } from '/dos.ts';",
      "import '/tres.ts';",
      "const cuatro = await import('/cuatro.ts');",
      "import './cinco.ts';",
    ].join('\n');
    expect(referenciasEn(texto, IMPORTACIONES)).toEqual(['/uno.ts', '/dos.ts', '/tres.ts', '/cuatro.ts', './cinco.ts']);
  });
});
