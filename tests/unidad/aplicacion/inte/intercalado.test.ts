import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import {
  faseDeIntercalado,
  mezclaDelGrupo,
  primerGrupoConMezcla,
} from '../../../../src/aplicacion/inte/intercalado.ts';
import { enDominio } from '../../../../src/aplicacion/comun/estado.ts';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { categoriaConGrupo, escribirMesa, mesaDe, objetivo, problema, reservado } from '../comun/revision-fabricas.ts';
import type { ItemContenido } from '../../../../src/aplicacion/comun/contenido.ts';

const DOMINIO = 'ficticio';
const INTERMEDIO: ParametrosJson = { fase_intercalado: { valor: 'intermedio' } };

const ITEMS: readonly ItemContenido[] = [
  problema('A1', 'C1'),
  problema('B1', 'C2'),
  problema('A2', 'C1'),
  problema('B2', 'C2'),
  problema('X1', 'C3'),
  problema('X2', 'C4'),
];

interface Opciones {
  readonly fase?: Fase;
  readonly parametros?: ParametrosJson;
  readonly items?: readonly ItemContenido[];
  readonly dominados?: readonly string[];
}

/** Un dominio con C1 y C2 en G1, C3 y C4 en G2, y dos objetivos. */
function entornoDe(opciones: Opciones = {}): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(
    ficheros,
    mesaDe(
      {},
      {
        objetivos: [objetivo('O1'), objetivo('O2')],
        categorias: [
          categoriaConGrupo('C1', 'G1'),
          categoriaConGrupo('C2', 'G1'),
          categoriaConGrupo('C3', 'G2'),
          categoriaConGrupo('C4', 'G2'),
        ],
        items: [...(opciones.items ?? ITEMS)],
      },
    ),
    DOMINIO,
  );
  const entorno: Entorno = {
    dependencias: dependenciasDePrueba(ficheros, () => opciones.parametros ?? INTERMEDIO),
    persona: new EstadoPersona(),
  };
  const estado = entorno.persona.estadoDe(DOMINIO);
  estado.avance.cambiarFase(AHORA, opciones.fase ?? 'intermedio');
  (opciones.dominados ?? ['O1', 'O2']).forEach((id) => {
    estado.avance.cambiarDominado({ fecha: AHORA, objetivo: id, dominado: true, acierto: 1 });
  });
  return entorno;
}

function mezcla(entorno: Entorno, grupo: string): readonly string[] | undefined {
  const resultado = enDominio(entorno, DOMINIO, (situacion) => ({
    ok: true,
    valor: mezclaDelGrupo(entorno, situacion, grupo),
  }));
  return resultado.ok ? resultado.valor : undefined;
}

function primerGrupo(entorno: Entorno): string | undefined {
  const resultado = enDominio(entorno, DOMINIO, (situacion) => ({
    ok: true,
    valor: primerGrupoConMezcla(entorno, situacion) ?? 'ninguno',
  }));
  return resultado.ok && resultado.valor !== 'ninguno' ? resultado.valor : undefined;
}

describe('faseDeIntercalado', () => {
  it('@INTE-1.2 lee fase_intercalado de la configuración en cada llamada', () => {
    expect(faseDeIntercalado(entornoDe({ parametros: { fase_intercalado: { valor: 'avanzado_experto' } } }))).toBe(
      'avanzado_experto',
    );
  });

  it('falla si el parámetro falta o no es texto', () => {
    expect(() => faseDeIntercalado(entornoDe({ parametros: {} }))).toThrow(/fase_intercalado/);
    expect(() => faseDeIntercalado(entornoDe({ parametros: { fase_intercalado: { valor: 3 } } }))).toThrow(
      /fase_intercalado/,
    );
  });
});

describe('mezclaDelGrupo', () => {
  it('@INTE-2.1 mezcla por turnos solo los problemas de las categorías del grupo', () => {
    expect(mezcla(entornoDe(), 'G1')).toStrictEqual(['A1', 'B1', 'A2', 'B2']);
    expect(mezcla(entornoDe(), 'G2')).toStrictEqual(['X1', 'X2']);
  });

  it('@INTE-1.1 fuera de la fase de intercalado no hay mezcla', () => {
    expect(mezcla(entornoDe({ fase: 'novato' }), 'G1')).toStrictEqual([]);
    expect(mezcla(entornoDe({ fase: 'avanzado_experto' }), 'G1')).toStrictEqual([]);
  });

  it('@INTE-1.2 la fase se compara con la configurada, no con «intermedio»', () => {
    const parametros = { fase_intercalado: { valor: 'avanzado_experto' } };
    expect(mezcla(entornoDe({ parametros }), 'G1')).toStrictEqual([]);
    expect(mezcla(entornoDe({ parametros, fase: 'avanzado_experto' }), 'G1')).toStrictEqual(['A1', 'B1', 'A2', 'B2']);
  });

  it('@INTE-4.1 un objetivo sin dominar no entra en la mezcla', () => {
    const items = [problema('A1', 'C1', 'O1'), problema('B1', 'C2', 'O1'), problema('A9', 'C1', 'O2')];
    expect(mezcla(entornoDe({ items, dominados: ['O1'] }), 'G1')).toStrictEqual(['A1', 'B1']);
  });

  it('@INTE-5.1 un reservado entra tras los demás solo cuando todos tienen un intento intercalado', () => {
    const items = [problema('A1', 'C1'), problema('B1', 'C2'), reservado(problema('R1', 'C1'))];
    const entorno = entornoDe({ items });
    expect(mezcla(entorno, 'G1')).toStrictEqual(['A1', 'B1']);
    const respuestas = entorno.persona.estadoDe(DOMINIO).respuestas;
    ['A1', 'B1'].forEach((id) => {
      respuestas.registrarIntento({
        fecha: AHORA,
        contexto: 'intercalado',
        item: id,
        objetivo: 'O1',
        correcta: true,
        pasosRetirados: 0,
      });
    });
    expect(mezcla(entorno, 'G1')).toStrictEqual(['A1', 'B1', 'R1']);
  });

  it('@INTE-5.3 un reservado ya respondido no vuelve, sea cual sea el contexto del intento', () => {
    const items = [problema('A1', 'C1'), reservado(problema('R1', 'C1'))];
    const entorno = entornoDe({ items });
    const respuestas = entorno.persona.estadoDe(DOMINIO).respuestas;
    respuestas.registrarIntento({
      fecha: AHORA,
      contexto: 'intercalado',
      item: 'A1',
      objetivo: 'O1',
      correcta: true,
      pasosRetirados: 0,
    });
    respuestas.registrarIntento({
      fecha: AHORA,
      contexto: 'transferencia',
      item: 'R1',
      objetivo: 'O1',
      correcta: false,
      pasosRetirados: 0,
    });
    expect(mezcla(entorno, 'G1')).toStrictEqual(['A1']);
  });

  it('los hechos y los ítems sin categoría no entran', () => {
    const hecho = { ...problema('H1', 'C1'), tipo: 'hecho' } as const;
    expect(mezcla(entornoDe({ items: [hecho, problema('S1'), problema('A1', 'C1')] }), 'G1')).toStrictEqual(['A1']);
  });
});

describe('primerGrupoConMezcla', () => {
  it('es el primer grupo, en el orden del contenido, que tiene algo que mezclar', () => {
    expect(primerGrupo(entornoDe())).toBe('G1');
    expect(primerGrupo(entornoDe({ items: [problema('X1', 'C3')] }))).toBe('G2');
  });

  it('es undefined si ninguno tiene mezcla', () => {
    expect(primerGrupo(entornoDe({ fase: 'novato' }))).toBeUndefined();
    expect(primerGrupo(entornoDe({ items: [] }))).toBeUndefined();
  });
});
