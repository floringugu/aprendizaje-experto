import { describe, expect, it } from 'vitest';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { sinPropiedad } from '../../../../src/dominio/comun/sin-propiedad.ts';
import type { Mesa } from '../../../../src/aplicacion/mate/mesa.ts';
import { aplicar } from '../../../../src/aplicacion/mate/revision.ts';
import {
  MAXIMO_DEL_NOMBRE,
  REGLAS_DE_PRUEBA,
  aplicado,
  item,
  mesaDe,
  objetivo,
  rechazado,
} from '../comun/revision-fabricas.ts';

// El nombre y el icono de un objetivo al aprobarlo y al corregirlo (MATE-10.5, MATE-10.6).

/** Un objetivo del borrador con nombre, icono y sugeridos, como lo deja la petición de nombres. */
const conNombre: ObjetivoContenido = {
  ...objetivo('O1'),
  nombre: 'Fracciones',
  icono: 'i1',
  iconos_sugeridos: ['i2', 'tema-general'],
};
const mesaConNombre = mesaDe({ objetivos: [conNombre] });
/** Un borrador de antes de MATE-10: el objetivo no lleva ni nombre ni icono. */
const mesaVieja = mesaDe({ objetivos: [objetivo('O1')] });

const corregir = (mesa: Mesa, corregida: unknown): Mesa => aplicado(mesa, { tipo: 'corregir', pieza: 'O1', corregida });
const rechazarCorreccion = (mesa: Mesa, corregida: unknown): ReturnType<typeof rechazado> =>
  rechazado(mesa, { tipo: 'corregir', pieza: 'O1', corregida });

describe('aplicar: aprobar un objetivo con nombre', () => {
  it('@MATE-10.6 el objetivo entra con su nombre y su icono y sin iconos_sugeridos, ni siquiera como undefined', () => {
    const nueva = aplicado(mesaConNombre, { tipo: 'aprobar', pieza: 'O1' });
    const aprobado = nueva.aprobado.objetivos[0];
    expect(aprobado).toStrictEqual({ ...objetivo('O1'), nombre: 'Fracciones', icono: 'i1' });
    expect(Object.keys(aprobado ?? {})).not.toContain('iconos_sugeridos');
  });

  it('@MATE-10.6 lo demás del objetivo se conserva: la instrucción, la fuente y el diagrama', () => {
    const fuente = { documento: 'apuntes.pdf', lugar: 'página 1', fragmento: 'texto' };
    const completo: ObjetivoContenido = { ...conNombre, fuente, diagrama: '<svg/>' };
    const nueva = aplicado(mesaDe({ objetivos: [completo] }), { tipo: 'aprobar', pieza: 'O1' });
    expect(nueva.aprobado.objetivos[0]).toMatchObject({ instruccion: 'Instrucción de O1', fuente, diagrama: '<svg/>' });
  });

  it('@MATE-10.6 un objetivo de antes de MATE-10 entra como siempre, sin nombre ni icono', () => {
    const nueva = aplicado(mesaVieja, { tipo: 'aprobar', pieza: 'O1' });
    expect(nueva.aprobado.objetivos).toStrictEqual([objetivo('O1')]);
  });
});

describe('aplicar: corregir el nombre y el icono de un objetivo', () => {
  it.each([
    ['sin la propiedad', undefined],
    ['vacío', ''],
    ['solo espacios', '   '],
  ])('@MATE-10.5 un nombre %s no se guarda: rechaza con el campo nombre y "le falta el nombre"', (_caso, nombre) => {
    const sinNombre = sinPropiedad(conNombre, 'nombre');
    const corregida = nombre === undefined ? sinNombre : { ...conNombre, nombre };
    const resultado = rechazarCorreccion(mesaConNombre, corregida);
    expect(resultado).toMatchObject({
      ok: false,
      campo: 'nombre',
      motivo: 'No se guarda la corrección: le falta el nombre.',
    });
  });

  it('@MATE-10.5 un nombre de 31 caracteres no se guarda: campo nombre y el máximo en el motivo', () => {
    const largo = 'x'.repeat(MAXIMO_DEL_NOMBRE + 1);
    const resultado = rechazarCorreccion(mesaConNombre, { ...conNombre, nombre: largo });
    expect(resultado).toMatchObject({
      campo: 'nombre',
      motivo: 'No se guarda la corrección: su nombre pasa de 30 caracteres.',
    });
  });

  it('@MATE-10.5 un nombre de 30 caracteres sí vale', () => {
    const justo = 'x'.repeat(MAXIMO_DEL_NOMBRE);
    expect(corregir(mesaConNombre, { ...conNombre, nombre: justo }).borrador.objetivos[0]?.nombre).toBe(justo);
  });

  it('@MATE-10.5 un icono fuera del catálogo no se guarda: campo icono', () => {
    const resultado = rechazarCorreccion(mesaConNombre, { ...conNombre, icono: '<svg/>' });
    expect(resultado).toMatchObject({
      campo: 'icono',
      motivo: 'No se guarda la corrección: su icono no está en el catálogo.',
    });
  });

  it('@MATE-10.5 un nombre sin icono rechaza con el campo icono y "le falta el icono"', () => {
    const sinIcono = sinPropiedad(conNombre, 'icono');
    expect(rechazarCorreccion(mesaConNombre, sinIcono)).toMatchObject({
      campo: 'icono',
      motivo: 'No se guarda la corrección: le falta el icono.',
    });
  });

  it('@MATE-10.5 un rechazo no cambia nada de la mesa', () => {
    const resultado = aplicar(
      mesaConNombre,
      { tipo: 'corregir', pieza: 'O1', corregida: { ...conNombre, nombre: '' } },
      REGLAS_DE_PRUEBA,
    );
    expect(resultado.ok).toBe(false);
    expect(mesaConNombre.borrador.objetivos).toStrictEqual([conNombre]);
  });

  it('@MATE-10.5 se guarda el nombre sin los espacios de los extremos y el objetivo sigue pendiente', () => {
    const nueva = corregir(mesaConNombre, { ...conNombre, nombre: '  Decimales \n' });
    expect(nueva.borrador.objetivos).toStrictEqual([{ ...conNombre, nombre: 'Decimales' }]);
    expect(nueva.aprobado.objetivos).toStrictEqual([]);
  });

  it('@MATE-10.5 el nombre se cuenta ya sin espacios: 30 caracteres con espacios alrededor valen', () => {
    const justo = 'x'.repeat(MAXIMO_DEL_NOMBRE);
    const nueva = corregir(mesaConNombre, { ...conNombre, nombre: ` ${justo} ` });
    expect(nueva.borrador.objetivos[0]?.nombre).toBe(justo);
  });

  it('@MATE-10.5 un objetivo de antes de MATE-10 se corrige sin nombre ni icono', () => {
    const corregida = { ...objetivo('O1'), instruccion: 'Nueva instrucción' };
    expect(corregir(mesaVieja, corregida).borrador.objetivos).toStrictEqual([corregida]);
  });

  it('@MATE-10.5 un objetivo de antes de MATE-10 se puede corregir a uno con nombre e icono', () => {
    const nueva = corregir(mesaVieja, { ...objetivo('O1'), nombre: ' Fracciones ', icono: 'i2' });
    expect(nueva.borrador.objetivos).toStrictEqual([{ ...objetivo('O1'), nombre: 'Fracciones', icono: 'i2' }]);
  });

  it('@MATE-10.5 un objetivo viejo corregido con solo un nombre exige también el icono', () => {
    expect(rechazarCorreccion(mesaVieja, { ...objetivo('O1'), nombre: 'Fracciones' })).toMatchObject({
      campo: 'icono',
    });
  });

  it('@MATE-10.5 un objetivo con nombre no se puede corregir a uno sin nombre ni icono', () => {
    expect(rechazarCorreccion(mesaConNombre, objetivo('O1'))).toMatchObject({ campo: 'nombre' });
  });

  it('@MATE-10.5 corregir otro campo de un objetivo con nombre válido lo guarda y conserva sus iconos sugeridos', () => {
    const corregida = { ...conNombre, instruccion: 'Otra' };
    expect(corregir(mesaConNombre, corregida).borrador.objetivos).toStrictEqual([corregida]);
  });

  it('@MATE-10.5 la corrección de un ítem no mira el nombre ni el icono', () => {
    const mesa = mesaDe({ objetivos: [conNombre], items: [item('I1')] });
    const corregida = { ...item('I1'), nombre: '' };
    const nueva = aplicado(mesa, { tipo: 'corregir', pieza: 'I1', corregida });
    expect(nueva.borrador.items).toStrictEqual([corregida]);
  });
});
