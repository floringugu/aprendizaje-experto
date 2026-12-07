import { afterEach, describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { FALTAS, pantalla } from '../../../../src/interfaz/pantallas/tare-examen.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { EMPEZAR_NO_CUMPLE, TEXTO_DE_LA_FALTA, peticionDeTare } from './tare-de-prueba.ts';
import { enviarAccion } from './peticion-de-prueba.ts';

// Las acciones POST del examen final (TARE-2.1, TARE-2.3, TARE-2.7, TARE-4.1): qué piden a los casos de uso y adónde
// redirigen. Con dobles de los casos de uso.

const EMPEZAR = '/examen/empezar';
const RESPONDER = '/examen/responder';
const ENTREGAR = '/examen/entregar';
const AL_EXAMEN = '/examen?dominio=Micro%201';
const AL_RESULTADO = '/examen/resultado?dominio=Micro%201';
const DOMINIO = { dominio: 'Micro 1' };
const DE_P1 = { ...DOMINIO, pregunta: 'p1', respuesta: 'Mi respuesta', n: '1' };

// El servidor guarda las faltas en memoria del módulo: se vacían para que un test no dependa del anterior.
afterEach(() => {
  FALTAS.clear();
});

function conCampos(peticion: PeticionDePantalla, campos: Readonly<Record<string, string>>): PeticionDePantalla {
  return { ...peticion, parametros: new URLSearchParams(campos) };
}

describe('las acciones sin dominio', () => {
  it.each([EMPEZAR, RESPONDER, ENTREGAR])(
    '%s redirige a Hoy y no llama a ningún caso de uso (TARE-2.1)',
    async (ruta) => {
      const { peticion, llamadas } = peticionDeTare();

      expect(await enviarAccion(pantalla, ruta, conCampos(peticion, { pregunta: 'p1', respuesta: 'x' }))).toBe('/');
      expect(llamadas.orden).toEqual([]);
    },
  );
});

describe('/examen/empezar', () => {
  it('pide el examen y redirige a la página, con el dominio codificado (TARE-2.3)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    expect(await enviarAccion(pantalla, EMPEZAR, conCampos(peticion, DOMINIO))).toBe(AL_EXAMEN);
    expect(llamadas.orden).toEqual(['empezarExamenFinal']);
    expect(llamadas.dominios).toEqual(['Micro 1']);
  });

  it('si el examen no se presenta, recuerda las faltas redactadas del dispositivo (TARE-2.7)', async () => {
    const { peticion } = peticionDeTare({ empezar: aceptar(EMPEZAR_NO_CUMPLE) });

    await enviarAccion(pantalla, EMPEZAR, conCampos(peticion, DOMINIO));

    expect(FALTAS.get(JSON.stringify([peticion.dispositivo, 'Micro 1']))).toEqual({
      faltas: [TEXTO_DE_LA_FALTA],
      ofrece: 'pedirlo_otra_vez',
    });
  });

  it('borra las faltas de antes: si ahora se presenta, no queda ninguna (TARE-2.7)', async () => {
    const { peticion } = peticionDeTare();
    FALTAS.set(JSON.stringify([peticion.dispositivo, 'Micro 1']), { faltas: ['vieja'], ofrece: 'pedirlo_otra_vez' });

    await enviarAccion(pantalla, EMPEZAR, conCampos(peticion, DOMINIO));

    expect(FALTAS.size).toBe(0);
  });

  it('no borra las faltas de otro dominio ni de otro dispositivo (TARE-2.7)', async () => {
    const { peticion } = peticionDeTare();
    const deOtro = JSON.stringify(['otro-movil', 'Micro 1']);
    const deOtroDominio = JSON.stringify([peticion.dispositivo, 'Macro']);
    FALTAS.set(deOtro, { faltas: ['a'], ofrece: 'pedirlo_otra_vez' });
    FALTAS.set(deOtroDominio, { faltas: ['b'], ofrece: 'pedirlo_otra_vez' });

    await enviarAccion(pantalla, EMPEZAR, conCampos(peticion, DOMINIO));

    expect([...FALTAS.keys()].sort()).toEqual([deOtro, deOtroDominio].sort());
  });

  it('si empezarExamenFinal rechaza, redirige igual y no recuerda nada (TARE-2.3)', async () => {
    const { peticion } = peticionDeTare({ empezar: rechazar('La IA no está disponible.') });

    expect(await enviarAccion(pantalla, EMPEZAR, conCampos(peticion, DOMINIO))).toBe(AL_EXAMEN);
    expect(FALTAS.size).toBe(0);
  });
});

describe('/examen/responder', () => {
  it('sin pregunta, redirige a Hoy sin guardar nada (TARE-2.1)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    expect(await enviarAccion(pantalla, RESPONDER, conCampos(peticion, { ...DOMINIO, respuesta: 'x', n: '1' }))).toBe(
      '/',
    );
    expect(llamadas.orden).toEqual([]);
  });

  it('guarda la respuesta de la pregunta (TARE-2.1)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    await enviarAccion(pantalla, RESPONDER, conCampos(peticion, DE_P1));

    expect(llamadas.respuestas).toEqual([{ dominio: 'Micro 1', pregunta: 'p1', respuesta: 'Mi respuesta' }]);
  });

  it.each([
    ['anterior', '/examen?dominio=Micro%201&n=1'],
    ['siguiente', '/examen?dominio=Micro%201&n=3'],
    ['', '/examen?dominio=Micro%201&n=2'],
    ['otra cosa', '/examen?dominio=Micro%201&n=2'],
  ])('con va «%s» y n=2, redirige a %s (TARE-2.1)', async (va, destino) => {
    const { peticion } = peticionDeTare();
    const campos = va === '' ? { ...DE_P1, n: '2' } : { ...DE_P1, n: '2', va };

    expect(await enviarAccion(pantalla, RESPONDER, conCampos(peticion, campos))).toBe(destino);
  });

  it.each([
    ['sin n', {}],
    ['con n vacío', { n: '' }],
    ['con n no entero', { n: '1.5' }],
    ['con n con letras', { n: 'a' }],
  ])('%s, redirige a la página sin pregunta, aunque lleve va (TARE-2.1)', async (_caso, extra) => {
    const { peticion } = peticionDeTare();
    const sinN = { dominio: 'Micro 1', pregunta: 'p1', respuesta: 'Mi respuesta' };

    expect(await enviarAccion(pantalla, RESPONDER, conCampos(peticion, { ...sinN, ...extra, va: 'siguiente' }))).toBe(
      AL_EXAMEN,
    );
  });

  it('una respuesta vacía no se envía, para no borrar la guardada, y redirige igual (TARE-2.1)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    expect(
      await enviarAccion(pantalla, RESPONDER, conCampos(peticion, { ...DE_P1, respuesta: '', va: 'siguiente' })),
    ).toBe('/examen?dominio=Micro%201&n=2');
    expect(await enviarAccion(pantalla, RESPONDER, conCampos(peticion, { ...DOMINIO, pregunta: 'p1' }))).toBe(
      AL_EXAMEN,
    );
    expect(llamadas.orden).toEqual([]);
  });

  it('si responderPreguntaDelExamen rechaza, sigue y redirige igual (TARE-2.1)', async () => {
    const { peticion, llamadas } = peticionDeTare({ responder: rechazar('No hay examen en curso.') });

    expect(await enviarAccion(pantalla, RESPONDER, conCampos(peticion, { ...DE_P1, va: 'siguiente' }))).toBe(
      '/examen?dominio=Micro%201&n=2',
    );
    expect(llamadas.orden).toEqual(['responderPreguntaDelExamen']);
  });
});

describe('/examen/entregar', () => {
  it('sin pregunta, entrega sin guardar nada y redirige al resultado (TARE-4.1)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    expect(await enviarAccion(pantalla, ENTREGAR, conCampos(peticion, DOMINIO))).toBe(AL_RESULTADO);
    expect(llamadas.orden).toEqual(['entregarExamenFinal']);
    expect(llamadas.dominios).toEqual(['Micro 1']);
  });

  it('con pregunta y respuesta, la guarda antes de entregar (TARE-4.1)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    expect(await enviarAccion(pantalla, ENTREGAR, conCampos(peticion, DE_P1))).toBe(AL_RESULTADO);
    expect(llamadas.orden).toEqual(['responderPreguntaDelExamen', 'entregarExamenFinal']);
    expect(llamadas.respuestas).toEqual([{ dominio: 'Micro 1', pregunta: 'p1', respuesta: 'Mi respuesta' }]);
  });

  it('con pregunta y respuesta vacía, no la guarda y entrega (TARE-4.1)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    expect(await enviarAccion(pantalla, ENTREGAR, conCampos(peticion, { ...DE_P1, respuesta: '' }))).toBe(AL_RESULTADO);
    expect(llamadas.orden).toEqual(['entregarExamenFinal']);
  });

  it('con respuesta pero sin pregunta, no la guarda (TARE-4.1)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    await enviarAccion(pantalla, ENTREGAR, conCampos(peticion, { ...DOMINIO, respuesta: 'x' }));

    expect(llamadas.orden).toEqual(['entregarExamenFinal']);
  });

  it('si la entrega rechaza (no había examen en curso), vuelve a la página del examen (TARE-4.1)', async () => {
    const { peticion, llamadas } = peticionDeTare({ entregar: rechazar('No hay un examen en curso.') });

    expect(await enviarAccion(pantalla, ENTREGAR, conCampos(peticion, DOMINIO))).toBe(AL_EXAMEN);
    expect(llamadas.orden).toEqual(['entregarExamenFinal']);
  });

  it('si responder rechaza, entrega igualmente (TARE-4.1)', async () => {
    const { peticion, llamadas } = peticionDeTare({ responder: rechazar('La pregunta no es suya.') });

    expect(await enviarAccion(pantalla, ENTREGAR, conCampos(peticion, DE_P1))).toBe(AL_RESULTADO);
    expect(llamadas.orden).toEqual(['responderPreguntaDelExamen', 'entregarExamenFinal']);
  });
});
