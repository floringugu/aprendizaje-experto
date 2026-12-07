import { describe, expect, it } from 'vitest';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { PropuestaDeNombreGuardada } from '../../../../src/aplicacion/mate/mesa.ts';
import {
  aprobarLasPropuestas,
  conPropuestas,
  nombreEIconoDelObjetivo,
  objetivosSinNombre,
} from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
import { ICONO_DE_RESPALDO } from '../../../../src/dominio/mate/nombre-e-icono.ts';
import { item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';

// Las propuestas de nombre y de icono de los objetivos aprobados (MATE-10.7 a 10.13): qué objetivos faltan, cómo
// entran en el borrador, cómo pasan al aprobado y con qué nombre se enseña un objetivo.

/** Un objetivo aprobado con nombre e icono. */
const nombrado = (id: string): ObjetivoContenido => ({ ...objetivo(id), nombre: `Nombre de ${id}`, icono: 'i1' });

/** Una propuesta de la IA para ese objetivo. */
const propuesta = (id: string, nombre = `Propuesta de ${id}`, icono = 'b1'): PropuestaDeNombreGuardada => ({
  objetivo: id,
  nombre,
  icono,
});

describe('objetivosSinNombre', () => {
  it('@MATE-10.7 da los objetivos sin nombre o sin icono, en su orden y con su instrucción', () => {
    const sinIcono = { ...objetivo('O3'), nombre: 'Solo nombre' };
    const sinNombre = { ...objetivo('O4'), icono: 'i1' };
    const mesa = mesaDe({}, { objetivos: [objetivo('O1'), nombrado('O2'), sinIcono, sinNombre] });
    expect(objetivosSinNombre(mesa)).toStrictEqual([
      { objetivo: 'O1', instruccion: 'Instrucción de O1' },
      { objetivo: 'O3', instruccion: 'Instrucción de O3' },
      { objetivo: 'O4', instruccion: 'Instrucción de O4' },
    ]);
  });

  it('@MATE-10.9 no da los que ya tienen propuesta en el borrador', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O2')] }, { objetivos: [objetivo('O1'), objetivo('O2')] });
    expect(objetivosSinNombre(mesa).map(({ objetivo: id }) => id)).toStrictEqual(['O1']);
  });

  it('@MATE-10.1 no cuenta los objetivos pendientes del borrador', () => {
    const mesa = mesaDe({ objetivos: [objetivo('O9')] }, { objetivos: [nombrado('O1')] });
    expect(objetivosSinNombre(mesa)).toStrictEqual([]);
  });
});

describe('conPropuestas', () => {
  it('@MATE-10.9 crea `propuestas_de_nombre` si el borrador no la tenía y no toca lo demás', () => {
    const mesa = mesaDe({ items: [item('I1')] }, { objetivos: [objetivo('O1')] });
    const resultado = conPropuestas(mesa, [propuesta('O1')]);
    expect(resultado.borrador.propuestas_de_nombre).toStrictEqual([propuesta('O1')]);
    expect(resultado.borrador.items).toStrictEqual(mesa.borrador.items);
    expect(resultado.aprobado).toStrictEqual(mesa.aprobado);
  });

  it('@MATE-10.9 añade al final las de otros objetivos', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] });
    expect(conPropuestas(mesa, [propuesta('O2'), propuesta('O3')]).borrador.propuestas_de_nombre).toStrictEqual([
      propuesta('O1'),
      propuesta('O2'),
      propuesta('O3'),
    ]);
  });

  it('@MATE-10.9 la del mismo objetivo sustituye a la anterior en su sitio', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1'), propuesta('O2'), propuesta('O3')] });
    const nueva = propuesta('O2', 'Nombre nuevo', 'b2');
    expect(conPropuestas(mesa, [nueva]).borrador.propuestas_de_nombre).toStrictEqual([
      propuesta('O1'),
      nueva,
      propuesta('O3'),
    ]);
  });

  it('@MATE-10.9 si la lista nueva repite un objetivo, queda la última', () => {
    const mesa = mesaDe({});
    const resultado = conPropuestas(mesa, [propuesta('O1', 'Primera'), propuesta('O1', 'Segunda')]);
    expect(resultado.borrador.propuestas_de_nombre).toStrictEqual([propuesta('O1', 'Segunda')]);
  });

  it('@MATE-10.9 no cambia la mesa de partida', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] });
    conPropuestas(mesa, [propuesta('O1', 'Otro')]);
    expect(mesa.borrador.propuestas_de_nombre).toStrictEqual([propuesta('O1')]);
  });
});

describe('aprobarLasPropuestas', () => {
  it('@MATE-10.13 pasa cada propuesta a su objetivo y lo demás del objetivo no cambia', () => {
    const original = { ...objetivo('O1'), diagrama: '<svg/>' };
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1', 'Sumas', 'b2')] },
      { objetivos: [original, objetivo('O2')], items: [item('I1')] },
    );
    const { aprobado } = aprobarLasPropuestas(mesa);
    expect(aprobado.objetivos).toStrictEqual([{ ...original, nombre: 'Sumas', icono: 'b2' }, objetivo('O2')]);
    expect(aprobado.items).toStrictEqual(mesa.aprobado.items);
  });

  it('@MATE-10.13 el objetivo aprobado queda sin `iconos_sugeridos`, ni la propiedad', () => {
    const conSugeridos = { ...objetivo('O1'), iconos_sugeridos: ['i2', 'i3'] };
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, { objetivos: [conSugeridos] });
    const aprobado = aprobarLasPropuestas(mesa).aprobado.objetivos[0];
    expect(aprobado).toBeDefined();
    expect(Object.keys(aprobado ?? {})).not.toContain('iconos_sugeridos');
  });

  it('@MATE-10.13 el borrador pierde la propiedad `propuestas_de_nombre`, no la deja vacía', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1')], items: [item('I1')] },
      { objetivos: [objetivo('O1')] },
    );
    const { borrador } = aprobarLasPropuestas(mesa);
    expect(Object.keys(borrador)).not.toContain('propuestas_de_nombre');
    expect(borrador.items).toStrictEqual(mesa.borrador.items);
  });

  it('@MATE-10.13 una propuesta de un objetivo que ya no está en el aprobado se descarta', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O9')] }, { objetivos: [objetivo('O1')] });
    const resultado = aprobarLasPropuestas(mesa);
    expect(resultado.aprobado.objetivos).toStrictEqual([objetivo('O1')]);
    expect(Object.keys(resultado.borrador)).not.toContain('propuestas_de_nombre');
  });

  it('@MATE-10.13 sin propuestas deja el aprobado igual', () => {
    const mesa = mesaDe({}, { objetivos: [objetivo('O1')] });
    expect(aprobarLasPropuestas(mesa).aprobado).toStrictEqual(mesa.aprobado);
  });
});

describe('nombreEIconoDelObjetivo', () => {
  it('@MATE-10.12 la propuesta manda sobre el nombre y el icono aprobados', () => {
    expect(nombreEIconoDelObjetivo(nombrado('O1'), propuesta('O1', 'Nuevo', 'b2'), 30)).toStrictEqual({
      nombre: 'Nuevo',
      icono: 'b2',
    });
  });

  it('@PANT-14.2 sin propuesta, el objetivo aprobado da el suyo', () => {
    expect(nombreEIconoDelObjetivo(nombrado('O1'), undefined, 30)).toStrictEqual({
      nombre: 'Nombre de O1',
      icono: 'i1',
    });
  });

  it.each<[string, ObjetivoContenido]>([
    ['sin nombre ni icono', objetivo('O1')],
    ['solo con nombre', { ...objetivo('O1'), nombre: 'Solo nombre' }],
    ['solo con icono', { ...objetivo('O1'), icono: 'i1' }],
  ])('@MATE-10.12 un objetivo %s da el nombre de respaldo y el icono de respaldo', (_, sinCompletar) => {
    expect(nombreEIconoDelObjetivo(sinCompletar, undefined, 30)).toStrictEqual({
      nombre: 'Instrucción de O1',
      icono: ICONO_DE_RESPALDO,
    });
  });

  it('@MATE-10.12 el nombre de respaldo se recorta al máximo', () => {
    expect(nombreEIconoDelObjetivo(objetivo('O1'), undefined, 10)).toStrictEqual({
      nombre: 'Instrucci…',
      icono: ICONO_DE_RESPALDO,
    });
  });
});
