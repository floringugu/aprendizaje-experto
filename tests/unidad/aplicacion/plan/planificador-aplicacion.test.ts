import { describe, expect, it, vi } from 'vitest';
import { enDominio, EstadoPersona, type Entorno, type Situacion } from '../../../../src/aplicacion/comun/estado.ts';
import type { RepasoDeItem } from '../../../../src/aplicacion/plan/estado-repasos.ts';
import type { IntentoNuevo } from '../../../../src/aplicacion/diag/estado-respuestas.ts';
import {
  consultarHorizontes,
  elegirHorizonte,
  repasoTrasElIntento,
} from '../../../../src/aplicacion/plan/planificador.ts';
import type { EntradaFsrs, ParametrosJson, PlanificadorFsrs } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { QUE_HACE_CADA_CONTEXTO, type ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo, problema, reservado } from '../comun/revision-fabricas.ts';

// El planificador de la aplicación (PLAN): qué intentos programan y con qué algoritmo, y los horizontes.
// Lo puro, SM-2 y «fracción × horizonte», se prueba en planificador.test.ts.

const DOMINIO = 'ficticio';
/** La hora de las respuestas: distinta de la del reloj (`AHORA`), para ver cuál usa cada algoritmo. */
const RESPUESTA = new Date('2026-02-02T10:00:00Z');
const UNA_SEMANA_DESPUES = new Date('2026-02-04T12:24:00Z');
const HORIZONTES = [
  { horizonte: '1 semana', horizonte_dias: 7, fraccion_usada: 0.3 },
  { horizonte: '1 año', horizonte_dias: 365, fraccion_usada: 0.075 },
];
const TARJETA_DE_FSRS = { tarjeta: 'nueva' };
const REPASO_DE_FSRS = new Date('2026-02-12T10:00:00Z');
const MEMORIA = { repeticiones: 1, intervaloDias: 1, factor: 2.5 };
const MEMORIA_TRAS_UN_ACIERTO_MAS = { repeticiones: 2, intervaloDias: 6, factor: 2.5 };

/** Los parámetros del planificador con ese algoritmo principal. */
function parametros(principal: string, retencion = 0.9): ParametrosJson {
  return {
    planificador_algoritmo: { valor: { principal, alternativa: 'otro' } },
    retencion_objetivo_fsrs: { valor: retencion },
    intervalo_repaso_por_horizonte: { valor: HORIZONTES },
  };
}

/** La misma configuración sin ese parámetro. */
function sin(configuracion: ParametrosJson, nombre: string): ParametrosJson {
  return Object.fromEntries(Object.entries(configuracion).filter(([clave]) => clave !== nombre));
}

/** Un FSRS de prueba que anota lo que recibe y devuelve siempre la misma tarjeta y la misma fecha. */
function fsrsQueAnota() {
  const entradas: EntradaFsrs[] = [];
  const planificador: PlanificadorFsrs = {
    programar: (entrada) => {
      entradas.push(entrada);
      return { tarjeta: TARJETA_DE_FSRS, proximoRepaso: REPASO_DE_FSRS };
    },
    recalcular: () => {
      throw new Error('El planificador de intentos no recalcula');
    },
  };
  return { planificador, entradas };
}

interface Preparado {
  readonly entorno: Entorno;
  readonly situacion: Situacion;
  /** Las veces que se leyeron los parámetros. */
  readonly leer: ReturnType<typeof vi.fn<() => ParametrosJson>>;
  /** Lo que recibió FSRS, en orden. */
  readonly entradas: EntradaFsrs[];
}

/** Un dominio con un hecho (H1), un problema (Q1) y un reservado (R1), con esa configuración. */
function preparar(configuracion: ParametrosJson): Preparado {
  const { ficheros } = ficherosEnMemoria();
  const items = [item('H1'), problema('Q1'), reservado(item('R1'))];
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1')], items }), DOMINIO);
  const leer = vi.fn(() => configuracion);
  const { planificador, entradas } = fsrsQueAnota();
  // `leerParametros` va después: las dependencias de prueba mezclan unos parámetros de fondo con los del test.
  const dependencias = { ...dependenciasDePrueba(ficheros, () => ({})), leerParametros: leer };
  const entorno = { dependencias: { ...dependencias, planificadorFsrs: planificador }, persona: new EstadoPersona() };
  const situacion = enDominio(entorno, DOMINIO, (abierta) => aceptar(abierta));
  if (!situacion.ok) {
    throw new Error(situacion.motivo);
  }
  return { entorno, situacion: situacion.valor, leer, entradas };
}

/** Un intento corregido de H1, el hecho, salvo que se diga otra cosa. */
function intento(correcta: boolean, otros: Partial<IntentoNuevo> = {}): IntentoNuevo {
  return { fecha: RESPUESTA, contexto: 'practica', item: 'H1', objetivo: 'O1', correcta, ...otros };
}

/** El repaso que deja ese intento, partiendo de lo que el estado sabe del ítem. */
function repasoDe({ entorno, situacion }: Preparado, corregido: IntentoNuevo): RepasoDeItem | undefined {
  const delItem = situacion.contenido.items.find(({ id }) => id === corregido.item);
  if (delItem === undefined) {
    throw new Error(`El test no tiene el ítem ${corregido.item}`);
  }
  return repasoTrasElIntento(entorno, situacion, { intento: corregido, item: delItem });
}

/** Lo que el estado sabe de H1 antes del intento: lo guarda el test con `programar`. */
function conRepasoGuardado({ situacion }: Preparado, id: string, repaso: RepasoDeItem): RepasoDeItem {
  situacion.estado.repasos.programar(id, repaso);
  return repaso;
}

/** Los contextos que programan, y los que no, cada uno con el escenario que lo dice. */
const PROGRAMAN: readonly ContextoRespuesta[] = ['diagnostico', 'practica', 'repaso', 'intercalado', 'retencion'];
const NO_PROGRAMAN: readonly (readonly [ContextoRespuesta, string])[] = [
  ['reintento', '@PLAN-1.5 @PLAN-2.3 @PLAN-3.4'],
  ['transferencia', '@MAST-8.1'],
  ['exploracion', '@MAST-1.4'],
  ['prepregunta', '@MAST-1.5'],
  ['experimento_estudio', '@CALI-9.6'],
  ['experimento_prueba', '@CALI-9.6'],
];

describe('repasoTrasElIntento: qué contextos programan', () => {
  it('@PLAN-1.5 las dos listas del test cubren los contextos de la tabla, ni uno más ni uno menos', () => {
    const contextos = [...PROGRAMAN, ...NO_PROGRAMAN.map(([contexto]) => contexto)];
    expect(contextos.toSorted()).toStrictEqual(Object.keys(QUE_HACE_CADA_CONTEXTO).toSorted());
  });

  it.each(PROGRAMAN)('@PLAN-2.1 el contexto «%s» programa el repaso', (contexto) => {
    const preparado = preparar(parametros('sm2'));
    expect(repasoDe(preparado, intento(true, { contexto }))).toMatchObject({ sm2: { repeticiones: 1 } });
  });

  it.each(NO_PROGRAMAN)('el contexto «%s» no programa nada ni lee la configuración (%s)', (contexto) => {
    const preparado = preparar(parametros('fsrs'));
    expect(repasoDe(preparado, intento(false, { contexto }))).toBeUndefined();
    expect(preparado.leer).not.toHaveBeenCalled();
    expect(preparado.entradas).toStrictEqual([]);
  });
});

describe('repasoTrasElIntento: los problemas', () => {
  const problemaRespondido = (correcta: boolean) => intento(correcta, { item: 'Q1' });

  it('@PLAN-4.1 sin horizonte elegido, el repaso va a «fracción × horizonte» del primero de la lista', () => {
    const preparado = preparar(parametros('sm2'));
    expect(repasoDe(preparado, problemaRespondido(true))).toStrictEqual({ fecha: UNA_SEMANA_DESPUES });
  });

  it('@PLAN-3.1 con el horizonte que eligió la persona', () => {
    const preparado = preparar(parametros('sm2'));
    preparado.situacion.estado.repasos.elegirHorizonte('1 año');
    expect(repasoDe(preparado, problemaRespondido(true))).toStrictEqual({ fecha: new Date('2026-03-01T19:00:00Z') });
  });

  it('@PLAN-3.1 si el horizonte elegido ya no está en la configuración, usa el primero', () => {
    const preparado = preparar(parametros('sm2'));
    preparado.situacion.estado.repasos.elegirHorizonte('1 mes');
    expect(repasoDe(preparado, problemaRespondido(true))).toStrictEqual({ fecha: UNA_SEMANA_DESPUES });
  });

  it.each([true, false])('@PLAN-3.3 acertando %s, ni FSRS ni SM-2 ni su configuración intervienen', (correcta) => {
    const preparado = preparar(sin(sin(parametros('fsrs'), 'planificador_algoritmo'), 'retencion_objetivo_fsrs'));
    expect(repasoDe(preparado, problemaRespondido(correcta))).toStrictEqual({ fecha: UNA_SEMANA_DESPUES });
    expect(preparado.entradas).toStrictEqual([]);
  });

  it('@PLAN-3.1 conserva lo que el estado sabía del ítem y solo cambia la fecha', () => {
    const preparado = preparar(parametros('sm2'));
    const anterior = conRepasoGuardado(preparado, 'Q1', { fecha: RESPUESTA, fsrs: TARJETA_DE_FSRS, sm2: MEMORIA });
    expect(repasoDe(preparado, problemaRespondido(true))).toStrictEqual({ ...anterior, fecha: UNA_SEMANA_DESPUES });
  });

  it('falla, nombrando el parámetro, si no hay ningún horizonte', () => {
    const vacio = { ...parametros('sm2'), intervalo_repaso_por_horizonte: { valor: [] } };
    expect(() => repasoDe(preparar(vacio), problemaRespondido(true))).toThrow(
      /«intervalo_repaso_por_horizonte».*ningún horizonte/,
    );
  });
});

describe('repasoTrasElIntento: los hechos con FSRS', () => {
  it.each([
    [true, 'Good'],
    [false, 'Again'],
  ])('@PLAN-1.1 si acierta es %s, FSRS recibe «%s» y se guardan su tarjeta y su fecha', (correcta, calificacion) => {
    const preparado = preparar(parametros('fsrs'));
    expect(repasoDe(preparado, intento(correcta))).toStrictEqual({ fecha: REPASO_DE_FSRS, fsrs: TARJETA_DE_FSRS });
    // La hora que recibe es la del reloj, no la de la respuesta.
    const recibido = { tarjeta: undefined, calificacion, retencionObjetivo: 0.9, ahora: AHORA };
    expect(preparado.entradas).toStrictEqual([recibido]);
  });

  it('@PLAN-1.3 la retención objetivo es la de la configuración en ese momento', () => {
    const preparado = preparar(parametros('fsrs', 0.8));
    repasoDe(preparado, intento(true));
    expect(preparado.entradas[0]?.retencionObjetivo).toBe(0.8);
  });

  it('@PLAN-1.1 le pasa a FSRS la tarjeta guardada y conserva la memoria de SM-2', () => {
    const preparado = preparar(parametros('fsrs'));
    const anterior = conRepasoGuardado(preparado, 'H1', { fecha: RESPUESTA, fsrs: { vieja: 1 }, sm2: MEMORIA });
    const nuevo = { ...anterior, fsrs: TARJETA_DE_FSRS, fecha: REPASO_DE_FSRS };
    expect(repasoDe(preparado, intento(true))).toStrictEqual(nuevo);
    expect(preparado.entradas[0]?.tarjeta).toBe(anterior.fsrs);
  });

  it('@PLAN-1.4 la confianza declarada no cambia lo que recibe FSRS ni el repaso', () => {
    const seguro = preparar(parametros('fsrs'));
    const dudoso = preparar(parametros('fsrs'));
    const conSeguridad = repasoDe(seguro, intento(true, { confianza: 100 }));
    expect(repasoDe(dudoso, intento(true, { confianza: 0 }))).toStrictEqual(conSeguridad);
    expect(dudoso.entradas).toStrictEqual(seguro.entradas);
  });

  it('falla, nombrando el parámetro y sin llamar a FSRS, si falta la retención objetivo', () => {
    const preparado = preparar(sin(parametros('fsrs'), 'retencion_objetivo_fsrs'));
    expect(() => repasoDe(preparado, intento(true))).toThrow('«retencion_objetivo_fsrs»');
    expect(preparado.entradas).toStrictEqual([]);
  });
});

describe('repasoTrasElIntento: los hechos con SM-2', () => {
  // La retención de FSRS no es un número: con SM-2 no se lee, y leerla fallaría.
  const configuracion = { ...parametros('sm2'), retencion_objetivo_fsrs: { valor: 'sin leer' } };

  it('@PLAN-2.1 el primer acierto programa 1 día desde la hora de la respuesta, no de la del reloj', () => {
    const preparado = preparar(configuracion);
    expect(repasoDe(preparado, intento(true))).toStrictEqual({ fecha: new Date('2026-02-03T10:00:00Z'), sm2: MEMORIA });
    expect(preparado.entradas).toStrictEqual([]);
  });

  it('@PLAN-2.1 el segundo acierto sigue de la memoria guardada: 6 días', () => {
    const preparado = preparar(configuracion);
    conRepasoGuardado(preparado, 'H1', { fecha: RESPUESTA, sm2: MEMORIA });
    const esperado = { fecha: new Date('2026-02-08T10:00:00Z'), sm2: MEMORIA_TRAS_UN_ACIERTO_MAS };
    expect(repasoDe(preparado, intento(true))).toStrictEqual(esperado);
  });

  it('@PLAN-2.2 un fallo vuelve a 1 día y conserva la tarjeta de FSRS', () => {
    const preparado = preparar(configuracion);
    conRepasoGuardado(preparado, 'H1', { fecha: RESPUESTA, fsrs: TARJETA_DE_FSRS, sm2: MEMORIA_TRAS_UN_ACIERTO_MAS });
    expect(repasoDe(preparado, intento(false))).toStrictEqual({
      fecha: new Date('2026-02-03T10:00:00Z'),
      fsrs: TARJETA_DE_FSRS,
      sm2: { repeticiones: 0, intervaloDias: 1, factor: 1.7 },
    });
  });
});

describe('repasoTrasElIntento: el algoritmo principal', () => {
  it('falla, nombrando el parámetro y el valor, si no es fsrs ni sm2', () => {
    expect(() => repasoDe(preparar(parametros('leitner')), intento(true))).toThrow(
      /«planificador_algoritmo».*«fsrs» o «sm2».*«leitner»/,
    );
  });

  it('falla, nombrando el parámetro, si falta', () => {
    const preparado = preparar(sin(parametros('sm2'), 'planificador_algoritmo'));
    expect(() => repasoDe(preparado, intento(true))).toThrow('«planificador_algoritmo»');
  });
});

describe('consultarHorizontes y elegirHorizonte', () => {
  const peticion = { dominio: DOMINIO };
  const elegir = (preparado: Preparado, horizonte: string) =>
    elegirHorizonte(preparado.entorno, { ...peticion, horizonte });

  it('@PLAN-3.2 los horizontes son los de la configuración, en su orden', () => {
    const preparado = preparar(parametros('sm2'));
    expect(consultarHorizontes(preparado.entorno, peticion)).toStrictEqual({ ok: true, valor: ['1 semana', '1 año'] });
  });

  it('@PLAN-3.2 un dominio que no es válido rechaza los dos casos, sin leer la configuración', () => {
    const preparado = preparar(parametros('sm2'));
    const fuera = { dominio: '../fuera' };
    expect(consultarHorizontes(preparado.entorno, fuera)).toMatchObject({ ok: false, campo: 'dominio' });
    expect(elegirHorizonte(preparado.entorno, { ...fuera, horizonte: '1 año' })).toMatchObject({ ok: false });
    expect(preparado.leer).not.toHaveBeenCalled();
  });

  it('@PLAN-3.2 elegir uno de los horizontes lo guarda en el dominio, y elegir otro lo sustituye', () => {
    const preparado = preparar(parametros('sm2'));
    expect(elegir(preparado, '1 año')).toStrictEqual({ ok: true, valor: null });
    expect(preparado.situacion.estado.repasos.horizonte).toBe('1 año');
    expect(elegir(preparado, '1 semana')).toStrictEqual({ ok: true, valor: null });
    expect(preparado.situacion.estado.repasos.horizonte).toBe('1 semana');
  });

  it('@PLAN-3.2 un horizonte que no está en la configuración se rechaza, con las opciones, y no cambia nada', () => {
    const preparado = preparar(parametros('sm2'));
    elegir(preparado, '1 año');
    expect(elegir(preparado, '1 mes')).toStrictEqual({
      ok: false,
      motivo: 'El horizonte «1 mes» no existe. Las opciones son «1 semana», «1 año».',
    });
    expect(preparado.situacion.estado.repasos.horizonte).toBe('1 año');
  });

  it('@PLAN-3.2 sin parámetro, los dos casos fallan nombrándolo', () => {
    const preparado = preparar(sin(parametros('sm2'), 'intervalo_repaso_por_horizonte'));
    expect(() => consultarHorizontes(preparado.entorno, peticion)).toThrow('«intervalo_repaso_por_horizonte»');
    expect(() => elegir(preparado, '1 año')).toThrow('«intervalo_repaso_por_horizonte»');
  });
});
