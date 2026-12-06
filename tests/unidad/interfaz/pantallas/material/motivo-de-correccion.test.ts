import { describe, expect, it } from 'vitest';
import { motivoParaLaPersona } from '../../../../../src/interfaz/pantallas/material/motivo-de-correccion.ts';

// Del motivo de `corregirPieza` al que lee la persona: la etiqueta del campo en lugar de la propiedad del formato.

describe('motivoParaLaPersona', () => {
  it('nombra la propiedad con la etiqueta de su campo', () => {
    expect(
      motivoParaLaPersona('feedback', 'No se guarda la corrección: falta o no es válido «feedback» en el ítem I7.'),
    ).toBe('No se guarda la corrección: falta o no es válido «Explicación (feedback)» en el ítem I7.');
    expect(
      motivoParaLaPersona('correcta', 'No se guarda la corrección: falta o no es válido «correcta» en el ítem I7.'),
    ).toBe('No se guarda la corrección: falta o no es válido «Respuesta correcta» en el ítem I7.');
  });

  it('«Va antes de» pide el id de otra tarea y escribe el id entre «»', () => {
    expect(
      motivoParaLaPersona(
        'antes_de',
        'No se guarda la corrección: «antes_de» tiene que ser el id de otra tarea, del borrador o del aprobado, y "T9" no lo es.',
      ),
    ).toBe('No se guarda la corrección: «Va antes de» tiene que ser el id de otra tarea y «T9» no lo es.');
  });

  it('la tolerancia, que el formulario no tiene, dice qué cambiar', () => {
    expect(
      motivoParaLaPersona('tolerancia', 'No se guarda la corrección: falta o no es válido «tolerancia» en el ítem I7.'),
    ).toBe(
      'No se guarda la corrección: un ítem con valor 0 no puede llevar tolerancia. Pon otro valor, o pide que se quite la tolerancia.',
    );
  });

  it('un motivo sin campo, o de un campo sin etiqueta, queda como está', () => {
    const motivo = 'No se guarda la corrección: el id ya lo usa otra pieza.';
    expect(motivoParaLaPersona(undefined, motivo)).toBe(motivo);
    expect(motivoParaLaPersona('id', motivo)).toBe(motivo);
  });
});
