// Las dudas de un carril en la cola del dueño (scripts/arnes/orquestador/dudas.ts): la petición y los
// argumentos del Opus que prepara la pregunta, cómo se lee su salida, qué dudas tiene un carril y cómo
// entran en la cola. «claude» no se lanza: prepararConClaude se sustituye por un doble.
// (tests/arnes/dudas.test.ts es de otra cosa: las dudas de «make tickets».)
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { leerDiario } from '../../scripts/arnes/comun/diario-noche.ts';
import type { Pregunta } from '../../scripts/arnes/orquestador/cola.ts';
import { colaDe, leerCola } from '../../scripts/arnes/orquestador/cola.ts';
import {
  argumentosDeLaPreparacion,
  dudasDelCarril,
  ESQUEMA_DE_LA_PREGUNTA,
  leerPregunta,
  meterLasDudas,
  peticionDeLaDuda,
  preguntaDeLaSalida,
  ticketDelCarril,
  TOPE_DE_LA_PREPARACION_USD,
} from '../../scripts/arnes/orquestador/dudas.ts';
import { conCuenta, abrirAlmacen } from '../../scripts/arnes/orquestador/estado.ts';
import type { Contexto } from '../../scripts/arnes/orquestador/contexto.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';
import { conDudas, texto } from './tickets-de-prueba.ts';

interface Preparacion {
  readonly directorio: string;
  readonly argumentos: readonly string[];
  readonly entorno: NodeJS.ProcessEnv;
  readonly salida: string;
}

// El doble de prepararConClaude: lo que devuelva cada test es lo que «claude» habría escrito.
const prepararConClaude = vi.hoisted(() => vi.fn<(preparacion: Preparacion) => Promise<string>>());
vi.mock('../../scripts/arnes/orquestador/procesos.ts', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  prepararConClaude,
}));

const DUDA = { ticket: 'mi-ticket', area: 'MATE', texto: '¿Se guarda en el ticket o en el plan?' };

const PREGUNTA: Pregunta = {
  pregunta: 'Un hijo duda de dónde apuntar una decisión: ¿en su ticket o en el plan?',
  opciones: [
    { texto: 'En el ticket', porque: 'el plan solo lo escribe ARNES', fuente: 'CLAUDE.md:30' },
    { texto: 'En el plan', porque: 'queda a la vista', fuente: 'docs/plan.md:12' },
  ],
};

const OPCION = { texto: 'Una opción', porque: 'Una razón', fuente: 'docs/plan.md:1' };

/** La salida de «claude -p --output-format json» con la pregunta en «structured_output». */
function salidaCon(valor: unknown): string {
  return JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: '', structured_output: valor });
}

function conOpciones(cuantas: number): unknown {
  return { pregunta: '¿Qué se hace?', opciones: Array.from({ length: cuantas }, () => OPCION) };
}

function valorDe(argumentos: readonly string[], opcion: string): string | undefined {
  return argumentos[argumentos.indexOf(opcion) + 1];
}

describe('peticionDeLaDuda', () => {
  const peticion = peticionDeLaDuda(DUDA);

  it('lleva el ticket, el texto de la duda y el área, y nombra sus fuentes: el ticket, el área, los demás tickets y el plan', () => {
    expect(peticion).toContain('El carril mi-ticket ha dejado esta duda');
    expect(peticion).toContain(`«${DUDA.texto}»`);
    expect(peticion).toContain('docs/tickets/mi-ticket.md');
    expect(peticion).toContain('docs/areas/MATE.md');
    expect(peticion).toContain('docs/tickets/');
    expect(peticion).toContain('docs/plan.md');
  });

  it('pide solo leer y dice la forma de la pregunta: de 2 a 4 opciones, la recomendada primero, con su porqué y su fuente', () => {
    expect(peticion).toContain('solo lee');
    expect(peticion).toContain('de 2 a 4');
    expect(peticion).toContain('la recomendada primero');
    expect(peticion).toContain('«porque»');
    expect(peticion).toContain('«fuente»');
  });
});

describe('argumentosDeLaPreparacion', () => {
  const argumentos = argumentosDeLaPreparacion(DUDA);

  it('empieza por -p y la petición de la duda', () => {
    expect(argumentos.slice(0, 2)).toEqual(['-p', peticionDeLaDuda(DUDA)]);
  });

  it('usa Opus', () => {
    expect(valorDe(argumentos, '--model')).toBe('opus');
  });

  it('solo deja herramientas de lectura: Read, Grep y Glob, tanto disponibles como permitidas', () => {
    expect(valorDe(argumentos, '--tools')?.split(',').toSorted()).toEqual(['Glob', 'Grep', 'Read']);
    expect(valorDe(argumentos, '--allowedTools')?.split(',').toSorted()).toEqual(['Glob', 'Grep', 'Read']);
  });

  it('pone el tope de gasto de la preparación', () => {
    expect(valorDe(argumentos, '--max-budget-usd')).toBe(String(TOPE_DE_LA_PREPARACION_USD));
  });

  it('pide la salida en JSON, con el esquema de la pregunta', () => {
    expect(valorDe(argumentos, '--output-format')).toBe('json');
    expect(JSON.parse(valorDe(argumentos, '--json-schema') ?? '') as unknown).toEqual(ESQUEMA_DE_LA_PREGUNTA);
  });

  it('el esquema pide la pregunta y de 2 a 4 opciones, cada una con texto, porqué y fuente', () => {
    expect(ESQUEMA_DE_LA_PREGUNTA.required).toEqual(['pregunta', 'opciones']);
    const { minItems, maxItems, items } = ESQUEMA_DE_LA_PREGUNTA.properties.opciones;
    expect([minItems, maxItems]).toEqual([2, 4]);
    expect(items.required).toEqual(['texto', 'porque', 'fuente']);
  });
});

describe('preguntaDeLaSalida: el formato de la pregunta que deja el Opus', () => {
  it('lee la pregunta del «structured_output» de la salida de claude', () => {
    expect(preguntaDeLaSalida(salidaCon(PREGUNTA))).toEqual(PREGUNTA);
  });

  it('sin «structured_output», o con uno que no vale, lee el JSON del «result»', () => {
    const salida = { type: 'result', result: JSON.stringify(PREGUNTA) };
    expect(preguntaDeLaSalida(JSON.stringify(salida))).toEqual(PREGUNTA);
    expect(preguntaDeLaSalida(JSON.stringify({ ...salida, structured_output: conOpciones(1) }))).toEqual(PREGUNTA);
  });

  it('el JSON del «result» puede venir en un bloque de código', () => {
    const conValla = `Aquí va:\n\`\`\`json\n${JSON.stringify(PREGUNTA)}\n\`\`\`\n`;
    expect(preguntaDeLaSalida(JSON.stringify({ type: 'result', result: conValla }))).toEqual(PREGUNTA);
  });

  it('vale con 2 y con 4 opciones', () => {
    expect(preguntaDeLaSalida(salidaCon(conOpciones(2)))?.opciones).toHaveLength(2);
    expect(preguntaDeLaSalida(salidaCon(conOpciones(4)))?.opciones).toHaveLength(4);
  });

  it('no vale con 1 opción ni con 5, ni sin ninguna', () => {
    expect(preguntaDeLaSalida(salidaCon(conOpciones(1)))).toBeUndefined();
    expect(preguntaDeLaSalida(salidaCon(conOpciones(5)))).toBeUndefined();
    expect(preguntaDeLaSalida(salidaCon(conOpciones(0)))).toBeUndefined();
  });

  it('no vale si a una opción le falta el porqué, la fuente o el texto', () => {
    for (const falta of ['porque', 'fuente', 'texto']) {
      const incompleta = Object.fromEntries(Object.entries(OPCION).filter(([campo]) => campo !== falta));
      const valor = { pregunta: '¿Qué se hace?', opciones: [OPCION, incompleta] };
      expect(preguntaDeLaSalida(salidaCon(valor))).toBeUndefined();
    }
  });

  it('no vale si falta la pregunta o está en blanco', () => {
    expect(preguntaDeLaSalida(salidaCon({ opciones: PREGUNTA.opciones }))).toBeUndefined();
    expect(preguntaDeLaSalida(salidaCon({ pregunta: '  ', opciones: PREGUNTA.opciones }))).toBeUndefined();
  });

  it('no vale con una salida rota, vacía o que no es JSON', () => {
    expect(preguntaDeLaSalida('no es json')).toBeUndefined();
    expect(preguntaDeLaSalida('')).toBeUndefined();
    expect(preguntaDeLaSalida(salidaCon(PREGUNTA).slice(0, 40))).toBeUndefined();
  });

  it('no vale si la salida es JSON pero no trae pregunta: un número, null o un «result» que no es JSON', () => {
    expect(preguntaDeLaSalida('3')).toBeUndefined();
    expect(preguntaDeLaSalida('null')).toBeUndefined();
    expect(preguntaDeLaSalida(JSON.stringify({ type: 'result', result: 'Lo siento, no he podido' }))).toBeUndefined();
    expect(preguntaDeLaSalida(JSON.stringify({ type: 'result', result: 7 }))).toBeUndefined();
  });
});

describe('leerPregunta', () => {
  it('devuelve la pregunta y las opciones tal cual, sin campos de más', () => {
    const conExtra = { ...PREGUNTA, comentario: 'x', opciones: PREGUNTA.opciones.map((o) => ({ ...o, extra: 1 })) };
    expect(leerPregunta(conExtra)).toEqual(PREGUNTA);
  });

  it('no vale si las opciones no son una lista o alguna no es un objeto', () => {
    expect(leerPregunta({ pregunta: '¿A?', opciones: 'dos' })).toBeUndefined();
    expect(leerPregunta({ pregunta: '¿A?', opciones: [OPCION, 'otra'] })).toBeUndefined();
    expect(leerPregunta({ pregunta: '¿A?', opciones: [OPCION, null] })).toBeUndefined();
  });

  it('no vale si el valor no es un objeto', () => {
    expect(leerPregunta(undefined)).toBeUndefined();
    expect(leerPregunta(null)).toBeUndefined();
    expect(leerPregunta('texto')).toBeUndefined();
  });

  it('no vale si un campo de una opción está en blanco', () => {
    expect(leerPregunta({ pregunta: '¿A?', opciones: [OPCION, { ...OPCION, fuente: ' ' }] })).toBeUndefined();
  });
});

describe('ticketDelCarril y dudasDelCarril', () => {
  function carrilCon(cuerpo: string | undefined): string {
    const carril = directorioTemporal();
    if (cuerpo !== undefined) escribirFicheros(carril, { 'docs/tickets/mi-ticket.md': cuerpo });
    return carril;
  }

  it('lee el ticket de docs/tickets/<id>.md del árbol de trabajo del carril', () => {
    const carril = carrilCon(texto({ area: 'MATE' }));
    expect(ticketDelCarril(carril, 'mi-ticket')).toMatchObject({ id: 'mi-ticket', area: 'MATE', fase: 'impl' });
  });

  it('sin ticket, o con uno que no se lee, no hay ticket ni dudas', () => {
    expect(ticketDelCarril(carrilCon(undefined), 'mi-ticket')).toBeUndefined();
    expect(dudasDelCarril(carrilCon(undefined), 'mi-ticket')).toEqual([]);
    expect(ticketDelCarril(carrilCon('sin frontmatter\n'), 'mi-ticket')).toBeUndefined();
    expect(dudasDelCarril(carrilCon('sin frontmatter\n'), 'mi-ticket')).toEqual([]);
  });

  it('devuelve las dudas con «Respuesta: pendiente.» y no las respondidas', () => {
    const cuerpo = conDudas(
      '**¿A o B?** Respuesta: pendiente.',
      '**¿C o D?** Respuesta (dueño, 10-12-2026): C.',
      '**¿E o F?** Respuesta: pendiente.',
    );
    const carril = carrilCon(texto({}, cuerpo));
    expect(dudasDelCarril(carril, 'mi-ticket')).toEqual(['¿A o B?', '¿E o F?']);
  });

  it('con todas respondidas, o sin la sección «## Dudas», no queda ninguna', () => {
    const respondidas = conDudas('**¿A o B?** Respuesta (dueño, 10-12-2026): A.');
    expect(dudasDelCarril(carrilCon(texto({}, respondidas)), 'mi-ticket')).toEqual([]);
    expect(dudasDelCarril(carrilCon(texto()), 'mi-ticket')).toEqual([]);
  });

  it('una duda con la respuesta vacía cuenta como sin responder', () => {
    const carril = carrilCon(texto({}, conDudas('**¿A o B?** Respuesta:')));
    expect(dudasDelCarril(carril, 'mi-ticket')).toEqual(['¿A o B?']);
  });
});

describe('meterLasDudas: las dudas del carril entran en la cola', () => {
  const CUENTA = 'oauth-token';
  const DUDA_A = '¿A o B?';
  const DUDA_B = '¿C o D?';

  /** Un contexto con su carpeta del orquestador, su principal y el carril «mi-ticket» a su lado, con su ticket. */
  function contextoCon(
    cuentas: ReadonlyMap<string, string>,
    cuerpoDelTicket: string | null = texto({ area: 'MATE' }),
  ): { contexto: Contexto; carpeta: string; carril: string } {
    const raiz = directorioTemporal();
    const principal = path.join(raiz, 'principal');
    const carril = path.join(raiz, 'principal-mi-ticket');
    const carpeta = path.join(raiz, 'orquestador');
    if (cuerpoDelTicket !== null) escribirFicheros(carril, { 'docs/tickets/mi-ticket.md': cuerpoDelTicket });
    const contexto: Contexto = {
      principal,
      almacen: abrirAlmacen(carpeta, true),
      tokens: cuentas,
      procesos: new Set(),
      hayQueParar: () => false,
      decir: () => undefined,
    };
    return { contexto, carpeta, carril };
  }

  const UNA_CUENTA = new Map([[CUENTA, 'token-1']]);

  function pendientesDe(carpeta: string): readonly { id: string; clase: string; texto: string; pregunta?: Pregunta }[] {
    return colaDe(leerCola(carpeta)).pendientes;
  }

  beforeEach(() => {
    prepararConClaude.mockReset();
    prepararConClaude.mockResolvedValue(salidaCon(PREGUNTA));
  });

  it('cada duda nueva entra como duda, con la pregunta que preparó el Opus, de la más antigua a la más nueva', async () => {
    const { contexto, carpeta } = contextoCon(UNA_CUENTA);
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A, DUDA_B] });
    expect(pendientesDe(carpeta)).toMatchObject([
      { id: 'c1', ticket: 'mi-ticket', clase: 'duda', texto: DUDA_A, pregunta: PREGUNTA },
      { id: 'c2', ticket: 'mi-ticket', clase: 'duda', texto: DUDA_B, pregunta: PREGUNTA },
    ]);
    expect(prepararConClaude).toHaveBeenCalledTimes(2);
  });

  it('prepara la duda en el carril, con la petición de su duda y el área de su ticket, y con el token de la cuenta', async () => {
    const { contexto, carril } = contextoCon(UNA_CUENTA, texto({ area: 'TARE' }));
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A] });
    const [preparacion] = prepararConClaude.mock.calls[0] ?? [];
    expect(preparacion?.directorio).toBe(carril);
    expect(preparacion?.argumentos).toEqual(
      argumentosDeLaPreparacion({ ticket: 'mi-ticket', area: 'TARE', texto: DUDA_A }),
    );
    expect(preparacion?.entorno['CLAUDE_CODE_OAUTH_TOKEN']).toBe('token-1');
  });

  it('sin ticket legible en el carril, la petición usa el área ARNES', async () => {
    const { contexto } = contextoCon(UNA_CUENTA, null);
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A] });
    expect(prepararConClaude.mock.calls[0]?.[0].argumentos[1]).toContain('docs/areas/ARNES.md');
  });

  it('anota la preparación en el diario, con el ticket, la cuenta y el stream que recibe claude', async () => {
    const { contexto, carpeta } = contextoCon(UNA_CUENTA);
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A] });
    const [anotacion, ...resto] = leerDiario(carpeta);
    expect(resto).toEqual([]);
    expect(anotacion).toMatchObject({ tipo: 'preparacion', ticket: 'mi-ticket', cuenta: CUENTA });
    expect(anotacion).toMatchObject({ stream: prepararConClaude.mock.calls[0]?.[0].salida });
    expect(path.basename(prepararConClaude.mock.calls[0]?.[0].salida ?? '')).toMatch(/^mi-ticket-duda-.+\.tsv$/);
  });

  it('sin ninguna cuenta de los hijos, la duda entra tal cual, sin pregunta, y no se lanza nada', async () => {
    const { contexto, carpeta } = contextoCon(new Map());
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A] });
    expect(pendientesDe(carpeta)).toMatchObject([{ clase: 'duda', texto: DUDA_A }]);
    expect(pendientesDe(carpeta)[0]).not.toHaveProperty('pregunta');
    expect(prepararConClaude).not.toHaveBeenCalled();
  });

  it('salta la cuenta agotada y prepara con la siguiente', async () => {
    const dos = new Map([
      [CUENTA, 'token-1'],
      ['oauth-token-2', 'token-2'],
    ]);
    const { contexto } = contextoCon(dos);
    const manana = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    contexto.almacen.cambiar((estado) => conCuenta(estado, CUENTA, { agotadaHasta: manana }));
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A] });
    expect(prepararConClaude.mock.calls[0]?.[0].entorno['CLAUDE_CODE_OAUTH_TOKEN']).toBe('token-2');
  });

  it('si la salida de claude no vale, la duda entra tal cual, sin pregunta', async () => {
    prepararConClaude.mockResolvedValue(salidaCon(conOpciones(1)));
    const { contexto, carpeta } = contextoCon(UNA_CUENTA);
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A] });
    expect(pendientesDe(carpeta)).toMatchObject([{ clase: 'duda', texto: DUDA_A }]);
    expect(pendientesDe(carpeta)[0]).not.toHaveProperty('pregunta');
  });

  it('las dudas que ya pasaron por la cola no vuelven a entrar ni a prepararse: solo la nueva', async () => {
    const { contexto, carpeta } = contextoCon(UNA_CUENTA);
    contexto.almacen.entrar({ ticket: 'mi-ticket', clase: 'duda', texto: DUDA_A });
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A, DUDA_B] });
    expect(pendientesDe(carpeta).map(({ texto: duda }) => duda)).toEqual([DUDA_A, DUDA_B]);
    expect(prepararConClaude).toHaveBeenCalledTimes(1);
  });

  it('si todas estaban ya en la cola, entra un fallo con las dudas: el hijo no escribió las respuestas', async () => {
    const { contexto, carpeta } = contextoCon(UNA_CUENTA);
    contexto.almacen.entrar({ ticket: 'mi-ticket', clase: 'duda', texto: DUDA_A });
    contexto.almacen.anotarEnLaCola({ tipo: 'respuesta', id: 'c1', ticket: 'mi-ticket', texto: 'A' });
    await meterLasDudas(contexto, { id: 'mi-ticket', preguntas: [DUDA_A] });
    const [fallo] = pendientesDe(carpeta);
    expect(fallo).toMatchObject({ id: 'c2', ticket: 'mi-ticket', clase: 'fallo' });
    expect(fallo?.texto).toContain('dudas sin responder');
    expect(fallo?.texto).toContain(DUDA_A);
    expect(prepararConClaude).not.toHaveBeenCalled();
  });
});
