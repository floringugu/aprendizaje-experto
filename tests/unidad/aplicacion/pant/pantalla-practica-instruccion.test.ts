import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ElementoSesion, InstruccionPresentada } from '../../../../src/aplicacion/comun/sesiones.ts';
import { crearCasosDeDominio } from '../../../../src/aplicacion/mast/casos-de-dominio.ts';
import { modeloDePractica } from '../../../../src/aplicacion/pant/pantalla-practica.ts';
import { presentar } from '../../../../src/aplicacion/recu/presentacion.ts';
import { consultarSesion } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';

// La instrucción y la autoexplicación en la Sesión de práctica (AYUD-4, AYUD-6.2). El modelo da la instrucción mientras
// siga en la cola de la sesión (`estudiarInstruccion` la saca); la autoexplicación toma la suya del contenido del
// dominio. La sesión que da `consultarSesion` se hace a mano.
vi.mock('../../../../src/aplicacion/recu/sesion-en-curso.ts', async () => {
  const original = await vi.importActual<typeof import('../../../../src/aplicacion/recu/sesion-en-curso.ts')>(
    '../../../../src/aplicacion/recu/sesion-en-curso.ts',
  );
  return { ...original, consultarSesion: vi.fn(original.consultarSesion) };
});

const DOMINIO = 'ficticio';
const PARAMETROS: ParametrosJson = { umbral_dominio: { valor: 0.85 } };
const INSTRUCCION: InstruccionPresentada = { objetivo: 'O1', texto: 'Primera idea. Segunda idea.' };
const SESION = { tipo: 'practica', intercalada: false } as const;

function entornoDePrueba(): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1', [])], items: [problema('I3')] }), DOMINIO);
  return { dependencias: dependenciasDePrueba(ficheros, () => PARAMETROS), persona: new EstadoPersona() };
}

/**
 * El modelo de una sesión hecha a mano con estos elementos. El contenido es el de `entornoDePrueba` (O1 con su
 * instrucción, sin ejemplos): de ahí sale la instrucción que enseña la autoexplicación.
 */
function modeloCon(elementos: readonly ElementoSesion[]) {
  vi.mocked(consultarSesion).mockReturnValueOnce(aceptar({ ...SESION, elementos }));
  const entorno = entornoDePrueba();
  crearCasosDeDominio(entorno).terminarDiagnostico({ dominio: DOMINIO });
  const modelo = modeloDePractica(entorno, DOMINIO);
  if (!modelo.ok) throw new Error(`Se esperaba el modelo y fue un rechazo: ${modelo.motivo}`);
  return modelo.valor;
}

const ELEMENTO_INSTRUCCION: ElementoSesion = { tipo: 'instruccion', instruccion: INSTRUCCION };
const ELEMENTO_ITEM: ElementoSesion = { tipo: 'item', item: presentar(item('I3')) };
const AUTOEXPLICACION: ElementoSesion = { tipo: 'autoexplicacion', objetivo: 'O1' };
/** La autoexplicación de un objetivo que el contenido no tiene. */
const AUTOEXPLICACION_AJENA: ElementoSesion = { tipo: 'autoexplicacion', objetivo: 'O9' };
/** La instrucción de O1 como la saca del contenido `instruccionPresentada`. */
const INSTRUCCION_DEL_CONTENIDO: InstruccionPresentada = { objetivo: 'O1', texto: 'Instrucción de O1' };

describe('modeloDePractica con instrucción', () => {
  it('la instrucción que va delante del ítem es el paso instruccion, con su contenido tal cual', () => {
    const modelo = modeloCon([ELEMENTO_INSTRUCCION, AUTOEXPLICACION, ELEMENTO_ITEM]);
    expect(modelo.paso).toStrictEqual({ paso: 'instruccion', instruccion: INSTRUCCION });
  });

  it('la instrucción con diagrama y fuente llega entera al paso', () => {
    const instruccion = {
      ...INSTRUCCION,
      diagrama: '<svg/>',
      fuente: { documento: 'Apuntes', lugar: 'página 1', fragmento: 'Cita' },
    };
    const modelo = modeloCon([{ tipo: 'instruccion', instruccion }, ELEMENTO_ITEM]);
    expect(modelo.paso).toStrictEqual({ paso: 'instruccion', instruccion });
  });

  it('mientras siga en la cola, la instrucción va antes que el ítem (AYUD-4)', () => {
    expect(modeloCon([ELEMENTO_INSTRUCCION, ELEMENTO_ITEM]).paso).toMatchObject({ paso: 'instruccion' });
  });

  it('sin instrucción en la cola, un ítem solo es la pregunta', () => {
    expect(modeloCon([ELEMENTO_ITEM]).paso).toMatchObject({ paso: 'pregunta', item: { id: 'I3' } });
  });
});

describe('modeloDePractica con autoexplicación', () => {
  it('@AYUD-6.2 con [autoexplicación, ítem], el paso es la autoexplicación, con la instrucción del contenido', () => {
    const modelo = modeloCon([AUTOEXPLICACION, ELEMENTO_ITEM]);
    expect(modelo.paso).toStrictEqual({ paso: 'autoexplicacion', instruccion: INSTRUCCION_DEL_CONTENIDO });
  });

  it('@AYUD-6.2 la autoexplicación sola, sin nada más detrás, sigue siendo el paso', () => {
    expect(modeloCon([AUTOEXPLICACION]).paso).toStrictEqual({
      paso: 'autoexplicacion',
      instruccion: INSTRUCCION_DEL_CONTENIDO,
    });
  });

  it('@AYUD-6.2 la autoexplicación de un objetivo que no está en el contenido se salta y presenta el ítem', () => {
    const modelo = modeloCon([AUTOEXPLICACION_AJENA, ELEMENTO_ITEM]);
    expect(modelo.paso).toMatchObject({ paso: 'pregunta', item: { id: 'I3' } });
  });

  it('@AYUD-6.2 la autoexplicación saltada y sin nada más detrás no deja paso', () => {
    expect(modeloCon([AUTOEXPLICACION_AJENA]).paso).toStrictEqual({ paso: 'sin_items' });
  });

  it('@AYUD-6.2 con [instrucción, autoexplicación, ítem], la instrucción va primero y la autoexplicación espera', () => {
    const modelo = modeloCon([ELEMENTO_INSTRUCCION, AUTOEXPLICACION, ELEMENTO_ITEM]);
    expect(modelo.paso).toStrictEqual({ paso: 'instruccion', instruccion: INSTRUCCION });
  });

  it('@AYUD-6.2 la instrucción de la autoexplicación no sale de la sesión: es la del contenido, aunque la cola traiga otra', () => {
    const otra: InstruccionPresentada = { objetivo: 'O1', texto: 'Otro texto.' };
    const modelo = modeloCon([{ tipo: 'instruccion', instruccion: otra }, AUTOEXPLICACION]);
    expect(modelo.paso).toStrictEqual({ paso: 'instruccion', instruccion: otra });
  });

  it('@AYUD-6.2 un ejemplo que va antes que la autoexplicación sigue siendo el primer paso', () => {
    const ejemplo = { id: 'E1', objetivo: 'O1', pasos: ['P1'], instruccionesAutoexplicacion: [] };
    const elementos: readonly ElementoSesion[] = [{ tipo: 'ejemplo', ejemplo }, AUTOEXPLICACION];
    expect(modeloCon(elementos).paso).toStrictEqual({ paso: 'ejemplo', ejemplo });
  });
});
