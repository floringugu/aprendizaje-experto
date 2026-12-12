// La vuelta del hijo tras las respuestas del dueño (scripts/arnes/orquestador/reanudacion.ts): con una
// carpeta del orquestador y un Almacen reales; las marchas, que lanzarían «claude», son un doble.
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { leerDiario } from '../../scripts/arnes/comun/diario-noche.ts';
import { colaDe } from '../../scripts/arnes/orquestador/cola.ts';
import type { Contexto } from '../../scripts/arnes/orquestador/contexto.ts';
import { abrirAlmacen } from '../../scripts/arnes/orquestador/estado.ts';
import type { TicketPropio } from '../../scripts/arnes/orquestador/estado.ts';
import { pasarRespuestas } from '../../scripts/arnes/orquestador/reanudacion.ts';
import type { Marchas } from '../../scripts/arnes/orquestador/reanudacion.ts';
import { fraseDeLaRespuesta } from '../../scripts/arnes/orquestador/textos-de-la-cola.ts';
import { propio } from './orquestador-de-prueba.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';
import { texto } from './tickets-de-prueba.ts';

// La fecha local, no la UTC: la frase escribe el día del dueño.
const AHORA = new Date(2026, 11, 12, 10, 30);

/** Un ticket en la cola del dueño, con sus contadores gastados. */
function enLaCola(id: string): TicketPropio {
  return propio(id, {
    situacion: 'cola',
    motivo: 'espera tus respuestas a 1 dudas',
    sesion: 'sesion-1',
    cuenta: 'oauth-token',
    relevos: 4,
    reanudaciones: 3,
    revisiones: 2,
    sinAvanzar: 2,
  });
}

/** Un contexto con su carpeta del orquestador, su principal y estos tickets propios ya en el estado. */
function contextoCon(tickets: readonly TicketPropio[]): { contexto: Contexto; carpeta: string; principal: string } {
  const raiz = directorioTemporal();
  const principal = path.join(raiz, 'principal');
  const carpeta = path.join(raiz, 'orquestador');
  const almacen = abrirAlmacen(carpeta, true);
  almacen.cambiar((estado) => ({ ...estado, tickets }));
  const contexto: Contexto = {
    principal,
    almacen,
    tokens: new Map(),
    procesos: new Set(),
    hayQueParar: () => false,
    decir: () => undefined,
  };
  return { contexto, carpeta, principal };
}

/** Las marchas del servicio: `corren` son los tickets cuya marcha ya corre; reanudar solo se anota. */
function marchasCon(corren: readonly string[] = []): {
  corre: Marchas['corre'];
  reanudar: ReturnType<typeof vi.fn<Marchas['reanudar']>>;
} {
  return { corre: (id) => corren.includes(id), reanudar: vi.fn<Marchas['reanudar']>() };
}

/** Mete una duda del ticket en la cola; con `respuesta`, el dueño ya la ha respondido. */
function duda(contexto: Contexto, { ticket, id, respuesta }: { ticket: string; id: string; respuesta?: string }): void {
  contexto.almacen.entrar({ ticket, clase: 'duda', texto: `¿Duda ${id}?` });
  if (respuesta !== undefined) contexto.almacen.anotarEnLaCola({ tipo: 'respuesta', id, ticket, texto: respuesta });
}

/** Un ticket «uno» en la cola con su duda «c1» ya respondida, y unas marchas sin ninguna en curso. */
function conUnaRespuesta(): { contexto: Contexto; marchas: ReturnType<typeof marchasCon> } {
  const { contexto } = contextoCon([enLaCola('uno')]);
  duda(contexto, { ticket: 'uno', id: 'c1', respuesta: 'A' });
  return { contexto, marchas: marchasCon() };
}

function tiposDeLaCola(contexto: Contexto): string[] {
  return contexto.almacen.leerLaCola().map(({ tipo }) => tipo);
}

describe('pasarRespuestas: un ticket con todas sus entradas respondidas vuelve a la marcha', () => {
  it('reanuda al hijo con la frase de las respuestas y el ticket de su carril', () => {
    const { contexto, principal } = contextoCon([enLaCola('uno')]);
    escribirFicheros(`${principal}-uno`, { 'docs/tickets/uno.md': texto({ area: 'ARNES' }) });
    duda(contexto, { ticket: 'uno', id: 'c1', respuesta: 'A' });
    const marchas = marchasCon();
    // La frase se calcula antes: al anotar «pasada», las respuestas dejan de estar en la cola.
    const frase = fraseDeLaRespuesta(colaDe(contexto.almacen.leerLaCola()).respondidas.get('uno') ?? [], AHORA);

    pasarRespuestas(contexto, marchas, AHORA);

    expect(marchas.reanudar).toHaveBeenCalledTimes(1);
    const [id, dada] = marchas.reanudar.mock.calls[0] ?? [];
    expect(id).toBe('uno');
    expect(dada?.ticket).toMatchObject({ id: 'uno', area: 'ARNES' });
    expect(dada?.frase).toContain('- A tu duda «¿Duda c1?»: A');
    expect(dada?.frase).toContain('«Respuesta (dueño, 12-12-2026): …»');
    expect(dada?.frase).toBe(frase);
  });

  it('sin ticket legible en el carril reanuda igual, con el ticket sin leer', () => {
    const { contexto, marchas } = conUnaRespuesta();
    pasarRespuestas(contexto, marchas, AHORA);
    const [, dada] = marchas.reanudar.mock.calls[0] ?? [];
    expect(dada?.ticket).toBeUndefined();
    expect(dada?.frase).toContain('- A tu duda «¿Duda c1?»: A');
  });

  it('anota «pasada» en la cola, y el ticket deja de estar pendiente de pasar sus respuestas', () => {
    const { contexto } = contextoCon([enLaCola('uno')]);
    duda(contexto, { ticket: 'uno', id: 'c1', respuesta: 'A' });
    pasarRespuestas(contexto, marchasCon(), AHORA);
    expect(tiposDeLaCola(contexto)).toEqual(['entra', 'respuesta', 'pasada']);
    expect(contexto.almacen.leerLaCola().at(-1)).toMatchObject({ tipo: 'pasada', ticket: 'uno' });
    expect(colaDe(contexto.almacen.leerLaCola()).respondidas.size).toBe(0);
  });

  it('pasa el ticket a «en-marcha» con todos sus contadores a 0, y lo escribe en estado.json', () => {
    const { contexto, carpeta } = contextoCon([enLaCola('uno'), enLaCola('otro')]);
    duda(contexto, { ticket: 'uno', id: 'c1', respuesta: 'A' });
    pasarRespuestas(contexto, marchasCon(), AHORA);
    const reanudado = { situacion: 'en-marcha', relevos: 0, reanudaciones: 0, revisiones: 0, sinAvanzar: 0 };
    expect(contexto.almacen.leer().tickets[0]).toMatchObject({ id: 'uno', sesion: 'sesion-1', ...reanudado });
    expect(abrirAlmacen(carpeta, true).leer().tickets[0]).toMatchObject({ id: 'uno', ...reanudado });
    // Los demás tickets no se tocan.
    expect(contexto.almacen.leer().tickets[1]).toEqual(enLaCola('otro'));
  });

  it('con varias entradas del ticket, las respuestas van todas en la misma frase, en el orden en que se respondieron', () => {
    const { contexto } = contextoCon([enLaCola('uno')]);
    duda(contexto, { ticket: 'uno', id: 'c1', respuesta: 'la primera' });
    duda(contexto, { ticket: 'uno', id: 'c2', respuesta: 'la segunda' });
    const marchas = marchasCon();
    pasarRespuestas(contexto, marchas, AHORA);
    const lineas = marchas.reanudar.mock.calls[0]?.[1].frase.split('\n');
    expect(lineas?.[1]).toBe('- A tu duda «¿Duda c1?»: la primera');
    expect(lineas?.[2]).toBe('- A tu duda «¿Duda c2?»: la segunda');
  });

  it('una segunda llamada no lo vuelve a reanudar', () => {
    const { contexto, marchas } = conUnaRespuesta();
    pasarRespuestas(contexto, marchas, AHORA);
    pasarRespuestas(contexto, marchas, new Date(AHORA.getTime() + 60_000));
    expect(marchas.reanudar).toHaveBeenCalledTimes(1);
    expect(tiposDeLaCola(contexto)).toEqual(['entra', 'respuesta', 'pasada']);
  });
});

describe('pasarRespuestas: lo que no se reanuda', () => {
  it('con alguna entrada del ticket sin responder, no hace nada con él: ni reanuda ni anota ni cambia el estado', () => {
    const { contexto } = contextoCon([enLaCola('uno'), enLaCola('dos')]);
    duda(contexto, { ticket: 'uno', id: 'c1', respuesta: 'A' });
    duda(contexto, { ticket: 'uno', id: 'c2' });
    const estadoAntes = contexto.almacen.leer();
    const marchas = marchasCon();
    pasarRespuestas(contexto, marchas, AHORA);
    expect(marchas.reanudar).not.toHaveBeenCalled();
    expect(tiposDeLaCola(contexto)).toEqual(['entra', 'respuesta', 'entra']);
    expect(contexto.almacen.leer()).toEqual(estadoAntes);
  });

  it('reanuda a los tickets que ya están completos aunque otro siga con entradas sin responder', () => {
    const { contexto } = contextoCon([enLaCola('uno'), enLaCola('dos')]);
    duda(contexto, { ticket: 'uno', id: 'c1' });
    duda(contexto, { ticket: 'dos', id: 'c2', respuesta: 'B' });
    const marchas = marchasCon();
    pasarRespuestas(contexto, marchas, AHORA);
    expect(marchas.reanudar.mock.calls.map(([id]) => id)).toEqual(['dos']);
    expect(contexto.almacen.leer().tickets.map(({ id, situacion }) => [id, situacion])).toEqual([
      ['uno', 'cola'],
      ['dos', 'en-marcha'],
    ]);
  });

  it('si la marcha del ticket ya corre, no hace nada: ni reanuda ni anota «pasada»; cuando deja de correr, lo reanuda', () => {
    const { contexto } = contextoCon([enLaCola('uno')]);
    duda(contexto, { ticket: 'uno', id: 'c1', respuesta: 'A' });
    const estadoAntes = contexto.almacen.leer();
    const corriendo = marchasCon(['uno']);
    pasarRespuestas(contexto, corriendo, AHORA);
    expect(corriendo.reanudar).not.toHaveBeenCalled();
    expect(tiposDeLaCola(contexto)).toEqual(['entra', 'respuesta']);
    expect(contexto.almacen.leer()).toEqual(estadoAntes);

    const libre = marchasCon();
    pasarRespuestas(contexto, libre, AHORA);
    expect(libre.reanudar).toHaveBeenCalledTimes(1);
    expect(tiposDeLaCola(contexto)).toEqual(['entra', 'respuesta', 'pasada']);
  });

  it('si el ticket ya no es del orquestador, da las respuestas por pasadas, avisa en el diario y no reanuda', () => {
    const { contexto, carpeta } = contextoCon([enLaCola('uno')]);
    duda(contexto, { ticket: 'ajeno', id: 'c1', respuesta: 'A' });
    const marchas = marchasCon();
    pasarRespuestas(contexto, marchas, AHORA);
    expect(marchas.reanudar).not.toHaveBeenCalled();
    expect(tiposDeLaCola(contexto)).toEqual(['entra', 'respuesta', 'pasada']);
    const [aviso, ...resto] = leerDiario(carpeta);
    expect(resto).toEqual([]);
    expect(aviso).toMatchObject({ tipo: 'aviso', ticket: 'ajeno' });
    expect(aviso).toHaveProperty('texto', expect.stringContaining('el ticket ya no es del orquestador'));
    expect(contexto.almacen.leer().tickets).toEqual([enLaCola('uno')]);
    pasarRespuestas(contexto, marchas, AHORA);
    expect(leerDiario(carpeta)).toHaveLength(1);
  });

  it('sin nada en la cola no hace nada', () => {
    const { contexto, carpeta } = contextoCon([enLaCola('uno')]);
    const marchas = marchasCon();
    pasarRespuestas(contexto, marchas, AHORA);
    expect(marchas.reanudar).not.toHaveBeenCalled();
    expect(contexto.almacen.leerLaCola()).toEqual([]);
    expect(leerDiario(carpeta)).toEqual([]);
  });
});
