// Tests de la decisión del sondeo (decisión 6 de `pant-pantallas-material`): qué hacer con cada respuesta.
import { describe, expect, it } from 'vitest';
import { pasoDelSondeo } from '../../../../src/interfaz/cliente/sondeo.ts';

describe('pasoDelSondeo: cambia', () => {
  it('con marca: sustituye, sigue y los fallos vuelven a 0', () => {
    expect(pasoDelSondeo({ tipo: 'cambia', llevaMarca: true }, 3)).toEqual({
      seguir: true,
      sustituir: true,
      fallosSeguidos: 0,
    });
  });

  it('sin marca: sustituye pero se para (el aviso ya terminó)', () => {
    expect(pasoDelSondeo({ tipo: 'cambia', llevaMarca: false }, 2)).toEqual({
      seguir: false,
      sustituir: true,
      fallosSeguidos: 0,
    });
  });
});

describe('pasoDelSondeo: igual', () => {
  it('con marca: no sustituye, sigue y los fallos vuelven a 0', () => {
    expect(pasoDelSondeo({ tipo: 'igual', llevaMarca: true }, 4)).toEqual({
      seguir: true,
      sustituir: false,
      fallosSeguidos: 0,
    });
  });

  it('sin marca: no sustituye y se para', () => {
    expect(pasoDelSondeo({ tipo: 'igual', llevaMarca: false }, 1)).toEqual({
      seguir: false,
      sustituir: false,
      fallosSeguidos: 0,
    });
  });
});

describe('pasoDelSondeo: sin_elemento', () => {
  it('no sustituye, se para y los fallos vuelven a 0', () => {
    expect(pasoDelSondeo({ tipo: 'sin_elemento' }, 3)).toEqual({
      seguir: false,
      sustituir: false,
      fallosSeguidos: 0,
    });
  });
});

describe('pasoDelSondeo: fallo', () => {
  it('el primer fallo suma uno, sigue y no sustituye', () => {
    expect(pasoDelSondeo({ tipo: 'fallo' }, 0)).toEqual({ seguir: true, sustituir: false, fallosSeguidos: 1 });
  });

  it.each([0, 1, 2, 3])('con %i fallos previos sigue', (previos) => {
    expect(pasoDelSondeo({ tipo: 'fallo' }, previos)).toEqual({
      seguir: true,
      sustituir: false,
      fallosSeguidos: previos + 1,
    });
  });

  it('el quinto fallo seguido (4 previos) para el sondeo y no sustituye', () => {
    expect(pasoDelSondeo({ tipo: 'fallo' }, 4)).toEqual({ seguir: false, sustituir: false, fallosSeguidos: 5 });
  });

  it('pasado el límite sigue parado', () => {
    expect(pasoDelSondeo({ tipo: 'fallo' }, 5)).toEqual({ seguir: false, sustituir: false, fallosSeguidos: 6 });
  });

  it('tras un éxito la cuenta empieza de nuevo: un fallo después de 4 fallos y un éxito sigue', () => {
    const exito = pasoDelSondeo({ tipo: 'igual', llevaMarca: true }, 4);
    expect(pasoDelSondeo({ tipo: 'fallo' }, exito.fallosSeguidos)).toEqual({
      seguir: true,
      sustituir: false,
      fallosSeguidos: 1,
    });
  });
});
