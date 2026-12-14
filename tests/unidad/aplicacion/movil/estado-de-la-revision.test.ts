import { describe, expect, it } from 'vitest';
import { estadoDeLaRevision } from '../../../../src/aplicacion/movil/estado-de-la-revision.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { FUENTE_BUENA, escribirMesa, ids, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { contextoDePrueba } from './contexto-de-prueba.ts';

const DOMINIO = 'ficticio';

/** El borrador con los ítems I7 (con fuente) e I8, bajo el objetivo O1 que ya está aprobado. */
function ficherosConBorrador() {
  const memoria = ficherosEnMemoria();
  const mesa = mesaDe({ items: [item('I7', FUENTE_BUENA), item('I8')] }, { objetivos: [objetivo('O1')] });
  escribirMesa(memoria.ficheros, mesa, DOMINIO);
  return memoria;
}

describe('estadoDeLaRevision', () => {
  it('@MOVI-10.1 trae la revisión sin filtro y una ficha por ítem del borrador, con su enunciado y su feedback', () => {
    const { contexto } = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const estado = estadoDeLaRevision(contexto, DOMINIO, false);

    expect(estado.ok).toBe(true);
    if (!estado.ok) return;
    expect(estado.valor.fichas).toEqual([
      { id: 'I7', enunciado: 'Enunciado de I7', feedback: 'Feedback' },
      { id: 'I8', enunciado: 'Enunciado de I8', feedback: 'Feedback' },
    ]);
    // Sin filtro: salen todas las piezas pendientes, con las marcas ya calculadas (I8 no tiene fuente).
    expect(estado.valor.revision.grupos.flatMap(({ piezas }) => ids(piezas))).toEqual(['I7', 'I8']);
    // Es la revisión de MATE tal cual, con sus marcas (I8 no tiene fuente) y sus avisos de reservados (no hay ninguno reservado).
    const piezas = estado.valor.revision.grupos.flatMap((grupo) => grupo.piezas);
    expect(piezas.find(({ id }) => id === 'I8')?.marcas).toEqual(['sin_fuente']);
    expect(estado.valor.revision.avisos).toEqual([{ tipo: 'pocos_reservados', hay: 0, hacen_falta: 5 }]);
  });

  it('@MOVI-10.14 ofreceDeshacer es el que decide quien llama', () => {
    const { contexto } = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const con = estadoDeLaRevision(contexto, DOMINIO, true);
    const sin = estadoDeLaRevision(contexto, DOMINIO, false);

    expect(con.ok && con.valor.ofreceDeshacer).toBe(true);
    expect(sin.ok && sin.valor.ofreceDeshacer).toBe(false);
  });

  it('@MOVI-10.1 sin ítems en el borrador no hay fichas', () => {
    const memoria = ficherosEnMemoria();
    escribirMesa(memoria.ficheros, mesaDe({}, { objetivos: [objetivo('O1')] }), DOMINIO);
    const { contexto } = contextoDePrueba({ ficheros: memoria });

    const estado = estadoDeLaRevision(contexto, DOMINIO, false);

    expect(estado.ok && estado.valor.fichas).toEqual([]);
  });

  it('@MOVI-10.9 un rechazo de la revisión sale tal cual, sin estado', () => {
    const { contexto } = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const estado = estadoDeLaRevision(contexto, '../fuera', false);

    expect(estado.ok).toBe(false);
    expect(!estado.ok && estado.campo).toBe('dominio');
  });
});
