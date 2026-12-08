import { describe, expect, it } from 'vitest';
import { apartadoDeLosNombres, rejillaDelObjetivo } from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
import { ICONO_DE_RESPALDO } from '../../../../src/dominio/mate/nombre-e-icono.ts';
import { mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { nombrado, propuesta } from './nombres-e-iconos-fabricas.ts';
import { SUGERIDOS_DE_PRUEBA } from './redaccion-fabricas.ts';

// El icono elegido y los sugeridos de un objetivo para la rejilla de iconos (MATE-10.17): el de la propuesta del
// borrador o, si no la hay, el de su pieza pendiente.

/** Una pieza pendiente del borrador con nombre, icono y los 11 sugeridos, como la deja la petición de nombres. */
const pendienteConSugeridos = (id: string) => ({
  ...objetivo(id),
  nombre: `Pendiente ${id}`,
  icono: 'b1',
  iconos_sugeridos: ['b2', ...SUGERIDOS_DE_PRUEBA.slice(1)],
});

describe('rejillaDelObjetivo', () => {
  it('@MATE-10.17 una propuesta con sugeridos da el elegido y esos sugeridos', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1', { icono: 'i1', iconos_sugeridos: SUGERIDOS_DE_PRUEBA })] },
      { objetivos: [objetivo('O1')] },
    );

    expect(rejillaDelObjetivo(mesa, 'O1')).toStrictEqual({ elegido: 'i1', sugeridos: SUGERIDOS_DE_PRUEBA });
  });

  it('@MATE-10.17 una propuesta sin sugeridos da el elegido y la lista vacía', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, { objetivos: [objetivo('O1')] });

    expect(rejillaDelObjetivo(mesa, 'O1')).toStrictEqual({ elegido: 'i1', sugeridos: [] });
  });

  it('@MATE-10.17 una pieza pendiente del borrador da su icono y sus iconos_sugeridos', () => {
    const mesa = mesaDe({ objetivos: [pendienteConSugeridos('O4')] });

    expect(rejillaDelObjetivo(mesa, 'O4')).toStrictEqual({
      elegido: 'b1',
      sugeridos: ['b2', ...SUGERIDOS_DE_PRUEBA.slice(1)],
    });
  });

  it('@MATE-10.17 una pieza pendiente sin icono ni sugeridos da el icono de respaldo y la lista vacía', () => {
    const mesa = mesaDe({ objetivos: [objetivo('O4')] });

    expect(rejillaDelObjetivo(mesa, 'O4')).toStrictEqual({ elegido: ICONO_DE_RESPALDO, sugeridos: [] });
  });

  it('@MATE-10.17 si el objetivo está en las dos, manda la propuesta', () => {
    const mesa = mesaDe(
      {
        objetivos: [pendienteConSugeridos('O1')],
        propuestas_de_nombre: [propuesta('O1', { icono: 'i2', iconos_sugeridos: ['i1'] })],
      },
      { objetivos: [nombrado('O1')] },
    );

    expect(rejillaDelObjetivo(mesa, 'O1')).toStrictEqual({ elegido: 'i2', sugeridos: ['i1'] });
  });

  it('@MATE-10.17 un objetivo que no es pieza pendiente ni tiene propuesta da undefined, aunque esté aprobado', () => {
    const mesa = mesaDe(
      { objetivos: [pendienteConSugeridos('O4')], propuestas_de_nombre: [propuesta('O1')] },
      { objetivos: [nombrado('O1'), nombrado('O3')] },
    );

    expect(rejillaDelObjetivo(mesa, 'O3')).toBeUndefined();
    expect(rejillaDelObjetivo(mesa, 'O9')).toBeUndefined();
  });

  it('@MATE-10.14 un objetivo aprobado sin nombre ni icono y sin propuesta da el icono de respaldo y ningún sugerido', () => {
    const mesa = mesaDe({}, { objetivos: [objetivo('O2'), nombrado('O3')] });

    expect(rejillaDelObjetivo(mesa, 'O2')).toStrictEqual({ elegido: ICONO_DE_RESPALDO, sugeridos: [] });
  });

  it('@MATE-10.14 un objetivo aprobado al que solo le falta el nombre conserva su icono', () => {
    const mesa = mesaDe({}, { objetivos: [{ ...objetivo('O2'), icono: 'b1' }] });

    expect(rejillaDelObjetivo(mesa, 'O2')).toStrictEqual({ elegido: 'b1', sugeridos: [] });
  });

  it('@MATE-10.17 no cambia la mesa que se le pasa', () => {
    const mesa = mesaDe({ objetivos: [pendienteConSugeridos('O4')] });
    const antes = JSON.stringify(mesa);

    rejillaDelObjetivo(mesa, 'O4');

    expect(JSON.stringify(mesa)).toBe(antes);
  });
});

describe('apartadoDeLosNombres', () => {
  const POR_REVISAR = { titulo: 'Nombres e iconos de los objetivos', marca: 'Por revisar' };
  const SIN_MARCA = { titulo: 'Nombres e iconos de los objetivos', marca: '' };
  const SIN_IA = false;
  const CON_IA = true;

  it('@MATE-10.9 con una propuesta en el borrador sale con la marca «Por revisar»', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, { objetivos: [objetivo('O1'), nombrado('O3')] });

    expect(apartadoDeLosNombres(mesa, CON_IA)).toStrictEqual(POR_REVISAR);
    expect(apartadoDeLosNombres(mesa, SIN_IA)).toStrictEqual(POR_REVISAR);
  });

  it('@MATE-10.14 sin IA y con un objetivo aprobado sin nombre ni icono sale sin marca', () => {
    const mesa = mesaDe({}, { objetivos: [nombrado('O3'), objetivo('O1')] });

    expect(apartadoDeLosNombres(mesa, SIN_IA)).toStrictEqual(SIN_MARCA);
  });

  it('@MATE-10.9 con IA y sin propuestas no sale aunque falten nombres: la aplicación los pide al abrir', () => {
    const mesa = mesaDe({}, { objetivos: [nombrado('O3'), objetivo('O1')] });

    expect(apartadoDeLosNombres(mesa, CON_IA)).toBeUndefined();
  });

  it('@MATE-10.14 un objetivo que solo tiene nombre o solo icono también cuenta como sin nombre', () => {
    const soloNombre = { ...objetivo('O1'), nombre: 'Límites' };
    const soloIcono = { ...objetivo('O2'), icono: 'b1' };

    expect(apartadoDeLosNombres(mesaDe({}, { objetivos: [soloNombre] }), SIN_IA)).toStrictEqual(SIN_MARCA);
    expect(apartadoDeLosNombres(mesaDe({}, { objetivos: [soloIcono] }), SIN_IA)).toStrictEqual(SIN_MARCA);
  });

  it('@MATE-10.9 la propuesta manda sobre los objetivos sin nombre: sigue la marca «Por revisar»', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, { objetivos: [objetivo('O1'), objetivo('O2')] });

    expect(apartadoDeLosNombres(mesa, SIN_IA)).toStrictEqual(POR_REVISAR);
  });

  it('@MATE-10.13 sin propuestas y con todos los objetivos con nombre e icono no sale, con IA o sin ella', () => {
    const mesa = mesaDe({}, { objetivos: [nombrado('O1'), nombrado('O3')] });

    expect(apartadoDeLosNombres(mesa, SIN_IA)).toBeUndefined();
    expect(apartadoDeLosNombres(mesa, CON_IA)).toBeUndefined();
  });

  it('@MATE-10.9 una lista de propuestas vacía no cuenta como propuesta', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [] }, { objetivos: [objetivo('O1')] });

    expect(apartadoDeLosNombres(mesa, SIN_IA)).toStrictEqual(SIN_MARCA);
    expect(apartadoDeLosNombres(mesa, CON_IA)).toBeUndefined();
  });
});
