import { describe, expect, it } from 'vitest';
import { estadoDeLosTickets } from '../../scripts/arnes/comun/estado-tickets.ts';
import type { CarrilAbierto } from '../../scripts/arnes/comun/estado-tickets.ts';
import type { Fase } from '../../scripts/arnes/comun/fases.ts';
import {
  BATERIA_PARAR,
  BATERIA_SIN_NUEVOS,
  elegirLanzamientos,
  llegadasDeLosTickets,
  modeloDeLaMarcha,
  politicaDeBateria,
  RELEVOS_SIN_AVANZAR_A_OPUS,
} from '../../scripts/arnes/orquestador/seleccion.ts';
import type { Candidato } from '../../scripts/arnes/orquestador/seleccion.ts';
import { repositorioCon } from './orquestador-de-prueba.ts';
import { carril } from './tickets-de-prueba.ts';
import type { Frontmatter } from './tickets-de-prueba.ts';

const FICHEROS = ['src/a.ts', 'src/b.ts', 'src/c.ts', 'docs/deuda-diseno.md'];

interface Escena {
  /** id → frontmatter de los tickets de origin/main. */
  readonly tickets: Readonly<Record<string, Frontmatter>>;
  /** id → epoch en el que llegó a main; sin él, no se sabe. */
  readonly llegadas?: Readonly<Record<string, number>>;
  readonly carriles?: readonly CarrilAbierto[];
  readonly fasesAbiertas?: readonly Fase[];
  readonly juguete?: boolean | undefined;
}

/** Lo que lanzaría una vuelta con esa escena: los ids de los que se lanzan, en orden, y de los que esperan a make juguete. */
function vuelta({ tickets, llegadas = {}, carriles = [], fasesAbiertas = [], juguete }: Escena): {
  lanzar: string[];
  porFase: string[];
} {
  const candidatos: Candidato[] = estadoDeLosTickets(repositorioCon(tickets, carriles, FICHEROS)).map(
    ({ ticket: delTicket, estado }) => ({
      ticket: delTicket,
      estado,
      llegada: llegadas[delTicket.id] ?? Number.POSITIVE_INFINITY,
    }),
  );
  const { lanzar, porFase } = elegirLanzamientos({ candidatos, fasesAbiertas, juguete, ficheros: FICHEROS });
  return { lanzar: lanzar.map(({ id }) => id), porFase: porFase.map(({ id }) => id) };
}

describe('elegirLanzamientos: qué tickets listos se lanzan y en qué orden', () => {
  it('lanza los listos; no los hechos, descartados ni bloqueados por una dependencia', () => {
    const { lanzar, porFase } = vuelta({
      juguete: true,
      tickets: {
        listo: {},
        hecho: { estado: 'hecho' },
        descartado: { estado: 'descartado' },
        espera: { depende: '[listo]' },
      },
    });
    expect(lanzar).toEqual(['listo']);
    expect(porFase).toEqual([]);
  });

  it('un ticket que ya tiene carril, con o sin PR, no se lanza', () => {
    const { lanzar } = vuelta({
      juguete: true,
      tickets: { enCurso: { toca: '[src/a.ts]' }, enRevision: { toca: '[src/b.ts]' }, libre: { toca: '[src/c.ts]' } },
      carriles: [carril('enCurso'), carril('enRevision', { pr: 12 })],
    });
    expect(lanzar).toEqual(['libre']);
  });

  it('primero los ARNES, aunque lleguen más tarde; después, el que lleva más tiempo en main', () => {
    const { lanzar } = vuelta({
      juguete: true,
      tickets: { nuevo: {}, viejo: {}, medio: {}, arnes: { area: 'ARNES' } },
      llegadas: { nuevo: 300, viejo: 100, medio: 200, arnes: 900 },
    });
    expect(lanzar).toEqual(['arnes', 'viejo', 'medio', 'nuevo']);
  });

  it('entre varios ARNES, el más antiguo; a igualdad de llegada, por id; sin llegada conocida, al final', () => {
    const { lanzar } = vuelta({
      juguete: true,
      tickets: { 'arnes-b': { area: 'ARNES' }, 'arnes-a': { area: 'ARNES' }, 'arnes-c': { area: 'ARNES' }, sin: {} },
      llegadas: { 'arnes-b': 100, 'arnes-a': 100, 'arnes-c': 50, sin: 10 },
    });
    expect(lanzar).toEqual(['arnes-c', 'arnes-a', 'arnes-b', 'sin']);
    expect(vuelta({ juguete: true, tickets: { z: {}, y: {} }, llegadas: { z: 5 } }).lanzar).toEqual(['z', 'y']);
  });

  it('sin tope de carriles: con make juguete en ✓ lanza todos los listos que no se solapan', () => {
    const tickets = Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f'].map((id) => [id, { toca: `[docs/${id}.md]` }]));
    expect(vuelta({ juguete: true, tickets }).lanzar).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('sin candidatos no lanza nada', () => {
    expect(vuelta({ tickets: {} })).toEqual({ lanzar: [], porFase: [] });
  });
});

describe('elegirLanzamientos: los solapes de «toca»', () => {
  it('un ticket que se solapa con un carril abierto, también uno ajeno, no se lanza', () => {
    const { lanzar, porFase } = vuelta({
      juguete: true,
      tickets: {
        ajeno: { toca: '[src/a.ts]' },
        solapado: { toca: '[src/a.ts]' },
        porLoCommiteado: { toca: '[src/b.ts]' },
        libre: { toca: '[src/c.ts]' },
      },
      carriles: [carril('ajeno'), carril('sinTicket', { commiteados: ['src/b.ts'] })],
    });
    expect(lanzar).toEqual(['libre']);
    expect(porFase).toEqual([]);
  });

  it('dos listos que se solapan entre sí: se lanza el primero en el orden y el otro espera a otra vuelta', () => {
    const tickets = { viejo: { toca: '[src/]' }, nuevo: { toca: '[src/a.ts]' }, otro: { toca: '[src/c.ts]' } };
    const { lanzar, porFase } = vuelta({ juguete: true, tickets, llegadas: { viejo: 1, nuevo: 2, otro: 3 } });
    expect(lanzar).toEqual(['viejo']);
    expect(porFase).toEqual([]);
    expect(vuelta({ juguete: true, tickets, llegadas: { viejo: 3, nuevo: 2, otro: 1 } }).lanzar).toEqual([
      'otro',
      'nuevo',
    ]);
  });

  it('los ficheros compartidos (docs/deuda-diseno.md) no son un solape', () => {
    const tickets = { uno: { toca: '[docs/deuda-diseno.md, src/a.ts]' }, dos: { toca: '[docs/deuda-diseno.md]' } };
    expect(vuelta({ juguete: true, tickets }).lanzar).toEqual(['dos', 'uno']);
  });
});

describe('elegirLanzamientos: dos de la misma fase, solo con make juguete', () => {
  const dosDeImpl = { primero: { area: 'MATE' }, segundo: { area: 'DIAG' } };
  const llegadas = { primero: 1, segundo: 2 };

  it('sin make juguete medido, o con ✗, lanza el primero y el segundo espera', () => {
    for (const juguete of [undefined, false]) {
      expect(vuelta({ tickets: dosDeImpl, llegadas, juguete })).toEqual({
        lanzar: ['primero'],
        porFase: ['segundo'],
      });
    }
  });

  it('con make juguete en ✓ se lanzan los dos', () => {
    expect(vuelta({ tickets: dosDeImpl, llegadas, juguete: true })).toEqual({
      lanzar: ['primero', 'segundo'],
      porFase: [],
    });
  });

  it('una fase con un carril abierto, también ajeno, cuenta como ocupada', () => {
    const tickets = { deImpl: {}, deSpecs: { fase: 'specs' } };
    expect(vuelta({ tickets, fasesAbiertas: ['impl'] })).toEqual({ lanzar: ['deSpecs'], porFase: ['deImpl'] });
    expect(vuelta({ tickets, fasesAbiertas: ['impl'], juguete: true }).lanzar).toEqual(['deImpl', 'deSpecs']);
  });

  it('tickets de fases distintas se lanzan a la vez, sin make juguete', () => {
    const tickets = { deSpecs: { fase: 'specs' }, deAceptacion: { fase: 'aceptacion' }, deImpl: {} };
    expect(vuelta({ tickets })).toEqual({ lanzar: ['deAceptacion', 'deImpl', 'deSpecs'], porFase: [] });
  });

  it('un ARNES que va antes ocupa la fase: el otro de impl espera', () => {
    const tickets = { 'arnes-uno': { area: 'ARNES' }, mate: {} };
    expect(vuelta({ tickets, llegadas: { 'arnes-uno': 9, mate: 1 } })).toEqual({
      lanzar: ['arnes-uno'],
      porFase: ['mate'],
    });
  });
});

describe('modeloDeLaMarcha: el modelo del campo y la subida a Opus', () => {
  const nuevo = { actual: undefined, sinAvanzar: 0 };

  it('el campo «modelo» del ticket manda, sea el que sea', () => {
    expect(modeloDeLaMarcha('opus', nuevo)).toBe('opus');
    expect(modeloDeLaMarcha('sonnet', nuevo)).toBe('sonnet');
  });

  it('el campo manda también tras relevos sin avanzar y con otro modelo en la sesión anterior', () => {
    expect(modeloDeLaMarcha('sonnet', { actual: 'opus', sinAvanzar: RELEVOS_SIN_AVANZAR_A_OPUS + 3 })).toBe('sonnet');
  });

  it('sin campo, Sonnet', () => {
    expect(modeloDeLaMarcha(undefined, nuevo)).toBe('sonnet');
    expect(modeloDeLaMarcha(undefined, { actual: 'sonnet', sinAvanzar: 1 })).toBe('sonnet');
  });

  it('sin campo, tras dos relevos sin avanzar sube a Opus', () => {
    expect(RELEVOS_SIN_AVANZAR_A_OPUS).toBe(2);
    expect(modeloDeLaMarcha(undefined, { actual: 'sonnet', sinAvanzar: 2 })).toBe('opus');
    expect(modeloDeLaMarcha(undefined, { actual: 'sonnet', sinAvanzar: 3 })).toBe('opus');
  });

  it('sin campo, un ticket que ya subió a Opus no baja, aunque avance', () => {
    expect(modeloDeLaMarcha(undefined, { actual: 'opus', sinAvanzar: 0 })).toBe('opus');
  });
});

describe('llegadasDeLosTickets', () => {
  const log = [
    '1794800000',
    '',
    'docs/tickets/nuevo.md',
    'docs/tickets/_plantilla.md',
    '',
    '1794700000',
    '',
    'docs/tickets/medio-con-guiones.md',
    'docs/tickets/subcarpeta/otro.md',
    'docs/tickets/notas.txt',
    '',
    '1794600000',
    '',
    'docs/tickets/viejo.md',
    'docs/tickets/nuevo.md',
  ].join('\n');

  it('cada ticket llega con la fecha del commit que lo añadió; si se añadió dos veces, vale la más antigua', () => {
    expect(llegadasDeLosTickets(log)).toEqual(
      new Map([
        ['nuevo', 1794600000],
        ['medio-con-guiones', 1794700000],
        ['viejo', 1794600000],
      ]),
    );
  });

  it('no cuenta la plantilla, lo que cuelga de otra carpeta ni lo que no es Markdown', () => {
    const ids = [...llegadasDeLosTickets(log).keys()];
    expect(ids).not.toContain('_plantilla');
    expect(ids).not.toContain('otro');
    expect(ids).not.toContain('notas');
  });

  it('un log vacío no da ninguna llegada', () => {
    expect(llegadasDeLosTickets('').size).toBe(0);
  });
});

describe('politicaDeBateria', () => {
  it('con cargador, o sin batería, todo normal, también con la batería casi vacía', () => {
    expect(politicaDeBateria(undefined)).toBe('normal');
    expect(politicaDeBateria({ porcentaje: 5, cargando: true })).toBe('normal');
    expect(politicaDeBateria({ porcentaje: 100, cargando: true })).toBe('normal');
  });

  it('sin cargador, ningún ticket nuevo por debajo del 30 %', () => {
    expect(BATERIA_SIN_NUEVOS).toBe(30);
    expect(politicaDeBateria({ porcentaje: 30, cargando: false })).toBe('normal');
    expect(politicaDeBateria({ porcentaje: 29, cargando: false })).toBe('sin-nuevos');
    expect(politicaDeBateria({ porcentaje: BATERIA_PARAR + 1, cargando: false })).toBe('sin-nuevos');
  });

  it('sin cargador, al 15 % o menos se paran las sesiones', () => {
    expect(BATERIA_PARAR).toBe(15);
    expect(politicaDeBateria({ porcentaje: 15, cargando: false })).toBe('parar');
    expect(politicaDeBateria({ porcentaje: 3, cargando: false })).toBe('parar');
  });
});
