import { describe, expect, it } from 'vitest';
import { hacerRevisar } from '../../../../src/aplicacion/movil/hacer-revisar.ts';
import type { ResultadoDeRevisarEnLaNube } from '../../../../src/aplicacion/movil/resultados.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { FUENTE_BUENA, escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { contextoDePrueba, peticionDe, type ContextoDePrueba } from './contexto-de-prueba.ts';

const DOMINIO = 'ficticio';
const APROBADO = `contenido/${DOMINIO}.json`;
const DESENLACE_DE_P1 = 'movil/revisiones/p1.json';

/** El borrador con I7 (con fuente) e I8, bajo O1, que ya está aprobado; sin nada más aprobado. */
function ficherosConBorrador() {
  const memoria = ficherosEnMemoria();
  escribirMesa(
    memoria.ficheros,
    mesaDe({ items: [item('I7', FUENTE_BUENA), item('I8')] }, { objetivos: [objetivo('O1')] }),
    DOMINIO,
  );
  return memoria;
}

const decidir = (id: string, campos: Readonly<Record<string, unknown>>) =>
  peticionDe(id, 'revisar', { dominio: DOMINIO, ...campos });

const aprobar = (pieza: string, id = 'p1') => decidir(id, { decision: 'aprobar', item: pieza });

/** Lo aprobado en disco: los ids de los ítems del `contenido/ficticio.json`. */
function itemsAprobados({ contenidos }: ContextoDePrueba): string[] {
  const bytes = contenidos.get(APROBADO);
  if (bytes === undefined) return [];
  const { items } = JSON.parse(new TextDecoder().decode(bytes)) as { items: { id: string }[] };
  return items.map(({ id }) => id);
}

const resultadoDe = (resultado: unknown) => resultado as ResultadoDeRevisarEnLaNube;

describe('hacerRevisar aplica la decisión', () => {
  it('@MOVI-10.1 aprobar pasa la pieza al aprobado, devuelve el estado del borrador y ofrece deshacer', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const desenlace = await hacerRevisar(prueba.contexto, aprobar('I7'));

    expect(desenlace.estado).toBe('hecha');
    const resultado = resultadoDe(desenlace.resultado);
    expect(resultado.decision).toBe('aprobar');
    expect(resultado.pieza).toBe('I7');
    expect(resultado.ofreceDeshacer).toBe(true);
    // El borrador pendiente ya solo tiene I8.
    expect(resultado.fichas.map(({ id }) => id)).toEqual(['I8']);
    expect(itemsAprobados(prueba)).toEqual(['I7']);
  });

  it('@MOVI-5.10 si publicar el material falla, la decisión sigue hecha y el fallo va a alError', async () => {
    const fallo = new Error('sin red');
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador(), fallaAlPublicar: fallo });

    const desenlace = await hacerRevisar(prueba.contexto, aprobar('I7'));

    expect(desenlace.estado).toBe('hecha');
    expect(itemsAprobados(prueba)).toEqual(['I7']);
    expect(prueba.publicaciones()).toBe(1);
    expect(prueba.errores).toEqual([fallo]);
  });

  it('@MOVI-10.2 descartar saca la pieza del borrador sin tocar el aprobado ni publicar', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const desenlace = await hacerRevisar(prueba.contexto, decidir('p1', { decision: 'descartar', item: 'I8' }));

    const resultado = resultadoDe(desenlace.resultado);
    expect(desenlace.estado).toBe('hecha');
    expect(resultado.fichas.map(({ id }) => id)).toEqual(['I7']);
    expect(resultado.ofreceDeshacer).toBe(true);
    expect(itemsAprobados(prueba)).toEqual([]);
    expect(prueba.publicaciones()).toBe(0);
  });

  it('@MOVI-10.3 corregir sustituye la pieza, que sigue pendiente, y no publica', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });
    const corregida = { ...item('I8'), enunciado: 'Enunciado corregido' };

    const desenlace = await hacerRevisar(
      prueba.contexto,
      decidir('p1', { decision: 'corregir', item: 'I8', corregida }),
    );

    const resultado = resultadoDe(desenlace.resultado);
    expect(desenlace.estado).toBe('hecha');
    expect(resultado.fichas.find(({ id }) => id === 'I8')?.enunciado).toBe('Enunciado corregido');
    expect(resultado.ofreceDeshacer).toBe(true);
    expect(prueba.publicaciones()).toBe(0);
  });

  it('@MOVI-10.7 una corrección sin el formato del contenido es un error con el campo que falla', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const desenlace = await hacerRevisar(
      prueba.contexto,
      decidir('p1', { decision: 'corregir', item: 'I8', corregida: { id: 'I8' } }),
    );

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado['motivo']).toEqual(expect.any(String));
    expect(desenlace.resultado['texto']).toEqual(expect.any(String));
    expect(desenlace.resultado).not.toHaveProperty('fichas');
  });

  it('@MOVI-10.14 deshacer vuelve a como estaba y deja de ofrecer deshacer', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });
    await hacerRevisar(prueba.contexto, aprobar('I7'));

    const desenlace = await hacerRevisar(prueba.contexto, decidir('p2', { decision: 'deshacer' }));

    const resultado = resultadoDe(desenlace.resultado);
    expect(desenlace.estado).toBe('hecha');
    expect(resultado.decision).toBe('deshacer');
    expect(resultado.ofreceDeshacer).toBe(false);
    expect(resultado.fichas.map(({ id }) => id)).toEqual(['I7', 'I8']);
    expect(itemsAprobados(prueba)).toEqual([]);
  });

  it('@MOVI-10.10 un rechazo de MATE sale con su causa: pieza que no está, nada que deshacer', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const ausente = await hacerRevisar(prueba.contexto, aprobar('Z9'));
    const nada = await hacerRevisar(prueba.contexto, decidir('p2', { decision: 'deshacer' }));

    expect(ausente.estado).toBe('error');
    expect(ausente.resultado['motivo']).toBe('pieza_no_encontrada');
    expect(nada.estado).toBe('error');
    expect(nada.resultado['motivo']).toBe('nada_que_deshacer');
    expect(prueba.publicaciones()).toBe(0);
  });

  it('@MOVI-10.9 una decisión desconocida, o sin pieza, da error con motivo decision y no toca nada', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const desconocida = await hacerRevisar(prueba.contexto, decidir('p1', { decision: 'borrar', item: 'I7' }));
    const sinPieza = await hacerRevisar(prueba.contexto, decidir('p2', { decision: 'aprobar' }));

    for (const desenlace of [desconocida, sinPieza]) {
      expect(desenlace.estado).toBe('error');
      expect(desenlace.resultado['motivo']).toBe('decision');
      expect(desenlace.resultado['texto']).toBe(
        'La decisión no es una de las que se pueden aplicar: aprobar, descartar, corregir o deshacer una pieza.',
      );
    }
    expect(itemsAprobados(prueba)).toEqual([]);
  });

  it('si el dominio es inválido para una ruta, devuelve el rechazo sin llamar a publicarElMaterial', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const desenlace = await hacerRevisar(
      prueba.contexto,
      peticionDe('p1', 'revisar', { dominio: '../malo', decision: 'aprobar', item: 'I7' }),
    );

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado['motivo']).toBe('dominio');
    expect(prueba.publicaciones()).toBe(0);
  });
});

describe('hacerRevisar publica el material', () => {
  it('@MOVI-5.10 publica si la decisión cambió el aprobado: aprobar y deshacer lo aprobado', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });

    await hacerRevisar(prueba.contexto, aprobar('I7'));
    expect(prueba.publicaciones()).toBe(1);

    await hacerRevisar(prueba.contexto, decidir('p2', { decision: 'deshacer' }));
    expect(prueba.publicaciones()).toBe(2);
  });
});

describe('hacerRevisar aplica una sola vez', () => {
  it('@MOVI-10.13 guarda el desenlace en movil/revisiones/<id>.json antes de devolverlo', async () => {
    const prueba = contextoDePrueba({ ficheros: ficherosConBorrador() });

    const desenlace = await hacerRevisar(prueba.contexto, aprobar('I7'));

    const guardado = prueba.contenidos.get(DESENLACE_DE_P1);
    expect(guardado).toBeDefined();
    expect(JSON.parse(new TextDecoder().decode(guardado))).toEqual(desenlace);
  });

  it('@MOVI-10.13 con el servicio arrancado de nuevo, la misma petición devuelve lo guardado sin aplicar otra vez', async () => {
    const memoria = ficherosConBorrador();
    const primero = contextoDePrueba({ ficheros: memoria });
    const antes = await hacerRevisar(primero.contexto, aprobar('I7'));
    // Un servicio nuevo: los mismos ficheros, pero una revisión nueva, sin el hueco de deshacer del anterior.
    const segundo = contextoDePrueba({ ficheros: memoria });

    const despues = await hacerRevisar(segundo.contexto, aprobar('I7'));

    expect(despues).toEqual(antes);
    expect(itemsAprobados(segundo)).toEqual(['I7']);
    expect(segundo.publicaciones()).toBe(0);
  });

  it('@MOVI-10.13 un desenlace ya guardado se devuelve sin aplicar nada, aunque la pieza siga pendiente', async () => {
    const memoria = ficherosConBorrador();
    const guardado = { estado: 'hecha', resultado: { decision: 'aprobar', pieza: 'I7' } };
    memoria.ficheros.escribir(DESENLACE_DE_P1, new TextEncoder().encode(JSON.stringify(guardado)));
    const prueba = contextoDePrueba({ ficheros: memoria });

    const desenlace = await hacerRevisar(prueba.contexto, aprobar('I7'));

    expect(desenlace).toEqual(guardado);
    expect(itemsAprobados(prueba)).toEqual([]);
  });

  it('@MOVI-10.13 también se guarda un error: la petición da siempre la misma respuesta', async () => {
    const memoria = ficherosConBorrador();
    const primero = contextoDePrueba({ ficheros: memoria });
    const error = await hacerRevisar(primero.contexto, aprobar('Z9'));
    // Aunque Z9 apareciera después en el borrador, la petición ya tiene su respuesta.
    escribirMesa(memoria.ficheros, mesaDe({ items: [item('Z9')] }, { objetivos: [objetivo('O1')] }), DOMINIO);

    const otraVez = await hacerRevisar(contextoDePrueba({ ficheros: memoria }).contexto, aprobar('Z9'));

    expect(error.estado).toBe('error');
    expect(otraVez).toEqual(error);
  });

  it.each([
    ['no se puede leer', '{"estado": "hec'],
    ['está truncado', '{rota'],
    ['tiene otra forma', '{"estado": "rara", "resultado": 3}'],
    ['es null', 'null'],
    ['es texto', '"texto"'],
    ['falta resultado', JSON.stringify({ estado: 'hecha' })],
    ['falta estado', JSON.stringify({ resultado: {} })],
    ['estado no terminal', JSON.stringify({ estado: 'pendiente', resultado: {} })],
    ['resultado no es objeto', JSON.stringify({ estado: 'hecha', resultado: 'no-objeto' })],
    ['resultado es null', JSON.stringify({ estado: 'hecha', resultado: null })],
  ])('@MOVI-10.13 un fichero guardado que %s se ignora y la decisión se aplica', async (_caso, texto) => {
    const memoria = ficherosConBorrador();
    memoria.ficheros.escribir(DESENLACE_DE_P1, new TextEncoder().encode(texto));
    const prueba = contextoDePrueba({ ficheros: memoria });

    const desenlace = await hacerRevisar(prueba.contexto, aprobar('I7'));

    expect(desenlace.estado).toBe('hecha');
    expect(itemsAprobados(prueba)).toEqual(['I7']);
  });

  it('@MOVI-10.13 relanza errores de lectura que no son SyntaxError al consultar el desenlace guardado', async () => {
    const memoria = ficherosConBorrador();
    const { contexto } = contextoDePrueba({ ficheros: memoria });
    const contextoRoto = {
      ...contexto,
      dependencias: {
        ...contexto.dependencias,
        ficheros: {
          ...contexto.dependencias.ficheros,
          leer: (ruta: string) => {
            if (ruta === DESENLACE_DE_P1) {
              throw new Error('permiso denegado');
            }
            return memoria.ficheros.leer(ruta);
          },
        },
      },
    };

    await expect(hacerRevisar(contextoRoto, aprobar('I7'))).rejects.toThrow('permiso denegado');
  });
});
