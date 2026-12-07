import { describe, expect, it } from 'vitest';
import type { Entorno, Situacion } from '../../../../src/aplicacion/comun/estado.ts';
import { enDominio, EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import {
  evaluarObjetivo,
  intentosQueCuentanDesde,
  itemsEIntentosDelObjetivo,
  registrarIntentoYReevaluar,
} from '../../../../src/aplicacion/mast/criterio-dominio.ts';
import { crearCasosDeExamenFinal } from '../../../../src/aplicacion/tare/examen-final.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';

// El dominio de MAST con los exámenes finales suspendidos (TARE-5): de un objetivo fallado solo cuentan los intentos
// posteriores al examen. El resto del criterio de dominio lo cubren los escenarios de MAST.

const DOMINIO = 'ficticio';
const ANTES = new Date('2026-03-01T10:00:00Z');
const EXAMEN = new Date('2026-03-02T11:30:00Z');
const DESPUES = new Date('2026-03-03T10:00:00Z');

/** Los 20 ítems de O2 de los antecedentes de TARE-5. */
const ITEMS_DE_O2 = Array.from({ length: 20 }, (_, posicion) => `J${String(posicion + 1)}`);

const PARAMETROS: ParametrosJson = { umbral_dominio: { valor: 0.85 }, acierto_examen_final: { valor: 0.85 } };
const SOLO_EL_UMBRAL: ParametrosJson = { umbral_dominio: { valor: 0.85 } };

interface Preparado {
  readonly entorno: Entorno;
  readonly estado: ReturnType<EstadoPersona['estadoDe']>;
  readonly casos: ReturnType<typeof crearCasosDeExamenFinal>;
  readonly fijarAhora: (ahora: Date) => void;
}

/** O1 con los ítems I1 e I2, O2 con los 20 de `ITEMS_DE_O2`, el reloj en `ANTES` y la persona ya fuera del diagnóstico. */
function preparar(parametros: ParametrosJson = PARAMETROS): Preparado {
  const { ficheros } = ficherosEnMemoria();
  const items = [item('I1'), item('I2'), ...ITEMS_DE_O2.map((id) => item(id, undefined, 'O2'))];
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1'), objetivo('O2')], items }), DOMINIO);
  let reloj = ANTES;
  const dependencias = { ...dependenciasDePrueba(ficheros, () => parametros), reloj: { ahora: () => reloj } };
  const entorno: Entorno = { dependencias, persona: new EstadoPersona() };
  const estado = entorno.persona.estadoDe(DOMINIO);
  estado.avance.cambiarFase(ANTES, 'avanzado_experto');
  return {
    entorno,
    estado,
    casos: crearCasosDeExamenFinal(entorno),
    fijarAhora: (ahora) => {
      reloj = ahora;
    },
  };
}

/** La persona responde el ítem en la práctica, en esa fecha, y su objetivo se reevalúa. */
function responder(
  { entorno }: Preparado,
  respuesta: { readonly item: string; readonly objetivo: string; readonly fecha: Date; readonly correcta: boolean },
): void {
  enDominio(entorno, DOMINIO, (situacion) => {
    registrarIntentoYReevaluar(entorno, situacion, { ...respuesta, contexto: 'practica' });
    return aceptar(null);
  });
}

/** Responde los ítems de O2 que dice `respuestas` en esa fecha, y acierta los `aciertos` primeros. */
function responderO2(
  preparado: Preparado,
  respuestas: { readonly items: readonly string[]; readonly aciertos: number; readonly fecha: Date },
): void {
  respuestas.items.forEach((id, posicion) => {
    responder(preparado, {
      item: id,
      objetivo: 'O2',
      fecha: respuestas.fecha,
      correcta: posicion < respuestas.aciertos,
    });
  });
}

/** Un examen sembrado: 5 preguntas de O1 acertadas y 5 de O2 con `acertadasDeO2` acertadas. */
function sembrarExamen(preparado: Preparado, acertadasDeO2: number): void {
  const pregunta = (id: string, objetivoDelId: string, acertada: boolean) => ({
    id,
    objetivo: objetivoDelId,
    enunciado: `Enunciado de ${id}`,
    resultado: acertada ? ('acertada' as const) : ('fallada' as const),
  });
  const deO1 = ['P1', 'P2', 'P3', 'P4', 'P5'].map((id) => pregunta(id, 'O1', true));
  const deO2 = ['P6', 'P7', 'P8', 'P9', 'P10'].map((id, posicion) => pregunta(id, 'O2', posicion < acertadasDeO2));
  preparado.casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas: [...deO1, ...deO2] });
}

/** O1 y O2 dominados, O2 con 18 de sus 20 ítems acertados antes del examen, y un examen en `EXAMEN` con `acertadasDeO2` de 5. */
function conExamenEntregado(acertadasDeO2: number): Preparado {
  const preparado = preparar();
  preparado.estado.avance.cambiarDominado({ fecha: ANTES, objetivo: 'O1', dominado: true, acierto: 1 });
  responderO2(preparado, { items: ITEMS_DE_O2, aciertos: 18, fecha: ANTES });
  preparado.fijarAhora(EXAMEN);
  sembrarExamen(preparado, acertadasDeO2);
  preparado.fijarAhora(DESPUES);
  return preparado;
}

const dominados = ({ estado }: Preparado): string[] => [...estado.avance.dominados];
const ofrecido = ({ casos }: Preparado): boolean | undefined => {
  const oferta = casos.consultarOfertaExamenFinal({ dominio: DOMINIO });
  return oferta.ok ? oferta.valor.ofrecido : undefined;
};

describe('el criterio de dominio tras un examen final suspendido', () => {
  it('@TARE-5.2 sin examen entregado, los intentos de antes cuentan: 18 de 20 dejan O2 dominado', () => {
    const preparado = preparar();
    responderO2(preparado, { items: ITEMS_DE_O2, aciertos: 18, fecha: ANTES });
    expect(dominados(preparado)).toStrictEqual(['O2']);
  });

  it('@TARE-5.1 al suspender, O2 deja de estar dominado aunque su acierto de antes llegara al umbral', () => {
    const preparado = conExamenEntregado(1);
    expect(dominados(preparado)).toStrictEqual(['O1']);
    expect(ofrecido(preparado)).toBe(false);
  });

  it.each<[number, boolean]>([
    [17, true],
    [16, false],
  ])(
    '@TARE-5.2 después del examen responde los 20 ítems de O2 y acierta %i: queda dominado, %s, y se ofrece el examen',
    (aciertos, queda) => {
      const preparado = conExamenEntregado(1);
      responderO2(preparado, { items: ITEMS_DE_O2, aciertos, fecha: DESPUES });
      expect(dominados(preparado).includes('O2')).toBe(queda);
      expect(ofrecido(preparado)).toBe(queda);
    },
  );

  it('@TARE-5.2 después del examen responde 5 de los 20 ítems de O2: no queda dominado, y los de antes no cuentan', () => {
    const preparado = conExamenEntregado(1);
    responderO2(preparado, { items: ITEMS_DE_O2.slice(0, 5), aciertos: 5, fecha: DESPUES });
    expect(dominados(preparado)).toStrictEqual(['O1']);
    expect(ofrecido(preparado)).toBe(false);
    const evaluacion = evaluarObjetivo(preparado.entorno, { dominio: DOMINIO, objetivo: 'O2' });
    expect(evaluacion.ok && evaluacion.valor.dominado).toBe(false);
    // Los 15 ítems sin intento después del examen no tienen intento que cuente, aunque los tuvieran antes.
    expect(evaluacion.ok && evaluacion.valor.itemsSinIntento).toBe(15);
  });

  it('@TARE-5.2 un intento en el mismo instante del examen no cuenta: es de antes', () => {
    const preparado = conExamenEntregado(1);
    responderO2(preparado, { items: ITEMS_DE_O2, aciertos: 20, fecha: EXAMEN });
    expect(dominados(preparado)).toStrictEqual(['O1']);
  });

  it('@TARE-5 un objetivo que no falló sigue contando con todos sus intentos, también los de antes del examen', () => {
    const preparado = conExamenEntregado(1);
    // Los ítems de O1 se responden con fecha de antes del examen, que no falló O1: cuentan, y el fallo le quita el dominio.
    responder(preparado, { item: 'I1', objetivo: 'O1', fecha: ANTES, correcta: true });
    responder(preparado, { item: 'I2', objetivo: 'O1', fecha: ANTES, correcta: false });
    expect(dominados(preparado)).toStrictEqual([]);
  });

  it('@TARE-5 un examen aprobado no cambia lo que cuenta de ningún objetivo, aunque O2 quede corto', () => {
    // Con el 0,7 de la prueba, 8 de 10 aprueba, y O2 (3 de 5, el 60 %) queda por debajo.
    const preparado = preparar({ ...PARAMETROS, acierto_examen_final: { valor: 0.7 } });
    responderO2(preparado, { items: ITEMS_DE_O2, aciertos: 18, fecha: ANTES });
    preparado.fijarAhora(EXAMEN);
    sembrarExamen(preparado, 3);
    preparado.fijarAhora(DESPUES);
    // El examen aprobado no quita el dominio ni pone fecha a O2: sus intentos de antes siguen valiendo.
    expect(dominados(preparado)).toStrictEqual(['O2']);
    responder(preparado, { item: 'J19', objetivo: 'O2', fecha: DESPUES, correcta: true });
    expect(dominados(preparado)).toStrictEqual(['O2']);
    const evaluacion = evaluarObjetivo(preparado.entorno, { dominio: DOMINIO, objetivo: 'O2' });
    expect(evaluacion.ok && evaluacion.valor.itemsSinIntento).toBe(0);
  });
});

describe('el criterio de dominio hasta una fecha', () => {
  const ANTES_DEL_TODO = new Date(ANTES.getTime() - 1);

  /** Lo que `uso` calcula con la situación del dominio de la prueba. */
  function conSituacion<T>({ entorno }: Preparado, uso: (situacion: Situacion) => T): T {
    const resultado = enDominio(entorno, DOMINIO, (situacion) => aceptar(uso(situacion)));
    if (!resultado.ok) {
      throw new Error(resultado.motivo);
    }
    return resultado.valor;
  }

  it('@BUCL-4 intentosQueCuentanDesde con `hasta` ignora los exámenes entregados después', () => {
    const preparado = conExamenEntregado(1);
    const cuentanDesde = (hasta?: Date) =>
      conSituacion(preparado, (situacion) => intentosQueCuentanDesde(PARAMETROS, situacion, hasta));
    expect(cuentanDesde()).toStrictEqual(new Map([['O2', EXAMEN]]));
    expect(cuentanDesde(DESPUES)).toStrictEqual(new Map([['O2', EXAMEN]]));
    expect(cuentanDesde(ANTES)).toStrictEqual(new Map());
  });

  it('@BUCL-4 intentosQueCuentanDesde con `hasta` cuenta el examen entregado en esa misma fecha', () => {
    const preparado = conExamenEntregado(1);
    const cuentanDesde = conSituacion(preparado, (situacion) => intentosQueCuentanDesde(PARAMETROS, situacion, EXAMEN));
    expect(cuentanDesde).toStrictEqual(new Map([['O2', EXAMEN]]));
  });

  it('@BUCL-4 intentosQueCuentanDesde con `hasta` anterior a todo examen no lee `acierto_examen_final`', () => {
    const preparado = preparar(SOLO_EL_UMBRAL);
    preparado.estado.examen.registrar({ entregadoEn: ANTES, preguntas: [] });
    const cuentanDesde = conSituacion(preparado, (situacion) =>
      intentosQueCuentanDesde(SOLO_EL_UMBRAL, situacion, ANTES_DEL_TODO),
    );
    expect(cuentanDesde).toStrictEqual(new Map());
  });

  it('@BUCL-4 itemsEIntentosDelObjetivo con `hasta` solo da el último intento de esa fecha o anterior', () => {
    const preparado = preparar();
    responderO2(preparado, { items: ['J1', 'J2'], aciertos: 2, fecha: ANTES });
    responder(preparado, { item: 'J1', objetivo: 'O2', fecha: DESPUES, correcta: false });
    responder(preparado, { item: 'J3', objetivo: 'O2', fecha: DESPUES, correcta: true });
    const intentosHasta = (hasta?: Date) =>
      conSituacion(preparado, (situacion) =>
        itemsEIntentosDelObjetivo(situacion, 'O2', { cuentanDesde: new Map(), hasta }),
      );
    // Los ítems son siempre los del objetivo; los intentos, los de la fecha: el de la misma fecha (ANTES) sí cuenta.
    expect(intentosHasta(ANTES).items).toStrictEqual(ITEMS_DE_O2);
    expect(intentosHasta(ANTES).ultimoIntento).toStrictEqual(
      new Map([
        ['J1', true],
        ['J2', true],
      ]),
    );
    expect(intentosHasta(ANTES_DEL_TODO).ultimoIntento).toStrictEqual(new Map());
  });

  it('@BUCL-4 itemsEIntentosDelObjetivo sin `hasta` da todos los intentos, también los posteriores', () => {
    const preparado = preparar();
    responderO2(preparado, { items: ['J1', 'J2'], aciertos: 2, fecha: ANTES });
    responder(preparado, { item: 'J1', objetivo: 'O2', fecha: DESPUES, correcta: false });
    responder(preparado, { item: 'J3', objetivo: 'O2', fecha: DESPUES, correcta: true });
    const { ultimoIntento } = conSituacion(preparado, (situacion) =>
      itemsEIntentosDelObjetivo(situacion, 'O2', { cuentanDesde: new Map() }),
    );
    expect(ultimoIntento).toStrictEqual(
      new Map([
        ['J1', false],
        ['J2', true],
        ['J3', true],
      ]),
    );
  });

  it('@BUCL-4 itemsEIntentosDelObjetivo combina `cuentanDesde` (la misma fecha no cuenta) con `hasta` (la misma fecha sí)', () => {
    const preparado = preparar();
    responderO2(preparado, { items: ['J1'], aciertos: 1, fecha: ANTES });
    responderO2(preparado, { items: ['J2'], aciertos: 1, fecha: EXAMEN });
    responderO2(preparado, { items: ['J3'], aciertos: 1, fecha: DESPUES });
    const { ultimoIntento } = conSituacion(preparado, (situacion) =>
      itemsEIntentosDelObjetivo(situacion, 'O2', { cuentanDesde: new Map([['O2', ANTES]]), hasta: DESPUES }),
    );
    expect(ultimoIntento).toStrictEqual(
      new Map([
        ['J2', true],
        ['J3', true],
      ]),
    );
  });
});

describe('la configuración del criterio de dominio con los exámenes finales', () => {
  it('@TARE-5.2 sin exámenes entregados no se lee `acierto_examen_final`: evaluar no falla sin él', () => {
    const preparado = preparar(SOLO_EL_UMBRAL);
    responderO2(preparado, { items: ITEMS_DE_O2, aciertos: 18, fecha: ANTES });
    expect(dominados(preparado)).toStrictEqual(['O2']);
  });

  it('@TARE-5.2 con un examen entregado sí se lee, en cada evaluación: sin él, evaluar falla diciendo cuál falta', () => {
    const preparado = preparar(SOLO_EL_UMBRAL);
    preparado.estado.examen.registrar({ entregadoEn: ANTES, preguntas: [] });
    expect(() => {
      responder(preparado, { item: 'J1', objetivo: 'O2', fecha: DESPUES, correcta: true });
    }).toThrow('acierto_examen_final');
    // Leer la configuración va antes de tocar el estado: el intento no se registró.
    expect(preparado.estado.respuestas.intentos).toHaveLength(0);
  });
});
