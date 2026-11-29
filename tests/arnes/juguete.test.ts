import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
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
});
