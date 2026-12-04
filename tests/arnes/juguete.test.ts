import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as prettier from 'prettier';
import { describe, expect, it } from 'vitest';
import { insertar } from '../../scripts/arnes/comun/ediciones.ts';
import { AREA_DE_JUGUETE } from '../../scripts/arnes/comun/juguete.ts';
import { git } from '../../scripts/arnes/comun/git.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';

// make juguete pasa make check con la receta, y tarda como él; esto solo mira, en el checkout, que la
// receta aún encaja con la forma de un área. Si falla, el cambio que lo rompe actualiza juguete.ts.
describe('AREA_DE_JUGUETE', () => {
  // Mira lo que git sigue, no el árbol de trabajo: make juguete escribe los ficheros de la receta sin
  // commitearlos ni añadirlos, y pasa make check (con este test) en ese worktree.
  it('ninguno de sus ficheros lo sigue ya git', () => {
    const { codigo, salida } = git(RAIZ, ['ls-files', '-z', '--', ...Object.keys(AREA_DE_JUGUETE.ficheros)]);
    expect(codigo).toBe(0);
    expect(salida.split('\0').filter((fichero) => fichero !== '')).toEqual([]);
  });

  // En src/ un área nueva solo crea la carpeta de su área en cada capa y solo edita la composición y el
  // estado (docs/tickets/arnes-src-por-area.md): lo demás de src/ lo comparten todas las áreas y no se toca.
  it('en src/ solo crea la carpeta de su área y edita aplicacion/comun/aplicacion.ts y estado-partes.ts', () => {
    const creados = Object.keys(AREA_DE_JUGUETE.ficheros).filter((fichero) => /^(src|tests\/unidad)\//.test(fichero));
    for (const fichero of creados)
      expect(fichero).toMatch(/^(src|tests\/unidad)\/(dominio|aplicacion|infraestructura)\/jugu\//);
    const editados = AREA_DE_JUGUETE.inserciones
      .map((insercion) => insercion.fichero)
      .filter((f) => f.startsWith('src/'));
    expect(new Set(editados)).toEqual(
      new Set(['src/aplicacion/comun/aplicacion.ts', 'src/aplicacion/comun/estado-partes.ts']),
    );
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
