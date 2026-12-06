import { describe, expect, it } from 'vitest';
import { INICIO, PETICION, prepararBucle } from './preparacion-bucle.ts';
import type { Preparado } from './preparacion-bucle.ts';
import { registrarPrueba, seguro } from './preparacion-calibracion.ts';

// `abrirTarjeta` (BUCL-2.6, CALI-5.6): la tarjeta de un ítem de la última pantalla de calibración.

const SIN_TARJETAS = { ok: false, motivo: 'No hay tarjetas de calibración que abrir.' };
const SIN_TARJETA_DEL_ITEM = {
  ok: false,
  motivo: 'El ítem no tiene tarjeta en la última pantalla de calibración.',
};

/** Una prueba con tarjetas para H1 (80), H2 (95) y H3 (70), y un bucle que enseñó las de O1. */
function conTarjetasEnsenadas(): Preparado {
  const preparado = prepararBucle();
  registrarPrueba(preparado.estado, [seguro('H1', true, 80), seguro('H2', false, 95), seguro('H3', true, 70)]);
  preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [], tarjetas: 'O1' });
  return preparado;
}

const abrir = (preparado: Preparado, item: string) => preparado.casos.abrirTarjeta({ ...PETICION, item });

describe('abrirTarjeta', () => {
  it.each([
    ['H1', 80],
    ['H2', 95],
    ['H3', 70],
  ])('@CALI-5.6 el ítem %s enseña su enunciado, su respuesta y la confianza de su tarjeta (%i)', (item, confianza) => {
    expect(abrir(conTarjetasEnsenadas(), item)).toStrictEqual({
      ok: true,
      valor: { item, enunciado: `Enunciado de ${item}`, respuestaCorrecta: 'a', confianza },
    });
  });

  it('@CALI-5.6 abrirla no es un intento ni cambia el estado', () => {
    const preparado = conTarjetasEnsenadas();
    const intentos = preparado.estado.respuestas.intentos.length;
    const cambios = preparado.entorno.persona.cambios;
    expect(abrir(preparado, 'H1').ok).toBe(true);
    expect(preparado.estado.respuestas.intentos).toHaveLength(intentos);
    expect(preparado.entorno.persona.cambios).toBe(cambios);
  });

  it('rechaza si no hay ningún bucle', () => {
    expect(abrir(prepararBucle(), 'H1')).toStrictEqual(SIN_TARJETAS);
  });

  it('rechaza si el último bucle no enseñó tarjetas', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2'), seguro('H3')]);
    preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    expect(abrir(preparado, 'H1')).toStrictEqual(SIN_TARJETAS);
  });

  it('rechaza un ítem que no tiene tarjeta en la pantalla, esté o no en el contenido', () => {
    const preparado = conTarjetasEnsenadas();
    expect(abrir(preparado, 'H4')).toStrictEqual(SIN_TARJETA_DEL_ITEM);
    expect(abrir(preparado, 'NO_EXISTE')).toStrictEqual(SIN_TARJETA_DEL_ITEM);
  });

  it('rechaza un dominio no válido', () => {
    const preparado = conTarjetasEnsenadas();
    expect(preparado.casos.abrirTarjeta({ dominio: '../fuera', item: 'H1' }).ok).toBe(false);
  });
});
