// El ticket de un carril del orquestador y sus dudas (scripts/arnes/orquestador/carril.ts): se leen del
// árbol de trabajo del carril, que es donde el hijo escribe antes de que el ticket llegue a main.
import { describe, expect, it } from 'vitest';
import { dudasDelCarril, ticketDelCarril } from '../../scripts/arnes/orquestador/carril.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';
import { conDudas, texto } from './tickets-de-prueba.ts';

/** Un carril con su ticket «mi-ticket»; sin `cuerpo`, el carril no tiene ticket. */
function carrilCon(cuerpo: string | undefined): string {
  const carril = directorioTemporal();
  if (cuerpo !== undefined) escribirFicheros(carril, { 'docs/tickets/mi-ticket.md': cuerpo });
  return carril;
}

describe('ticketDelCarril', () => {
  it('lee el ticket de docs/tickets/<id>.md del árbol de trabajo del carril', () => {
    const carril = carrilCon(texto({ area: 'MATE' }));
    expect(ticketDelCarril(carril, 'mi-ticket')).toMatchObject({ id: 'mi-ticket', area: 'MATE', fase: 'impl' });
  });

  it('sin ticket en el carril, o con uno que no se lee, devuelve undefined', () => {
    expect(ticketDelCarril(carrilCon(undefined), 'mi-ticket')).toBeUndefined();
    expect(ticketDelCarril(carrilCon('sin frontmatter\n'), 'mi-ticket')).toBeUndefined();
  });

  it('no lee el ticket de otro id aunque esté en el mismo carril', () => {
    expect(ticketDelCarril(carrilCon(texto()), 'otro-ticket')).toBeUndefined();
  });

  it('un carril que no existe no rompe: devuelve undefined', () => {
    expect(ticketDelCarril('/no/existe/este-carril', 'mi-ticket')).toBeUndefined();
  });
});

describe('dudasDelCarril', () => {
  it('sin ticket, o con uno que no se lee, no hay dudas', () => {
    expect(dudasDelCarril(carrilCon(undefined), 'mi-ticket')).toEqual([]);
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
