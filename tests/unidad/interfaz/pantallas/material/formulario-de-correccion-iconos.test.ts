import { describe, expect, it } from 'vitest';
import type { Pendiente } from '../../../../../src/aplicacion/mate/mesa.ts';
import {
  controlDelRechazo,
  piezaCorregida,
  valoresDeLaPieza,
} from '../../../../../src/interfaz/pantallas/material/formulario-de-correccion.ts';
import { motivoParaLaPersona } from '../../../../../src/interfaz/pantallas/material/motivo-de-correccion.ts';
import { objetivo } from '../../../aplicacion/comun/revision-fabricas.ts';
import { OBJETIVO } from './piezas-del-formulario.ts';

// Corregir el nombre y el icono de un objetivo del borrador (@MATE-10.4, @MATE-10.5).

const NOMBRADO: Pendiente = {
  tipo: 'objetivo',
  pieza: { ...objetivo('O1'), nombre: 'Derivadas', icono: 'derivadas' },
};

describe('valoresDeLaPieza: el nombre y el icono de un objetivo', () => {
  // @MATE-10.4
  it('un objetivo con nombre e icono los lleva como campos', () => {
    expect(valoresDeLaPieza(NOMBRADO)).toMatchObject({ nombre: 'Derivadas', icono: 'derivadas' });
  });

  // @MATE-10.4
  it('un objetivo de un borrador viejo no tiene esos campos', () => {
    const valores = valoresDeLaPieza(OBJETIVO);
    expect(valores).not.toHaveProperty('nombre');
    expect(valores).not.toHaveProperty('icono');
  });
});

describe('piezaCorregida: el nombre y el icono de un objetivo', () => {
  // @MATE-10.4
  it('sin tocar los campos da la pieza original', () => {
    expect(piezaCorregida(NOMBRADO, valoresDeLaPieza(NOMBRADO))).toStrictEqual(NOMBRADO.pieza);
  });

  // @MATE-10.4
  it('cambia el nombre y el icono sin espacios de los lados y deja lo demás', () => {
    const valores = { ...valoresDeLaPieza(NOMBRADO), nombre: '  Reglas de derivación ', icono: 'tema-general' };
    expect(piezaCorregida(NOMBRADO, valores)).toStrictEqual({
      ...NOMBRADO.pieza,
      nombre: 'Reglas de derivación',
      icono: 'tema-general',
    });
  });

  // @MATE-10.5
  it('un nombre borrado o un icono sin elegir se mandan vacíos, para que corregirPieza los rechace', () => {
    const valores = { ...valoresDeLaPieza(NOMBRADO), nombre: '', icono: '' };
    expect(piezaCorregida(NOMBRADO, valores)).toMatchObject({ nombre: '', icono: '' });
  });

  // @MATE-10.4
  it('un objetivo viejo no gana nombre ni icono aunque lleguen en el cuerpo', () => {
    const corregida = piezaCorregida(OBJETIVO, { ...valoresDeLaPieza(OBJETIVO), nombre: 'X', icono: 'derivadas' });
    expect(corregida).not.toHaveProperty('nombre');
    expect(corregida).not.toHaveProperty('icono');
  });
});

describe('el rechazo de un nombre o un icono', () => {
  // @MATE-10.5
  it('sale junto a su campo', () => {
    expect(controlDelRechazo('nombre', NOMBRADO)).toBe('nombre');
    expect(controlDelRechazo('icono', NOMBRADO)).toBe('icono');
  });

  it('en un objetivo viejo, que no tiene el campo, el motivo va arriba', () => {
    expect(controlDelRechazo('nombre', OBJETIVO)).toBeUndefined();
  });

  // @MATE-10.5
  it('el motivo nombra el campo con su etiqueta', () => {
    expect(motivoParaLaPersona('nombre', 'No se guarda: falta «nombre» en el objetivo O4.')).toBe(
      'No se guarda: falta «Nombre» en el objetivo O4.',
    );
    expect(motivoParaLaPersona('icono', 'No se guarda: «icono» no vale.')).toBe('No se guarda: «Icono» no vale.');
  });
});
