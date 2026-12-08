import { describe, expect, it } from 'vitest';
import { rejillaDelObjetivo } from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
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

  it('@MATE-10.17 no cambia la mesa que se le pasa', () => {
    const mesa = mesaDe({ objetivos: [pendienteConSugeridos('O4')] });
    const antes = JSON.stringify(mesa);

    rejillaDelObjetivo(mesa, 'O4');

    expect(JSON.stringify(mesa)).toBe(antes);
  });
});
