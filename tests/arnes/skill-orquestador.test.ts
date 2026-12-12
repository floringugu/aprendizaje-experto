import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RESPUESTA_ANOTADA } from '../../scripts/arnes/orquestador/ordenes.ts';

const SKILL = path.join(import.meta.dirname, '../../.claude/skills/orquestador/SKILL.md');
const ORQUESTADOR = path.join(import.meta.dirname, '../../scripts/arnes/orquestador.ts');

/** Los campos «clave: valor» del frontmatter, o undefined si el fichero no empieza con uno. */
function frontmatter(texto: string): Map<string, string> | undefined {
  const bloque = /^---\n([\s\S]*?)\n---\n/.exec(texto)?.[1];
  if (bloque === undefined) return undefined;
  const campos = bloque.split('\n').flatMap((linea) => {
    const campo = /^([a-z-]+):\s*(.*)$/.exec(linea);
    return campo === null ? [] : [[campo[1] ?? '', (campo[2] ?? '').trim()] as const];
  });
  return new Map(campos);
}

describe('el skill /orquestador', () => {
  it('tiene un frontmatter con «name: orquestador» y una «description» no vacía', () => {
    const campos = frontmatter(readFileSync(SKILL, 'utf8'));
    expect(campos?.get('name')).toBe('orquestador');
    expect(campos?.get('description')?.length ?? 0).toBeGreaterThan(0);
  });

  it('cada orden del orquestador que usa el skill existe: sale en su «Uso»', () => {
    const ordenes = new Set(
      [...readFileSync(SKILL, 'utf8').matchAll(/orquestador\.ts (\w+)/g)].map(([, orden]) => orden),
    );
    expect([...ordenes].toSorted()).toEqual(['parte', 'responder', 'vigilar']);
    const { stderr } = spawnSync(process.execPath, [ORQUESTADOR, '--orden-que-no-existe'], { encoding: 'utf8' });
    const uso = stderr.split('\n').find((linea) => linea.startsWith('Uso:')) ?? '';
    for (const orden of ordenes) expect(uso).toMatch(new RegExp(`[|[] ${orden ?? ''}\\b`));
  });

  it('comprueba el id con el mismo texto con que «responder» lo dice', () => {
    expect(readFileSync(SKILL, 'utf8')).toContain(`«${RESPUESTA_ANOTADA} <id>»`);
  });
});
