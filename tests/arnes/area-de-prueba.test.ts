import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { medirAreaDePrueba } from '../../scripts/arnes/comun/area-de-prueba.ts';
import type { AreaDePrueba } from '../../scripts/arnes/comun/area-de-prueba.ts';
import { git } from '../../scripts/arnes/comun/git.ts';
import type { ResultadoDeMake } from '../../scripts/arnes/comun/make.ts';
import { commit, gitBien, principalConOrigen } from './origen.ts';
import { repositorioConCommit } from './temporal.ts';

const LISTA = "export { a } from './a.ts';\nexport { c } from './c.ts';\n";
const NOTAS = '# Notas\n\n- MATE: una.\n';
const VERDE: ResultadoDeMake = { verde: true, salida: '\n▶ tipos\n\n✓ Todo en verde.\n' };

/** Un área con un fichero nuevo y su línea en la lista ordenada de lista.ts. */
const AREA: AreaDePrueba = {
  ficheros: { 'src/b.ts': 'export const b = 1;\n' },
  inserciones: [{ fichero: 'lista.ts', linea: "export { b } from './b.ts';", enLaLista: /^export / }],
};

const temporales: string[] = [];
afterEach(() => {
  for (const directorio of temporales.splice(0)) rmSync(directorio, { recursive: true, force: true });
});

/** La carpeta principal de un repositorio con origin, con lista.ts, notas.md y `otros` ya subidos. */
function principal(otros: Readonly<Record<string, string>> = {}): string {
  const raiz = principalConOrigen({ 'lista.ts': LISTA, 'docs/notas.md': NOTAS, ...otros });
  temporales.push(path.dirname(raiz));
  return raiz;
}

/** Una comprobación falsa que recuerda el directorio que recibe y devuelve `resultado`. */
function comprobacion(resultado: ResultadoDeMake = VERDE): {
  comprobar: (directorio: string) => ResultadoDeMake;
  vistos: string[];
} {
  const vistos: string[] = [];
  return {
    vistos,
    comprobar: (directorio) => {
      vistos.push(directorio);
      return resultado;
    },
  };
}

function worktrees(raiz: string): string[] {
  return gitBien(raiz, ['worktree', 'list', '--porcelain'])
    .split('\n')
    .filter((linea) => linea.startsWith('worktree '));
}

describe('medirAreaDePrueba', () => {
  it('añade el área en un worktree desde origin/main, la comprueba allí, la mide y borra el worktree', () => {
    const raiz = principal();
    commit(raiz, 'sin subir', { 'local.ts': '' });
    let enElWorktree: Record<string, boolean | string> = {};
    const medida = medirAreaDePrueba(raiz, AREA, (directorio) => {
      enElWorktree = {
        nuevo: existsSync(path.join(directorio, 'src/b.ts')),
        local: existsSync(path.join(directorio, 'local.ts')),
        lista: readFileSync(path.join(directorio, 'lista.ts'), 'utf8'),
        directorio,
      };
      return VERDE;
    });
    expect(enElWorktree).toMatchObject({
      nuevo: true,
      local: false,
      lista: "export { a } from './a.ts';\nexport { b } from './b.ts';\nexport { c } from './c.ts';\n",
    });
    expect(medida.ok).toBe(true);
    expect(medida.mensajes).toContain('make check: en verde.');
    expect(medida.mensajes).toContain('  lista.ts: 1 de tipo 1 (línea 2)');
    expect(medida.mensajes.at(-1)).toMatch(/^✓ Bastan/);
    expect(existsSync(String(enElWorktree['directorio']))).toBe(false);
    expect(worktrees(raiz)).toHaveLength(1);
  });

  it('con make check en rojo no basta, y enseña la salida desde el último paso que empezó', () => {
    const raiz = principal();
    const rojo = { verde: false, salida: '\n▶ tipos\nbien\n\n▶ lint\nmal en x.ts\n\n✗ Falla el paso «lint».\n' };
    const medida = medirAreaDePrueba(raiz, AREA, comprobacion(rojo).comprobar);
    expect(medida.ok).toBe(false);
    expect(medida.mensajes).toContain('make check: en rojo.\n▶ lint\nmal en x.ts\n\n✗ Falla el paso «lint».');
    expect(medida.mensajes.at(-1)).toMatch(/^✓ Bastan/);
  });

  /** Dos líneas en la lista de lista.ts y una al final de notas.md. */
  const AREA_CON_NOTA: AreaDePrueba = {
    ficheros: { 'src/b.ts': '', 'src/d.ts': '' },
    inserciones: [
      { fichero: 'lista.ts', linea: "export { b } from './b.ts';", enLaLista: /^export / },
      { fichero: 'lista.ts', linea: "export { d } from './d.ts';", enLaLista: /^export / },
      { fichero: 'docs/notas.md', linea: '- JUGU: ninguna.', trasLaUltima: /^- [A-Z]+: / },
    ],
  };

  it('dos líneas de tipo 1 en un fichero bastan, pero una en un .md que git no une no basta', () => {
    const medida = medirAreaDePrueba(principal(), AREA_CON_NOTA, comprobacion().comprobar);
    expect(medida.ok).toBe(false);
    expect(medida.mensajes).toContain('Ficheros existentes editados: 2.');
    expect(medida.mensajes).toContain('  docs/notas.md: 1 de tipo 3 (línea 4)');
    expect(medida.mensajes).toContain('  lista.ts: 2 de tipo 1 (líneas 2 y 4)');
    expect(medida.mensajes.at(-1)).toMatch(/^✗ No bastan/);
  });

  it('una línea en un .md basta si el .gitattributes de origin/main le pone merge=union', () => {
    const raiz = principal({ '.gitattributes': 'docs/notas.md merge=union\n' });
    const medida = medirAreaDePrueba(raiz, AREA_CON_NOTA, comprobacion().comprobar);
    expect(medida.ok).toBe(true);
    expect(medida.mensajes.at(-1)).toMatch(/^✓ Bastan/);
  });

  it('el worktree usa el node_modules de la carpeta principal, y borrarlo no lo toca', () => {
    const raiz = principal();
    mkdirSync(path.join(raiz, 'node_modules'));
    writeFileSync(path.join(raiz, 'node_modules', 'paquete.js'), '');
    let visto = false;
    medirAreaDePrueba(raiz, AREA, (directorio) => {
      visto = existsSync(path.join(directorio, 'node_modules', 'paquete.js'));
      return VERDE;
    });
    expect(visto).toBe(true);
    expect(existsSync(path.join(raiz, 'node_modules', 'paquete.js'))).toBe(true);
  });

  it('se niega, sin comprobar, si origin/main ya tiene un fichero del área, y borra el worktree', () => {
    const raiz = principal();
    const { comprobar, vistos } = comprobacion();
    const medida = medirAreaDePrueba(raiz, { ...AREA, ficheros: { 'lista.ts': '' } }, comprobar);
    expect(medida).toEqual({
      ok: false,
      mensajes: ['origin/main ya tiene estos ficheros del área de prueba: lista.ts.'],
    });
    expect(vistos).toEqual([]);
    expect(worktrees(raiz)).toHaveLength(1);
  });

  it('dice qué línea no encuentra su sitio, sin comprobar, y borra el worktree', () => {
    const raiz = principal();
    const { comprobar, vistos } = comprobacion();
    const area: AreaDePrueba = {
      ficheros: {},
      inserciones: [{ fichero: 'lista.ts', linea: 'x', enLaLista: /^import / }],
    };
    const medida = medirAreaDePrueba(raiz, area, comprobar);
    expect(medida.ok).toBe(false);
    expect(medida.mensajes.join('\n')).toMatch(/lista\.ts: ninguna línea casa con \/\^import \//);
    expect(vistos).toEqual([]);
    expect(worktrees(raiz)).toHaveLength(1);
  });

  it('dice el motivo si no puede traer origin', () => {
    const raiz = repositorioConCommit({ 'lista.ts': LISTA });
    temporales.push(raiz);
    const medida = medirAreaDePrueba(raiz, AREA, comprobacion().comprobar);
    expect(medida.ok).toBe(false);
    expect(medida.mensajes.join('\n')).toMatch(/git fetch origin ha fallado/);
    expect(git(raiz, ['worktree', 'list']).salida.trim().split('\n')).toHaveLength(1);
  });
});
