import type { ChildProcess } from 'node:child_process';
import { chmodSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { entornoDelHijo } from '../../scripts/arnes/orquestador/cuentas.ts';
import {
  CUENTA_DE_GITHUB,
  lanzarClaude,
  leerBateria,
  sondear,
  tokensDeLosHijos,
  usarLaCuentaDeGitHubDeClaude,
} from '../../scripts/arnes/orquestador/procesos.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('CUENTA_DE_GITHUB', () => {
  it('es la cuenta de los hijos, sin permisos de administrador, y nunca la del dueño (CLAUDE.md, «Prohibido»)', () => {
    expect(CUENTA_DE_GITHUB).toBe('floringugu757-lgtm');
    expect(CUENTA_DE_GITHUB).not.toBe('floringugu');
  });
});

describe('usarLaCuentaDeGitHubDeClaude', () => {
  // Un «gh» falso en el PATH: anota sus argumentos y contesta con el token y el código que se le den.
  function ghFalso(token: string, codigo: number): string {
    const raiz = directorioTemporal();
    const gh = `#!/bin/sh\nprintf '%s\\n' "$@" > "${raiz}/argumentos"\necho "${token}"\nexit ${String(codigo)}\n`;
    escribirFicheros(raiz, { 'bin/gh': gh });
    chmodSync(path.join(raiz, 'bin', 'gh'), 0o755);
    vi.stubEnv('PATH', `${path.join(raiz, 'bin')}:/usr/bin:/bin`);
    return raiz;
  }

  it('con GH_TOKEN puesto, lo respeta y no pregunta a gh', () => {
    const raiz = ghFalso('del-llavero', 0);
    vi.stubEnv('GH_TOKEN', 'de-claude');
    expect(usarLaCuentaDeGitHubDeClaude()).toBe(true);
    expect(process.env['GH_TOKEN']).toBe('de-claude');
    expect(existsSync(path.join(raiz, 'argumentos'))).toBe(false);
  });

  it.each(['', undefined])('sin GH_TOKEN (%j), pone el token de la cuenta de Claude del llavero de gh', (valor) => {
    const raiz = ghFalso('del-llavero', 0);
    vi.stubEnv('GH_TOKEN', valor);
    expect(usarLaCuentaDeGitHubDeClaude()).toBe(true);
    expect(process.env['GH_TOKEN']).toBe('del-llavero');
    expect(readFileSync(path.join(raiz, 'argumentos'), 'utf8').trimEnd().split('\n')).toEqual([
      'auth',
      'token',
      '--user',
      CUENTA_DE_GITHUB,
    ]);
  });

  it('si gh no tiene el token, devuelve false y dice cómo dárselo', () => {
    ghFalso('', 1);
    vi.stubEnv('GH_TOKEN', '');
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(usarLaCuentaDeGitHubDeClaude()).toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('gh auth login'));
    expect(process.env['GH_TOKEN']).toBe('');
  });
});

describe('tokensDeLosHijos', () => {
  it('sin la carpeta de tokens no hay cuentas', () => {
    expect(tokensDeLosHijos(path.join(directorioTemporal(), 'no-existe'))).toEqual(new Map());
  });

  it('lee el token de cada cuenta, sin los saltos de línea, en el orden de las cuentas', () => {
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, {
      'oauth-token-2': 'segundo\n',
      'oauth-token': '  primero  \n',
      'oauth-token.anterior': 'viejo\n',
      'LEEME.txt': 'no es una cuenta\n',
    });
    expect([...tokensDeLosHijos(carpeta)]).toEqual([
      ['oauth-token', 'primero'],
      ['oauth-token-2', 'segundo'],
    ]);
  });
});

describe('leerBateria', () => {
  it('sin la carpeta de la fuente de alimentación, o sin ninguna BAT, no hay batería', () => {
    const carpeta = directorioTemporal();
    expect(leerBateria(path.join(carpeta, 'no-existe'))).toBeUndefined();
    escribirFicheros(carpeta, { 'AC/online': '1\n' });
    expect(leerBateria(carpeta)).toBeUndefined();
  });

  it('descargándose da el porcentaje y que no está cargando', () => {
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, { 'AC/online': '0\n', 'BAT0/capacity': '42\n', 'BAT0/status': 'Discharging\n' });
    expect(leerBateria(carpeta)).toEqual({ porcentaje: 42, cargando: false });
  });

  it.each(['Charging', 'Full', 'Not charging'])('con el estado «%s» cuenta como cargando', (estado) => {
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, { 'BAT1/capacity': '90\n', 'BAT1/status': `${estado}\n` });
    expect(leerBateria(carpeta)).toEqual({ porcentaje: 90, cargando: true });
  });
});

// Un «claude» falso en el PATH: anota lo que recibe y contesta lo que diga `respuesta`.
const CLAUDE_FALSO = `#!/bin/sh
printf '%s\\n' "$@" > "$FAKE_SALIDA/argumentos"
env > "$FAKE_SALIDA/entorno"
pwd > "$FAKE_SALIDA/directorio"
echo "ruido de stderr" >&2
cat "$FAKE_SALIDA/respuesta"
`;

interface Falso {
  readonly bin: string;
  readonly salida: string;
}

function claudeFalso(respuesta: readonly object[]): Falso {
  const raiz = directorioTemporal();
  const lineas = respuesta.map((evento) => JSON.stringify(evento)).join('\n');
  escribirFicheros(raiz, { 'bin/claude': CLAUDE_FALSO, 'salida/respuesta': `${lineas}\n` });
  chmodSync(path.join(raiz, 'bin', 'claude'), 0o755);
  return { bin: path.join(raiz, 'bin'), salida: path.join(raiz, 'salida') };
}

function visto(falso: Falso, fichero: string): string[] {
  return readFileSync(path.join(falso.salida, fichero), 'utf8').trimEnd().split('\n');
}

const CON_SESION = { session_id: 'sesion-1' };
const BIEN = [
  { type: 'system', subtype: 'init', ...CON_SESION },
  { type: 'assistant', ...CON_SESION },
  { type: 'result', subtype: 'success', is_error: false, ...CON_SESION },
];
const LIMITE = [
  { type: 'system', subtype: 'init', ...CON_SESION },
  { type: 'result', subtype: 'success', is_error: true, result: "You've hit your 5-hour limit", ...CON_SESION },
];

describe('lanzarClaude', () => {
  function lanzamiento(falso: Falso): { directorio: string; stream: string; entorno: NodeJS.ProcessEnv } {
    const directorio = directorioTemporal();
    const entorno = entornoDelHijo(
      { PATH: `${falso.bin}:/usr/bin:/bin`, FAKE_SALIDA: falso.salida, CLAUDECODE: '1' },
      'token-del-hijo',
    );
    return { directorio, stream: path.join(directorio, 'stream.tsv'), entorno };
  }

  it('lanza claude en el directorio, con los argumentos y el stream-json, y con el entorno que se le da', async () => {
    vi.stubEnv('VARIABLE_DEL_ORQUESTADOR', 'no pasa');
    const falso = claudeFalso(BIEN);
    const { directorio, stream, entorno } = lanzamiento(falso);
    await lanzarClaude(
      { directorio, argumentos: ['-p', 'haz esto', '--model', 'sonnet'], entorno, stream },
      () => undefined,
      new Set(),
    );
    expect(visto(falso, 'argumentos')).toEqual([
      '-p',
      'haz esto',
      '--model',
      'sonnet',
      '--output-format',
      'stream-json',
      '--verbose',
    ]);
    expect(visto(falso, 'directorio')).toEqual([directorio]);
    const delHijo = visto(falso, 'entorno');
    expect(delHijo).toContain('CLAUDE_CODE_OAUTH_TOKEN=token-del-hijo');
    expect(delHijo.some((linea) => linea.startsWith('VARIABLE_DEL_ORQUESTADOR='))).toBe(false);
    expect(delHijo.some((linea) => linea.startsWith('CLAUDECODE='))).toBe(false);
  });

  it('guarda el stream con la hora de cada evento delante, y lo que dice claude por stderr, en «.err»', async () => {
    const falso = claudeFalso(BIEN);
    const { directorio, stream, entorno } = lanzamiento(falso);
    await lanzarClaude({ directorio, argumentos: [], entorno, stream }, () => undefined, new Set());
    const guardadas = readFileSync(stream, 'utf8').trimEnd().split('\n');
    expect(guardadas).toHaveLength(BIEN.length);
    guardadas.forEach((guardada, indice) => {
      const [hora, evento] = guardada.split('\t');
      expect(Number.isNaN(Date.parse(hora ?? ''))).toBe(false);
      expect(JSON.parse(evento ?? '')).toEqual(BIEN[indice]);
    });
    expect(readFileSync(`${stream}.err`, 'utf8')).toBe('ruido de stderr\n');
  });

  it('avisa del session_id una sola vez, en cuanto llega, con el proceso en `procesos` mientras corre', async () => {
    const falso = claudeFalso(BIEN);
    const { directorio, stream, entorno } = lanzamiento(falso);
    const sesiones: string[] = [];
    const procesos = new Set<ChildProcess>();
    const corriendo: ChildProcess[] = [];
    await lanzarClaude(
      { directorio, argumentos: [], entorno, stream },
      (sesion) => {
        sesiones.push(sesion);
        corriendo.push(...procesos);
      },
      procesos,
    );
    expect(sesiones).toEqual(['sesion-1']);
    expect(corriendo).toHaveLength(1);
    expect(corriendo[0]?.pid).toBeTypeOf('number');
    expect(procesos.size).toBe(0);
  });

  it('si algo falla mientras corre, el proceso sale de `procesos` igualmente', async () => {
    const { directorio, stream, entorno } = lanzamiento(claudeFalso(BIEN));
    const procesos = new Set<ChildProcess>();
    const fallar = (): void => {
      throw new Error('falla al ver la sesión');
    };
    await expect(lanzarClaude({ directorio, argumentos: [], entorno, stream }, fallar, procesos)).rejects.toThrow(
      'falla al ver la sesión',
    );
    expect(procesos.size).toBe(0);
  });

  it('devuelve lo que dice el stream: la sesión y, si la hay, la causa del corte', async () => {
    const bien = lanzamiento(claudeFalso(BIEN));
    expect(await lanzarClaude({ ...bien, argumentos: [] }, () => undefined, new Set())).toEqual({
      sesion: 'sesion-1',
      fallo: undefined,
    });
    const cortada = lanzamiento(claudeFalso(LIMITE));
    expect(await lanzarClaude({ ...cortada, argumentos: [] }, () => undefined, new Set())).toEqual({
      sesion: 'sesion-1',
      fallo: { tipo: 'limite', reinicio: undefined },
    });
  });
});

describe('sondear', () => {
  function conClaudeFalso(respuesta: readonly object[]): Falso {
    const falso = claudeFalso(respuesta);
    vi.stubEnv('PATH', `${falso.bin}:/usr/bin:/bin`);
    vi.stubEnv('FAKE_SALIDA', falso.salida);
    return falso;
  }

  it('pregunta «Responde solo: ok» a Haiku en el directorio, con el token de la cuenta y sin el entorno de Claude Code', async () => {
    vi.stubEnv('CLAUDECODE', '1');
    const falso = conClaudeFalso(BIEN);
    const directorio = directorioTemporal();
    await sondear('token-sonda', directorio);
    expect(visto(falso, 'argumentos')).toEqual([
      '-p',
      'Responde solo: ok',
      '--model',
      'haiku',
      '--output-format',
      'stream-json',
      '--verbose',
    ]);
    expect(visto(falso, 'directorio')).toEqual([directorio]);
    const delHijo = visto(falso, 'entorno');
    expect(delHijo).toContain('CLAUDE_CODE_OAUTH_TOKEN=token-sonda');
    expect(delHijo.some((linea) => linea.startsWith('CLAUDECODE='))).toBe(false);
  });

  it('una cuenta que responde no tiene fallo; una agotada dice que llegó al límite', async () => {
    conClaudeFalso(BIEN);
    expect(await sondear('t', directorioTemporal())).toEqual({ sesion: 'sesion-1', fallo: undefined });
    conClaudeFalso(LIMITE);
    expect(await sondear('t', directorioTemporal())).toEqual({
      sesion: 'sesion-1',
      fallo: { tipo: 'limite', reinicio: undefined },
    });
  });

  it('una cuenta que el servicio rechaza lo dice como fallo de la cuenta', async () => {
    conClaudeFalso([
      { type: 'system', subtype: 'init', ...CON_SESION },
      {
        type: 'result',
        subtype: 'success',
        is_error: true,
        result: 'Your organization has disabled Claude subscription access',
        ...CON_SESION,
      },
    ]);
    expect(await sondear('t', directorioTemporal())).toMatchObject({ fallo: { tipo: 'cuenta' } });
  });

  it('un claude que no dice nada no deja la sonda colgada: sin sesión ni fallo', async () => {
    conClaudeFalso([]);
    expect(await sondear('t', directorioTemporal())).toEqual({ sesion: undefined, fallo: undefined });
  });
});
