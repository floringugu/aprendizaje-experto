import { describe, expect, it } from 'vitest';
import type { ContenidoDominio, ItemContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { DocumentoParaLeer, PreguntaParaLeer } from '../../../../src/aplicacion/mate/descarga.ts';
import { descargarParaAnki, descargarParaLeer } from '../../../../src/aplicacion/mate/descarga-de-contenido.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import {
  FUENTE_BUENA,
  codificar,
  ejemplo,
  ids,
  escribirMesa,
  item,
  mesaDe,
  objetivo,
  reservado,
  tarea,
} from '../comun/revision-fabricas.ts';

// La descarga de lo aprobado de un dominio, para leer y para Anki (MATE-9): lógica pura sobre el contenido.

const DOMINIO = 'ficticio';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';

/** Un ítem de ese objetivo; `respuesta` cambia el tipo (por defecto, opciones «a» y «b» con «a» correcta). */
const itemDe = (id: string, objetivoDelItem: string, respuesta?: unknown): ItemContenido => {
  const base = item(id, undefined, objetivoDelItem);
  return (respuesta === undefined ? base : { ...base, respuesta }) as ItemContenido;
};

/** Un entorno con ese contenido aprobado y la persona ya después del diagnóstico, salvo que se diga lo contrario. */
function entornoCon(aprobado: Partial<ContenidoDominio>, diagnosticoTerminado = true): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, aprobado), DOMINIO);
  const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
  if (diagnosticoTerminado) {
    entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
  }
  return entorno;
}

/** Lo que devuelve un caso aceptado; si lo rechazó, el test falla con su motivo. */
function aceptado<T>(resultado: Resultado<T>): T {
  if (!resultado.ok) {
    throw new Error(`Rechazado: ${resultado.motivo}`);
  }
  return resultado.valor;
}

const documentoDe = (aprobado: Partial<ContenidoDominio>) =>
  aceptado(descargarParaLeer(entornoCon(aprobado), { dominio: DOMINIO }));
const tarjetasDe = (aprobado: Partial<ContenidoDominio>) =>
  aceptado(descargarParaAnki(entornoCon(aprobado), { dominio: DOMINIO })).tarjetas;

/** Las preguntas de todos los objetivos del documento, en su orden. */
const preguntasDe = (documento: DocumentoParaLeer): readonly PreguntaParaLeer[] =>
  documento.objetivos.flatMap((o) => o.preguntas);

describe('descargarParaLeer: el nombre y el icono de cada objetivo (PANT-14.1)', () => {
  it('@PANT-14.1 cada objetivo lleva el nombre y el icono con que se enseña, que son los del contenido aprobado', () => {
    const aprobado = { objetivos: [{ ...objetivo('O1'), nombre: 'Fracciones', icono: 'limites' }] };
    expect(documentoDe(aprobado).objetivos[0]).toMatchObject({ nombre: 'Fracciones', icono: 'limites' });
  });

  it('@PANT-14.1 sin nombre ni icono, el respaldo: la instrucción con «tema-general»', () => {
    expect(documentoDe({ objetivos: [objetivo('O1')] }).objetivos[0]).toMatchObject({
      nombre: 'Instrucción de O1',
      icono: 'tema-general',
    });
  });

  it('@PANT-14.1 el nombre aprobado manda sobre el de respaldo en un objetivo y no en otro', () => {
    const aprobado = { objetivos: [{ ...objetivo('O1'), nombre: 'Fracciones', icono: 'limites' }, objetivo('O2')] };
    expect(documentoDe(aprobado).objetivos.map(({ nombre }) => nombre)).toStrictEqual([
      'Fracciones',
      'Instrucción de O2',
    ]);
  });
});

describe('descargarParaLeer: orden y numeración', () => {
  // Los ítems van en otro orden que los objetivos: el documento sigue el de los objetivos.
  const aprobado = {
    objetivos: [objetivo('O1'), objetivo('O2')],
    items: [itemDe('I3', 'O2'), itemDe('I1', 'O1'), itemDe('I4', 'O2'), itemDe('I2', 'O1')],
  };

  it('@MATE-9.2 las claves de nivel superior van en el orden de la página', () => {
    expect(Object.keys(documentoDe(aprobado))).toStrictEqual(['dominio', 'objetivos', 'tareas', 'solucionario']);
  });

  it('@MATE-9.1 los objetivos van en su orden y cada uno con sus preguntas, en el orden del contenido', () => {
    const { objetivos } = documentoDe(aprobado);
    expect(objetivos.map((o) => o.id)).toStrictEqual(['O1', 'O2']);
    expect(ids(objetivos[0]?.preguntas ?? [])).toStrictEqual(['I1', 'I2']);
    expect(ids(objetivos[1]?.preguntas ?? [])).toStrictEqual(['I3', 'I4']);
  });

  it('@MATE-9.1 las preguntas se numeran desde 1, seguidas a través de los objetivos', () => {
    const numeros = preguntasDe(documentoDe(aprobado)).map((p) => [p.id, p.numero]);
    expect(numeros).toStrictEqual([
      ['I1', 1],
      ['I2', 2],
      ['I3', 3],
      ['I4', 4],
    ]);
  });

  it('@MATE-9.1 un objetivo lleva su instrucción y sus ejemplos con sus pasos', () => {
    const { objetivos } = documentoDe({ objetivos: [objetivo('O1', [ejemplo('E1')])], items: [] });
    expect(objetivos).toStrictEqual([
      {
        id: 'O1',
        nombre: 'Instrucción de O1',
        icono: 'tema-general',
        instruccion: 'Instrucción de O1',
        ejemplos: [{ id: 'E1', pasos: ['P1'] }],
        preguntas: [],
      },
    ]);
  });

  it('@MATE-9.4 el diagrama de un objetivo y el de un ejemplo van aparte, y solo si existen', () => {
    const conDiagrama = { ...objetivo('O1', [{ ...ejemplo('E1'), diagrama: SVG }, ejemplo('E2')]), diagrama: SVG };
    const { objetivos } = documentoDe({ objetivos: [conDiagrama, objetivo('O2')], items: [] });
    expect(objetivos[0]?.diagrama).toBe(SVG);
    expect(objetivos[0]?.ejemplos[0]?.diagrama).toBe(SVG);
    expect(objetivos[0]?.ejemplos[1]).not.toHaveProperty('diagrama');
    expect(objetivos[1]).not.toHaveProperty('diagrama');
  });
});

describe('descargarParaLeer: solucionario', () => {
  const aprobado = {
    objetivos: [objetivo('O1'), objetivo('O2')],
    items: [itemDe('I2', 'O2'), itemDe('I1', 'O1')],
    tareas: [tarea('T1'), tarea('T2')],
  };

  it('@MATE-9.2 la pregunta no lleva respuesta, ni la correcta ni el feedback', () => {
    const [pregunta] = documentoDe(aprobado).objetivos[0]?.preguntas ?? [];
    expect(Object.keys(pregunta ?? {})).toStrictEqual(['numero', 'id', 'enunciado', 'opciones']);
    expect(pregunta?.opciones).toStrictEqual(['a', 'b']);
  });

  it('@MATE-9.2 en lo que se descarga para leer, la correcta y el feedback solo salen en el solucionario', () => {
    const { objetivos, tareas } = documentoDe(aprobado);
    expect(JSON.stringify([objetivos, tareas])).not.toMatch(/correcta|feedback|Feedback|rubrica|criterio/);
  });

  it('@MATE-9.15 el solucionario tiene una respuesta por pregunta, con su número y en su orden', () => {
    const { respuestas } = documentoDe(aprobado).solucionario;
    expect(respuestas).toStrictEqual([
      { numero: 1, pregunta: 'I1', respuestas: ['a'], feedback: 'Feedback' },
      { numero: 2, pregunta: 'I2', respuestas: ['a'], feedback: 'Feedback' },
    ]);
  });

  it('@MATE-9.3 las tareas van en su orden y sin rúbrica, y las rúbricas al final, en el solucionario', () => {
    const { tareas, solucionario } = documentoDe(aprobado);
    expect(tareas).toStrictEqual([
      { id: 'T1', enunciado: 'Enunciado de T1' },
      { id: 'T2', enunciado: 'Enunciado de T2' },
    ]);
    expect(solucionario.rubricas).toStrictEqual([
      { tarea: 'T1', criterios: tarea('T1').rubrica },
      { tarea: 'T2', criterios: tarea('T2').rubrica },
    ]);
  });

  it('@MATE-9.2 un dominio sin tareas ni ítems da listas vacías', () => {
    const documento = documentoDe({ objetivos: [objetivo('O1')] });
    expect(documento.tareas).toStrictEqual([]);
    expect(documento.solucionario).toStrictEqual({ respuestas: [], rubricas: [] });
  });
});

describe('descargarParaLeer: respuestas de los tres tipos de ítem', () => {
  const respuestasDe = (respuesta: unknown): readonly string[] | undefined =>
    documentoDe({ objetivos: [objetivo('O1')], items: [itemDe('I1', 'O1', respuesta)] }).solucionario.respuestas[0]
      ?.respuestas;

  it('@MATE-9.15 un ítem de opciones da la correcta', () => {
    expect(respuestasDe({ opciones: ['a', 'b'], correcta: 'b' })).toStrictEqual(['b']);
  });

  it('@MATE-9.15 un ítem escrito da todas las aceptadas, en su orden', () => {
    expect(respuestasDe({ aceptadas: ['Madrid', 'madrid', 'La capital'] })).toStrictEqual([
      'Madrid',
      'madrid',
      'La capital',
    ]);
  });

  it('@MATE-9.15 un ítem numérico da el valor con coma decimal y su primera unidad', () => {
    expect(respuestasDe({ valor: 9.81, unidades: ['m/s²', 'm/s^2'] })).toStrictEqual(['9,81 m/s²']);
  });

  it('@MATE-9.15 un ítem numérico sin unidad da solo el valor', () => {
    expect(respuestasDe({ valor: 12 })).toStrictEqual(['12']);
  });

  it('@MATE-9.2 solo el ítem de opciones lleva opciones junto a la pregunta', () => {
    const items = [
      itemDe('I1', 'O1'),
      itemDe('I2', 'O1', { aceptadas: ['x'] }),
      itemDe('I3', 'O1', { valor: 3, unidades: ['m'] }),
    ];
    const preguntas = documentoDe({ objetivos: [objetivo('O1')], items }).objetivos[0]?.preguntas ?? [];
    expect(preguntas.map((p) => 'opciones' in p)).toStrictEqual([true, false, false]);
  });
});

describe('descargarParaLeer: fuente', () => {
  const FUENTE_COMPLETA = { ...FUENTE_BUENA, fragmento: 'el texto citado' };

  it('@MATE-9.5 la fuente lleva el documento y el lugar, y no el fragmento', () => {
    const conFuente = { ...itemDe('I1', 'O1'), fuente: FUENTE_COMPLETA };
    const pregunta = documentoDe({ objetivos: [objetivo('O1')], items: [conFuente] }).objetivos[0]?.preguntas[0];
    expect(pregunta?.fuente).toStrictEqual({ documento: 'apuntes.pdf', lugar: 'página 12' });
  });

  it('@MATE-9.5 es un objeto nuevo: el contenido no se toca', () => {
    const contenidoDelObjetivo = objetivo('O1', [ejemplo('E1', FUENTE_COMPLETA)], FUENTE_COMPLETA);
    const { objetivos } = documentoDe({ objetivos: [contenidoDelObjetivo], items: [] });
    expect(objetivos[0]?.fuente).toStrictEqual({ documento: 'apuntes.pdf', lugar: 'página 12' });
    expect(objetivos[0]?.ejemplos[0]?.fuente).toStrictEqual({ documento: 'apuntes.pdf', lugar: 'página 12' });
    expect(JSON.stringify(documentoDe({ objetivos: [contenidoDelObjetivo], items: [] }))).not.toContain(
      'el texto citado',
    );
  });

  it('@MATE-9.6 sin fuente en la pieza, no hay clave fuente ni valor undefined', () => {
    const documento = documentoDe({
      objetivos: [objetivo('O1', [ejemplo('E1')])],
      items: [itemDe('I1', 'O1')],
      tareas: [tarea('T1')],
    });
    expect(JSON.stringify(documento)).not.toContain('fuente');
    expect(Object.values(documento.objetivos[0]?.preguntas[0] ?? {})).not.toContain(undefined);
  });

  it('@MATE-9.5 una tarea lleva su fuente sin fragmento', () => {
    const { tareas } = documentoDe({ objetivos: [objetivo('O1')], items: [], tareas: [tarea('T1', FUENTE_COMPLETA)] });
    expect(tareas[0]?.fuente).toStrictEqual({ documento: 'apuntes.pdf', lugar: 'página 12' });
  });
});

describe('lo aprobado: reservados, borrador y diagnóstico', () => {
  const items = [itemDe('I1', 'O1'), reservado(itemDe('I2', 'O1')), itemDe('I3', 'O1')];
  const aprobado = { objetivos: [objetivo('O1')], items };

  it('@MATE-9.11 los reservados no entran en el documento y no gastan número', () => {
    const preguntas = documentoDe(aprobado).objetivos[0]?.preguntas ?? [];
    expect(preguntas.map((p) => [p.numero, p.id])).toStrictEqual([
      [1, 'I1'],
      [2, 'I3'],
    ]);
    expect(documentoDe(aprobado).solucionario.respuestas.map((r) => r.pregunta)).toStrictEqual(['I1', 'I3']);
  });

  it('@MATE-9.11 los reservados no tienen tarjeta', () => {
    expect(tarjetasDe(aprobado).map((t) => t.item)).toStrictEqual(['I1', 'I3']);
  });

  it('@MATE-9.12 los ítems del diagnóstico sí entran', () => {
    const delDiagnostico = { ...itemDe('I1', 'O1'), diagnostico: true };
    const contenido = { objetivos: [objetivo('O1')], items: [delDiagnostico] };
    expect(documentoDe(contenido).objetivos[0]?.preguntas.map((p) => p.id)).toStrictEqual(['I1']);
    expect(tarjetasDe(contenido).map((t) => t.item)).toStrictEqual(['I1']);
  });

  it('@MATE-9.10 lo que solo está en el borrador no se descarga', () => {
    const { ficheros } = ficherosEnMemoria();
    escribirMesa(ficheros, mesaDe({ items: [itemDe('I9', 'O1')] }, aprobado), DOMINIO);
    const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
    entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
    const texto = JSON.stringify([
      descargarParaLeer(entorno, { dominio: DOMINIO }),
      descargarParaAnki(entorno, { dominio: DOMINIO }),
    ]);
    expect(texto).not.toContain('I9');
    expect(texto).toContain('I3');
  });
});

describe('rechazos', () => {
  const aprobado = { objetivos: [objetivo('O1')], items: [itemDe('I1', 'O1')] };
  const PENDIENTE = {
    ok: false,
    motivo: 'Se puede descargar después del diagnóstico',
    causa: 'diagnostico_pendiente',
  };

  it('@MATE-9.13 con el diagnóstico sin terminar, ni leer ni Anki: rechaza con la causa y el motivo', () => {
    const entorno = entornoCon(aprobado, false);
    expect(descargarParaLeer(entorno, { dominio: DOMINIO })).toStrictEqual(PENDIENTE);
    expect(descargarParaAnki(entorno, { dominio: DOMINIO })).toStrictEqual(PENDIENTE);
  });

  it('@MATE-9.13 un dominio que la persona no ha empezado también está pendiente', () => {
    // `estadoDe` crea el estado del dominio la primera vez que se pide: ahí está «sin empezar».
    const { ficheros } = ficherosEnMemoria();
    ficheros.escribir(`contenido/${DOMINIO}.json`, codificar({ ...mesaDe({}, aprobado).aprobado, dominio: DOMINIO }));
    const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
    expect(descargarParaLeer(entorno, { dominio: DOMINIO })).toStrictEqual(PENDIENTE);
  });

  it('un dominio que no se puede poner en una ruta se rechaza por su campo dominio', () => {
    const entorno = entornoCon(aprobado);
    for (const caso of [descargarParaLeer, descargarParaAnki]) {
      const resultado = caso(entorno, { dominio: '../secreto' });
      expect(resultado).toMatchObject({ ok: false, campo: 'dominio' });
    }
  });

  it('un dominio que no existe se rechaza sin lanzar un error', () => {
    const resultado = descargarParaLeer(entornoCon(aprobado), { dominio: 'otro' });
    expect(resultado.ok).toBe(false);
  });
});

describe('descargarParaAnki', () => {
  it('@MATE-9.7 las tarjetas van en el orden del contenido, no por objetivo', () => {
    const items = [itemDe('I3', 'O2'), itemDe('I1', 'O1'), itemDe('I2', 'O2')];
    const tarjetas = tarjetasDe({ objetivos: [objetivo('O1'), objetivo('O2')], items });
    expect(tarjetas.map((t) => t.item)).toStrictEqual(['I3', 'I1', 'I2']);
  });

  it('@MATE-9.7 una tarjeta lleva delante el enunciado y las opciones, y detrás la respuesta y el feedback', () => {
    const [tarjeta] = tarjetasDe({ objetivos: [objetivo('O1')], items: [itemDe('I1', 'O1')] });
    expect(tarjeta).toStrictEqual({
      item: 'I1',
      delante: { enunciado: 'Enunciado de I1', opciones: ['a', 'b'] },
      detras: { respuestas: ['a'], feedback: 'Feedback' },
      etiqueta: 'ficticio::O1',
    });
  });

  it('@MATE-9.16 las respuestas de una tarjeta son las del solucionario, y sin opciones delante si no las hay', () => {
    const items = [itemDe('I1', 'O1', { aceptadas: ['x', 'y'] }), itemDe('I2', 'O1', { valor: 9.81, unidades: ['N'] })];
    const [escrita, numerica] = tarjetasDe({ objetivos: [objetivo('O1')], items });
    expect(escrita?.detras.respuestas).toStrictEqual(['x', 'y']);
    expect(numerica?.detras.respuestas).toStrictEqual(['9,81 N']);
    expect(escrita?.delante).toStrictEqual({ enunciado: 'Enunciado de I1' });
    expect(numerica?.delante).toStrictEqual({ enunciado: 'Enunciado de I2' });
  });

  it('@MATE-9.7 la etiqueta no lleva espacios en blanco: cada uno pasa a «_»', () => {
    const conEspacios = { ...objetivo('O 1\ty'), instruccion: 'Instrucción' };
    const [tarjeta] = tarjetasDe({ objetivos: [conEspacios], items: [itemDe('I1', 'O 1\ty')] });
    expect(tarjeta?.etiqueta).toBe('ficticio::O_1_y');
  });

  it('@MATE-9.8 @MATE-9.17 la tarjeta no lleva fuente, y los ejemplos y las tareas no tienen tarjeta', () => {
    const conFuente = { ...itemDe('I1', 'O1'), fuente: FUENTE_BUENA };
    const aprobado = {
      objetivos: [objetivo('O1', [ejemplo('E1')])],
      items: [conFuente],
      tareas: [tarea('T1')],
    };
    const tarjetas = tarjetasDe(aprobado);
    expect(tarjetas.map((t) => t.item)).toStrictEqual(['I1']);
    expect(JSON.stringify(tarjetas)).not.toContain('fuente');
  });
});
