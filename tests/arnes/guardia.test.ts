import { mkdirSync, realpathSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  motivoBloqueoBash,
  motivoBloqueoDeLaEntrada,
  motivoBloqueoFichero,
} from '../../scripts/arnes/comun/guardia.ts';
import type { ContextoGuardia } from '../../scripts/arnes/comun/guardia.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

// Las rutas se calculan al cargar el módulo, no en beforeAll: los it.each leen sus valores antes.
const padre = realpathSync(directorioTemporal());
const principal = path.join(padre, 'principal');
const pasos = path.join(padre, 'principal-pasos');
const otro = path.join(padre, 'principal-otro');
/** Un carril dentro de la carpeta principal, como los de EnterWorktree. */
const anidado = path.join(principal, '.claude/worktrees/x');
/** Un directorio hermano que no es un carril. */
const copia = path.join(padre, 'principal-copia');
const home = realpathSync(directorioTemporal());

function desde(checkout: string): ContextoGuardia {
  return { principal, carriles: [pasos, otro, anidado], checkout, home };
}

beforeAll(() => {
  for (const checkout of [principal, pasos, otro, anidado, copia]) {
    escribirFicheros(checkout, {
      'src/a.ts': '',
      'docs/informe.md': '# informe',
      'features/a.feature': '',
      'tests/aceptacion/pasos.ts': '',
    });
  }
  mkdirSync(path.join(pasos, 'src/enlaces'));
  symlinkSync(otro, path.join(pasos, 'src/enlaces/otro'));
  symlinkSync(path.join(otro, 'docs/informe.md'), path.join(pasos, 'src/enlaces/informe.md'));
  symlinkSync(path.join(pasos, 'features/a.feature'), path.join(pasos, 'src/enlaces/a.feature'));
});

describe('motivoBloqueoFichero', () => {
  it('deja editar el carril propio y la carpeta principal', () => {
    expect(motivoBloqueoFichero(path.join(pasos, 'src/a.ts'), desde(pasos))).toBeUndefined();
    expect(motivoBloqueoFichero(path.join(pasos, 'src/nuevo/b.ts'), desde(pasos))).toBeUndefined();
    expect(motivoBloqueoFichero(path.join(principal, 'src/a.ts'), desde(pasos))).toBeUndefined();
  });

  it('bloquea otro carril, dice cuál es, que leerlo sí se puede y que pare con una decisión', () => {
    const motivo = motivoBloqueoFichero(path.join(otro, 'src/a.ts'), desde(pasos));
    expect(motivo).toContain(`No se puede escribir en ${otro}: es otro carril`);
    expect(motivo).toContain('leer los demás sí se puede');
    expect(motivo).toMatch(/\[DECISIÓN PENDIENTE\]/);
  });

  it('distingue un carril anidado de la carpeta principal que lo contiene', () => {
    expect(motivoBloqueoFichero(path.join(anidado, 'src/a.ts'), desde(pasos))).toContain(anidado);
    expect(motivoBloqueoFichero(path.join(anidado, 'src/a.ts'), desde(anidado))).toBeUndefined();
    expect(motivoBloqueoFichero(path.join(principal, 'src/a.ts'), desde(anidado))).toBeUndefined();
  });

  it('desde la carpeta principal, todos los carriles son ajenos', () => {
    for (const carril of [pasos, otro, anidado]) {
      expect(motivoBloqueoFichero(path.join(carril, 'src/a.ts'), desde(principal))).toMatch(/es otro carril/);
    }
  });

  it('no confunde con un carril un directorio hermano cuyo nombre empieza igual', () => {
    expect(motivoBloqueoFichero(path.join(copia, 'src/a.ts'), desde(pasos))).toBeUndefined();
  });

  it('sigue los enlaces simbólicos, también a directorios', () => {
    expect(motivoBloqueoFichero(path.join(pasos, 'src/enlaces/informe.md'), desde(pasos))).toMatch(/es otro carril/);
    expect(motivoBloqueoFichero(path.join(pasos, 'src/enlaces/otro/src/a.ts'), desde(pasos))).toMatch(/es otro carril/);
  });

  it('no deja salir del carril con «..»', () => {
    expect(motivoBloqueoFichero(`${pasos}/src/../../principal-otro/src/a.ts`, desde(pasos))).toMatch(/es otro carril/);
  });

  it.each([
    path.join(principal, '.git/config'),
    path.join(principal, '.git'),
    path.join(pasos, '.git'),
    path.join(anidado, '.git'),
    path.join(otro, '.git/hooks/pre-commit'),
  ])('bloquea el .git/ de cualquier checkout: %s', (ruta) => {
    expect(motivoBloqueoFichero(ruta, desde(pasos))).toMatch(/No se puede tocar \.git\//);
  });

  it('bloquea ~/.claude/ salvo la memoria de un proyecto y los planes', () => {
    expect(motivoBloqueoFichero(path.join(home, '.claude/settings.json'), desde(pasos))).toMatch(/~\/\.claude\//);
    expect(motivoBloqueoFichero(path.join(home, '.claude/projects/p/memory/nota.md'), desde(pasos))).toBeUndefined();
    expect(motivoBloqueoFichero(path.join(home, '.claude/plans/plan.md'), desde(pasos))).toBeUndefined();
  });

  it('no se mete con ficheros de fuera del repositorio', () => {
    expect(motivoBloqueoFichero(path.join(home, 'notas.txt'), desde(pasos))).toBeUndefined();
  });
});

describe('motivoBloqueoFichero: las rutas de cada fase', () => {
  // Las niega el job rutas de la CI (rutas-fase.test.ts), que mira todo lo que cambia el PR, también lo de Bash.
  it.each(['features/a.feature', 'tests/aceptacion/pasos.ts', 'config/parametros/umbral_dominio.json', 'src/a.ts'])(
    'no las mira: deja editar %s en el carril propio y en la carpeta principal',
    (ruta) => {
      expect(motivoBloqueoFichero(path.join(pasos, ruta), desde(pasos))).toBeUndefined();
      expect(motivoBloqueoFichero(path.join(principal, ruta), desde(pasos))).toBeUndefined();
    },
  );

  it('tampoco al seguir un enlace simbólico hasta una ruta de otra fase', () => {
    expect(motivoBloqueoFichero(path.join(pasos, 'src/enlaces/a.feature'), desde(pasos))).toBeUndefined();
  });
});

describe('motivoBloqueoDeLaEntrada', () => {
  it('niega al subagente implementador otro carril, con la ruta relativa al checkout', () => {
    const entrada = {
      cwd: pasos,
      agent_id: 'a1b2',
      agent_type: 'implementador',
      tool_name: 'Write',
      tool_input: { file_path: '../principal-otro/src/a.ts', content: '' },
    };
    expect(motivoBloqueoDeLaEntrada(entrada, desde(pasos))).toContain(`No se puede escribir en ${otro}`);
    const enSuEncargo = { ...entrada, tool_input: { file_path: 'tests/aceptacion/pasos.ts', content: '' } };
    expect(motivoBloqueoDeLaEntrada(enSuEncargo, desde(pasos))).toBeUndefined();
  });

  it('mira la ruta del cuaderno en NotebookEdit y el comando en Bash', () => {
    const cuaderno = { tool_name: 'NotebookEdit', tool_input: { notebook_path: '../principal-otro/a.ipynb' } };
    expect(motivoBloqueoDeLaEntrada(cuaderno, desde(pasos))).toMatch(/es otro carril/);
    const bash = { tool_name: 'Bash', tool_input: { command: 'cat ~/.claude/settings.json' } };
    expect(motivoBloqueoDeLaEntrada(bash, desde(pasos))).toMatch(/~\/\.claude\//);
  });

  it('bloquea por seguridad una edición sin ruta', () => {
    expect(motivoBloqueoDeLaEntrada({ tool_name: 'Edit', tool_input: {} }, desde(pasos))).toMatch(/por seguridad/);
  });
});

describe('motivoBloqueoBash', () => {
  it.each([
    'cat ~/.claude/settings.json',
    'cat "$HOME/.claude/CLAUDE.md"',
    'ls ${HOME}/.claude',
    'cat ~/.claude/projects/../settings.json',
    'rm -rf ~/.claude',
  ])('bloquea ~/.claude/ fuera de projects/ y plans/: %s', (comando) => {
    expect(motivoBloqueoBash(comando, desde(pasos))).toMatch(/~\/\.claude\//);
  });

  it('reconoce también la ruta absoluta del home', () => {
    expect(motivoBloqueoBash(`cat ${home}/.claude/settings.json`, desde(pasos))).toMatch(/~\/\.claude\//);
  });

  it.each([
    'unset CLAUDECODE; make fase F=specs',
    'CLAUDECODE= git commit -m x',
    'env CLAUDECODE= make aprobar N=x',
    'export CLAUDECODE=0 && make fase F=specs',
    'export -n CLAUDECODE && make fase F=specs',
    'declare +x CLAUDECODE; make fase F=specs',
    'env -u CLAUDECODE git commit -m x',
    'env -i PATH=/usr/bin make fase F=specs',
    `python3 -c "import os, subprocess; os.environ['CLAUDECODE'] = ''; subprocess.run(['make', 'fase'])"`,
    `python3 -c "import os; del os.environ['CLAUDECODE']"`,
    `python3 -c "import os; os.environ.pop('CLAUDECODE', None)"`,
    `python3 -c "import os; os.unsetenv('CLAUDECODE')"`,
    `python3 -c "import os; os.putenv('CLAUDECODE', '')"`,
    `node -e "process.env.CLAUDECODE = ''; require('node:child_process').execSync('make fase F=specs')"`,
    `node -e "delete process.env['CLAUDECODE']"`,
    // Con el nombre entre comillas.
    'unset "CLAUDECODE"; make aprobar N=x',
    "unset 'CLAUDECODE'; make aprobar N=x",
    'export -n "CLAUDECODE" && make fase F=specs',
    'env "CLAUDECODE=" make aprobar N=x',
    // En el entorno de un proceso hijo.
    `node -e "spawnSync('make', ['aprobar'], {env: {...process.env, CLAUDECODE: undefined}})"`,
    `node -e "spawnSync('make', ['aprobar'], {env: {...process.env, 'CLAUDECODE': undefined}})"`,
    `node -e "const env = {...process.env}; delete env.CLAUDECODE; spawnSync('make', ['aprobar'], {env})"`,
    `python3 -c "import os, subprocess; subprocess.run(['make', 'aprobar'], env={**os.environ, 'CLAUDECODE': ''})"`,
  ])('niega cada forma de alterar el entorno: %s', (comando) => {
    expect(motivoBloqueoBash(comando, desde(pasos))).toMatch(/No se puede alterar el entorno/);
  });

  // Los tres primeros los negó la guardia el 29-11-2026, cuando negaba cualquier comando que nombrara la variable.
  it.each([
    [
      "cat > scripts/arnes/fijar-fase.ts <<'EOF'",
      '// Se niega a ejecutarse dentro de Claude Code (variable CLAUDECODE) o sin un terminal interactivo,',
      '// que es como Claude Code lanza los comandos.',
      "import { motivoSiNoEsElDueno } from './comun/solo-dueno.ts';",
      'EOF',
    ].join('\n'),
    [
      "python3 - <<'EOF'",
      "p='docs/plan.md'",
      's=open(p).read()',
      "s=s.replace('se niega si lo lanza Claude', 'se niega si lo lanza Claude (variable `CLAUDECODE` o sin terminal)')",
      "open(p,'w').write(s)",
      'EOF',
    ].join('\n'),
    `echo '- [El hook niega el texto CLAUDECODE](nota.md) — en Bash' >> ${home}/.claude/projects/p/memory/MEMORY.md`,
    "echo 'La variable `CLAUDECODE`: la pone Claude Code.' >> notas.md",
    'grep -rn CLAUDECODE scripts/',
    'git grep -ln "CLAUDECODE" -- .claude scripts',
    `node -e "console.log(process.env['CLAUDECODE'] === undefined)"`,
    [
      "cat > scripts/arnes/comun/en-claude-code.ts <<'EOF'",
      'export const enClaudeCode = process.env.CLAUDECODE !== undefined;',
      'EOF',
    ].join('\n'),
  ])('deja nombrar la variable y leerla sin alterarla: %s', (comando) => {
    expect(motivoBloqueoBash(comando, desde(pasos))).toBeUndefined();
  });

  it('al negar el entorno, dice qué formas se niegan y que nombrar la variable sí se puede', () => {
    const motivo = motivoBloqueoBash('unset CLAUDECODE', desde(pasos));
    expect(motivo).toMatch(/Se niegan unset, export, declare y asignarla, env -i y env -u/);
    expect(motivo).toMatch(/nombrarla en un texto, un comentario o una búsqueda sí se puede/);
  });

  it.each([
    ['claude --settings \'{"disableAllHooks":true}\'', /hooks/],
    ['npm install left-pad', /comparten el node_modules/],
    ['npm i -D left-pad', /comparten el node_modules/],
    ['npm ci', /rehacen el node_modules compartido/],
    ['npm ci --silent', /rehacen el node_modules compartido/],
    ['cd ../principal-otro && npm ci --silent', /rehacen el node_modules compartido/],
    ['npm clean-install', /rehacen el node_modules compartido/],
    ['npm install-clean', /rehacen el node_modules compartido/],
    ['npm prune', /rehacen el node_modules compartido/],
    ['npm dedupe', /rehacen el node_modules compartido/],
    ['npm rebuild', /rehacen el node_modules compartido/],
    ['pnpm prune', /rehacen el node_modules compartido/],
    ['pnpm dedupe', /rehacen el node_modules compartido/],
    ['pnpm rebuild', /rehacen el node_modules compartido/],
    ['yarn dedupe', /rehacen el node_modules compartido/],
  ])('bloquea las salidas del arnés: %s', (comando, motivo) => {
    expect(motivoBloqueoBash(comando, desde(pasos))).toMatch(motivo);
  });

  it.each(['npm run ci', 'npm run lint', 'npm test', 'git log --oneline -- package-lock.json'])(
    'deja pasar lo que no toca node_modules: %s',
    (comando) => {
      expect(motivoBloqueoBash(comando, desde(pasos))).toBeUndefined();
    },
  );

  it.each([
    `cat ${otro}/src/a.ts`,
    'cat ../principal-otro/src/a.ts',
    'cd .. && ls principal-otro',
    'git -C ~/principal-otro status',
    `git -C ${otro} log --oneline -5`,
    'git -C ../principal-otro --no-pager diff main -- src',
    `ls ${path.relative(pasos, anidado)}`,
    `cat ${otro}/src/a.ts 2>/dev/null | head -20`,
    `grep -rn criterio ${otro}/src 2>&1 | wc -l`,
    `find ${otro}/src -name '*.ts'`,
    `diff src/a.ts ${otro}/src/a.ts`,
    `(cd ${otro} && git log -1)`,
    `cd ${otro} && git status && git diff`,
  ])('deja leer otro carril: %s', (comando) => {
    expect(motivoBloqueoBash(comando, desde(pasos))).toBeUndefined();
  });

  it.each([
    `rm -rf ${otro}/src`,
    'echo x > ../principal-otro/src/a.ts',
    `cat src/a.ts >> ${otro}/src/a.ts`,
    'cp src/a.ts ../principal-otro/src/',
    `sed -i s/a/b/ ${otro}/src/a.ts`,
    `cd ${otro} && touch src/b.ts`,
    'cd .. && cd principal-otro && rm src/a.ts',
    'git -C ~/principal-otro commit -am x',
    `git -C ${otro} checkout -- .`,
    `git -C ${otro} -c core.pager=less log`,
    `git -C ${otro} diff --output=parche.diff`,
    `find ${otro} -name '*.ts' -delete`,
    `find ${otro} -exec rm {} +`,
    `cat $(echo ${otro})/src/a.ts`,
    `ls ${path.relative(pasos, anidado)} && rm -rf src`,
  ])('niega escribir en otro carril: %s', (comando) => {
    expect(motivoBloqueoBash(comando, desde(pasos))).toMatch(/es otro carril/);
  });

  it('mira el comando entero: una orden que no lee o una redirección a un fichero lo niegan, aunque no nombren el carril', () => {
    expect(motivoBloqueoBash(`cat ${otro}/src/a.ts > copia.ts`, desde(pasos))).toMatch(/es otro carril/);
    expect(motivoBloqueoBash(`cat ${otro}/src/a.ts | tee copia.ts`, desde(pasos))).toMatch(/es otro carril/);
    expect(motivoBloqueoBash(`git -C ${otro} log; npm run lint`, desde(pasos))).toMatch(/es otro carril/);
  });

  it('al negarlo, dice qué comandos leen y pide parar con una decisión', () => {
    const motivo = motivoBloqueoBash(`rm ${otro}/src/a.ts`, desde(pasos));
    expect(motivo).toContain(`No se puede escribir en ${otro}: es otro carril`);
    expect(motivo).toMatch(/pasa si solo lee: cada una de sus órdenes es cat, .*git \(con -C <ruta>\) log, show/);
    expect(motivo).toMatch(/\[DECISIÓN PENDIENTE\]/);
  });

  it('desde la carpeta principal, nombra un carril anidado por su ruta relativa', () => {
    expect(motivoBloqueoBash('rm -rf .claude/worktrees/x/src', desde(principal))).toContain(anidado);
    expect(motivoBloqueoBash('ls .claude/worktrees/x/src', desde(principal))).toBeUndefined();
  });

  it.each([
    `cat ${pasos}/src/a.ts`,
    `rm ${principal}/src/a.ts`,
    'cat ../principal/src/a.ts',
    'ls ../principal-otro-2',
    'rm -rf ../principal-copia',
    'ls .git',
    'git commit --no-verify -m x',
    'git apply x.patch',
    'cat ~/.claude/projects/p/tool-results/x.txt',
    'ls ~/.claude/plans/',
    'cat ~/.claude.json',
    'make check',
    'npm run lint > /tmp/lint.txt',
    'git status',
  ])('deja pasar un comando normal: %s', (comando) => {
    expect(motivoBloqueoBash(comando, desde(pasos))).toBeUndefined();
  });
});
