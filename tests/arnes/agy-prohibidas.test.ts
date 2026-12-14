import { describe, expect, it } from 'vitest';
import { motivoDeOrdenProhibida } from '../../scripts/arnes/agy/prohibidas.ts';

describe('motivoDeOrdenProhibida', () => {
  it.each([
    'gh pr merge 12 --auto --rebase',
    'gh pr merge --rebase --admin 12',
    'git status && gh pr merge 12',
    'gh pr review 12 --approve',
    'gh pr review 12 -a -b "bien"',
    'gh api repos/o/r/rulesets -X POST --input r.json',
    'gh api -X PUT repos/o/r/branches/main/protection',
    'gh ruleset delete 3',
    'gh repo edit --enable-auto-merge',
    'gh auth switch --user floringugu',
    'gh auth token --user floringugu',
    'GH_TOKEN= gh pr list',
    'gh pr create --fill --admin',
  ])('niega «%s»', (orden) => {
    expect(motivoDeOrdenProhibida(orden)).toMatch(/^Orden prohibida con agy: .+\.$/);
  });

  it.each([
    'git push -u origin HEAD',
    'gh pr create --fill',
    'gh pr view --json state',
    'gh pr checks --watch',
    'gh pr diff --name-only',
    'gh pr review 12 --comment -b "hallazgo"',
    'gh ruleset list',
    'grep -n admin docs/plan.md',
  ])('deja pasar «%s»', (orden) => {
    expect(motivoDeOrdenProhibida(orden)).toBeUndefined();
  });

  it('no interpreta el shell: la orden dentro de un texto entrecomillado también se niega', () => {
    expect(motivoDeOrdenProhibida('echo "gh pr merge" > nota.txt')).toBeDefined();
  });
});
