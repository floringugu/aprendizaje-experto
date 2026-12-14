// El adaptador de agy (scripts/arnes/agy/adaptador.ts) con los hooks de verdad: una carpeta principal con
// una copia del arnés de este checkout y un carril, y las entradas que agy 1.5.30 dio de verdad
// (agy-grabado/entradas-de-hooks.json), con las rutas cambiadas a las de la copia.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';
import { MARCA_DE_VUELTA } from '../../scripts/arnes/orquestador/agy.ts';
import { AVISO_DE_VUELTA_DE_CLAUDE } from '../../scripts/arnes/agy/traduccion.ts';
import { escribirFicheros, gitEn, repositorioConWorktree } from './temporal.ts';

type Entrada = Record<string, unknown>;

const GRABADAS = JSON.parse(
  readFileSync(path.join(RAIZ, 'tests/arnes/agy-grabado/entradas-de-hooks.json'), 'utf8'),
) as Record<string, Entrada>;

interface Copia {
  readonly principal: string;
  readonly carril: string;
  /** Otro carril, «dos», el de otra conversación. */
  readonly otro: string;
}

/**
 * Una carpeta principal con el arnés de este checkout y su .claude/settings.json apuntando a sus propios
 * hooks, el carril «uno» en la rama impl/ARNES/uno y el carril «dos» en impl/ARNES/dos.
 */
function copiaConCarril(): Copia {
  const { principal, worktree } = repositorioConWorktree((carpeta) => `${path.basename(carpeta)}-uno`);
  for (const ruta of ['.claude/hooks', 'scripts/arnes', 'package.json', '.agents']) {
    cpSync(path.join(RAIZ, ruta), path.join(principal, ruta), { recursive: true });
  }
  symlinkSync(path.join(RAIZ, 'node_modules'), path.join(principal, 'node_modules'));
  const ajustes = readFileSync(path.join(RAIZ, '.claude/settings.json'), 'utf8').replaceAll(
    /\/[^"\\]*\/\.claude\/hooks\//g,
    `${principal}/.claude/hooks/`,
  );
  escribirFicheros(principal, { '.claude/settings.json': ajustes });
  gitEn(worktree, ['switch', '--quiet', '-c', 'impl/ARNES/uno']);
  const otro = `${principal}-dos`;
  gitEn(principal, ['worktree', 'add', '--quiet', '-b', 'impl/ARNES/dos', otro]);
  return { principal, carril: worktree, otro };
}

/** La entrada grabada `clave`, desde el carril, con su conversación y, si se da, otra herramienta. */
function entrada(clave: string, carril: string, cambios: Entrada = {}): Entrada {
  const grabada = GRABADAS[clave];
  if (grabada === undefined) throw new Error(`sin la entrada grabada ${clave}`);
  return { ...grabada, cwd: carril, conversationId: 'conversacion-agy', transcriptPath: undefined, ...cambios };
}

/** Lanza el adaptador de la copia como lo lanza agy, y devuelve su respuesta. */
function adaptar(principal: string, evento: string, datos: Entrada): Entrada {
  const adaptador = path.join(principal, 'scripts/arnes/agy/adaptador.ts');
  const { status, stdout, stderr } = spawnSync('node', [adaptador, evento], {
    cwd: typeof datos['cwd'] === 'string' ? datos['cwd'] : principal,
    input: JSON.stringify(datos),
    encoding: 'utf8',
  });
  expect(status, stderr).toBe(0);
  return JSON.parse(stdout) as Entrada;
}

function escribir(ruta: string): Entrada {
  return { toolCall: { id: 'w', name: 'write_file', args: { Path: ruta, Content: 'x', Overwrite: true } } };
}

function orden(texto: string): Entrada {
  return { toolCall: { id: 'r', name: 'run_command', args: { CommandLine: texto, WaitMsBeforeAsync: 0 } } };
}

/** Un transcript de agy cuya última respuesta del modelo lleva `tokens` de contexto y el texto `texto`. */
function transcriptDeAgy(carpeta: string, tokens: number, texto: string): string {
  const linea = { type: 'PLANNER_RESPONSE', input_tokens: tokens - 1000, cache_read_tokens: 1000, content: texto };
  escribirFicheros(carpeta, { 'transcript-agy.jsonl': `${JSON.stringify(linea)}\n` });
  return path.join(carpeta, 'transcript-agy.jsonl');
}

describe('.agents/hooks.json', () => {
  const texto = readFileSync(path.join(RAIZ, '.agents/hooks.json'), 'utf8');
  const grupos = (JSON.parse(texto) as Record<string, Record<string, Entrada[]>>)['arnes'] ?? {};
  const ordenes = Object.values(grupos)
    .flat()
    .flatMap((grupo) =>
      Array.isArray(grupo['hooks']) ? (grupo['hooks'] as Entrada[]).map((hook) => hook['command']) : [grupo['command']],
    );
  const ajustes = readFileSync(path.join(RAIZ, '.claude/settings.json'), 'utf8');
  const ordenesDeClaude = Object.values(
    (JSON.parse(ajustes) as { hooks: Record<string, { hooks: { command: string; timeout?: number }[] }[]> }).hooks,
  ).flatMap((grupos) => grupos.flatMap((grupo) => grupo.hooks));
  const carpetaDeLosHooks = /^node "(\/.+)\/\.claude\/hooks\//.exec(ordenesDeClaude[0]?.command ?? '')?.[1];

  it('tiene un solo grupo, «arnes», con los cuatro eventos del adaptador', () => {
    expect(Object.keys(JSON.parse(texto) as object)).toEqual(['arnes']);
    expect(Object.keys(grupos).sort()).toEqual(['PostToolUse', 'PreToolUse', 'SessionStart', 'Stop']);
  });

  it('pone «command» directamente en los eventos sin matcher: agy ignora todo el fichero si no', () => {
    for (const evento of ['SessionStart', 'Stop']) {
      const [grupo, ...otros] = grupos[evento] ?? [];
      expect(otros).toEqual([]);
      expect(Object.keys(grupo ?? {})).toEqual(['command']);
    }
    for (const evento of ['PreToolUse', 'PostToolUse']) {
      const [grupo, ...otros] = grupos[evento] ?? [];
      expect(otros).toEqual([]);
      expect(grupo?.['matcher']).toBe('*');
      const [hook, ...demas] = (grupo?.['hooks'] ?? []) as Entrada[];
      expect(demas).toEqual([]);
      expect(Object.keys(hook ?? {}).sort()).toEqual(['command', 'timeout']);
    }
  });

  it('llama a un solo adaptador, el de la carpeta principal que carga los hooks de Claude Code', () => {
    for (const evento of ['SessionStart', 'PreToolUse', 'PostToolUse', 'Stop']) {
      expect(ordenes).toContain(`node "${String(carpetaDeLosHooks)}/scripts/arnes/agy/adaptador.ts" ${evento}`);
    }
    expect(ordenes).toHaveLength(4);
  });

  it('da a PreToolUse más tiempo que a exigir-check-push, porque agy deja pasar la herramienta si se acaba', () => {
    const preToolUse = grupos['PreToolUse']?.[0]?.['hooks'] as Entrada[];
    const delPush = ordenesDeClaude.find(({ command }) => command.includes('exigir-check-push'))?.timeout;
    expect(Number(preToolUse[0]?.['timeout'])).toBeGreaterThan(Number(delPush));
  });
});

describe('el adaptador de agy con los hooks del arnés', () => {
  it('SessionStart anuncia la fase y el área del carril', () => {
    const { principal, carril } = copiaConCarril();
    const respuesta = adaptar(principal, 'SessionStart', entrada('SessionStart', carril));
    expect(JSON.stringify(respuesta['injectSteps'])).toContain('fase «impl»');
  });

  it('deja escribir en el propio carril y niega escribir en otro carril (proteger-rutas)', () => {
    const { principal, carril, otro } = copiaConCarril();
    const propio = adaptar(
      principal,
      'PreToolUse',
      entrada('PreToolUse-write_file', carril, escribir(`${carril}/b.txt`)),
    );
    expect(propio).toEqual({ decision: 'allow' });
    const ajeno = adaptar(principal, 'PreToolUse', entrada('PreToolUse-write_file', carril, escribir(`${otro}/b.txt`)));
    expect(ajeno['decision']).toBe('deny');
  });

  it('niega escribir en otro carril con una orden de Bash (proteger-rutas)', () => {
    const { principal, carril, otro } = copiaConCarril();
    const respuesta = adaptar(
      principal,
      'PreToolUse',
      entrada('PreToolUse-run_command', carril, orden(`echo x > ${otro}/b.txt`)),
    );
    expect(respuesta['decision']).toBe('deny');
  });

  it('niega cambiar .agents/hooks.json con los hooks de ConfigChange (bloquear-config)', () => {
    const { principal, carril } = copiaConCarril();
    const respuesta = adaptar(
      principal,
      'PreToolUse',
      entrada('PreToolUse-write_file', carril, escribir('.agents/hooks.json')),
    );
    expect(respuesta['decision']).toBe('deny');
    expect(respuesta['reason']).toContain('Cambio de configuración');
  });

  it.each(['gh pr merge 12 --auto --rebase', 'gh pr review 12 --approve', 'gh api repos/o/r/rulesets -X POST'])(
    'niega «%s» sin lanzar los hooks',
    (texto) => {
      const { principal, carril } = copiaConCarril();
      const respuesta = adaptar(principal, 'PreToolUse', entrada('PreToolUse-run_command', carril, orden(texto)));
      expect(respuesta['decision']).toBe('deny');
      expect(respuesta['reason']).toContain('Orden prohibida con agy');
    },
  );

  it('PostToolUse pasa el aviso de relevo al modelo cuando el contexto de agy pasa de 145 k (vigilar-contexto)', () => {
    const { principal, carril } = copiaConCarril();
    const transcriptPath = transcriptDeAgy(principal, 150_000, 'Sigo.');
    const respuesta = adaptar(principal, 'PostToolUse', entrada('PostToolUse-read_file', carril, { transcriptPath }));
    expect(respuesta['overwriteResult']).toContain('Relevo: el contexto de esta conversación va por 150');
  });

  it('Stop no deja terminar un [RELEVO] con la nota incompleta y le dice qué falta (anotar-parada)', () => {
    const { principal, carril } = copiaConCarril();
    const transcriptPath = transcriptDeAgy(principal, 150_000, 'Paso el relevo. [RELEVO]');
    escribirFicheros(carril, { 'reports/relevo.md': '## Hecho\n\nPoco.\n' });
    const respuesta = adaptar(principal, 'Stop', entrada('Stop', carril, { transcriptPath }));
    expect(respuesta['decision']).toBe('continue');
    expect(respuesta['reason']).toContain('Estado comprobado');
  });

  it('Stop deja terminar por debajo del umbral', () => {
    const { principal, carril } = copiaConCarril();
    const transcriptPath = transcriptDeAgy(principal, 20_000, 'Hecho.');
    expect(adaptar(principal, 'Stop', entrada('Stop', carril, { transcriptPath }))).toEqual({});
  });

  it('avisa una sola vez a cada conversación de que vuelve Claude, si el orquestador dejó la marca', () => {
    const { principal, carril } = copiaConCarril();
    escribirFicheros(carril, { [MARCA_DE_VUELTA]: '' });
    const tras = (): Entrada => adaptar(principal, 'PostToolUse', entrada('PostToolUse-run_command', carril));
    expect(tras()['overwriteResult']).toContain(AVISO_DE_VUELTA_DE_CLAUDE);
    expect(JSON.stringify(tras())).not.toContain(AVISO_DE_VUELTA_DE_CLAUDE);
    expect(readFileSync(path.join(carril, MARCA_DE_VUELTA), 'utf8')).toBe('conversacion-agy\n');
  });

  it('falla cerrado: sin los ajustes de Claude Code, PreToolUse niega y Stop deja terminar', () => {
    const { principal, carril } = copiaConCarril();
    cpSync(path.join(principal, '.claude/settings.json'), path.join(principal, 'ajustes.bak'));
    spawnSync('rm', [path.join(principal, '.claude/settings.json')]);
    expect(existsSync(path.join(principal, '.claude/settings.json'))).toBe(false);
    expect(adaptar(principal, 'PreToolUse', entrada('PreToolUse-read_file', carril))['decision']).toBe('deny');
    expect(adaptar(principal, 'Stop', entrada('Stop', carril))).toEqual({});
  });

  it('niega un evento que no conoce', () => {
    const { principal, carril } = copiaConCarril();
    expect(adaptar(principal, 'PostInvocation', entrada('PostInvocation', carril))['decision']).toBe('deny');
  });
});
