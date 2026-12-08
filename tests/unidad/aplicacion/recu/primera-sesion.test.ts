import { describe, expect, it, vi } from 'vitest';
import type { ItemContenido, ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { EstadoPersona, enDominio, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type {
  ContextoRespuesta,
  ElementoSesion,
  InstruccionPresentada,
} from '../../../../src/aplicacion/comun/sesiones.ts';
import type { NombreEIcono } from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
import { elementosDePractica } from '../../../../src/aplicacion/recu/primera-sesion.ts';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import {
  ejemplo,
  escribirMesa,
  FUENTE_BUENA,
  item,
  mesaDe,
  objetivo,
  problema,
  reservado,
} from '../comun/revision-fabricas.ts';

const DOMINIO = 'ficticio';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';

/** El nombre y el icono con que se enseña O1 en estos tests: llegan a `elementosDePractica` ya resueltos (PANT-14.1). */
const NOMBRE: NombreEIcono = { nombre: 'Límites', icono: 'i1' };

const PARAMETROS_CON = (prepreguntas: number): ParametrosJson => ({ numero_prepreguntas: { valor: prepreguntas } });

/** Un hecho de respuesta escrita: no tiene opciones, así que nunca es una prepregunta (AYUD-8.2). */
const hechoEscrito: ItemContenido = {
  ...item('HA'),
  respuesta: { aceptadas: ['x'] },
};

/**
 * Los ítems de O1 en su orden. Los reservados van los primeros: si no se quitaran, serían la exploración y una
 * prepregunta. Y uno de O2, que no es de este objetivo.
 */
const ITEMS: readonly ItemContenido[] = [
  reservado(problema('PR')),
  reservado(item('HR')),
  hechoEscrito,
  item('H1'),
  problema('P1'),
  item('H2'),
  item('H3'),
  problema('P2'),
  problema('Q1', undefined, 'O2'),
];

interface Montaje {
  readonly objetivoO1?: ObjetivoContenido;
  readonly prepreguntas?: number;
  readonly leer?: () => ParametrosJson;
}

/** Un entorno en la `fase`, con el contenido de `ITEMS` y el objetivo O1 que se pida (por defecto, sin ejemplos). */
function entornoEn(fase: Fase, montaje: Montaje = {}): Entorno {
  const { ficheros } = ficherosEnMemoria();
  const objetivos = [montaje.objetivoO1 ?? objetivo('O1'), objetivo('O2')];
  escribirMesa(ficheros, mesaDe({}, { objetivos, items: [...ITEMS] }), DOMINIO);
  const leer = montaje.leer ?? (() => PARAMETROS_CON(montaje.prepreguntas ?? 2));
  const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, leer), persona: new EstadoPersona() };
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, fase);
  return entorno;
}

/** Los elementos de la sesión de práctica de O1. */
function elementosDe(entorno: Entorno, nombre: NombreEIcono = NOMBRE): readonly ElementoSesion[] {
  const resultado = enDominio(entorno, DOMINIO, (situacion) => {
    const o1 = situacion.contenido.objetivos.find(({ id }) => id === 'O1');
    if (o1 === undefined) throw new Error('El contenido de prueba no tiene O1');
    return aceptar(elementosDePractica(entorno, situacion, { ...o1, ...nombre }));
  });
  if (!resultado.ok) throw new Error(`Se esperaba éxito y fue un rechazo: ${resultado.motivo}`);
  return resultado.valor;
}

/** Cada elemento en una palabra: `previo:id` si es exploración o prepregunta, `item:id`, `ejemplo:id` o `instruccion`. */
function etiquetas(elementos: readonly ElementoSesion[]): string[] {
  return elementos.map((elemento) => {
    if (elemento.tipo === 'instruccion') return 'instruccion';
    if (elemento.tipo === 'ejemplo') return `ejemplo:${elemento.ejemplo.id}`;
    if (elemento.tipo === 'item') return `${elemento.previo ?? 'item'}:${elemento.item.id}`;
    return elemento.tipo;
  });
}

function intento(contexto: ContextoRespuesta, objetivoDelIntento = 'O1') {
  return { fecha: AHORA, contexto, item: 'H1', objetivo: objetivoDelIntento, correcta: true, pasosRetirados: 0 };
}

describe('elementosDePractica: el orden de la primera sesión por fase', () => {
  it('@AYUD-4.1 en la fase novato la instrucción va la primera, sin exploración ni prepreguntas', () => {
    expect(etiquetas(elementosDe(entornoEn('novato')))).toStrictEqual([
      'instruccion',
      'item:HA',
      'item:H1',
      'item:P1',
      'item:H2',
      'item:H3',
      'item:P2',
    ]);
  });

  it('@AYUD-5.1 @AYUD-8.1 en la fase intermedia van la exploración, las prepreguntas y la instrucción', () => {
    expect(etiquetas(elementosDe(entornoEn('intermedio')))).toStrictEqual([
      'exploracion:P1',
      'prepregunta:H1',
      'prepregunta:H2',
      'instruccion',
      'autoexplicacion',
      'item:HA',
      'item:H3',
      'item:P2',
    ]);
  });

  it('@AYUD-5.2 en la fase avanzada va la exploración, sin prepreguntas, y luego la instrucción', () => {
    expect(etiquetas(elementosDe(entornoEn('avanzado_experto')))).toStrictEqual([
      'exploracion:P1',
      'instruccion',
      'autoexplicacion',
      'item:HA',
      'item:H1',
      'item:H2',
      'item:H3',
      'item:P2',
    ]);
  });

  it.each([
    [1, ['prepregunta:H1'], ['item:HA', 'item:H2', 'item:H3', 'item:P2']],
    [3, ['prepregunta:H1', 'prepregunta:H2', 'prepregunta:H3'], ['item:HA', 'item:P2']],
    [0, [], ['item:HA', 'item:H1', 'item:H2', 'item:H3', 'item:P2']],
  ])('@AYUD-8.3 con numero_prepreguntas %i hay esas prepreguntas', (numero, prepreguntas, resto) => {
    const etiquetado = etiquetas(elementosDe(entornoEn('intermedio', { prepreguntas: numero })));
    expect(etiquetado).toStrictEqual(['exploracion:P1', ...prepreguntas, 'instruccion', 'autoexplicacion', ...resto]);
  });
});

describe('elementosDePractica: si es la primera sesión', () => {
  const sinPrimeraSesion = ['item:HA', 'item:H1', 'item:P1', 'item:H2', 'item:H3', 'item:P2'];

  it.each<ContextoRespuesta>(['practica', 'reintento'])(
    '@AYUD-4.3 un intento de %s del objetivo quita la instrucción, la exploración y las prepreguntas',
    (contexto) => {
      const entorno = entornoEn('intermedio');
      entorno.persona.estadoDe(DOMINIO).respuestas.registrarIntento(intento(contexto));
      expect(etiquetas(elementosDe(entorno))).toStrictEqual(sinPrimeraSesion);
    },
  );

  it.each<ContextoRespuesta>(['exploracion', 'prepregunta'])(
    '@AYUD-8.10 un intento de %s, aunque sea del objetivo, no quita la primera sesión',
    (contexto) => {
      const entorno = entornoEn('intermedio');
      entorno.persona.estadoDe(DOMINIO).respuestas.registrarIntento(intento(contexto));
      expect(etiquetas(elementosDe(entorno))).toContain('instruccion');
    },
  );

  it('@AYUD-4.3 un intento de práctica de otro objetivo no quita la primera sesión de este', () => {
    const entorno = entornoEn('intermedio');
    entorno.persona.estadoDe(DOMINIO).respuestas.registrarIntento(intento('practica', 'O2'));
    expect(etiquetas(elementosDe(entorno))).toContain('instruccion');
  });

  it('@AYUD-4.5 un objetivo dominado no muestra la instrucción ni lo previo y deja los ítems como están', () => {
    const entorno = entornoEn('intermedio');
    entorno.persona
      .estadoDe(DOMINIO)
      .avance.cambiarDominado({ fecha: AHORA, objetivo: 'O1', dominado: true, acierto: 1 });
    expect(etiquetas(elementosDe(entorno))).toStrictEqual(sinPrimeraSesion);
  });

  it('@AYUD-4.5 que otro objetivo esté dominado no quita la primera sesión de este', () => {
    const entorno = entornoEn('intermedio');
    entorno.persona
      .estadoDe(DOMINIO)
      .avance.cambiarDominado({ fecha: AHORA, objetivo: 'O2', dominado: true, acierto: 1 });
    expect(etiquetas(elementosDe(entorno))).toContain('instruccion');
  });
});

describe('elementosDePractica: el parámetro numero_prepreguntas', () => {
  it.each<Fase>(['novato', 'avanzado_experto'])(
    '@AYUD-8.1 en la fase %s no se lee, así que su falta no falla',
    (fase) => {
      const leer = vi.fn((): ParametrosJson => ({}));
      expect(() => elementosDe(entornoEn(fase, { leer }))).not.toThrow();
      expect(leer).not.toHaveBeenCalled();
    },
  );

  it('@AYUD-8.1 en la fase intermedia se lee', () => {
    const leer = vi.fn(() => PARAMETROS_CON(2));
    elementosDe(entornoEn('intermedio', { leer }));
    expect(leer).toHaveBeenCalled();
  });

  it('@AYUD-8.1 en la fase intermedia, sin el parámetro, falla diciendo cuál falta', () => {
    expect(() => elementosDe(entornoEn('intermedio', { leer: () => ({}) }))).toThrow('numero_prepreguntas');
  });
});

describe('elementosDePractica: la instrucción', () => {
  const instruccionDe = (entorno: Entorno, nombre?: NombreEIcono) =>
    elementosDe(entorno, nombre).find(({ tipo }) => tipo === 'instruccion');
  /** La instrucción de O1 con el nombre y el icono de `NOMBRE`; `extra` pone o cambia lo que haga falta (PANT-14.1). */
  const esperada = (extra: Partial<InstruccionPresentada> = {}) => ({
    tipo: 'instruccion',
    instruccion: {
      objetivo: 'O1',
      nombre: 'Límites',
      icono: 'i1',
      texto: 'Instrucción de O1',
      descripcionDelDiagrama: 'Diagrama de la instrucción de Límites',
      ...extra,
    },
  });

  it('@AYUD-7.1 lleva el diagrama y la fuente del objetivo si los tiene', () => {
    const conAmbos = { ...objetivo('O1', [], FUENTE_BUENA), diagrama: SVG };
    expect(instruccionDe(entornoEn('novato', { objetivoO1: conAmbos }))).toStrictEqual(
      esperada({ diagrama: SVG, fuente: FUENTE_BUENA }),
    );
  });

  it('@AYUD-7.1 solo lleva el diagrama si el objetivo no tiene fuente', () => {
    const soloDiagrama = { ...objetivo('O1'), diagrama: SVG };
    expect(instruccionDe(entornoEn('novato', { objetivoO1: soloDiagrama }))).toStrictEqual(esperada({ diagrama: SVG }));
  });

  it('@AYUD-7.1 solo lleva la fuente si el objetivo no tiene diagrama', () => {
    const soloFuente = objetivo('O1', [], FUENTE_BUENA);
    expect(instruccionDe(entornoEn('novato', { objetivoO1: soloFuente }))).toStrictEqual(
      esperada({ fuente: FUENTE_BUENA }),
    );
  });

  it('@AYUD-7.1 sin diagrama ni fuente, la instrucción no lleva esas claves', () => {
    expect(instruccionDe(entornoEn('novato'))).toStrictEqual(esperada());
  });

  it('@PANT-14.1 lleva el nombre y el icono que se le dan, y la descripción del diagrama con ese nombre', () => {
    const otro = { nombre: 'Derivadas', icono: 'i2' };
    expect(instruccionDe(entornoEn('novato'), otro)).toStrictEqual(
      esperada({ ...otro, descripcionDelDiagrama: 'Diagrama de la instrucción de Derivadas' }),
    );
  });
});

describe('elementosDePractica: los elementos previos y los ejemplos', () => {
  it('@AYUD-5.1 @AYUD-8.1 la exploración y las prepreguntas llevan su papel y el ítem presentado', () => {
    const elementos = elementosDe(entornoEn('intermedio'));
    expect(elementos.slice(0, 3)).toStrictEqual([
      {
        tipo: 'item',
        item: { id: 'P1', enunciado: 'Enunciado de P1', acciones: ['responder'], opciones: ['a', 'b'] },
        previo: 'exploracion',
      },
      {
        tipo: 'item',
        item: { id: 'H1', enunciado: 'Enunciado de H1', acciones: ['responder'], opciones: ['a', 'b'] },
        previo: 'prepregunta',
      },
      {
        tipo: 'item',
        item: { id: 'H2', enunciado: 'Enunciado de H2', acciones: ['responder'], opciones: ['a', 'b'] },
        previo: 'prepregunta',
      },
    ]);
  });

  it('@AYUD-8.1 los ítems que no son previos no llevan la clave `previo`', () => {
    const elementos = elementosDe(entornoEn('intermedio'));
    const delResto = elementos.slice(5);
    expect(delResto.every((elemento) => !('previo' in elemento))).toBe(true);
  });

  it('@MAST-8.1 los ítems reservados y los de otro objetivo no salen en ninguna fase', () => {
    const fases: Fase[] = ['novato', 'intermedio', 'avanzado_experto'];
    const ids = fases.flatMap((fase) => etiquetas(elementosDe(entornoEn(fase))));
    expect(ids.filter((etiqueta) => /:(PR|HR|Q1)$/.test(etiqueta))).toStrictEqual([]);
  });

  it('@AYUD-1.1 los ejemplos van delante de cada problema, detrás de la instrucción y de lo previo', () => {
    const conEjemplo = objetivo('O1', [ejemplo('E1')]);
    expect(etiquetas(elementosDe(entornoEn('intermedio', { objetivoO1: conEjemplo })))).toStrictEqual([
      'exploracion:P1',
      'prepregunta:H1',
      'prepregunta:H2',
      'instruccion',
      'autoexplicacion',
      'item:HA',
      'item:H3',
      'ejemplo:E1',
      'item:P2',
    ]);
  });

  it('@PANT-14.1 los ejemplos llevan el nombre y el icono del objetivo', () => {
    const conEjemplo = objetivo('O1', [ejemplo('E1')]);
    const ejemplos = elementosDe(entornoEn('novato', { objetivoO1: conEjemplo })).filter(
      ({ tipo }) => tipo === 'ejemplo',
    );
    expect(ejemplos.length).toBeGreaterThan(0);
    for (const elemento of ejemplos) {
      expect(elemento).toMatchObject({ ejemplo: { id: 'E1', nombre: 'Límites', icono: 'i1' } });
    }
  });

  it('@AYUD-1.3 @DIAG-2.5 con todos los pasos retirados no sale ningún ejemplo', () => {
    const entorno = entornoEn('novato', { objetivoO1: objetivo('O1', [ejemplo('E1')]) });
    entorno.persona.estadoDe(DOMINIO).ayuda.fijar(new Map([['O1', 1]]));
    expect(etiquetas(elementosDe(entorno))).not.toContain('ejemplo:E1');
  });
});
