import { describe, expect, it } from 'vitest';
import { controlDelRechazo } from '../../../../../src/interfaz/pantallas/material/formulario-de-correccion.ts';
import {
  CATEGORIA,
  conFuente,
  dentro,
  ITEM_ESCRITO,
  ITEM_NUMERICO,
  ITEM_OPCIONES,
  OBJETIVO,
  TAREA,
} from './piezas-del-formulario.ts';

// Del rechazo de `corregirPieza` al campo del formulario junto al que se enseña (decisión 10 de `pant-pantallas-material`).

describe('controlDelRechazo', () => {
  it('enunciado, instruccion y descripcion son el texto', () => {
    expect(controlDelRechazo('enunciado', ITEM_OPCIONES)).toBe('texto');
    expect(controlDelRechazo('enunciado', TAREA)).toBe('texto');
    expect(controlDelRechazo('instruccion', OBJETIVO)).toBe('texto');
    expect(controlDelRechazo('descripcion', CATEGORIA)).toBe('texto');
  });

  it('feedback, pasos, antes_de, documento, lugar y fragmento son el mismo nombre si la pieza los tiene', () => {
    expect(controlDelRechazo('feedback', ITEM_OPCIONES)).toBe('feedback');
    expect(controlDelRechazo('pasos', dentro())).toBe('pasos');
    expect(controlDelRechazo('antes_de', TAREA)).toBe('antes_de');
    const citada = conFuente(CATEGORIA);
    for (const campo of ['documento', 'lugar', 'fragmento']) {
      expect(controlDelRechazo(campo, citada)).toBe(campo);
    }
  });

  it('fuente es el documento si la pieza trae cita', () => {
    expect(controlDelRechazo('fuente', conFuente(TAREA))).toBe('documento');
  });

  it('opciones, correcta, aceptadas, valor y unidades, solo en el ítem que los tiene', () => {
    expect(controlDelRechazo('opciones', ITEM_OPCIONES)).toBe('opciones');
    expect(controlDelRechazo('correcta', ITEM_OPCIONES)).toBe('correcta');
    expect(controlDelRechazo('opciones', ITEM_ESCRITO)).toBeUndefined();
    expect(controlDelRechazo('correcta', ITEM_NUMERICO)).toBeUndefined();
    expect(controlDelRechazo('aceptadas', ITEM_ESCRITO)).toBe('aceptadas');
    expect(controlDelRechazo('aceptadas', ITEM_OPCIONES)).toBeUndefined();
    expect(controlDelRechazo('valor', ITEM_NUMERICO)).toBe('valor');
    expect(controlDelRechazo('unidades', ITEM_NUMERICO)).toBe('unidades');
    expect(controlDelRechazo('valor', ITEM_ESCRITO)).toBeUndefined();
    expect(controlDelRechazo('unidades', ITEM_OPCIONES)).toBeUndefined();
  });

  it('respuesta y tolerancia son el primer campo de la respuesta, según su forma', () => {
    for (const campo of ['respuesta', 'tolerancia']) {
      expect(controlDelRechazo(campo, ITEM_OPCIONES)).toBe('opciones');
      expect(controlDelRechazo(campo, ITEM_ESCRITO)).toBe('aceptadas');
      expect(controlDelRechazo(campo, ITEM_NUMERICO)).toBe('valor');
      expect(controlDelRechazo(campo, TAREA)).toBeUndefined();
    }
  });

  it('un campo que la pieza no enseña deja el motivo arriba', () => {
    expect(controlDelRechazo('feedback', TAREA)).toBeUndefined();
    expect(controlDelRechazo('antes_de', ITEM_OPCIONES)).toBeUndefined();
    expect(controlDelRechazo('pasos', OBJETIVO)).toBeUndefined();
    expect(controlDelRechazo('enunciado', dentro())).toBeUndefined();
    // Sin cita en la pieza, no hay controles de la cita.
    expect(controlDelRechazo('fuente', CATEGORIA)).toBeUndefined();
    expect(controlDelRechazo('fragmento', CATEGORIA)).toBeUndefined();
  });

  it('un campo que no es del formulario, o sin campo, deja el motivo arriba', () => {
    expect(controlDelRechazo(undefined, ITEM_OPCIONES)).toBeUndefined();
    for (const campo of ['id', 'tipo', 'dominio', 'pieza', 'reservado', 'texto', '', 'constructor']) {
      expect(controlDelRechazo(campo, ITEM_OPCIONES)).toBeUndefined();
    }
  });
});
