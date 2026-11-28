// Las dudas de los tickets (docs/plan.md §6, «Tickets»): cuáles siguen sin responder, en origin/main o
// en la rama del carril abierto. Cómo las enseña el tablero, en tablero.test.ts.
import { describe, expect, it } from 'vitest';
import { dudasDelTicket, situacionDelRepositorio } from '../../scripts/arnes/comun/estado-tickets.ts';
import { dudasSinResponder } from '../../scripts/arnes/comun/tickets.ts';
import { commit, gitBien, principalConOrigen } from './origen.ts';
import { carril, conDudas, situacion, texto, ticket } from './tickets-de-prueba.ts';

describe('dudasSinResponder', () => {
  it('da las preguntas que dicen «Respuesta: pendiente.», la tienen vacía o no la dicen; no las respondidas', () => {
    const cuerpo = conDudas(
      '**¿A o B?** Respuesta: pendiente.',
      '**¿C o D?** Respuesta (dueño, 28-11-2026): la propuesta, C.',
      '**¿E o F?** Respuesta: Pendiente de medir.',
      '**¿G o H?** Respuesta:',
      '**¿I o J?**',
    );
    expect(dudasSinResponder(ticket('uno', {}, cuerpo))).toEqual(['¿A o B?', '¿E o F?', '¿G o H?', '¿I o J?']);
  });

  it('solo en la sección «## Dudas», hasta el título siguiente, y sin contar las opciones', () => {
    const antes = conDudas('**¿A o B?** Respuesta: pendiente.').replace(
      'Un dato.',
      '**¿Antes?** Respuesta: pendiente.',
    );
    const cuerpo = `${antes}\n## Detalle\n\n**¿Después?** Respuesta: pendiente.\n`;
    expect(dudasSinResponder(ticket('uno', {}, cuerpo))).toEqual(['¿A o B?']);
    expect(dudasSinResponder(ticket('uno'))).toEqual([]);
  });

  it('lee la duda de docs/tickets/arnes-area.md, el primer ticket con dudas, antes y después de responderla', () => {
    const pendiente = '**Qué puede tocar una rama ARNES.** Respuesta: pendiente.';
    const respondida = '**Qué puede tocar una rama ARNES.** Respuesta (dueño, 28-11-2026): la propuesta. Una rama…';
    expect(dudasSinResponder(ticket('uno', {}, conDudas(pendiente)))).toEqual(['Qué puede tocar una rama ARNES.']);
    expect(dudasSinResponder(ticket('uno', {}, conDudas(respondida)))).toEqual([]);
  });
});

describe('dudasDelTicket', () => {
  const conUna = ticket('uno', {}, conDudas('**¿A o B?** Respuesta: pendiente.'));

  it('sin carril abierto, o si la rama del carril no tiene el ticket, las de origin/main', () => {
    expect(dudasDelTicket(conUna, situacion({ tickets: [conUna] }))).toEqual(['¿A o B?']);
    expect(dudasDelTicket(conUna, situacion({ tickets: [conUna], carriles: [carril('uno')] }))).toEqual(['¿A o B?']);
  });

  it('con carril abierto, las de su rama: las que ha apuntado y sin las que ha respondido', () => {
    const apuntada = situacion({ tickets: [ticket('uno')], carriles: [carril('uno', { dudas: ['¿C o D?'] })] });
    expect(dudasDelTicket(ticket('uno'), apuntada)).toEqual(['¿C o D?']);
    const respondida = situacion({ tickets: [conUna], carriles: [carril('uno', { dudas: [] })] });
    expect(dudasDelTicket(conUna, respondida)).toEqual([]);
  });
});

describe('situacionDelRepositorio', () => {
  it('las dudas de un carril salen del ticket commiteado en su rama sin fusionar; sin ticket en ella, no tiene', () => {
    const raiz = principalConOrigen({ 'docs/tickets/uno.md': texto(), 'docs/tickets/dos.md': texto() });
    gitBien(raiz, ['fetch', '--quiet', 'origin']);
    const abrir = (nombre: string): string => {
      gitBien(raiz, ['worktree', 'add', '--quiet', '-b', `impl/MATE/${nombre}`, `${raiz}-${nombre}`, 'origin/main']);
      return `${raiz}-${nombre}`;
    };
    commit(abrir('uno'), 'duda', { 'docs/tickets/uno.md': texto({}, conDudas('**¿A o B?** Respuesta: pendiente.')) });
    abrir('dos');
    commit(abrir('tres'), 'sin ticket', { 'src/c.ts': '' });
    const carriles = situacionDelRepositorio(raiz, new Map()).carriles;
    expect(Object.fromEntries(carriles.map(({ nombre, dudas }) => [nombre, dudas]))).toEqual({
      uno: ['¿A o B?'],
      dos: undefined,
      tres: undefined,
    });
  });
});
