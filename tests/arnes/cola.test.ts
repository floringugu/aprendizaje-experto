// La cola del dueño (scripts/arnes/orquestador/cola.ts): qué entra, qué sale y qué toca pasar al hijo.
// La frase con que se reanuda el hijo y la orden «responder», en responder.test.ts.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  anotarEnLaCola,
  colaDe,
  dudasNuevas,
  entradaQueSeResponde,
  entradasDesde,
  leerCola,
  siguienteId,
  ticketsPorReanudar,
} from '../../scripts/arnes/orquestador/cola.ts';
import type { Clase, EntradaDeLaCola, LineaDeLaCola, Pregunta } from '../../scripts/arnes/orquestador/cola.ts';
import { espera, textoDeLaEntrada } from '../../scripts/arnes/orquestador/textos-de-la-cola.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

const FECHA = '2026-12-11T10:00:00.000Z';

function entra(
  id: string,
  ticket: string,
  cambios: { clase?: Clase; texto?: string; fecha?: string } = {},
): EntradaDeLaCola {
  const { clase = 'duda', texto = `texto de ${id}`, fecha = FECHA } = cambios;
  return { fecha, tipo: 'entra', id, ticket, clase, texto };
}

function respuesta(id: string, ticket: string, texto = `respuesta a ${id}`): LineaDeLaCola {
  return { fecha: FECHA, tipo: 'respuesta', id, ticket, texto };
}

function pasada(ticket: string): LineaDeLaCola {
  return { fecha: FECHA, tipo: 'pasada', ticket };
}

function cerrada(ticket: string): LineaDeLaCola {
  return { fecha: FECHA, tipo: 'cerrada', ticket };
}

const PREGUNTA: Pregunta = {
  pregunta: '¿Se guarda en el ticket o en el plan?',
  opciones: [
    { texto: 'En el ticket', porque: 'el plan solo lo escribe ARNES', fuente: 'CLAUDE.md:30' },
    { texto: 'En el plan', porque: 'queda a la vista', fuente: 'docs/plan.md:12' },
  ],
};

describe('colaDe: qué entra en la cola y qué no', () => {
  it('sin sucesos no hay nada pendiente ni respondido', () => {
    const cola = colaDe([]);
    expect(cola.pendientes).toEqual([]);
    expect(cola.respondidas.size).toBe(0);
  });

  it('una entrada nueva queda pendiente, de la más antigua a la más nueva', () => {
    const [a, b] = [entra('c1', 'uno'), entra('c2', 'dos')];
    expect(colaDe([a, b]).pendientes).toEqual([a, b]);
  });

  it('una respuesta saca la entrada de las pendientes y la deja respondida, con su respuesta, en su ticket', () => {
    const [a, b, c] = [entra('c1', 'uno'), entra('c2', 'uno'), entra('c3', 'dos')];
    const cola = colaDe([a, b, c, respuesta('c1', 'uno', 'la primera')]);
    expect(cola.pendientes).toEqual([b, c]);
    expect(cola.respondidas.get('uno')).toEqual([{ entrada: a, respuesta: 'la primera' }]);
    expect(cola.respondidas.has('dos')).toBe(false);
  });

  it('las respuestas de un ticket se acumulan en el orden en que se dan', () => {
    const [a, b] = [entra('c1', 'uno'), entra('c2', 'uno')];
    const cola = colaDe([a, b, respuesta('c2', 'uno', 'la segunda'), respuesta('c1', 'uno', 'la primera')]);
    expect(cola.respondidas.get('uno')?.map(({ respuesta: texto }) => texto)).toEqual(['la segunda', 'la primera']);
    expect(cola.pendientes).toEqual([]);
  });

  it('una respuesta a un id desconocido no hace nada', () => {
    const a = entra('c1', 'uno');
    const cola = colaDe([a, respuesta('c9', 'uno')]);
    expect(cola.pendientes).toEqual([a]);
    expect(cola.respondidas.size).toBe(0);
  });

  it('una segunda respuesta a una entrada ya respondida tampoco hace nada', () => {
    const a = entra('c1', 'uno');
    const cola = colaDe([a, respuesta('c1', 'uno', 'la buena'), respuesta('c1', 'uno', 'la repetida')]);
    expect(cola.respondidas.get('uno')).toEqual([{ entrada: a, respuesta: 'la buena' }]);
  });

  it('pasada olvida las respuestas del ticket, y solo las suyas', () => {
    const [a, b, c] = [entra('c1', 'uno'), entra('c2', 'dos'), entra('c3', 'uno')];
    const cola = colaDe([a, b, respuesta('c1', 'uno'), respuesta('c2', 'dos'), c, pasada('uno')]);
    expect(cola.respondidas.has('uno')).toBe(false);
    expect(cola.respondidas.get('dos')?.map(({ entrada }) => entrada.id)).toEqual(['c2']);
    expect(cola.pendientes).toEqual([c]);
  });

  it('cerrada saca de la cola las entradas del ticket, pendientes y respondidas, y deja las de los demás', () => {
    const [a, b, c, d] = [entra('c1', 'uno'), entra('c2', 'uno'), entra('c3', 'dos'), entra('c4', 'dos')];
    const cola = colaDe([a, b, c, d, respuesta('c1', 'uno'), respuesta('c3', 'dos'), cerrada('uno')]);
    expect(cola.pendientes).toEqual([d]);
    expect([...cola.respondidas.keys()]).toEqual(['dos']);
  });

  it('un ticket cerrado puede volver a tener entradas: las de después sí cuentan', () => {
    const [a, b] = [entra('c1', 'uno'), entra('c2', 'uno')];
    expect(colaDe([a, cerrada('uno'), b]).pendientes).toEqual([b]);
  });
});

describe('siguienteId', () => {
  it('es «c1» sin entradas y cuenta solo las entradas, no las respuestas ni los demás sucesos', () => {
    expect(siguienteId([])).toBe('c1');
    expect(siguienteId([entra('c1', 'uno')])).toBe('c2');
    expect(siguienteId([entra('c1', 'uno'), respuesta('c1', 'uno'), pasada('uno'), cerrada('uno')])).toBe('c2');
    expect(siguienteId([entra('c1', 'uno'), entra('c2', 'dos'), cerrada('uno')])).toBe('c3');
  });
});

describe('dudasNuevas: las dudas del ticket que aún no han entrado', () => {
  it('sin nada en la cola, entran todas', () => {
    expect(dudasNuevas('uno', ['¿A?', '¿B?'], [])).toEqual(['¿A?', '¿B?']);
  });

  it('las que ya entraron como duda no vuelven a entrar, estén pendientes o respondidas', () => {
    const lineas = [entra('c1', 'uno', { texto: '¿A?' }), entra('c2', 'uno', { texto: '¿B?' }), respuesta('c2', 'uno')];
    expect(dudasNuevas('uno', ['¿A?', '¿B?', '¿C?'], lineas)).toEqual(['¿C?']);
  });

  it('una entrada de otro ticket, o de otra clase, con el mismo texto no cuenta como vista', () => {
    const lineas = [entra('c1', 'otro', { texto: '¿A?' }), entra('c2', 'uno', { texto: '¿B?', clase: 'fallo' })];
    expect(dudasNuevas('uno', ['¿A?', '¿B?'], lineas)).toEqual(['¿A?', '¿B?']);
  });

  it('tras cerrarse el carril del ticket, vuelven a entrar; la cerrada de otro ticket no cuenta', () => {
    const vistas = [entra('c1', 'uno', { texto: '¿A?' })];
    expect(dudasNuevas('uno', ['¿A?'], [...vistas, cerrada('otro')])).toEqual([]);
    expect(dudasNuevas('uno', ['¿A?'], [...vistas, cerrada('uno')])).toEqual(['¿A?']);
    const despues = [...vistas, cerrada('uno'), entra('c2', 'uno', { texto: '¿A?' })];
    expect(dudasNuevas('uno', ['¿A?'], despues)).toEqual([]);
  });

  it('sin dudas en el ticket no entra nada', () => {
    expect(dudasNuevas('uno', [], [entra('c1', 'uno')])).toEqual([]);
  });
});

describe('entradaQueSeResponde', () => {
  it('es la más antigua del ticket que sigue sin responder', () => {
    const lineas = [entra('c1', 'dos'), entra('c2', 'uno'), entra('c3', 'uno')];
    expect(entradaQueSeResponde(colaDe(lineas), 'uno')?.id).toBe('c2');
    expect(entradaQueSeResponde(colaDe([...lineas, respuesta('c2', 'uno')]), 'uno')?.id).toBe('c3');
  });

  it('sin entradas pendientes en el ticket, ninguna', () => {
    const lineas = [entra('c1', 'uno'), entra('c2', 'dos'), respuesta('c1', 'uno')];
    expect(entradaQueSeResponde(colaDe(lineas), 'uno')).toBeUndefined();
    expect(entradaQueSeResponde(colaDe(lineas), 'tres')).toBeUndefined();
  });
});

describe('ticketsPorReanudar', () => {
  it('un ticket con todas sus entradas respondidas y alguna sin pasar al hijo', () => {
    const lineas = [entra('c1', 'uno'), entra('c2', 'uno'), respuesta('c1', 'uno'), respuesta('c2', 'uno')];
    expect(ticketsPorReanudar(colaDe(lineas))).toEqual(['uno']);
  });

  it('con alguna entrada sin responder, no', () => {
    const lineas = [entra('c1', 'uno'), entra('c2', 'uno'), respuesta('c1', 'uno')];
    expect(ticketsPorReanudar(colaDe(lineas))).toEqual([]);
  });

  it('con las respuestas ya pasadas, no', () => {
    const lineas = [entra('c1', 'uno'), respuesta('c1', 'uno'), pasada('uno')];
    expect(ticketsPorReanudar(colaDe(lineas))).toEqual([]);
  });

  it('cada ticket va por su cuenta: solo los que lo tienen todo respondido', () => {
    const lineas = [
      entra('c1', 'uno'),
      entra('c2', 'dos'),
      entra('c3', 'dos'),
      entra('c4', 'tres'),
      respuesta('c1', 'uno'),
      respuesta('c2', 'dos'),
      respuesta('c4', 'tres'),
    ];
    expect(ticketsPorReanudar(colaDe(lineas))).toEqual(['uno', 'tres']);
  });

  it('una entrada nueva tras responder el ticket vuelve a pedir esperar: no se reanuda a medias', () => {
    const lineas = [entra('c1', 'uno'), respuesta('c1', 'uno'), entra('c2', 'uno')];
    expect(ticketsPorReanudar(colaDe(lineas))).toEqual([]);
  });

  it('un ticket cerrado no se reanuda', () => {
    const lineas = [entra('c1', 'uno'), respuesta('c1', 'uno'), cerrada('uno')];
    expect(ticketsPorReanudar(colaDe(lineas))).toEqual([]);
  });
});

describe('espera', () => {
  const ahora = new Date('2026-12-11T12:00:00.000Z');
  const hace = (minutos: number): string => new Date(ahora.getTime() - minutos * 60_000).toISOString();

  it('menos de una hora, en minutos', () => {
    expect(espera(hace(3), ahora)).toBe('3 min');
    expect(espera(hace(59), ahora)).toBe('59 min');
    expect(espera(hace(0), ahora)).toBe('0 min');
  });

  it('hasta dos días, en horas, sin redondear hacia arriba', () => {
    expect(espera(hace(60), ahora)).toBe('1 h');
    expect(espera(hace(2 * 60 + 59), ahora)).toBe('2 h');
    expect(espera(hace(48 * 60 - 1), ahora)).toBe('47 h');
  });

  it('desde dos días, en días', () => {
    expect(espera(hace(48 * 60), ahora)).toBe('2 d');
    expect(espera(hace(3 * 24 * 60 + 5), ahora)).toBe('3 d');
  });

  it('una fecha de después de ahora no sale negativa', () => {
    expect(espera(hace(-30), ahora)).toBe('0 min');
  });
});

describe('textoDeLaEntrada', () => {
  const ahora = new Date('2026-12-11T12:00:00.000Z');

  it('con la pregunta preparada: la cabecera, la pregunta y las opciones numeradas con la recomendada como primera', () => {
    const entrada: EntradaDeLaCola = {
      ...entra('c7', 'mi-ticket', { fecha: '2026-12-11T09:00:00.000Z' }),
      pregunta: PREGUNTA,
    };
    expect(textoDeLaEntrada(entrada, ahora).split('\n')).toEqual([
      'c7 · duda · mi-ticket · espera desde hace 3 h',
      '  ¿Se guarda en el ticket o en el plan?',
      '  1. En el ticket (recomendada). Por qué: el plan solo lo escribe ARNES. Fuente: CLAUDE.md:30.',
      '  2. En el plan. Por qué: queda a la vista. Fuente: docs/plan.md:12.',
    ]);
  });

  it('el porqué lleva un punto antes de la fuente, sin duplicarlo si ya traía el suyo', () => {
    const opciones = [
      { texto: 'Una', porque: 'sin punto', fuente: 'a.md:1' },
      { texto: 'Otra', porque: 'con punto.', fuente: 'b.md:2' },
    ];
    const entrada: EntradaDeLaCola = { ...entra('c1', 'uno'), pregunta: { pregunta: '¿A?', opciones } };
    const lineas = textoDeLaEntrada(entrada, new Date(FECHA)).split('\n');
    expect(lineas[2]).toBe('  1. Una (recomendada). Por qué: sin punto. Fuente: a.md:1.');
    expect(lineas[3]).toBe('  2. Otra. Por qué: con punto. Fuente: b.md:2.');
  });

  it('solo la primera opción va marcada como recomendada', () => {
    const entrada: EntradaDeLaCola = { ...entra('c1', 'uno'), pregunta: PREGUNTA };
    const texto = textoDeLaEntrada(entrada, ahora);
    expect(texto.match(/\(recomendada\)/g)).toHaveLength(1);
    expect(texto.split('\n')[2]).toContain('(recomendada)');
  });

  it('sin pregunta preparada, el texto tal cual debajo de la cabecera', () => {
    const entrada = entra('c2', 'uno', {
      clase: 'visto-bueno',
      texto: 'el PR #5 espera tu aprobación',
      fecha: '2026-12-11T11:57:00.000Z',
    });
    expect(textoDeLaEntrada(entrada, ahora)).toBe(
      'c2 · visto-bueno · uno · espera desde hace 3 min\n  el PR #5 espera tu aprobación',
    );
  });
});

describe('entradasDesde: lo que imprime «vigilar»', () => {
  const lineas = [
    entra('c1', 'uno'),
    respuesta('c1', 'uno'),
    entra('c2', 'uno'),
    pasada('uno'),
    entra('c3', 'dos', { clase: 'fallo' }),
  ];

  it('solo las entradas que han llegado tras las líneas ya vistas', () => {
    expect(entradasDesde(lineas, 2).map(({ id }) => id)).toEqual(['c2', 'c3']);
    expect(entradasDesde(lineas, 3)).toEqual([lineas[4]]);
  });

  it('sin líneas nuevas, o con solo respuestas y pasadas, no hay entradas', () => {
    expect(entradasDesde(lineas, lineas.length)).toEqual([]);
    expect(entradasDesde(lineas.slice(0, 2), 1)).toEqual([]);
    expect(entradasDesde(lineas.slice(0, 4), 3)).toEqual([]);
  });

  it('con 0 vistas, todas las entradas de la cola', () => {
    expect(entradasDesde(lineas, 0).map(({ id }) => id)).toEqual(['c1', 'c2', 'c3']);
    expect(entradasDesde([], 0)).toEqual([]);
  });
});

describe('leerCola y anotarEnLaCola', () => {
  it('anotarEnLaCola añade una línea con la fecha de ahora y leerCola la devuelve; sin fichero, no hay nada', () => {
    const carpeta = directorioTemporal();
    expect(leerCola(path.join(carpeta, 'no-existe'))).toEqual([]);
    anotarEnLaCola(carpeta, {
      tipo: 'entra',
      id: 'c1',
      ticket: 'uno',
      clase: 'duda',
      texto: '¿A?',
      pregunta: PREGUNTA,
    });
    anotarEnLaCola(carpeta, { tipo: 'respuesta', id: 'c1', ticket: 'uno', texto: 'A' });
    const lineas = leerCola(carpeta);
    expect(lineas).toMatchObject([
      { tipo: 'entra', id: 'c1', ticket: 'uno', clase: 'duda', texto: '¿A?', pregunta: PREGUNTA },
      { tipo: 'respuesta', id: 'c1', ticket: 'uno', texto: 'A' },
    ]);
    expect(lineas.every(({ fecha }) => !Number.isNaN(Date.parse(fecha)))).toBe(true);
  });

  it('salta la línea vieja «{fecha, ticket, motivo}» sin «tipo», una línea rota y las que no son objetos', () => {
    const carpeta = directorioTemporal();
    const vieja = JSON.stringify({ fecha: FECHA, ticket: 'viejo', motivo: 'paró con una decisión pendiente' });
    escribirFicheros(carpeta, {
      'cola.jsonl': `${vieja}\nno es json\n3\nnull\n{"tipo":"entra","ticket":"sin-fecha"}\n`,
    });
    anotarEnLaCola(carpeta, { tipo: 'cerrada', ticket: 'uno' });
    expect(leerCola(carpeta)).toMatchObject([{ tipo: 'cerrada', ticket: 'uno' }]);
  });

  it('la cola de las líneas leídas es la misma que la de las que se anotaron', () => {
    const carpeta = directorioTemporal();
    writeFileSync(path.join(carpeta, 'cola.jsonl'), '');
    anotarEnLaCola(carpeta, { tipo: 'entra', id: 'c1', ticket: 'uno', clase: 'fallo', texto: 'CI en rojo' });
    anotarEnLaCola(carpeta, { tipo: 'entra', id: 'c2', ticket: 'dos', clase: 'visto-bueno', texto: 'PR #3' });
    anotarEnLaCola(carpeta, { tipo: 'cerrada', ticket: 'uno' });
    expect(colaDe(leerCola(carpeta)).pendientes.map(({ id }) => id)).toEqual(['c2']);
  });
});
