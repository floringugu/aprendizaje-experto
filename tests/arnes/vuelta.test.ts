import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CarrilAbierto } from '../../scripts/arnes/comun/estado-tickets.ts';
import type { UsoDeAgy } from '../../scripts/arnes/orquestador/agy.ts';
import { agotada } from '../../scripts/arnes/orquestador/cuentas.ts';
import { abrirAlmacen, conCuenta, ESTADO_VACIO } from '../../scripts/arnes/orquestador/estado.ts';
import type { EstadoDelOrquestador } from '../../scripts/arnes/orquestador/estado.ts';
import type { Lanzamientos } from '../../scripts/arnes/orquestador/seleccion.ts';
import {
  fasesAbiertas,
  planDeLaVuelta,
  propiosEnLaCola,
  propiosEnMarcha,
  textoEnSeco,
  ticketRecienAbierto,
} from '../../scripts/arnes/orquestador/vuelta.ts';
import { estadoCon, propio, repositorioCon } from './orquestador-de-prueba.ts';
import { directorioTemporal } from './temporal.ts';
import { carril, situacion, ticket } from './tickets-de-prueba.ts';
import type { Frontmatter } from './tickets-de-prueba.ts';

const COMMIT = 'abc1234def5678';
const OTRO_COMMIT = '9999999aaaaaaa';
const FICHEROS = ['src/a.ts', 'src/b.ts', 'src/c.ts'];

interface Escena {
  readonly tickets: Readonly<Record<string, Frontmatter>>;
  readonly estado?: EstadoDelOrquestador;
  readonly carriles?: readonly CarrilAbierto[];
  readonly llegadas?: Readonly<Record<string, number>>;
  readonly commit?: string;
}

/** Lo que lanzaría la vuelta con esa escena, por ids. */
function plan({ tickets, estado = ESTADO_VACIO, carriles = [], llegadas = {}, commit = COMMIT }: Escena): {
  lanzar: string[];
  porFase: string[];
} {
  const medidas = { commit, llegadas: new Map(Object.entries(llegadas)) };
  const { lanzar, porFase } = planDeLaVuelta(repositorioCon(tickets, carriles, FICHEROS), estado, medidas);
  return { lanzar: lanzar.map(({ id }) => id), porFase: porFase.map(({ id }) => id) };
}

describe('planDeLaVuelta: qué lanza', () => {
  it('lanza los tickets listos de origin/main, primero los ARNES y después los de llegada más antigua', () => {
    const tickets = { nuevo: {}, viejo: {}, 'arnes-uno': { area: 'ARNES' }, sinLlegada: {} };
    const llegadas = { nuevo: 200, viejo: 100, 'arnes-uno': 300 };
    const estado = estadoCon({ juguete: { commit: COMMIT, ok: true } });
    expect(plan({ tickets, llegadas, estado }).lanzar).toEqual(['arnes-uno', 'viejo', 'nuevo', 'sinLlegada']);
  });

  it('no lanza un ticket que ya tiene carril, con o sin PR', () => {
    const tickets = { conCarril: { toca: '[src/a.ts]' }, conPr: { toca: '[src/b.ts]' }, libre: { toca: '[src/c.ts]' } };
    const carriles = [carril('conCarril'), carril('conPr', { pr: 8 })];
    const estado = estadoCon({ juguete: { commit: COMMIT, ok: true } });
    expect(plan({ tickets, carriles, estado }).lanzar).toEqual(['libre']);
  });

  it('no lanza un ticket que el orquestador ya lleva, en marcha o en la cola, aunque su carril aún no se vea', () => {
    const tickets = { enMarcha: {}, enCola: {}, libre: {} };
    const estado = estadoCon({
      tickets: [propio('enMarcha'), propio('enCola', { situacion: 'cola', motivo: 'espera al dueño' })],
      juguete: { commit: COMMIT, ok: true },
    });
    expect(plan({ tickets, estado }).lanzar).toEqual(['libre']);
  });

  it('no lanza un ticket vetado con este origin/main: su carril no se pudo abrir; si main cambia, lo reintenta', () => {
    const tickets = { vetado: {}, libre: {} };
    const estado = estadoCon({ vetados: { vetado: COMMIT }, juguete: { commit: OTRO_COMMIT, ok: true } });
    expect(plan({ tickets, estado, commit: COMMIT }).lanzar).toEqual(['libre']);
    expect(plan({ tickets, estado, commit: OTRO_COMMIT }).lanzar).toEqual(['libre', 'vetado']);
  });

  it('no lanza uno que se solapa con un carril abierto, también uno que no abrió el orquestador', () => {
    const tickets = { ajeno: { toca: '[src/a.ts]' }, solapado: { toca: '[src/a.ts]' }, libre: { toca: '[src/b.ts]' } };
    const estado = estadoCon({ juguete: { commit: COMMIT, ok: true } });
    expect(plan({ tickets, estado, carriles: [carril('ajeno')] }).lanzar).toEqual(['libre']);
  });
});

describe('planDeLaVuelta: make juguete y las fases abiertas', () => {
  const dosDeImpl = { primero: { area: 'MATE' }, segundo: { area: 'DIAG' } };
  const llegadas = { primero: 1, segundo: 2 };

  it('«make juguete» vale solo si se midió sobre este mismo commit, y con ✓', () => {
    const medido = (commit: string, ok: boolean): EstadoDelOrquestador => estadoCon({ juguete: { commit, ok } });
    expect(plan({ tickets: dosDeImpl, llegadas, estado: medido(COMMIT, true) })).toEqual({
      lanzar: ['primero', 'segundo'],
      porFase: [],
    });
    const esperan = { lanzar: ['primero'], porFase: ['segundo'] };
    expect(plan({ tickets: dosDeImpl, llegadas, estado: medido(COMMIT, false) })).toEqual(esperan);
    expect(plan({ tickets: dosDeImpl, llegadas, estado: medido(OTRO_COMMIT, true) })).toEqual(esperan);
    expect(plan({ tickets: dosDeImpl, llegadas })).toEqual(esperan);
  });

  it('la fase de un carril abierto, también ajeno, cuenta como ocupada: su ticket espera a «make juguete»', () => {
    const tickets = { deImpl: {}, deSpecs: { fase: 'specs' } };
    const ajeno = carril('ajeno', { rama: 'impl/MATE/ajeno' });
    expect(plan({ tickets, carriles: [ajeno] })).toEqual({ lanzar: ['deSpecs'], porFase: ['deImpl'] });
  });
});

describe('fasesAbiertas', () => {
  it('son las de las ramas de los carriles abiertos; sin rama, o con una que no sigue el formato, no cuenta', () => {
    const carriles = [
      carril('a', { rama: 'specs/MATE/a' }),
      carril('b', { rama: 'impl/ARNES/b-2' }),
      carril('c', { rama: undefined }),
      carril('d', { rama: 'rama-rara' }),
    ];
    expect(fasesAbiertas(situacion({ carriles }))).toEqual(['specs', 'impl']);
  });
});

describe('lo que lleva el orquestador: solo sus carriles', () => {
  const estado = estadoCon({
    tickets: [
      propio('uno'),
      propio('dos', { situacion: 'cola', motivo: 'espera' }),
      propio('tres', { situacion: 'cola' }),
      propio('cuatro'),
    ],
  });

  it('retira, si GitHub los ha fusionado, solo los de la cola; no los ajenos ni los que están en marcha', () => {
    expect(propiosEnLaCola(estado).map(({ id }) => id)).toEqual(['dos', 'tres']);
  });

  it('al arrancar reanuda solo los que estaban en marcha, no los de la cola ni los ajenos', () => {
    expect(propiosEnMarcha(estado).map(({ id }) => id)).toEqual(['uno', 'cuatro']);
    expect(propiosEnMarcha(ESTADO_VACIO)).toEqual([]);
    expect(propiosEnLaCola(ESTADO_VACIO)).toEqual([]);
  });

  it('un ticket recién abierto se apunta en marcha, con el modelo de su primera sesión y sin relevos', () => {
    const base = {
      id: 'x',
      fase: 'impl',
      relevos: 0,
      reanudaciones: 0,
      revisiones: 0,
      sinAvanzar: 0,
      situacion: 'en-marcha',
    };
    expect(ticketRecienAbierto(ticket('x'))).toEqual({ ...base, modelo: 'sonnet' });
    expect(ticketRecienAbierto(ticket('x', { modelo: 'opus', fase: 'specs' }))).toEqual({
      ...base,
      fase: 'specs',
      modelo: 'opus',
    });
  });
});

describe('textoEnSeco', () => {
  const AHORA = new Date('2026-12-11T20:00:00Z');
  const lanzamientos: Lanzamientos = {
    lanzar: [ticket('uno', { modelo: 'opus' }), ticket('dos', { area: 'ARNES' })],
    porFase: [ticket('tres', { area: 'DIAG' })],
  };

  it('dice qué lanzaría, en qué orden, con qué modelo y con qué cuenta (la primera que no está agotada)', () => {
    const estado = conCuenta(estadoCon({ tickets: [propio('cuatro')] }), 'oauth-token', agotada(undefined, AHORA));
    const cuentas = ['oauth-token', 'oauth-token-2'];
    expect(textoEnSeco(lanzamientos, estado, { cuentas, ahora: AHORA })).toBe(
      [
        'Cuentas de los hijos: oauth-token, oauth-token-2.',
        'Lanzaría (2):',
        '  1. uno (impl/MATE): opus, esfuerzo high, cuenta oauth-token-2',
        '  2. dos (impl/ARNES): sonnet, esfuerzo high, cuenta oauth-token-2',
        'Esperan a «make juguete» (su fase ya tiene carril; sin pasar: supongo ✗):',
        '  tres (impl/DIAG)',
        'Tickets propios: cuatro (en-marcha).',
      ].join('\n'),
    );
  });

  it('sin cuentas lo dice, y sin tickets que esperen no enseña esa sección', () => {
    const texto = textoEnSeco({ lanzar: lanzamientos.lanzar, porFase: [] }, ESTADO_VACIO, {
      cuentas: [],
      ahora: AHORA,
    });
    expect(texto).toContain('Cuentas de los hijos: ninguna.');
    expect(texto).toContain('cuenta ninguna disponible');
    expect(texto).not.toContain('Esperan');
    expect(texto).toContain('Tickets propios: ninguno.');
  });

  it('dice qué midió «make juguete» y sobre qué commit', () => {
    const conMedida = (ok: boolean): string =>
      textoEnSeco(lanzamientos, estadoCon({ juguete: { commit: COMMIT, ok } }), {
        cuentas: ['oauth-token'],
        ahora: AHORA,
      });
    expect(conMedida(true)).toContain('la última medida, sobre abc1234, dio ✓');
    expect(conMedida(false)).toContain('la última medida, sobre abc1234, dio ✗');
  });

  it('sin cuenta de Claude disponible, dice agy con su modelo y grupo (Gemini y, si se agota, Claude y GPT)', () => {
    const gemini: UsoDeAgy = {
      gemini: [{ id: 'gemini-5h', restante: 0.8, reinicio: undefined }],
      terceros: [{ id: '3p-5h', restante: 1, reinicio: undefined }],
    };
    const soloTerceros: UsoDeAgy = {
      gemini: [{ id: 'gemini-5h', restante: 0.01, reinicio: new Date('2026-12-11T22:00:00Z') }],
      terceros: [{ id: '3p-5h', restante: 0.9, reinicio: undefined }],
    };
    const agotado: UsoDeAgy = {
      gemini: [{ id: 'gemini-5h', restante: 0.01, reinicio: new Date('2026-12-11T22:00:00Z') }],
      terceros: [{ id: '3p-5h', restante: 0.01, reinicio: new Date('2026-12-11T23:00:00Z') }],
    };
    const estado = conCuenta(ESTADO_VACIO, 'oauth-token', agotada(undefined, AHORA));
    const conGemini = textoEnSeco(lanzamientos, estado, { cuentas: ['oauth-token'], ahora: AHORA, usoAgy: gemini });
    expect(conGemini).toContain('1. uno (impl/MATE): agy (gemini-4-neon-high, grupo Gemini Models)');
    expect(conGemini).toContain('2. dos (impl/ARNES): agy (gemini-4-carbon-medium, grupo Gemini Models)');

    const conTerceros = textoEnSeco(lanzamientos, estado, {
      cuentas: ['oauth-token'],
      ahora: AHORA,
      usoAgy: soloTerceros,
    });
    expect(conTerceros).toContain('1. uno (impl/MATE): agy (claude-opus-5-5-high, grupo Claude and GPT models)');
    expect(conTerceros).toContain('2. dos (impl/ARNES): agy (claude-sonnet-5-5-medium, grupo Claude and GPT models)');

    const sinCuota = textoEnSeco(lanzamientos, estado, { cuentas: ['oauth-token'], ahora: AHORA, usoAgy: agotado });
    expect(sinCuota).toContain('cuenta ninguna disponible');
    expect(sinCuota).not.toContain('agy');

    // Con una cuenta de Claude disponible, nunca usa agy aunque tenga cuota.
    const conClaude = textoEnSeco(lanzamientos, ESTADO_VACIO, {
      cuentas: ['oauth-token'],
      ahora: AHORA,
      usoAgy: gemini,
    });
    expect(conClaude).toContain('cuenta oauth-token');
    expect(conClaude).not.toContain('agy');
  });
});

describe('el modo en seco no abre nada', () => {
  it('lee el estado, decide y cuenta lo que lanzaría sin escribir en la carpeta del orquestador', () => {
    const carpeta = directorioTemporal();
    const rutaDelEstado = path.join(carpeta, 'estado.json');
    writeFileSync(rutaDelEstado, JSON.stringify(estadoCon({ tickets: [propio('ajeno-a-la-vuelta')] })));
    const antes = readFileSync(rutaDelEstado, 'utf8');

    const almacen = abrirAlmacen(carpeta, false);
    const estado = almacen.leer();
    const { lanzar } = planDeLaVuelta(situacion({ tickets: [ticket('uno')], ficheros: FICHEROS }), estado, {
      commit: COMMIT,
      llegadas: new Map(),
    });
    expect(lanzar.map(({ id }) => id)).toEqual(['uno']);
    textoEnSeco({ lanzar, porFase: [] }, estado, { cuentas: ['oauth-token'], ahora: new Date() });
    almacen.cambiar((actual) => ({ ...actual, vetados: { uno: COMMIT } }));
    almacen.entrar({ ticket: 'uno', clase: 'fallo', texto: 'prueba' });
    almacen.anotarEnLaCola({ tipo: 'cerrada', ticket: 'uno' });

    expect(readdirSync(carpeta)).toEqual(['estado.json']);
    expect(readFileSync(rutaDelEstado, 'utf8')).toBe(antes);
  });
});
