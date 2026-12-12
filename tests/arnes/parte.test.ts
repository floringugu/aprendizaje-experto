// El parte del día (scripts/arnes/orquestador/parte.ts): funciones puras, sin red ni disco. Los streams de
// prueba tienen la forma de los reales de «claude -p --output-format stream-json --verbose»: una línea por
// evento, con la hora y un tabulador delante.
import { describe, expect, it } from 'vitest';
import type { Anotacion } from '../../scripts/arnes/comun/diario-noche.ts';
import type { EntradaDeLaCola } from '../../scripts/arnes/orquestador/cola.ts';
import {
  cuotaDelStream,
  desdeCuando,
  gastoDelStream,
  listosNuevos,
  SIN_PARTE_ANTERIOR_MS,
  streamsDesde,
  textoDelParte,
  ultimoStreamDeCadaCuenta,
} from '../../scripts/arnes/orquestador/parte.ts';
import type { CarrilDelParte, CuotaDeCuenta, DatosDelParte } from '../../scripts/arnes/orquestador/parte.ts';

type Evento = Record<string, unknown>;

function linea(evento: Evento): string {
  return `2026-12-11T02:00:00.000Z\t${JSON.stringify({ session_id: 'sesion-1', ...evento })}`;
}

function resultado(modelUsage: unknown): string {
  return linea({ type: 'result', subtype: 'success', is_error: false, modelUsage });
}

function limite(unifiedWindows: unknown): string {
  return linea({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', unifiedWindows } });
}

function stream(...lineas: string[]): string {
  return [linea({ type: 'system', subtype: 'init' }), ...lineas].join('\n');
}

const AHORA = new Date('2026-12-12T10:00:00.000Z');
const VACIO: DatosDelParte = {
  ahora: AHORA,
  desde: new Date('2026-12-11T10:00:00.000Z'),
  fusionados: [],
  carriles: [],
  listos: [],
  pendientes: [],
  gastos: [],
  cuotas: [],
};

/** El texto del parte con estos cambios sobre un parte vacío, en líneas. */
function parte(cambios: Partial<DatosDelParte>): string[] {
  return textoDelParte({ ...VACIO, ...cambios }).split('\n');
}

describe('desdeCuando', () => {
  it('con parte anterior, la fecha de ese parte; sin él, 24 horas antes de ahora', () => {
    expect(desdeCuando('2026-12-11T08:30:00.000Z', AHORA)).toEqual(new Date('2026-12-11T08:30:00.000Z'));
    expect(SIN_PARTE_ANTERIOR_MS).toBe(24 * 60 * 60 * 1000);
    expect(desdeCuando(undefined, AHORA)).toEqual(new Date('2026-12-11T10:00:00.000Z'));
  });
});

describe('gastoDelStream', () => {
  it('suma el costUSD de cada modelo del modelUsage del result', () => {
    const texto = stream(resultado({ 'claude-sonnet-5-5': { costUSD: 0.5 }, 'claude-haiku-4-5': { costUSD: 0.25 } }));
    expect(gastoDelStream(texto)).toBeCloseTo(0.75);
  });

  it('cuenta solo el último result del stream', () => {
    const texto = stream(resultado({ m: { costUSD: 3 } }), resultado({ m: { costUSD: 0.5 } }));
    expect(gastoDelStream(texto)).toBeCloseTo(0.5);
  });

  it('sin result, o con un stream vacío, gasta 0', () => {
    expect(gastoDelStream(stream(limite({})))).toBe(0);
    expect(gastoDelStream('')).toBe(0);
  });

  it('un result sin modelUsage, o sin costUSD numérico, cuenta 0 y no rompe la suma', () => {
    expect(gastoDelStream(stream(linea({ type: 'result' })))).toBe(0);
    expect(gastoDelStream(stream(resultado({ m: { costUSD: 'mucho' } })))).toBe(0);
    expect(gastoDelStream(stream(resultado({ roto: null, bueno: { costUSD: 2 }, otro: {} })))).toBeCloseTo(2);
    expect(gastoDelStream(stream(resultado('nada')))).toBe(0);
  });

  it('salta las líneas rotas o cortadas, y lee las que no llevan la hora delante', () => {
    const cortada = linea({ type: 'result', modelUsage: { m: { costUSD: 9 } } }).slice(0, 60);
    const sinHora = JSON.stringify({ type: 'result', modelUsage: { m: { costUSD: 1.5 } } });
    expect(gastoDelStream([stream(resultado({ m: { costUSD: 1.5 } })), 'no es json', cortada].join('\n'))).toBeCloseTo(
      1.5,
    );
    expect(gastoDelStream(`${sinHora}\n{"type":"res`)).toBeCloseTo(1.5);
  });
});

describe('cuotaDelStream', () => {
  const VENTANAS = {
    five_hour: { utilization: 0.09, resetsAt: 1794715800, status: 'allowed' },
    seven_day: { utilization: 0.52, resetsAt: 1794736800, status: 'allowed' },
  };

  it('lee cada ventana de unifiedWindows, con su utilization y su resetsAt', () => {
    expect(cuotaDelStream(stream(limite(VENTANAS)))).toEqual({
      five_hour: { utilization: 0.09, resetsAt: 1794715800 },
      seven_day: { utilization: 0.52, resetsAt: 1794736800 },
    });
  });

  it('toma el último rate_limit_event del stream', () => {
    const antes = limite({ five_hour: { utilization: 0.02, resetsAt: 1 } });
    const despues = limite({ five_hour: { utilization: 0.4, resetsAt: 2 } });
    expect(cuotaDelStream(stream(antes, despues, resultado({})))).toEqual({
      five_hour: { utilization: 0.4, resetsAt: 2 },
    });
  });

  it('sin rate_limit_event o sin unifiedWindows no hay ventanas, y una línea rota no impide leer las demás', () => {
    const sinVentanas = linea({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed' } });
    expect(cuotaDelStream(stream(resultado({})))).toEqual({});
    expect(cuotaDelStream('')).toEqual({});
    expect(cuotaDelStream(stream(sinVentanas))).toEqual({});
    expect(cuotaDelStream(`${stream(limite(VENTANAS))}\n{"type":"rate_limit_ev`)).toHaveProperty('five_hour');
  });

  it('salta la ventana sin utilization numérica, y un resetsAt que no es un número queda sin fijar', () => {
    const malas = { five_hour: { utilization: '9 %' }, seven_day: { utilization: 0.1, resetsAt: 'luego' } };
    expect(cuotaDelStream(stream(limite(malas)))).toEqual({ seven_day: { utilization: 0.1, resetsAt: undefined } });
  });
});

describe('streamsDesde y ultimoStreamDeCadaCuenta', () => {
  const sesion = (fecha: string, ticket: string, cuenta: string): Anotacion => ({
    ...{ fecha, tipo: 'sesion', ticket, reanudada: false, modelo: 'sonnet', cuenta },
    stream: `/streams/${ticket}-${fecha.slice(0, 10)}.tsv`,
  });
  const preparacion = (fecha: string, ticket: string, cuenta: string): Anotacion => ({
    ...{ fecha, tipo: 'preparacion', ticket, cuenta },
    stream: `/streams/${ticket}-duda.tsv`,
  });
  const DIARIO: Anotacion[] = [
    { fecha: '2026-12-10T08:00:00.000Z', tipo: 'inicio' },
    sesion('2026-12-10T09:00:00.000Z', 'viejo', 'oauth-token'),
    sesion('2026-12-11T12:00:00.000Z', 'uno', 'oauth-token'),
    { fecha: '2026-12-11T13:00:00.000Z', tipo: 'decision', ticket: 'uno', accion: { tipo: 'sesion-nueva' } },
    preparacion('2026-12-11T14:00:00.000Z', 'uno', 'oauth-token-2'),
    { fecha: '2026-12-11T15:00:00.000Z', tipo: 'aviso', ticket: 'uno', texto: 'algo' },
    sesion('2026-12-11T16:00:00.000Z', 'dos', 'oauth-token'),
    { fecha: '2026-12-11T17:00:00.000Z', tipo: 'fin', motivo: 'prueba' },
  ];
  const ticketsDesde = (desde: string): string[] => streamsDesde(DIARIO, new Date(desde)).map(({ ticket }) => ticket);

  it('streamsDesde: las sesiones y las preparaciones desde la fecha, con su ticket y su stream, en orden', () => {
    expect(streamsDesde(DIARIO, new Date('2026-12-11T00:00:00.000Z'))).toEqual([
      { ticket: 'uno', stream: '/streams/uno-2026-12-11.tsv' },
      { ticket: 'uno', stream: '/streams/uno-duda.tsv' },
      { ticket: 'dos', stream: '/streams/dos-2026-12-11.tsv' },
    ]);
  });

  it('streamsDesde: cuenta la anotación hecha justo en la fecha, y no las anteriores', () => {
    expect(ticketsDesde('2026-12-11T12:00:00.000Z')).toEqual(['uno', 'uno', 'dos']);
    expect(ticketsDesde('2026-12-11T12:00:00.001Z')).toEqual(['uno', 'dos']);
    expect(ticketsDesde('2026-12-12T00:00:00.000Z')).toEqual([]);
    expect(streamsDesde([], new Date(0))).toEqual([]);
  });

  it('ultimoStreamDeCadaCuenta: el stream de sesión más reciente de cada cuenta; el de una preparación no cuenta', () => {
    // La preparación de «oauth-token-2» sale de «--output-format json»: sin «rate_limit_event», sin cuota.
    expect([...ultimoStreamDeCadaCuenta(DIARIO)]).toEqual([['oauth-token', '/streams/dos-2026-12-11.tsv']]);
  });

  it('ultimoStreamDeCadaCuenta: una preparación posterior a la sesión de la misma cuenta no la sustituye', () => {
    const diario = [
      sesion('2026-12-11T12:00:00.000Z', 'uno', 'oauth-token'),
      preparacion('2026-12-11T14:00:00.000Z', 'uno', 'oauth-token'),
    ];
    expect([...ultimoStreamDeCadaCuenta(diario)]).toEqual([['oauth-token', '/streams/uno-2026-12-11.tsv']]);
  });

  it('ultimoStreamDeCadaCuenta: sin sesiones no hay ninguna cuenta, aunque haya preparaciones', () => {
    expect(ultimoStreamDeCadaCuenta([preparacion('2026-12-11T14:00:00.000Z', 'uno', 'oauth-token')]).size).toBe(0);
    expect(ultimoStreamDeCadaCuenta([{ fecha: '2026-12-10T08:00:00.000Z', tipo: 'inicio' }]).size).toBe(0);
  });
});

describe('listosNuevos', () => {
  it('sin parte anterior, todos los listos, en una lista nueva', () => {
    const listos = ['a', 'b'];
    expect(listosNuevos(listos, undefined)).toEqual(['a', 'b']);
    expect(listosNuevos(listos, undefined)).not.toBe(listos);
  });

  it('con parte anterior, los que no estaban listos entonces; si no había ninguno, todos', () => {
    expect(listosNuevos(['a', 'b', 'c'], ['b'])).toEqual(['a', 'c']);
    expect(listosNuevos(['a'], ['a'])).toEqual([]);
    expect(listosNuevos(['a', 'b'], [])).toEqual(['a', 'b']);
  });
});

describe('textoDelParte: las secciones', () => {
  const TITULOS = [
    'PR fusionados:',
    'Carriles abiertos:',
    'Tickets que han quedado listos:',
    'La cola:',
    'Gasto por ticket (dólares equivalentes):',
    'Cuota de cada cuenta:',
  ];

  /** Las líneas de la sección: lo que va tras su título, hasta la línea en blanco. */
  function seccionDe(lineas: readonly string[], titulo: string): string[] {
    const resto = lineas.slice(lineas.indexOf(titulo) + 1);
    const fin = resto.indexOf('');
    return fin === -1 ? resto : resto.slice(0, fin);
  }

  it('empieza diciendo de cuándo es el parte y desde cuándo mira', () => {
    expect(parte({})[0]).toMatch(/^Parte del .+, desde el .+\.$/);
  });

  it('lleva las seis secciones, en orden, y cada una vacía dice «nada»', () => {
    const lineas = parte({});
    const posiciones = TITULOS.map((titulo) => lineas.indexOf(titulo));
    expect(posiciones).toEqual(posiciones.toSorted((a, b) => a - b));
    expect(posiciones).not.toContain(-1);
    for (const titulo of TITULOS) expect(seccionDe(lineas, titulo)).toEqual(['  nada']);
  });

  it('PR fusionados y tickets listos: cada uno en su línea, el PR con su número y su título', () => {
    const fusionados = [
      { numero: 12, titulo: 'feat(arnes): la cola del dueño' },
      { numero: 13, titulo: 'fix: un detalle' },
    ];
    const lineas = parte({ fusionados, listos: ['uno', 'dos'] });
    expect(seccionDe(lineas, 'PR fusionados:')).toEqual([
      '  #12 feat(arnes): la cola del dueño',
      '  #13 fix: un detalle',
    ]);
    expect(seccionDe(lineas, 'Tickets que han quedado listos:')).toEqual(['  uno', '  dos']);
  });
});

describe('textoDelParte: los carriles', () => {
  const carril = (cambios: Partial<CarrilDelParte>): CarrilDelParte => ({
    ...{ nombre: 'mi-carril', pr: undefined, commiteados: 0, propio: undefined },
    ...cambios,
  });
  const carriles = (...lista: CarrilDelParte[]): string[] => parte({ carriles: lista });

  it('un carril sin PR dice cuántos ficheros lleva commiteados; con PR, su número; si no es del orquestador, lo dice', () => {
    expect(carriles(carril({ commiteados: 3 }))).toContain(
      '  mi-carril: sin PR, 3 ficheros commiteados; no es del orquestador',
    );
    expect(carriles(carril({ pr: 7 }))).toContain('  mi-carril: PR #7; no es del orquestador');
  });

  it('un carril del orquestador en marcha lo dice', () => {
    const propio = { situacion: 'en-marcha' } as const;
    expect(carriles(carril({ pr: 7, propio }))).toContain('  mi-carril: PR #7; en marcha');
  });

  it('un carril del orquestador en la cola dice su motivo, o que no lo tiene', () => {
    const conMotivo = { situacion: 'cola', motivo: 'espera tu respuesta a una duda' } as const;
    const sinMotivo = { situacion: 'cola' } as const;
    expect(carriles(carril({ pr: 2, propio: conMotivo }))).toContain(
      '  mi-carril: PR #2; en la cola: espera tu respuesta a una duda',
    );
    expect(carriles(carril({ pr: 2, propio: sinMotivo }))).toContain('  mi-carril: PR #2; en la cola: sin motivo');
  });

  it('cada carril va en su línea', () => {
    expect(carriles(carril({ nombre: 'a', pr: 1 }), carril({ nombre: 'b', pr: 2 }))).toEqual(
      expect.arrayContaining(['  a: PR #1; no es del orquestador', '  b: PR #2; no es del orquestador']),
    );
  });
});

describe('textoDelParte: la cola y el gasto', () => {
  const entrada = (cambios: Partial<EntradaDeLaCola>): EntradaDeLaCola => ({
    ...{ fecha: '2026-12-12T07:00:00.000Z', tipo: 'entra', id: 'c1', ticket: 'uno', clase: 'duda', texto: '¿A o B?' },
    ...cambios,
  });

  it('La cola: cada entrada pendiente con su clase, su ticket y lo que lleva esperando', () => {
    const texto = parte({ pendientes: [entrada({}), entrada({ id: 'c2', clase: 'fallo' })] }).join('\n');
    expect(texto).toContain('  c1 · duda · uno · espera desde hace 3 h\n    ¿A o B?');
    expect(texto).toContain('  c2 · fallo · uno · espera desde hace 3 h\n    ¿A o B?');
  });

  it('La cola: una duda preparada enseña su pregunta y sus opciones, con la recomendada', () => {
    const opciones = [
      { texto: 'En el ticket', porque: 'es lo de CLAUDE.md', fuente: 'CLAUDE.md:30' },
      { texto: 'En el plan', porque: 'queda a la vista', fuente: 'docs/plan.md:12' },
    ];
    const pregunta = { pregunta: '¿Dónde se apunta?', opciones };
    const texto = parte({ pendientes: [entrada({ pregunta })] }).join('\n');
    expect(texto).toContain('¿Dónde se apunta?');
    expect(texto).toContain('1. En el ticket (recomendada). Por qué: es lo de CLAUDE.md. Fuente: CLAUDE.md:30.');
    expect(texto).toContain('2. En el plan. Por qué: queda a la vista. Fuente: docs/plan.md:12.');
  });

  it('Gasto: suma por ticket los gastos de cada sesión, del mayor al menor, con el total', () => {
    const gastos = [
      { ticket: 'a', usd: 1 },
      { ticket: 'b', usd: 2.5 },
      { ticket: 'a', usd: 0.5 },
    ];
    const lineas = parte({ gastos });
    const inicio = lineas.indexOf('Gasto por ticket (dólares equivalentes):');
    expect(lineas.slice(inicio + 1, inicio + 4)).toEqual(['  b: 2.50 $', '  a: 1.50 $', '  total: 4.00 $']);
  });
});

describe('textoDelParte: la cuota de cada cuenta', () => {
  const ventana = (utilization: number, resetsAt?: number): { utilization: number; resetsAt: number | undefined } => ({
    utilization,
    resetsAt,
  });
  /** La línea de la cuota de una cuenta «oauth-token» con ese estado y esas ventanas. */
  const cuota = (cambios: Partial<CuotaDeCuenta>): string | undefined =>
    parte({ cuotas: [{ ...{ cuenta: 'oauth-token', estado: undefined, ventanas: {} }, ...cambios }] }).find((linea) =>
      linea.startsWith('  oauth-token:'),
    );

  it('una cuenta disponible enseña cada ventana con lo usado, en porcentaje redondeado, y cuándo vuelve', () => {
    const ventanas = { five_hour: ventana(0.09, 1794715800), seven_day: ventana(1) };
    expect(cuota({ ventanas })).toMatch(
      /^ {2}oauth-token: disponible; five_hour 9 % \(vuelve el .+\), seven_day 100 %$/,
    );
  });

  it('una cuenta sin ventanas medidas dice «sin medida»', () => {
    expect(cuota({})).toBe('  oauth-token: disponible; sin medida');
  });

  it('una cuenta agotada dice hasta cuándo, si aún no ha pasado; si ya pasó, vuelve a salir como disponible', () => {
    expect(cuota({ estado: { agotadaHasta: '2026-12-12T14:00:00.000Z' } })).toMatch(/agotada hasta el .+; sin medida$/);
    expect(cuota({ estado: { agotadaHasta: '2026-12-12T09:00:00.000Z' } })).toBe(
      '  oauth-token: disponible; sin medida',
    );
  });

  it('una cuenta caída dice por qué, y eso pesa más que estar agotada', () => {
    const estado = { caida: 'la organización la ha cortado', agotadaHasta: '2026-12-12T14:00:00.000Z' };
    expect(cuota({ estado, ventanas: { five_hour: ventana(0.2) } })).toBe(
      '  oauth-token: caída (la organización la ha cortado); five_hour 20 %',
    );
  });
});
