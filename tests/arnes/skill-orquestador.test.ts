import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SKILL = path.join(import.meta.dirname, '../../.claude/skills/orquestador/SKILL.md');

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
});
