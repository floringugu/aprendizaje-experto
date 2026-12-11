import type { ChildProcess } from 'node:child_process';
import { chmodSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { entornoDelHijo } from '../../scripts/arnes/orquestador/cuentas.ts';
import {
  CUENTA_DE_GITHUB,
  lanzarClaude,
  leerBateria,
  sondear,
  tokensDeLosHijos,
} from '../../scripts/arnes/orquestador/procesos.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('CUENTA_DE_GITHUB', () => {
  it('es la cuenta de los hijos, sin permisos de administrador, y nunca la del dueño (CLAUDE.md, «Prohibido»)', () => {
    expect(CUENTA_DE_GITHUB).toBe('floringugu757-lgtm');
    expect(CUENTA_DE_GITHUB).not.toBe('floringugu');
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
      { alVerSesion: () => undefined, alLanzar: () => undefined },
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
    await lanzarClaude(
      { directorio, argumentos: [], entorno, stream },
      { alVerSesion: () => undefined, alLanzar: () => undefined },
    );
    const guardadas = readFileSync(stream, 'utf8').trimEnd().split('\n');
    expect(guardadas).toHaveLength(BIEN.length);
    guardadas.forEach((guardada, indice) => {
      const [hora, evento] = guardada.split('\t');
      expect(Number.isNaN(Date.parse(hora ?? ''))).toBe(false);
      expect(JSON.parse(evento ?? '')).toEqual(BIEN[indice]);
    });
    expect(readFileSync(`${stream}.err`, 'utf8')).toBe('ruido de stderr\n');
  });

  it('avisa del session_id una sola vez, en cuanto llega, y del proceso que lanza', async () => {
    const falso = claudeFalso(BIEN);
    const { directorio, stream, entorno } = lanzamiento(falso);
    const sesiones: string[] = [];
    const procesos: ChildProcess[] = [];
    await lanzarClaude(
      { directorio, argumentos: [], entorno, stream },
      { alVerSesion: (sesion) => sesiones.push(sesion), alLanzar: (proceso) => procesos.push(proceso) },
    );
    expect(sesiones).toEqual(['sesion-1']);
    expect(procesos).toHaveLength(1);
    expect(procesos[0]?.pid).toBeTypeOf('number');
  });

  it('devuelve lo que dice el stream: la sesión y, si la hay, la causa del corte', async () => {
    const aviso = { alVerSesion: () => undefined, alLanzar: () => undefined };
    const bien = lanzamiento(claudeFalso(BIEN));
    expect(await lanzarClaude({ ...bien, argumentos: [] }, aviso)).toEqual({
      sesion: 'sesion-1',
      fallo: undefined,
    });
    const cortada = lanzamiento(claudeFalso(LIMITE));
    expect(await lanzarClaude({ ...cortada, argumentos: [] }, aviso)).toEqual({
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
