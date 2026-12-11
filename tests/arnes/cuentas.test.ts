import { describe, expect, it } from 'vitest';
import {
  agotada,
  AGOTADA_SIN_REINICIO_MS,
  cuentasDeLosHijos,
  cuentasDisponibles,
  entornoDelHijo,
  sinCuentaDisponible,
} from '../../scripts/arnes/orquestador/cuentas.ts';
import type { EstadosDeCuentas } from '../../scripts/arnes/orquestador/cuentas.ts';

const AHORA = new Date('2026-12-11T20:00:00Z');
const MAS_TARDE = '2026-12-11T22:00:00.000Z';
const MUCHO_MAS_TARDE = '2026-12-12T03:00:00.000Z';
const YA_PASADO = '2026-12-11T19:00:00.000Z';

const CUENTAS = ['oauth-token', 'oauth-token-2', 'oauth-token-3'];

describe('cuentasDeLosHijos', () => {
  it('son los ficheros «oauth-token» y «oauth-token-N», en orden numérico; los demás no son cuentas', () => {
    const ficheros = [
      'oauth-token-10',
      'oauth-token-3',
      'notas.txt',
      'oauth-token.anterior',
      'oauth-token',
      'oauth-token-2',
    ];
    expect(cuentasDeLosHijos(ficheros)).toEqual(['oauth-token', 'oauth-token-2', 'oauth-token-3', 'oauth-token-10']);
    expect(cuentasDeLosHijos(['LEEME', 'oauth-token-x'])).toEqual([]);
  });
});

describe('cuentasDisponibles', () => {
  const sinEstado: EstadosDeCuentas = {};

  it('con todas libres da todas, en orden', () => {
    expect(cuentasDisponibles(CUENTAS, sinEstado, { ahora: AHORA })).toEqual(CUENTAS);
  });

  it('salta la agotada hasta una hora futura, y la vuelve a dar cuando esa hora ya pasó', () => {
    const estados = { 'oauth-token': { agotadaHasta: MAS_TARDE }, 'oauth-token-2': { agotadaHasta: YA_PASADO } };
    expect(cuentasDisponibles(CUENTAS, estados, { ahora: AHORA })).toEqual(['oauth-token-2', 'oauth-token-3']);
    expect(cuentasDisponibles(CUENTAS, estados, { ahora: new Date(MAS_TARDE) })).toEqual(CUENTAS);
  });

  it('salta la cuenta caída, aunque no esté agotada ni lo estuviera ya', () => {
    const estados = {
      'oauth-token-2': { caida: 'organización cortada' },
      'oauth-token-3': { caida: 'x', agotadaHasta: YA_PASADO },
    };
    expect(cuentasDisponibles(CUENTAS, estados, { ahora: AHORA })).toEqual(['oauth-token']);
  });

  it('empieza por la preferida (la de la última sesión del ticket) si está disponible', () => {
    expect(cuentasDisponibles(CUENTAS, sinEstado, { ahora: AHORA, preferida: 'oauth-token-2' })).toEqual([
      'oauth-token-2',
      'oauth-token',
      'oauth-token-3',
    ]);
  });

  it('con la preferida en su límite, cambia de cuenta: sigue con la otra', () => {
    const estados = { 'oauth-token': agotada(new Date(MAS_TARDE), AHORA) };
    expect(
      cuentasDisponibles(['oauth-token', 'oauth-token-2'], estados, { ahora: AHORA, preferida: 'oauth-token' }),
    ).toEqual(['oauth-token-2']);
  });

  it('una preferida que no es una cuenta, o está caída, no se cuela', () => {
    const estados = { 'oauth-token': { caida: 'x' } };
    expect(cuentasDisponibles(CUENTAS, estados, { ahora: AHORA, preferida: 'oauth-token' })).toEqual(CUENTAS.slice(1));
    expect(cuentasDisponibles(CUENTAS, sinEstado, { ahora: AHORA, preferida: 'otra' })).toEqual(CUENTAS);
  });

  it('sin cuentas no da ninguna', () => {
    expect(cuentasDisponibles([], sinEstado, { ahora: AHORA })).toEqual([]);
  });
});

describe('agotada', () => {
  it('la cuenta que llega a su límite queda agotada hasta el reinicio que dice el stream', () => {
    expect(agotada(new Date(MAS_TARDE), AHORA)).toEqual({ agotadaHasta: MAS_TARDE });
  });

  it('sin reinicio en el stream, queda agotada una hora', () => {
    expect(AGOTADA_SIN_REINICIO_MS).toBe(60 * 60 * 1000);
    expect(agotada(undefined, AHORA)).toEqual({ agotadaHasta: '2026-12-11T21:00:00.000Z' });
  });
});

describe('sinCuentaDisponible', () => {
  it('con todas agotadas, espera al reinicio más cercano', () => {
    const estados = {
      'oauth-token': { agotadaHasta: MUCHO_MAS_TARDE },
      'oauth-token-2': { agotadaHasta: MAS_TARDE },
    };
    expect(sinCuentaDisponible(['oauth-token', 'oauth-token-2'], estados)).toEqual({
      tipo: 'esperar',
      hasta: new Date(MAS_TARDE),
    });
  });

  it('una cuenta caída no cuenta para esperar: se espera a la que solo está agotada', () => {
    const estados = {
      'oauth-token': { caida: 'cortada', agotadaHasta: '2026-12-11T20:30:00.000Z' },
      'oauth-token-2': { agotadaHasta: MUCHO_MAS_TARDE },
    };
    expect(sinCuentaDisponible(['oauth-token', 'oauth-token-2'], estados)).toEqual({
      tipo: 'esperar',
      hasta: new Date(MUCHO_MAS_TARDE),
    });
  });

  it('con todas caídas no hay nada que esperar: el ticket va a la cola del dueño', () => {
    const estados = { 'oauth-token': { caida: 'a' }, 'oauth-token-2': { caida: 'b' } };
    expect(sinCuentaDisponible(['oauth-token', 'oauth-token-2'], estados)).toEqual({ tipo: 'sin-cuentas' });
  });

  it('sin cuentas, o sin ninguna agotada, tampoco: «sin-cuentas»', () => {
    expect(sinCuentaDisponible([], {})).toEqual({ tipo: 'sin-cuentas' });
    expect(sinCuentaDisponible(['oauth-token'], {})).toEqual({ tipo: 'sin-cuentas' });
  });
});

describe('entornoDelHijo', () => {
  const sesionDeClaude: NodeJS.ProcessEnv = {
    CLAUDECODE: '1',
    CLAUDE_CODE_ENTRYPOINT: 'cli',
    CLAUDE_CODE_SESSION_ID: 'sesion-del-dueno',
    CLAUDE_CODE_OAUTH_TOKEN: 'token-del-dueno',
    ANTHROPIC_API_KEY: 'clave-de-api',
    PATH: '/usr/bin:/bin',
    HOME: '/home/hijo',
  };

  it('quita las variables de la sesión de Claude que lo lanza y la clave de la API', () => {
    const entorno = entornoDelHijo(sesionDeClaude, 'token-de-la-cuenta');
    expect(Object.keys(entorno).filter((clave) => clave.startsWith('CLAUDE_CODE_'))).toEqual([
      'CLAUDE_CODE_OAUTH_TOKEN',
      'CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS',
    ]);
    expect(entorno).not.toHaveProperty('CLAUDECODE');
    expect(entorno).not.toHaveProperty('ANTHROPIC_API_KEY');
  });

  it('pone el token de la cuenta, no el de la sesión que lo lanza', () => {
    expect(entornoDelHijo(sesionDeClaude, 'token-de-la-cuenta')['CLAUDE_CODE_OAUTH_TOKEN']).toBe('token-de-la-cuenta');
  });

  it('quita el tope de 10 minutos a lo que corre en segundo plano', () => {
    expect(entornoDelHijo({}, 'token')['CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS']).toBe('0');
  });

  it('conserva el resto del entorno, como PATH y HOME, y no cambia el original', () => {
    const entorno = entornoDelHijo(sesionDeClaude, 'token-de-la-cuenta');
    expect(entorno['PATH']).toBe('/usr/bin:/bin');
    expect(entorno['HOME']).toBe('/home/hijo');
    expect(sesionDeClaude['CLAUDECODE']).toBe('1');
    expect(sesionDeClaude['CLAUDE_CODE_OAUTH_TOKEN']).toBe('token-del-dueno');
  });
});
