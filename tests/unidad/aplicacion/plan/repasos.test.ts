import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno, type EstadoDominio } from '../../../../src/aplicacion/comun/estado.ts';
import { consultarRepasos } from '../../../../src/aplicacion/plan/repasos.ts';
import type { Repaso } from '../../../../src/aplicacion/comun/sesiones.ts';
import { MS_POR_SEMANA } from '../../../../src/dominio/comun/unidades.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo, problema, reservado } from '../comun/revision-fabricas.ts';

// Los repasos que ve la persona: las pruebas de retención de los objetivos dominados (MAST-7) y, detrás, el
// siguiente repaso de cada ítem que el planificador programó al responderlo (PLAN).

const DOMINIO = 'ficticio';
const LUNES = new Date('2026-03-02T09:00:00Z');
const MARTES = new Date('2026-03-03T09:00:00Z');
const MIERCOLES = new Date('2026-03-04T09:00:00Z');

/**
 * Lo aprobado: el hecho H1 de O1, el problema Q1 de O2 y el reservado R1 de O1. Lo del borrador: el ítem I9, que
 * nadie ha aprobado.
 */
const MESA = mesaDe(
  { items: [item('I9')] },
  {
    objetivos: [objetivo('O1'), objetivo('O2')],
    items: [item('H1'), problema('Q1', undefined, 'O2'), reservado(item('R1'))],
  },
);

/** Un entorno con esa mesa guardada y una prueba de retención, a la semana de dominar el objetivo. */
function entornoDeRepasos(): { readonly entorno: Entorno; readonly estado: EstadoDominio } {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, MESA, DOMINIO);
  const dependencias = dependenciasDePrueba(ficheros, () => ({ retencion_diferida_semanas: { valor: [1] } }));
  const entorno = { dependencias, persona: new EstadoPersona() };
  return { entorno, estado: entorno.persona.estadoDe(DOMINIO) };
}

/** Lo que consultar los repasos devuelve, o un error si rechaza. */
function repasosDe(entorno: Entorno): readonly Repaso[] {
  const resultado = consultarRepasos(entorno, { dominio: DOMINIO });
  if (!resultado.ok) {
    throw new Error(resultado.motivo);
  }
  return resultado.valor;
}

describe('consultarRepasos: los repasos de los ítems', () => {
  it('@PLAN-4.1 sin ítems programados solo salen las pruebas de retención', () => {
    const { entorno, estado } = entornoDeRepasos();
    expect(repasosDe(entorno)).toStrictEqual([]);
    estado.avance.cambiarDominado({ fecha: LUNES, objetivo: 'O2', dominado: true, acierto: 0.9 });
    const semanaDespues = new Date(LUNES.getTime() + MS_POR_SEMANA);
    expect(repasosDe(entorno)).toStrictEqual([{ clase: 'retencion', objetivo: 'O2', fecha: semanaDespues }]);
  });

  it('@PLAN-1.1 cada ítem programado sale con su objetivo, en el orden en que se programó, tras la retención', () => {
    const { entorno, estado } = entornoDeRepasos();
    estado.avance.cambiarDominado({ fecha: LUNES, objetivo: 'O1', dominado: true, acierto: 0.9 });
    estado.repasos.programar('Q1', { fecha: MIERCOLES });
    estado.repasos.programar('H1', { fecha: MARTES });
    expect(repasosDe(entorno)).toStrictEqual([
      { clase: 'retencion', objetivo: 'O1', fecha: new Date(LUNES.getTime() + MS_POR_SEMANA) },
      { clase: 'repaso', objetivo: 'O2', item: 'Q1', fecha: MIERCOLES },
      { clase: 'repaso', objetivo: 'O1', item: 'H1', fecha: MARTES },
    ]);
  });

  it('@MAST-8.1 un reservado programado no sale: nunca se repasa', () => {
    const { entorno, estado } = entornoDeRepasos();
    estado.repasos.programar('R1', { fecha: MARTES });
    estado.repasos.programar('H1', { fecha: MARTES });
    expect(repasosDe(entorno).map(({ item: id }) => id)).toStrictEqual(['H1']);
  });

  it('@PLAN-4.1 un ítem programado que no está en el contenido aprobado no sale, sea del borrador o ya no exista', () => {
    const { entorno, estado } = entornoDeRepasos();
    estado.repasos.programar('I9', { fecha: MARTES });
    estado.repasos.programar('X1', { fecha: MARTES });
    estado.repasos.programar('Q1', { fecha: MARTES });
    expect(repasosDe(entorno).map(({ item: id }) => id)).toStrictEqual(['Q1']);
  });
});
