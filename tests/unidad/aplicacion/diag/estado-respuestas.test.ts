import { describe, expect, it } from 'vitest';
import {
  RespuestasDelDominio,
  type Intento,
  type RespuestaPendiente,
} from '../../../../src/aplicacion/diag/estado-respuestas.ts';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';

const FECHA = new Date('2026-01-01T00:00:00Z');

/** Los contextos de las respuestas que no son intentos del ítem. */
const NO_CUENTAN: readonly ContextoRespuesta[] = ['exploracion', 'prepregunta', 'reintento'];

/** Los demás contextos, que sí son intentos del ítem. */
const SI_CUENTAN: readonly ContextoRespuesta[] = [
  'diagnostico',
  'practica',
  'repaso',
  'intercalado',
  'retencion',
  'transferencia',
  'experimento_estudio',
  'experimento_prueba',
];

/** Un intento del ítem, acertado y de la práctica salvo que se diga otra cosa. */
function intento(item: string, contexto: ContextoRespuesta = 'practica', correcta = true): Intento {
  return { fecha: FECHA, contexto, item, objetivo: 'O1', correcta, pasosRetirados: 0 };
}

/** Una respuesta que espera la confianza. */
function pendiente(respuesta: string, contexto: ContextoRespuesta = 'practica'): RespuestaPendiente {
  return { fecha: FECHA, contexto, respuesta };
}

/** Registra los intentos en un estado nuevo, en ese orden, y lo devuelve. */
function conIntentos(...intentos: readonly Intento[]): RespuestasDelDominio {
  const respuestas = new RespuestasDelDominio();
  intentos.forEach((registrado) => {
    respuestas.registrarIntento(registrado);
  });
  return respuestas;
}

describe('RespuestasDelDominio: los intentos', () => {
  it('@INST-2.2 los intentos salen en el orden en que se registraron, todos los contextos incluidos', () => {
    const registrados = [intento('I2'), intento('I1', 'exploracion'), intento('I2', 'reintento', false)];
    expect(new RespuestasDelDominio().intentos).toStrictEqual([]);
    expect(conIntentos(...registrados).intentos).toStrictEqual(registrados);
  });

  it('@MAST-1.2 el último intento de cada ítem es el que cuenta, sea acierto o fallo', () => {
    const respuestas = conIntentos(
      intento('I1', 'practica', false),
      intento('I2'),
      intento('I1'),
      intento('I2', 'repaso', false),
    );
    expect(respuestas.ultimoIntentoDeCadaItem()).toStrictEqual(
      new Map([
        ['I1', true],
        ['I2', false],
      ]),
    );
  });

  it.each(NO_CUENTAN)(
    '@MAST-1.4 @MAST-1.6 @MAST-1.8 un intento de «%s» no es intento del ítem, salvo que se pida ese contexto',
    (contexto) => {
      const respuestas = conIntentos(intento('I1', contexto));
      expect(respuestas.ultimoIntentoDeCadaItem()).toStrictEqual(new Map());
      expect(respuestas.ultimoIntentoDeCadaItem(contexto)).toStrictEqual(new Map([['I1', true]]));
    },
  );

  it.each(SI_CUENTAN)('@MAST-1.2 un intento de «%s» sí es intento del ítem', (contexto) => {
    expect(conIntentos(intento('I1', contexto)).ultimoIntentoDeCadaItem()).toStrictEqual(new Map([['I1', true]]));
  });

  it.each(NO_CUENTAN)(
    '@MAST-1.5 @MAST-1.7 @MAST-1.8 el intento de «%s» no tapa al que cuenta, venga antes o después',
    (contexto) => {
      const antes = conIntentos(intento('I1', contexto, false), intento('I1'));
      const despues = conIntentos(intento('I1'), intento('I1', contexto, false));
      expect(antes.ultimoIntentoDeCadaItem()).toStrictEqual(new Map([['I1', true]]));
      expect(despues.ultimoIntentoDeCadaItem()).toStrictEqual(new Map([['I1', true]]));
    },
  );

  it('@MAST-1.2 con un contexto, el último intento de cada ítem es solo entre los de ese contexto', () => {
    const respuestas = conIntentos(
      intento('I1', 'practica'),
      intento('I1', 'retencion', false),
      intento('I2', 'retencion'),
      intento('I3', 'diagnostico'),
      intento('I2', 'practica', false),
    );
    expect(respuestas.ultimoIntentoDeCadaItem('retencion')).toStrictEqual(
      new Map([
        ['I1', false],
        ['I2', true],
      ]),
    );
    expect(respuestas.ultimoIntentoDeCadaItem('transferencia')).toStrictEqual(new Map());
  });
});

describe('RespuestasDelDominio: los intentos posteriores a una fecha', () => {
  const EXAMEN = new Date('2026-03-02T11:30:00Z');
  const ANTES = new Date(EXAMEN.getTime() - 1);
  const DESPUES = new Date(EXAMEN.getTime() + 1);

  /** Un intento del ítem en esa fecha: de la práctica y correcto, salvo que `como` diga otra cosa. */
  function intentoEn(
    item: string,
    fecha: Date,
    como: { readonly correcta?: boolean; readonly contexto?: ContextoRespuesta } = {},
  ): Intento {
    return { ...intento(item, como.contexto ?? 'practica', como.correcta ?? true), fecha };
  }

  it('@TARE-5.2 con `desde` solo cuentan los intentos de fecha estrictamente posterior: el de la misma fecha no', () => {
    const respuestas = conIntentos(
      intentoEn('I1', ANTES),
      intentoEn('I2', EXAMEN),
      intentoEn('I3', DESPUES),
      intentoEn('I4', DESPUES, { correcta: false }),
    );
    expect(respuestas.ultimoIntentoDeCadaItem(undefined, EXAMEN)).toStrictEqual(
      new Map([
        ['I3', true],
        ['I4', false],
      ]),
    );
  });

  it('@TARE-5.2 sin `desde` cuentan todos los intentos, también los de antes', () => {
    const respuestas = conIntentos(intentoEn('I1', ANTES), intentoEn('I2', EXAMEN));
    expect(respuestas.ultimoIntentoDeCadaItem()).toStrictEqual(
      new Map([
        ['I1', true],
        ['I2', true],
      ]),
    );
  });

  it('@TARE-5.2 el último intento de un ítem con `desde` es el último posterior, no el de antes que lo tapaba', () => {
    const respuestas = conIntentos(intentoEn('I1', ANTES), intentoEn('I1', DESPUES, { correcta: false }));
    expect(respuestas.ultimoIntentoDeCadaItem(undefined, EXAMEN)).toStrictEqual(new Map([['I1', false]]));
    // Un ítem sin intentos posteriores no sale: el acierto de antes ya no cuenta.
    const soloDeAntes = conIntentos(intentoEn('I1', ANTES));
    expect(soloDeAntes.ultimoIntentoDeCadaItem(undefined, EXAMEN)).toStrictEqual(new Map());
  });

  it('@TARE-5.2 `desde` se combina con el contexto: cuentan los intentos de ese contexto posteriores a la fecha', () => {
    const respuestas = conIntentos(
      intentoEn('I1', ANTES, { contexto: 'retencion' }),
      intentoEn('I2', DESPUES, { contexto: 'retencion' }),
      intentoEn('I3', DESPUES),
    );
    expect(respuestas.ultimoIntentoDeCadaItem('retencion', EXAMEN)).toStrictEqual(new Map([['I2', true]]));
  });

  it('@TARE-5.2 con `desde` siguen sin contar los contextos que no son intentos del ítem', () => {
    const respuestas = conIntentos(intentoEn('I1', DESPUES, { contexto: 'reintento' }));
    expect(respuestas.ultimoIntentoDeCadaItem(undefined, EXAMEN)).toStrictEqual(new Map());
  });
});

describe('RespuestasDelDominio: los intentos hasta una fecha', () => {
  const TOPE = new Date('2026-03-02T11:30:00Z');
  const ANTES = new Date(TOPE.getTime() - 1);
  const DESPUES = new Date(TOPE.getTime() + 1);

  /** Un intento del ítem en esa fecha: de la práctica y correcto, salvo que `como` diga otra cosa. */
  function intentoEn(
    item: string,
    fecha: Date,
    como: { readonly correcta?: boolean; readonly contexto?: ContextoRespuesta } = {},
  ): Intento {
    return { ...intento(item, como.contexto ?? 'practica', como.correcta ?? true), fecha };
  }

  it('@BUCL-4 con `hasta` cuentan los intentos de esa fecha o anteriores: el de la misma fecha sí, el posterior no', () => {
    const respuestas = conIntentos(
      intentoEn('I1', ANTES),
      intentoEn('I2', TOPE),
      intentoEn('I3', DESPUES),
      intentoEn('I4', DESPUES, { correcta: false }),
    );
    expect(respuestas.ultimoIntentoDeCadaItem(undefined, undefined, TOPE)).toStrictEqual(
      new Map([
        ['I1', true],
        ['I2', true],
      ]),
    );
  });

  it('@BUCL-4 sin `hasta` cuentan todos los intentos, también los posteriores', () => {
    const respuestas = conIntentos(intentoEn('I1', TOPE), intentoEn('I2', DESPUES));
    expect(respuestas.ultimoIntentoDeCadaItem()).toStrictEqual(
      new Map([
        ['I1', true],
        ['I2', true],
      ]),
    );
  });

  it('@BUCL-4 el último intento de un ítem con `hasta` es el último de esa fecha o anterior, no el posterior que lo tapa', () => {
    const respuestas = conIntentos(
      intentoEn('I1', ANTES, { correcta: false }),
      intentoEn('I1', TOPE),
      intentoEn('I1', DESPUES, { correcta: false }),
    );
    expect(respuestas.ultimoIntentoDeCadaItem(undefined, undefined, TOPE)).toStrictEqual(new Map([['I1', true]]));
    // Un ítem que solo se respondió después no existía ese día: no sale.
    const soloDespues = conIntentos(intentoEn('I1', DESPUES));
    expect(soloDespues.ultimoIntentoDeCadaItem(undefined, undefined, TOPE)).toStrictEqual(new Map());
  });

  it('@BUCL-4 `hasta` se combina con el contexto y con `desde`: la misma fecha de `hasta` cuenta y la de `desde` no', () => {
    const respuestas = conIntentos(
      intentoEn('I1', ANTES, { contexto: 'retencion' }),
      intentoEn('I2', TOPE, { contexto: 'retencion' }),
      intentoEn('I3', DESPUES, { contexto: 'retencion' }),
      intentoEn('I4', TOPE),
    );
    expect(respuestas.ultimoIntentoDeCadaItem('retencion', undefined, TOPE)).toStrictEqual(
      new Map([
        ['I1', true],
        ['I2', true],
      ]),
    );
    expect(respuestas.ultimoIntentoDeCadaItem('retencion', ANTES, TOPE)).toStrictEqual(new Map([['I2', true]]));
    expect(respuestas.ultimoIntentoDeCadaItem(undefined, TOPE, TOPE)).toStrictEqual(new Map());
  });
});

describe('RespuestasDelDominio: la respuesta pendiente', () => {
  it('@CALI-1.1 no hay respuesta pendiente hasta que se guarda una, y es solo del ítem al que se guardó', () => {
    const respuestas = new RespuestasDelDominio();
    expect(respuestas.respuestaPendiente('I1')).toBeUndefined();
    respuestas.guardarRespuesta('I1', pendiente('a'));
    expect(respuestas.respuestaPendiente('I1')).toStrictEqual(pendiente('a'));
    expect(respuestas.respuestaPendiente('I2')).toBeUndefined();
  });

  it('@CALI-1.1 otra respuesta al mismo ítem sustituye a la pendiente y no toca las de otros ítems', () => {
    const respuestas = new RespuestasDelDominio();
    respuestas.guardarRespuesta('I1', pendiente('a'));
    respuestas.guardarRespuesta('I2', pendiente('c'));
    respuestas.guardarRespuesta('I1', pendiente('b', 'diagnostico'));
    expect(respuestas.respuestaPendiente('I1')).toStrictEqual(pendiente('b', 'diagnostico'));
    expect(respuestas.respuestaPendiente('I2')).toStrictEqual(pendiente('c'));
  });

  it('@CALI-1.3 registrar el intento quita la respuesta pendiente de ese ítem y no la de otros', () => {
    const respuestas = new RespuestasDelDominio();
    respuestas.guardarRespuesta('I1', pendiente('a'));
    respuestas.guardarRespuesta('I2', pendiente('b'));
    respuestas.registrarIntento(intento('I1'));
    expect(respuestas.respuestaPendiente('I1')).toBeUndefined();
    expect(respuestas.respuestaPendiente('I2')).toStrictEqual(pendiente('b'));
    expect(respuestas.intentos).toStrictEqual([intento('I1')]);
  });
});

describe('RespuestasDelDominio: los ítems en curso', () => {
  it('@MATE-7.1 un ítem está en curso desde que se marca presentado, y solo él', () => {
    const estado = new RespuestasDelDominio();
    expect(estado.enCurso('I7')).toBe(false);
    estado.marcarEnCurso('I7');
    expect(estado.enCurso('I7')).toBe(true);
    expect(estado.enCurso('I8')).toBe(false);
  });

  it('@MATE-7.1 sigue en curso después de responder y antes de declarar la confianza', () => {
    const estado = new RespuestasDelDominio();
    estado.marcarEnCurso('I7');
    estado.guardarRespuesta('I7', pendiente('a'));
    expect(estado.enCurso('I7')).toBe(true);
  });

  it('@MATE-7.2 registrar el intento de un ítem lo saca de en curso y deja los demás', () => {
    const estado = new RespuestasDelDominio();
    estado.marcarEnCurso('I7');
    estado.marcarEnCurso('I8');
    estado.registrarIntento(intento('I7'));
    expect(estado.enCurso('I7')).toBe(false);
    expect(estado.enCurso('I8')).toBe(true);
  });

  it('@MATE-7.2 un ítem vuelve a estar en curso si se presenta otra vez después de su intento', () => {
    const estado = new RespuestasDelDominio();
    estado.marcarEnCurso('I7');
    estado.registrarIntento(intento('I7'));
    estado.marcarEnCurso('I7');
    expect(estado.enCurso('I7')).toBe(true);
  });

  it('@MATE-7.1 olvidar lo que está en curso deja todos los ítems fuera de en curso (regla que la feature no cubre)', () => {
    const respuestas = new RespuestasDelDominio();
    respuestas.marcarEnCurso('I7');
    respuestas.marcarEnCurso('I8');
    respuestas.olvidarLoQueEstaEnCurso();
    expect([respuestas.enCurso('I7'), respuestas.enCurso('I8')]).toStrictEqual([false, false]);
  });

  it('@MATE-7.1 olvidar lo que está en curso conserva los intentos y olvida la respuesta pendiente (regla que la feature no cubre)', () => {
    const respuestas = new RespuestasDelDominio();
    respuestas.registrarIntento(intento('I9'));
    respuestas.guardarRespuesta('I8', pendiente('a', 'diagnostico'));
    respuestas.olvidarLoQueEstaEnCurso();
    expect(respuestas.intentos).toStrictEqual([intento('I9')]);
    expect(respuestas.respuestaPendiente('I8')).toBeUndefined();
  });
});

describe('RespuestasDelDominio: los cambios que se guardan en progreso.json', () => {
  it('@PANT-2.2 un dominio nuevo no lleva cambios y cada intento registrado suma uno, sea cual sea su contexto', () => {
    const respuestas = new RespuestasDelDominio();
    expect(respuestas.cambios).toBe(0);
    respuestas.registrarIntento(intento('I1'));
    expect(respuestas.cambios).toBe(1);
    respuestas.registrarIntento(intento('I1', 'reintento', false));
    respuestas.registrarIntento(intento('I2', 'exploracion'));
    expect(respuestas.cambios).toBe(3);
  });

  it('@PANT-2.3 presentar un ítem, guardar su respuesta pendiente y olvidarlo no suman: nada de eso se guarda', () => {
    const respuestas = new RespuestasDelDominio();
    respuestas.marcarEnCurso('I1');
    respuestas.guardarRespuesta('I1', pendiente('a'));
    respuestas.guardarRespuesta('I1', pendiente('b'));
    respuestas.olvidarLoQueEstaEnCurso();
    expect(respuestas.cambios).toBe(0);
  });

  it('@PANT-2.3 lo que se mira no suma (regla que la feature no cubre)', () => {
    const respuestas = conIntentos(intento('I1'));
    respuestas.ultimoIntentoDeCadaItem();
    respuestas.respuestaPendiente('I1');
    respuestas.enCurso('I1');
    expect(respuestas.cambios).toBe(1);
  });
});
