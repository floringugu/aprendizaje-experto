// Los hooks se cargan desde la carpeta principal, también en una conversación de carril (docs/plan.md
// §5): .claude/settings.json los nombra por su ruta absoluta. Un hook cargado desde allí escribe en
// los registros de la carpeta principal y mira el checkout de la conversación, el carril.
import { spawnSync } from 'node:child_process';
import { cpSync, readdirSync, readFileSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RUTA_AJUSTES_LOCALES } from '../../scripts/arnes/comun/ajustes-locales.ts';
import { git } from '../../scripts/arnes/comun/git.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';
import { leerRegistro } from '../../scripts/arnes/comun/registro-stop.ts';
import { escribirFicheros, gitEn, repositorioConWorktree } from './temporal.ts';

const CARPETA_DE_HOOKS = '.claude/hooks';

/** La entrada que Claude Code le pasa a un hook, con el cwd de la conversación. session_id va aparte. */
type EntradaDeHook = Readonly<Record<string, unknown>> & { readonly cwd: string };

interface AjustesDeHooks {
  readonly hooks: Readonly<Record<string, readonly { readonly hooks: readonly { readonly command: string }[] }[]>>;
}

describe('.claude/settings.json', () => {
  const texto = readFileSync(path.join(RAIZ, '.claude/settings.json'), 'utf8');
  const { hooks } = JSON.parse(texto) as AjustesDeHooks;
  const rutas = Object.values(hooks)
    .flat()
    .flatMap((grupo) => grupo.hooks.map(({ command }) => /^node "([^"]+)"$/.exec(command)?.[1] ?? command));

  it('no nombra $CLAUDE_PROJECT_DIR, que en un carril es el carril', () => {
    expect(texto).not.toContain('CLAUDE_PROJECT_DIR');
  });

  it('carga todos los hooks desde una sola carpeta, por su ruta absoluta', () => {
    expect([...new Set(rutas.map((ruta) => path.dirname(ruta)))]).toEqual([
      expect.stringMatching(/^\/.+\/\.claude\/hooks$/),
    ]);
  });

  it('carga cada hook de .claude/hooks/ una vez', () => {
    expect(rutas.map((ruta) => path.basename(ruta)).sort()).toEqual(
      readdirSync(path.join(RAIZ, CARPETA_DE_HOOKS)).sort(),
    );
  });
});

describe('un hook de la carpeta principal en una conversación de carril', () => {
  /**
   * Una carpeta principal con una copia del arnés de este checkout y su carril «pasos», en la rama
   * aceptacion/MATE/pasos, aunque sus ajustes digan specs y DIAG. La carpeta principal no tiene
   * ajustes: su fase es impl, sin área. El carril no tiene hooks: sale del commit de la carpeta
   * principal, que no los lleva.
   */
  function principalConCarril(): { principal: string; carril: string } {
    const { principal, worktree } = repositorioConWorktree((carpeta) => `${path.basename(carpeta)}-pasos`);
    for (const ruta of [CARPETA_DE_HOOKS, 'scripts/arnes', 'package.json']) {
      cpSync(path.join(RAIZ, ruta), path.join(principal, ruta), { recursive: true });
    }
    symlinkSync(path.join(RAIZ, 'node_modules'), path.join(principal, 'node_modules'));
    gitEn(worktree, ['switch', '--quiet', '-c', 'aceptacion/MATE/pasos']);
    escribirFicheros(worktree, {
      [RUTA_AJUSTES_LOCALES]: JSON.stringify({ env: { ARNES_FASE: 'specs', ARNES_AREA: 'DIAG' } }),
    });
    return { principal, carril: worktree };
  }

  /** Ejecuta el hook `nombre` de la carpeta principal como Claude Code: la entrada por stdin, desde su cwd. */
  function ejecutar(principal: string, nombre: string, entrada: EntradaDeHook): string {
    const hook = path.join(principal, CARPETA_DE_HOOKS, `${nombre}.ts`);
    const { status, stdout, stderr } = spawnSync('node', [hook], {
      cwd: entrada.cwd,
      input: JSON.stringify({ session_id: 'en-el-carril', ...entrada }),
      encoding: 'utf8',
    });
    expect(status, stderr).toBe(0);
    return stdout;
  }

  it('anota en el registro de la carpeta principal, con la fase, el área y el carril de la conversación', () => {
    const { principal, carril } = principalConCarril();
    ejecutar(principal, 'anotar-parada', { cwd: carril, last_assistant_message: 'Hecho.' });
    expect(leerRegistro(principal)).toEqual([
      expect.objectContaining({ sesion: 'en-el-carril', fase: 'aceptacion', areaEnCurso: 'MATE', carril: 'pasos' }),
    ]);
    expect(leerRegistro(carril)).toEqual([]);
  });

  it('anuncia la fase y el área del carril, no las de la carpeta principal', () => {
    const { principal, carril } = principalConCarril();
    const salida = JSON.parse(ejecutar(principal, 'anunciar-fase', { cwd: carril })) as {
      hookSpecificOutput: { additionalContext: string };
    };
    expect(salida.hookSpecificOutput.additionalContext).toContain('en la fase «aceptacion»');
    expect(salida.hookSpecificOutput.additionalContext).toContain(`(la de su checkout, ${carril}): MATE.`);
    expect(salida.hookSpecificOutput.additionalContext).toContain('salen del nombre de la rama del carril');
  });

  it('el aviso de inicio en el carril y el de entrar en él desde la carpeta principal dicen la misma fase', () => {
    const { principal, carril } = principalConCarril();
    const avisos = [
      ejecutar(principal, 'anunciar-fase', { cwd: carril }),
      ejecutar(principal, 'anunciar-carril', {
        cwd: principal,
        tool_name: 'EnterWorktree',
        tool_input: { path: carril },
      }),
    ].map((salida) => (JSON.parse(salida) as { systemMessage: string }).systemMessage);
    for (const aviso of avisos) {
      expect(aviso).toMatch(/fase aceptacion .*área en curso: MATE/);
    }
  });

  it('frena según el checkout de la conversación: el carril se escribe a sí mismo, y la carpeta principal no lo escribe', () => {
    const { principal, carril } = principalConCarril();
    const escribirEnElCarril = (desde: string): string =>
      ejecutar(principal, 'proteger-rutas', {
        cwd: desde,
        tool_name: 'Write',
        tool_input: { file_path: path.join(carril, 'src/a.ts'), content: '' },
      });
    expect(escribirEnElCarril(carril)).toBe('');
    expect(escribirEnElCarril(principal)).toContain('"permissionDecision":"deny"');
  });

  /** Transcript con el contexto por encima del umbral de relevo (145 k). */
  function escribirTranscriptDeRelevo(carpeta: string): string {
    const ruta = path.join(carpeta, 'transcript.jsonl');
    escribirFicheros(carpeta, {
      'transcript.jsonl': JSON.stringify({
        type: 'assistant',
        message: { usage: { input_tokens: 150_000, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } },
      }),
    });
    return ruta;
  }

  function notaCompleta(commit: string): string {
    return [
      '## Hecho\n\nPaso 1.',
      '## Falta\n\nPaso 2.',
      '## Paso siguiente\n\nAbrir PR.',
      '## Leer primero\n\n- `CLAUDE.md:53`',
      '## Búsquedas\n\nNinguna más.',
      `## Estado comprobado\n\nÚltimo commit ${commit}; make check en verde.`,
      '## No hace falta releer\n\n`docs/plan.md`.',
    ].join('\n\n');
  }

  it('anotar-parada rechaza el primer [RELEVO] con nota incompleta y acepta el segundo anotándolo', () => {
    const { principal, carril } = principalConCarril();
    const transcript = escribirTranscriptDeRelevo(principal);
    escribirFicheros(carril, { 'reports/relevo.md': '## Hecho\n\nSolo esto.\n' });

    const primera = JSON.parse(
      ejecutar(principal, 'anotar-parada', {
        cwd: carril,
        transcript_path: transcript,
        last_assistant_message: 'Paso el relevo. [RELEVO]',
      }),
    ) as { decision?: string; reason?: string };
    expect(primera.decision).toBe('block');
    expect(primera.reason).toContain('falta el apartado «Estado comprobado»');

    const segunda = JSON.parse(
      ejecutar(principal, 'anotar-parada', {
        cwd: carril,
        transcript_path: transcript,
        last_assistant_message: 'Vuelvo a parar. [RELEVO]',
      }),
    ) as { decision?: string; systemMessage?: string };
    expect(segunda.decision).toBeUndefined();
    expect(segunda.systemMessage).toContain('nota de relevo incompleta');

    expect(leerRegistro(principal)).toEqual([
      expect.objectContaining({ sesion: 'en-el-carril', resultado: 'relevo-bloqueo' }),
      expect.objectContaining({ sesion: 'en-el-carril', resultado: 'relevo', notaIncompleta: true }),
    ]);
  });

  it('anotar-parada acepta [RELEVO] a la primera cuando la nota está completa', () => {
    const { principal, carril } = principalConCarril();
    const transcript = escribirTranscriptDeRelevo(principal);
    const head = git(carril, ['rev-parse', '--short', 'HEAD']).salida.trim();
    escribirFicheros(carril, { 'reports/relevo.md': notaCompleta(head) });

    const salida = JSON.parse(
      ejecutar(principal, 'anotar-parada', {
        cwd: carril,
        transcript_path: transcript,
        last_assistant_message: 'Nota lista. [RELEVO]',
      }),
    ) as { decision?: string; systemMessage?: string };
    expect(salida.decision).toBeUndefined();
    expect(salida.systemMessage).not.toContain('incompleta');
    const [anotada] = leerRegistro(principal);
    expect(anotada).toMatchObject({ sesion: 'en-el-carril', resultado: 'relevo' });
    expect(anotada?.notaIncompleta).toBeUndefined();
  });

  it('anotar-parada acepta [RELEVO] como completo si se arregla la nota tras el primer bloqueo', () => {
    const { principal, carril } = principalConCarril();
    const transcript = escribirTranscriptDeRelevo(principal);
    const head = git(carril, ['rev-parse', '--short', 'HEAD']).salida.trim();
    escribirFicheros(carril, { 'reports/relevo.md': '## Hecho\n\nIncompleta.\n' });

    const primera = JSON.parse(
      ejecutar(principal, 'anotar-parada', {
        cwd: carril,
        transcript_path: transcript,
        last_assistant_message: 'Primer intento. [RELEVO]',
      }),
    ) as { decision?: string };
    expect(primera.decision).toBe('block');

    escribirFicheros(carril, { 'reports/relevo.md': notaCompleta(head) });
    const segunda = JSON.parse(
      ejecutar(principal, 'anotar-parada', {
        cwd: carril,
        transcript_path: transcript,
        stop_hook_active: true,
        last_assistant_message: 'Nota completada. [RELEVO]',
      }),
    ) as { decision?: string; systemMessage?: string };
    expect(segunda.decision).toBeUndefined();
    expect(segunda.systemMessage).not.toContain('incompleta');
    const registro = leerRegistro(principal);
    expect(registro).toEqual([
      expect.objectContaining({ sesion: 'en-el-carril', resultado: 'relevo-bloqueo' }),
      expect.objectContaining({ sesion: 'en-el-carril', resultado: 'relevo' }),
    ]);
    expect(registro[1]?.notaIncompleta).toBeUndefined();
  });
});
