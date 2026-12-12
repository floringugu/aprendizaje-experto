import { describe, expect, it } from 'vitest';
import type { Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import {
  consultarCorreccionDePreguntaAbierta,
  declararConfianzaEnPreguntaAbierta,
  responderPreguntaAbierta,
} from '../../../../src/aplicacion/recu/preguntas-abiertas.ts';
import { declararConfianza, responderItem } from '../../../../src/aplicacion/recu/respuestas.ts';
import {
  ABIERTA,
  PETICION,
  aceptado,
  colaDeLaSesion,
  declarar,
  entornoConIa,
  estadoDe,
  iaQueDa,
  intentos,
  motivoDe,
  practicar,
  responder,
  responderYDeclarar,
} from './preguntas-abiertas-ayudantes.ts';

// Recoger la respuesta a una pregunta abierta de la práctica y lo que la sigue (RECU-7.2, RECU-7.4, RECU-7.10): qué
// respuestas se rechazan, cuándo se pide la confianza, cuándo se enseña la corrección y cómo corrige un reintento.

const consultar = (entorno: Entorno, item = ABIERTA) =>
  consultarCorreccionDePreguntaAbierta(entorno, { ...PETICION, item });

describe('la respuesta en blanco', () => {
  it.each([
    ['vacía', ''],
    ['de solo espacios', '   '],
    ['de saltos de línea y tabuladores', '\n\n \t\n'],
  ])('@RECU-7.2 una respuesta %s se rechaza sin llamar a la IA ni darla por respondida', async (_caso, respuesta) => {
    const ia = iaQueDa(2, 2, 2);
    const entorno = entornoConIa(ia);

    expect(await responder(entorno, respuesta)).toMatchObject({ ok: false });

    expect(ia.peticiones).toHaveLength(0);
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toBeUndefined();
    expect(await declarar(entorno)).toMatchObject({ ok: false });
    expect(consultar(entorno)).toMatchObject({ ok: false });
  });

  it('@RECU-7.2 una respuesta rechazada no toca nada: la corrección anterior sigue ahí', async () => {
    const entorno = entornoConIa(iaQueDa(2, 2, 2));
    await responderYDeclarar(entorno);

    expect(await responder(entorno, '  ')).toMatchObject({ ok: false });

    expect(consultar(entorno)).toMatchObject({ ok: true, valor: { resultado: 'acertada' } });
  });
});

describe('la confianza antes de la corrección', () => {
  it('@RECU-7.4 fuera de un reintento solo pide la confianza: no corrige, no registra y no enseña nada', async () => {
    const ia = iaQueDa(2, 2, 2);
    const entorno = entornoConIa(ia);

    const recogida = aceptado(await responder(entorno, 'Mi respuesta'));

    expect(recogida).toStrictEqual({ esperandoConfianza: true });
    expect(ia.peticiones).toHaveLength(0);
    expect(intentos(entorno)).toStrictEqual([]);
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toMatchObject({ respuesta: 'Mi respuesta' });
    expect(consultar(entorno)).toMatchObject({ ok: false });
  });

  it('@CALI-1.2 una confianza fuera de la escala se rechaza: no corrige, no registra y la respuesta sigue pendiente', async () => {
    const ia = iaQueDa(2, 2, 2);
    const entorno = entornoConIa(ia);
    aceptado(await responder(entorno, 'Mi respuesta'));

    for (const confianza of [-1, 101]) {
      expect(
        await declararConfianzaEnPreguntaAbierta(entorno, { ...PETICION, item: ABIERTA, confianza }),
      ).toStrictEqual({
        ok: false,
        motivo: 'La confianza va de 0 a 100 %.',
      });
    }

    expect(ia.peticiones).toHaveLength(0);
    expect(intentos(entorno)).toStrictEqual([]);
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toBeDefined();
  });

  it('@RECU-7.4 tras una respuesta nueva, la corrección anterior ya no se puede consultar', async () => {
    const entorno = entornoConIa(iaQueDa(2, 2, 2));
    await responderYDeclarar(entorno);
    expect(consultar(entorno)).toMatchObject({ ok: true });

    aceptado(await responder(entorno, 'Otra respuesta'));

    expect(consultar(entorno)).toMatchObject({ ok: false });
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toMatchObject({ respuesta: 'Otra respuesta' });
  });
});

describe('el reintento de una pregunta abierta fallada', () => {
  /** A1 fallada en su primer intento de la sesión (1, 1, 1) y, después, lo que dé la IA en el reintento. */
  async function falladaYReintentada(...enElReintento: number[]) {
    const ia = iaQueDa(1, 1, 1, ...enElReintento);
    const entorno = entornoConIa(ia);
    practicar(entorno);
    await responderYDeclarar(entorno);
    expect(colaDeLaSesion(entorno)).toStrictEqual(['X1', 'X2', 'X3', 'A1↺', 'X4']);
    const recogida = aceptado(await responder(entorno, 'Segundo intento', 'reintento'));
    return { ia, entorno, recogida };
  }

  it('@RECU-7.10 se corrige ya, sin pedir la confianza, tres pasadas más, y registra el reintento', async () => {
    const { ia, entorno, recogida } = await falladaYReintentada(2, 2, 2);

    expect(recogida).toMatchObject({
      esperandoConfianza: false,
      correccion: { corregida: true, correccion: { item: ABIERTA, resultado: 'acertada' } },
    });
    expect(ia.peticiones).toHaveLength(6);
    const [primero, reintento] = intentos(entorno);
    expect(primero).toMatchObject({ contexto: 'practica', correcta: false, confianza: 3 });
    expect(reintento).toMatchObject({ contexto: 'reintento', item: ABIERTA, correcta: true });
    expect(reintento).not.toHaveProperty('confianza');
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toBeUndefined();
    expect(consultar(entorno)).toMatchObject({ ok: true, valor: { resultado: 'acertada' } });
  });

  it('@RECU-7.10 el reintento acertado cierra el ítem en la sesión: deja de volver', async () => {
    const { entorno } = await falladaYReintentada(2, 2, 2);

    expect(colaDeLaSesion(entorno)).toStrictEqual(['X1', 'X2', 'X3', 'X4']);
  });

  it('@RECU-7.10 un reintento que cae en nota dudosa no registra nada y sale de la cola sin volver', async () => {
    const { entorno, recogida } = await falladaYReintentada(0, 2, 1);

    expect(recogida).toMatchObject({ esperandoConfianza: false, correccion: { corregida: true } });
    expect(intentos(entorno)).toHaveLength(1);
    expect(colaDeLaSesion(entorno)).toStrictEqual(['X1', 'X2', 'X3', 'X4']);
  });

  it('@RECU-7.10 un reintento que la IA no puede corregir devuelve que no se ha podido y no registra nada', async () => {
    const { entorno, recogida } = await falladaYReintentada();

    expect(recogida).toStrictEqual({
      esperandoConfianza: false,
      correccion: { corregida: false, aviso: 'no_se_ha_podido_corregir' },
    });
    expect(intentos(entorno)).toHaveLength(1);
    expect(consultar(entorno)).toMatchObject({ ok: false });
  });
});

describe('lo que no es una pregunta abierta que se pueda responder', () => {
  it('@RECU-7.2 un ítem cerrado se rechaza sin guardar su respuesta', async () => {
    const entorno = entornoConIa(iaQueDa(2, 2, 2));

    const resultado = await responderPreguntaAbierta(entorno, {
      ...PETICION,
      item: 'X1',
      contexto: 'practica',
      respuesta: 'a',
    });

    expect(resultado).toStrictEqual({ ok: false, motivo: 'El ítem X1 no es una pregunta abierta.' });
    expect(estadoDe(entorno).respuestas.respuestaPendiente('X1')).toBeUndefined();
  });

  it('@RECU-7.2 un ítem que no existe, o que no se puede responder en ese contexto, se rechaza', async () => {
    const entorno = entornoConIa(iaQueDa(2, 2, 2));
    const peticion = { ...PETICION, contexto: 'practica', respuesta: 'Mi respuesta' } as const;

    expect(await responderPreguntaAbierta(entorno, { ...peticion, item: 'Z9' })).toStrictEqual({
      ok: false,
      motivo: 'No existe el ítem Z9.',
    });
    // A1 no es del diagnóstico, y ya está terminado.
    expect(
      await responderPreguntaAbierta(entorno, { ...peticion, item: ABIERTA, contexto: 'diagnostico' }),
    ).toMatchObject({
      ok: false,
    });
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toBeUndefined();
  });

  it('@RECU-7.4 declarar la confianza sin haber respondido, o en un cerrado, se rechaza y no corrige', async () => {
    const ia = iaQueDa(2, 2, 2);
    const entorno = entornoConIa(ia);
    aceptado(responderItem(entorno, { ...PETICION, item: 'X1', contexto: 'practica', respuesta: 'a' }));

    expect(await declarar(entorno)).toStrictEqual({ ok: false, motivo: 'Primero hay que responder el ítem A1.' });
    expect(await declararConfianzaEnPreguntaAbierta(entorno, { ...PETICION, item: 'X1', confianza: 3 })).toStrictEqual({
      ok: false,
      motivo: 'El ítem X1 no es una pregunta abierta.',
    });
    expect(ia.peticiones).toHaveLength(0);
    // La respuesta al cerrado sigue pendiente: se declara con el caso de los cerrados.
    expect(estadoDe(entorno).respuestas.respuestaPendiente('X1')).toBeDefined();
  });

  it('@RECU-7.4 consultar la corrección de un ítem que no se ha respondido se rechaza', () => {
    expect(consultar(entornoConIa(iaQueDa(2, 2, 2)))).toMatchObject({ ok: false });
  });

  it('@RECU-7.4 los casos de los cerrados rechazan una pregunta abierta y mandan a los suyos', async () => {
    const entorno = entornoConIa(iaQueDa(2, 2, 2));

    const alResponder = responderItem(entorno, { ...PETICION, item: ABIERTA, contexto: 'practica', respuesta: 'a' });
    expect(alResponder.ok).toBe(false);
    expect(motivoDe(alResponder)).toContain('responderPreguntaAbierta');
    expect(estadoDe(entorno).respuestas.respuestaPendiente(ABIERTA)).toBeUndefined();

    aceptado(await responder(entorno, 'Mi respuesta'));
    const alDeclarar = declararConfianza(entorno, { ...PETICION, item: ABIERTA, confianza: 3 });
    expect(alDeclarar.ok).toBe(false);
    expect(motivoDe(alDeclarar)).toContain('responderPreguntaAbierta');
    expect(intentos(entorno)).toStrictEqual([]);
  });
});
