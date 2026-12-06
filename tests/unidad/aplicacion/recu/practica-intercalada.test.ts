import { describe, expect, it } from 'vitest';
import type { ItemContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { iniciarSesion } from '../../../../src/aplicacion/recu/practica.ts';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import {
  categoria,
  categoriaConGrupo,
  escribirMesa,
  mesaDe,
  objetivo,
  problema,
  reservado,
} from '../comun/revision-fabricas.ts';

const DOMINIO = 'ficticio';
const PARAMETROS: ParametrosJson = { fase_intercalado: { valor: 'intermedio' } };

interface Opciones {
  readonly fase: Fase;
  readonly items: readonly ItemContenido[];
  readonly dominados?: readonly string[];
}

/** C1 y C2 en el grupo G1; C5, sin grupo; tres objetivos. */
function entornoDe({ fase, items, dominados = [] }: Opciones): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(
    ficheros,
    mesaDe(
      {},
      {
        objetivos: [objetivo('O1'), objetivo('O2'), objetivo('O3')],
        categorias: [categoriaConGrupo('C1', 'G1'), categoriaConGrupo('C2', 'G1'), categoria('C5')],
        items: [...items],
      },
    ),
    DOMINIO,
  );
  const entorno: Entorno = {
    dependencias: dependenciasDePrueba(ficheros, () => PARAMETROS),
    persona: new EstadoPersona(),
  };
  const estado = entorno.persona.estadoDe(DOMINIO);
  estado.avance.cambiarFase(AHORA, fase);
  dominados.forEach((id) => {
    estado.avance.cambiarDominado({ fecha: AHORA, objetivo: id, dominado: true, acierto: 1 });
  });
  return entorno;
}

function sesionDe(entorno: Entorno, peticion: { objetivo?: string; categoria?: string; grupo?: string }) {
  return iniciarSesion(entorno, { dominio: DOMINIO, tipo: 'practica', ...peticion });
}

function idsDe(sesion: Sesion): string[] {
  return sesion.elementos.flatMap((elemento) => (elemento.tipo === 'item' ? [elemento.item.id] : []));
}

function aceptada(resultado: ReturnType<typeof sesionDe>): Sesion {
  if (!resultado.ok) {
    throw new Error(`Rechazada: ${resultado.motivo}`);
  }
  return resultado.valor;
}

const ITEMS = [
  problema('A1', 'C1', 'O1'),
  problema('B1', 'C2', 'O1'),
  problema('A2', 'C1', 'O1'),
  problema('B2', 'C2', 'O1'),
  problema('S1', 'C5', 'O2'),
  problema('S2', 'C5', 'O2'),
  problema('N1', 'C1', 'O3'),
];

describe('la práctica pedida a iniciarSesion', () => {
  it('@INTE-1.1 sin pedir nada, en la fase de intercalado, mezcla el primer grupo que tenga mezcla', () => {
    const sesion = aceptada(sesionDe(entornoDe({ fase: 'intermedio', items: ITEMS, dominados: ['O1', 'O2'] }), {}));
    expect(sesion.intercalada).toBe(true);
    expect(idsDe(sesion)).toStrictEqual(['A1', 'B1', 'A2', 'B2']);
  });

  it('@INTE-1.1 en novato, sin pedir nada, practica por bloques el objetivo actual', () => {
    const sesion = aceptada(sesionDe(entornoDe({ fase: 'novato', items: ITEMS }), {}));
    expect(sesion.intercalada).toBe(false);
    expect(idsDe(sesion)).toStrictEqual(['A1', 'B1', 'A2', 'B2']);
  });

  it('@INTE-1.1 con todo dominado y fuera de la fase, no intercala y presenta cada categoría en un tramo', () => {
    const entorno = entornoDe({ fase: 'avanzado_experto', items: ITEMS, dominados: ['O1', 'O2', 'O3'] });
    const sesion = aceptada(sesionDe(entorno, {}));
    expect(sesion.intercalada).toBe(false);
    expect(idsDe(sesion)).toStrictEqual(['A1', 'A2', 'N1', 'B1', 'B2', 'S1', 'S2']);
  });

  it('sin nada que practicar rechaza', () => {
    const resultado = sesionDe(entornoDe({ fase: 'avanzado_experto', items: [], dominados: ['O1', 'O2', 'O3'] }), {});
    expect(resultado.ok).toBe(false);
  });

  it('@INTE-2.2 una categoría se practica sola, por bloques, sin reservados ni objetivos cerrados', () => {
    const items = [...ITEMS, reservado(problema('R1', 'C1', 'O1'))];
    const sesion = aceptada(sesionDe(entornoDe({ fase: 'intermedio', items, dominados: ['O1'] }), { categoria: 'C1' }));
    expect(sesion.intercalada).toBe(false);
    // N1 es de O3, que aún está cerrado: O2 sigue sin dominarse.
    expect(idsDe(sesion)).toStrictEqual(['A1', 'A2']);
  });

  it('una categoría sin nada que practicar rechaza', () => {
    expect(sesionDe(entornoDe({ fase: 'novato', items: ITEMS }), { categoria: 'C9' }).ok).toBe(false);
  });

  it('un objetivo pedido se practica como siempre', () => {
    const sesion = aceptada(sesionDe(entornoDe({ fase: 'novato', items: ITEMS }), { objetivo: 'O1' }));
    expect(idsDe(sesion)).toStrictEqual(['A1', 'B1', 'A2', 'B2']);
  });

  it('@INTE-2.1 un grupo pedido, en la fase de intercalado, se mezcla con la regla', () => {
    const sesion = aceptada(
      sesionDe(entornoDe({ fase: 'intermedio', items: ITEMS, dominados: ['O1'] }), { grupo: 'G1' }),
    );
    expect(sesion.intercalada).toBe(true);
    expect(idsDe(sesion)).toStrictEqual(['A1', 'B1', 'A2', 'B2']);
  });

  it('un grupo pedido fuera de la fase se presenta por bloques, con los reservados sin responder al final', () => {
    const items = [problema('A1', 'C1'), problema('B1', 'C2'), problema('A2', 'C1'), reservado(problema('R1', 'C2'))];
    const sesion = aceptada(sesionDe(entornoDe({ fase: 'novato', items }), { grupo: 'G1' }));
    expect(sesion.intercalada).toBe(false);
    expect(idsDe(sesion)).toStrictEqual(['A1', 'A2', 'B1', 'R1']);
  });

  it('un grupo pedido fuera de la fase deja fuera los reservados ya respondidos y los objetivos cerrados', () => {
    const items = [problema('A1', 'C1', 'O1'), reservado(problema('R1', 'C1', 'O1')), problema('N1', 'C1', 'O3')];
    const entorno = entornoDe({ fase: 'novato', items });
    entorno.persona.estadoDe(DOMINIO).respuestas.registrarIntento({
      fecha: AHORA,
      contexto: 'transferencia',
      item: 'R1',
      objetivo: 'O1',
      correcta: true,
      pasosRetirados: 0,
    });
    expect(idsDe(aceptada(sesionDe(entorno, { grupo: 'G1' })))).toStrictEqual(['A1']);
  });

  it('un grupo sin problemas rechaza', () => {
    expect(sesionDe(entornoDe({ fase: 'intermedio', items: ITEMS, dominados: ['O1'] }), { grupo: 'G9' }).ok).toBe(
      false,
    );
  });
});
