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

// La instrucción en la Sesión de práctica (AYUD, ticket ayud-pantallas). `sesionEnCursoDe` aún no la pone en la cola
// (es de `ayud-primera-sesion`), así que la sesión que da `consultarSesion` se hace a mano.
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

/** El modelo de una sesión hecha a mano con estos elementos, con o sin la instrucción por vista. */
function modeloCon(elementos: readonly ElementoSesion[], instruccionVista?: boolean) {
  vi.mocked(consultarSesion).mockReturnValueOnce(aceptar({ ...SESION, elementos }));
  const entorno = entornoDePrueba();
  crearCasosDeDominio(entorno).terminarDiagnostico({ dominio: DOMINIO });
  const modelo = modeloDePractica(entorno, DOMINIO, instruccionVista);
  if (!modelo.ok) throw new Error(`Se esperaba el modelo y fue un rechazo: ${modelo.motivo}`);
  return modelo.valor;
}

const ELEMENTO_INSTRUCCION: ElementoSesion = { tipo: 'instruccion', instruccion: INSTRUCCION };
const ELEMENTO_ITEM: ElementoSesion = { tipo: 'item', item: presentar(item('I3')) };

describe('modeloDePractica con instrucción', () => {
  it('la instrucción que va delante del ítem es el paso instruccion, con su contenido tal cual', () => {
    const modelo = modeloCon([ELEMENTO_INSTRUCCION, { tipo: 'autoexplicacion', objetivo: 'O1' }, ELEMENTO_ITEM]);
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

  it('con la instrucción por vista se salta y sigue lo que viene detrás', () => {
    const modelo = modeloCon([ELEMENTO_INSTRUCCION, ELEMENTO_ITEM], true);
    expect(modelo.paso).toMatchObject({ paso: 'pregunta', item: { id: 'I3' } });
  });

  it('con la instrucción por vista y nada más detrás, no hay paso', () => {
    expect(modeloCon([ELEMENTO_INSTRUCCION], true).paso).toStrictEqual({ paso: 'sin_items' });
  });

  it('sin la instrucción por vista, un ítem solo sigue siendo la pregunta', () => {
    expect(modeloCon([ELEMENTO_ITEM]).paso).toMatchObject({ paso: 'pregunta', item: { id: 'I3' } });
  });

  it('con la instrucción por vista no se salta el ejemplo, que no deja ningún ítem en curso', () => {
    const ejemplo = { id: 'E1', objetivo: 'O1', pasos: ['P1'], instruccionesAutoexplicacion: [] };
    const modelo = modeloCon([{ tipo: 'ejemplo', ejemplo }, ELEMENTO_ITEM], true);
    expect(modelo.paso).toStrictEqual({ paso: 'ejemplo', ejemplo });
  });

  it('@AYUD-6.2 una autoexplicación sin la instrucción de su objetivo en la sesión se salta y presenta el ítem', () => {
    const modelo = modeloCon([{ tipo: 'autoexplicacion', objetivo: 'O1' }, ELEMENTO_ITEM]);
    expect(modelo.paso).toMatchObject({ paso: 'pregunta', item: { id: 'I3' } });
  });

  it('@AYUD-6.2 una autoexplicación sin instrucción y sin nada más detrás no deja paso', () => {
    expect(modeloCon([{ tipo: 'autoexplicacion', objetivo: 'O1' }]).paso).toStrictEqual({ paso: 'sin_items' });
  });
});

describe('modeloDePractica con autoexplicación', () => {
  const AUTOEXPLICACION: ElementoSesion = { tipo: 'autoexplicacion', objetivo: 'O1' };

  it('@AYUD-6.2 con la instrucción por vista, la autoexplicación es el paso, con la instrucción de su objetivo', () => {
    const modelo = modeloCon([ELEMENTO_INSTRUCCION, AUTOEXPLICACION, ELEMENTO_ITEM], true);
    expect(modelo.paso).toStrictEqual({ paso: 'autoexplicacion', instruccion: INSTRUCCION });
  });

  it('@AYUD-6.2 sin la instrucción por vista, la instrucción va primero y la autoexplicación espera', () => {
    const modelo = modeloCon([ELEMENTO_INSTRUCCION, AUTOEXPLICACION, ELEMENTO_ITEM]);
    expect(modelo.paso).toStrictEqual({ paso: 'instruccion', instruccion: INSTRUCCION });
  });

  it('@AYUD-6.2 la instrucción con diagrama y fuente llega entera al paso de la autoexplicación', () => {
    const instruccion = {
      ...INSTRUCCION,
      diagrama: '<svg/>',
      fuente: { documento: 'Apuntes', lugar: 'página 1', fragmento: 'Cita' },
    };
    const elementos: readonly ElementoSesion[] = [{ tipo: 'instruccion', instruccion }, AUTOEXPLICACION, ELEMENTO_ITEM];
    expect(modeloCon(elementos, true).paso).toStrictEqual({ paso: 'autoexplicacion', instruccion });
  });

  it('@AYUD-6.2 la instrucción de otro objetivo no vale: la autoexplicación se salta', () => {
    const otra: InstruccionPresentada = { objetivo: 'O2', texto: 'Otra idea.' };
    const elementos: readonly ElementoSesion[] = [
      { tipo: 'instruccion', instruccion: otra },
      AUTOEXPLICACION,
      ELEMENTO_ITEM,
    ];
    expect(modeloCon(elementos, true).paso).toMatchObject({ paso: 'pregunta', item: { id: 'I3' } });
  });

  it('@AYUD-6.2 entre dos instrucciones, la autoexplicación coge la de su objetivo', () => {
    const otra: InstruccionPresentada = { objetivo: 'O2', texto: 'Otra idea.' };
    const elementos: readonly ElementoSesion[] = [
      { tipo: 'instruccion', instruccion: otra },
      ELEMENTO_INSTRUCCION,
      AUTOEXPLICACION,
    ];
    expect(modeloCon(elementos, true).paso).toStrictEqual({ paso: 'autoexplicacion', instruccion: INSTRUCCION });
  });

  it('@AYUD-6.2 un ejemplo que va antes que la autoexplicación sigue siendo el primer paso', () => {
    const ejemplo = { id: 'E1', objetivo: 'O1', pasos: ['P1'], instruccionesAutoexplicacion: [] };
    const elementos: readonly ElementoSesion[] = [ELEMENTO_INSTRUCCION, { tipo: 'ejemplo', ejemplo }, AUTOEXPLICACION];
    expect(modeloCon(elementos, true).paso).toStrictEqual({ paso: 'ejemplo', ejemplo });
  });
});
