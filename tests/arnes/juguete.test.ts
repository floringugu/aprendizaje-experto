import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as prettier from 'prettier';
import { describe, expect, it } from 'vitest';
import { insertar } from '../../scripts/arnes/comun/ediciones.ts';
import { AREA_DE_JUGUETE } from '../../scripts/arnes/comun/juguete.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';

// make juguete pasa make check con la receta, y tarda como él; esto solo mira, en el checkout, que la
// receta aún encaja con la forma de un área. Si falla, el cambio que lo rompe actualiza juguete.ts.
describe('AREA_DE_JUGUETE', () => {
  it('ninguno de sus ficheros existe ya', () => {
    expect(Object.keys(AREA_DE_JUGUETE.ficheros).filter((fichero) => existsSync(path.join(RAIZ, fichero)))).toEqual([]);
  });

  it('cada línea que añade encuentra su sitio en su fichero', () => {
    for (const insercion of AREA_DE_JUGUETE.inserciones) {
      const contenido = readFileSync(path.join(RAIZ, insercion.fichero), 'utf8');
      expect(insertar(contenido, insercion)).not.toBe(contenido);
    }
  });

  it('lo que escribe, nuevo o editado, ya tiene el formato de Prettier: si no, falla el paso formato', async () => {
    const escritos = new Map(Object.entries(AREA_DE_JUGUETE.ficheros));
    for (const insercion of AREA_DE_JUGUETE.inserciones) {
      const anterior = escritos.get(insercion.fichero) ?? readFileSync(path.join(RAIZ, insercion.fichero), 'utf8');
      escritos.set(insercion.fichero, insertar(anterior, insercion));
    }
    const sinFormato: string[] = [];
    for (const [fichero, contenido] of escritos) {
      const ruta = path.join(RAIZ, fichero);
      const info = await prettier.getFileInfo(ruta, { ignorePath: path.join(RAIZ, '.prettierignore') });
      if (info.ignored || info.inferredParser === null) continue;
      const opciones = (await prettier.resolveConfig(ruta)) ?? {};
      if (!(await prettier.check(contenido, { ...opciones, filepath: ruta }))) sinFormato.push(fichero);
    }
    expect(sinFormato).toEqual([]);
  });
});
