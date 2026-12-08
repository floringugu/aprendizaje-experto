import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ElementoSesion, InstruccionPresentada } from '../../../../src/aplicacion/comun/sesiones.ts';
import { crearCasosDeDominio } from '../../../../src/aplicacion/mast/casos-de-dominio.ts';
import { modeloDePractica } from '../../../../src/aplicacion/pant/pantalla-practica.ts';
import { presentar } from '../../../../src/aplicacion/recu/presentacion.ts';
import { consultarSesion } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo, problema, REGLAS_DE_PRUEBA } from '../comun/revision-fabricas.ts';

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
// El nombre de cada objetivo sale de las reglas del nombre y del icono de los parámetros (PANT-14.1).
const PARAMETROS: ParametrosJson = {
  umbral_dominio: { valor: 0.85 },
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_PRUEBA.maximo },
  catalogo_iconos_objetivo: { valor: REGLAS_DE_PRUEBA.catalogo },
};
/** O1 del contenido, con el nombre y el icono aprobados. */
const O1_NOMBRADO: ObjetivoContenido = { ...objetivo('O1', []), nombre: 'Límites', icono: 'i1' };
const INSTRUCCION: InstruccionPresentada = {
  objetivo: 'O1',
  nombre: 'Límites',
  icono: 'i1',
  texto: 'Primera idea. Segunda idea.',
  descripcionDelDiagrama: 'Diagrama de la instrucción de Límites',
};
const SESION = { tipo: 'practica', intercalada: false } as const;

function entornoDePrueba(delO1: ObjetivoContenido = O1_NOMBRADO): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, { objetivos: [delO1], items: [problema('I3')] }), DOMINIO);
  return { dependencias: dependenciasDePrueba(ficheros, () => PARAMETROS), persona: new EstadoPersona() };
}

/**
 * El modelo de una sesión hecha a mano con estos elementos. El contenido es el de `entornoDePrueba` (O1 con su
 * instrucción, sin ejemplos): de ahí sale la instrucción que enseña la autoexplicación.
 */
function modeloCon(elementos: readonly ElementoSesion[], delO1?: ObjetivoContenido) {
  vi.mocked(consultarSesion).mockReturnValueOnce(aceptar({ ...SESION, elementos }));
  const entorno = entornoDePrueba(delO1);
  crearCasosDeDominio(entorno).terminarDiagnostico({ dominio: DOMINIO });
  const modelo = modeloDePractica(entorno, DOMINIO);
  if (!modelo.ok) throw new Error(`Se esperaba el modelo y fue un rechazo: ${modelo.motivo}`);
  return modelo.valor;
}

const ELEMENTO_INSTRUCCION: ElementoSesion = { tipo: 'instruccion', instruccion: INSTRUCCION };
const ELEMENTO_ITEM: ElementoSesion = { tipo: 'item', item: presentar(item('I3')) };
const AUTOEXPLICACION: ElementoSesion = { tipo: 'autoexplicacion', objetivo: 'O1', nombre: 'Límites', icono: 'i1' };
/** La autoexplicación de un objetivo que el contenido no tiene. */
const AUTOEXPLICACION_AJENA: ElementoSesion = { tipo: 'autoexplicacion', objetivo: 'O9', nombre: 'Ajeno', icono: 'i1' };
/** La instrucción de O1 como la saca del contenido `instruccionPresentada`. */
const INSTRUCCION_DEL_CONTENIDO: InstruccionPresentada = {
  objetivo: 'O1',
  nombre: 'Límites',
  icono: 'i1',
  texto: 'Instrucción de O1',
  descripcionDelDiagrama: 'Diagrama de la instrucción de Límites',
};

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

  it('@PANT-14.1 la instrucción de la autoexplicación lleva el nombre y el icono del contenido, no el id', () => {
    const { paso } = modeloCon([AUTOEXPLICACION, ELEMENTO_ITEM]);
    expect(paso).toMatchObject({
      paso: 'autoexplicacion',
      instruccion: { nombre: 'Límites', icono: 'i1', descripcionDelDiagrama: 'Diagrama de la instrucción de Límites' },
    });
  });

  it('@PANT-14.3 si el objetivo del contenido no tiene nombre, la autoexplicación lleva el respaldo de su instrucción', () => {
    const { paso } = modeloCon([AUTOEXPLICACION, ELEMENTO_ITEM], objetivo('O1', []));
    expect(paso).toMatchObject({
      paso: 'autoexplicacion',
      instruccion: {
        nombre: 'Instrucción de O1',
        icono: 'tema-general',
        descripcionDelDiagrama: 'Diagrama de la instrucción de Instrucción de O1',
      },
    });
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
    const otra: InstruccionPresentada = { ...INSTRUCCION, texto: 'Otro texto.' };
    const modelo = modeloCon([{ tipo: 'instruccion', instruccion: otra }, AUTOEXPLICACION]);
    expect(modelo.paso).toStrictEqual({ paso: 'instruccion', instruccion: otra });
  });

  it('@AYUD-6.2 un ejemplo que va antes que la autoexplicación sigue siendo el primer paso', () => {
    const ejemplo = {
      id: 'E1',
      objetivo: 'O1',
      nombre: 'Límites',
      icono: 'i1',
      pasos: ['P1'],
      instruccionesAutoexplicacion: [],
    };
    const elementos: readonly ElementoSesion[] = [{ tipo: 'ejemplo', ejemplo }, AUTOEXPLICACION];
    expect(modeloCon(elementos).paso).toStrictEqual({ paso: 'ejemplo', ejemplo });
  });
});
