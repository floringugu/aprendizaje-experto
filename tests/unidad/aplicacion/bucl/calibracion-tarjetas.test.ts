import { describe, expect, it } from 'vitest';
import { objetivoDeLasTarjetas } from '../../../../src/aplicacion/bucl/calibracion.ts';
import { escribirMesa, item, mesaDe, objetivo, problema, reservado } from '../comun/revision-fabricas.ts';
import { DOMINIO, INICIO, PARAMETROS_DEL_BUCLE, prepararBucle, situacionDe } from './preparacion-bucle.ts';
import type { Preparado } from './preparacion-bucle.ts';
import { PRUEBA_DE_LA_SEMANA_2, dominar, registrarEn, registrarPrueba, seguro } from './preparacion-calibracion.ts';

// `objetivoDeLasTarjetas`: el objetivo cuyas tarjetas enseña el bucle que empieza (BUCL-2.6, CALI-5).
// Con los parámetros de prueba, la última semana es la 5, el mínimo son 3 ítems y «seguro» es 70 o más.

const objetivoDeLasTarjetasEn = (preparado: Preparado) =>
  objetivoDeLasTarjetas(preparado.entorno, situacionDe(preparado));

/** Con el mínimo en 2, para que O2 (que solo tiene Q1 y Q2) también pueda tener tarjetas. */
function conMinimoDeDos(preparado: Preparado): void {
  preparado.fijarParametros({ ...PARAMETROS_DEL_BUCLE, minimo_items_calibracion_visual: { valor: 2 } });
}

describe('objetivoDeLasTarjetas: cuándo hay tarjetas', () => {
  it('@CALI-5.1 con la prueba de la última semana y ítems seguros suficientes, es ese objetivo', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2', false), seguro('H3')]);
    expect(objetivoDeLasTarjetasEn(preparado)).toBe('O1');
  });

  it('sin ninguna prueba de retención no hay objetivo', () => {
    expect(objetivoDeLasTarjetasEn(prepararBucle())).toBeUndefined();
  });

  it('@CALI-5.8 la prueba de una semana que no es la última no da tarjetas', () => {
    const preparado = prepararBucle();
    dominar(preparado.estado);
    for (const id of ['H1', 'H2', 'H3']) {
      registrarEn(preparado.estado, { item: id, confianza: 90 });
      registrarEn(preparado.estado, { item: id, contexto: 'retencion', fecha: PRUEBA_DE_LA_SEMANA_2 });
    }
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
  });

  it('@CALI-5.8 un intento de retención anterior a la primera prueba no es de ninguna semana', () => {
    const preparado = prepararBucle();
    dominar(preparado.estado);
    for (const id of ['H1', 'H2', 'H3']) {
      registrarEn(preparado.estado, { item: id, confianza: 90 });
      registrarEn(preparado.estado, { item: id, contexto: 'retencion', fecha: INICIO });
    }
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
  });

  it('@CALI-5.7 con menos tarjetas que el mínimo no hay objetivo; con exactamente el mínimo, sí', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2')]);
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
    registrarPrueba(preparado.estado, [seguro('H3')]);
    expect(objetivoDeLasTarjetasEn(preparado)).toBe('O1');
  });

  it('@CALI-5.2 un ítem con confianza por debajo de la alta no tiene tarjeta, y no cuenta para el mínimo', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2'), seguro('H3', true, 69)]);
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
  });

  it('un objetivo que ya no está dominado no tiene tarjetas: no hay desde cuándo contar las semanas', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2'), seguro('H3')]);
    preparado.estado.avance.cambiarDominado({
      fecha: PRUEBA_DE_LA_SEMANA_2,
      objetivo: 'O1',
      dominado: false,
      acierto: 0,
    });
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
  });

  it('@CALI-5.5 los ítems reservados no tienen tarjeta y no cuentan para el mínimo', () => {
    const preparado = prepararBucle();
    const items = [item('H1'), item('H2'), item('H3'), reservado(problema('R1'))];
    escribirMesa(preparado.ficheros, mesaDe({}, { objetivos: [objetivo('O1')], items }), DOMINIO);
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2'), seguro('R1')]);
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
    // H3 se suma a la prueba ya registrada: ahora hay tres ítems no reservados.
    registrarPrueba(preparado.estado, [seguro('H3')]);
    expect(objetivoDeLasTarjetasEn(preparado)).toBe('O1');
  });

  it('lee `retencion_diferida_semanas`: sin pruebas configuradas no hay tarjetas', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2'), seguro('H3')]);
    preparado.fijarParametros({ ...PARAMETROS_DEL_BUCLE, retencion_diferida_semanas: { valor: [] } });
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
  });
});

describe('objetivoDeLasTarjetas: un objetivo por bucle', () => {
  it('@CALI-5.9 con tarjetas en dos objetivos sale el primero del contenido, no el primero que se probó', () => {
    const preparado = prepararBucle();
    conMinimoDeDos(preparado);
    registrarPrueba(preparado.estado, [seguro('Q1'), seguro('Q2')], 'O2');
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2')], 'O1');
    expect(objetivoDeLasTarjetasEn(preparado)).toBe('O1');
  });

  it('@CALI-5.9 un objetivo ya enseñado se salta y sale el siguiente; cuando se acaban, ninguno', () => {
    const preparado = prepararBucle();
    conMinimoDeDos(preparado);
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2')], 'O1');
    registrarPrueba(preparado.estado, [seguro('Q1'), seguro('Q2')], 'O2');
    preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [], tarjetas: 'O1' });
    expect(objetivoDeLasTarjetasEn(preparado)).toBe('O2');
    preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [], tarjetas: 'O2' });
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
  });

  it('@CALI-5.9 un bucle posterior sin tarjetas no hace olvidar lo ya enseñado', () => {
    const preparado = prepararBucle();
    registrarPrueba(preparado.estado, [seguro('H1'), seguro('H2'), seguro('H3')]);
    preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [], tarjetas: 'O1' });
    preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    expect(objetivoDeLasTarjetasEn(preparado)).toBeUndefined();
  });
});
