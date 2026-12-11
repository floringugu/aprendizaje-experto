import { describe, expect, it } from 'vitest';
import {
  esParadaDeSesion,
  hayQueEsperarAlPr,
  leerPr,
  MAXIMO_DE_REANUDACIONES,
  MAXIMO_DE_RELEVOS,
  PARADAS_DE_SESION,
  queHacer,
} from '../../scripts/arnes/orquestador/reglas-de-parada.ts';
import type { Observacion, PrDelCarril } from '../../scripts/arnes/orquestador/reglas-de-parada.ts';
import type { Fallo } from '../../scripts/arnes/orquestador/stream.ts';

/** Una sesión que termina sin nada que contar, salvo lo que diga `cambios`. */
function observacion(cambios: Partial<Observacion>): Observacion {
  return { parada: undefined, pr: undefined, fallo: undefined, relevos: 0, reanudaciones: 0, ...cambios };
}

function pr(cambios: Partial<PrDelCarril>): PrDelCarril {
  return { numero: 42, estado: 'abierto', ci: 'verde', ...cambios };
}

const LIMITE: Fallo = { tipo: 'limite', reinicio: new Date('2026-12-11T22:00:00Z') };
const CUENTA_CAIDA: Fallo = { tipo: 'cuenta', texto: 'Your organization has disabled Claude subscription access' };
const CORTE_DE_RED: Fallo = { tipo: 'error', texto: 'connection_failed' };

describe('queHacer: una fila de la tabla de reglas de parada, un test', () => {
  it('tras un relevo lanza una sesión nueva, hasta 4 por ticket; después, cola', () => {
    expect(queHacer(observacion({ parada: 'relevo' }))).toEqual({ tipo: 'sesion-nueva' });
    expect(queHacer(observacion({ parada: 'relevo', relevos: MAXIMO_DE_RELEVOS - 1 }))).toEqual({
      tipo: 'sesion-nueva',
    });
    expect(queHacer(observacion({ parada: 'relevo', relevos: MAXIMO_DE_RELEVOS }))).toEqual({
      tipo: 'cola',
      motivo: 'pasó 5 relevos, más de 4',
    });
  });

  it('una decisión pendiente va a la cola, también si ya hay PR', () => {
    const motivo = 'paró con una decisión pendiente';
    expect(queHacer(observacion({ parada: 'decision' }))).toEqual({ tipo: 'cola', motivo });
    expect(queHacer(observacion({ parada: 'decision', pr: pr({}) }))).toEqual({ tipo: 'cola', motivo });
  });

  it('los cambios sin commitear van a la cola', () => {
    const accion = queHacer(observacion({ parada: 'con-cambios' }));
    expect(accion).toEqual({ tipo: 'cola', motivo: 'paró con cambios sin commitear' });
  });

  it('sin cambios ni PR reanuda la sesión, hasta 2 veces; después, cola', () => {
    expect(queHacer(observacion({ parada: 'sin-cambios' }))).toEqual({ tipo: 'reanudar' });
    const penultima = observacion({ parada: 'sin-cambios', reanudaciones: MAXIMO_DE_REANUDACIONES - 1 });
    expect(queHacer(penultima)).toEqual({ tipo: 'reanudar' });
    const agotadas = observacion({ parada: 'sin-cambios', reanudaciones: MAXIMO_DE_REANUDACIONES });
    expect(queHacer(agotadas)).toEqual({
      tipo: 'cola',
      motivo: 'paró sin cambios ni PR, también tras reanudarla 2 veces',
    });
  });

  it('un PR con la CI en rojo va a la cola', () => {
    const accion = queHacer(observacion({ parada: 'sin-cambios', pr: pr({ ci: 'rojo' }) }));
    expect(accion).toEqual({ tipo: 'cola', motivo: 'el PR #42 tiene la CI en rojo' });
  });

  it('un PR abierto con la CI en verde espera el visto bueno: cola', () => {
    const accion = queHacer(observacion({ parada: 'sin-cambios', pr: pr({}) }));
    expect(accion).toEqual({ tipo: 'cola', motivo: 'el PR #42 tiene la CI en verde y espera tu visto bueno' });
  });

  it('un PR fusionado es «hecho», diga lo que diga la parada o el fallo', () => {
    const fusionado = pr({ estado: 'fusionado' });
    const hecho = { tipo: 'hecho', pr: 42 };
    expect(queHacer(observacion({ parada: 'sin-cambios', pr: fusionado }))).toEqual(hecho);
    expect(queHacer(observacion({ parada: 'decision', pr: fusionado }))).toEqual(hecho);
    expect(queHacer(observacion({ fallo: CORTE_DE_RED, pr: fusionado }))).toEqual(hecho);
    expect(queHacer(observacion({ fallo: LIMITE, pr: fusionado }))).toEqual(hecho);
  });

  it('con la cuenta en su límite sigue con otra cuenta o, sin ninguna, tras el reinicio que dice el stream', () => {
    expect(queHacer(observacion({ parada: 'sin-cambios', fallo: LIMITE }))).toEqual({
      tipo: 'limite',
      reinicio: new Date('2026-12-11T22:00:00Z'),
    });
    expect(queHacer(observacion({ fallo: { tipo: 'limite', reinicio: undefined } }))).toEqual({
      tipo: 'limite',
      reinicio: undefined,
    });
  });

  it('el límite va por delante de la parada: no es un relevo, una decisión ni un PR a medias', () => {
    const limite = { tipo: 'limite', reinicio: LIMITE.reinicio };
    expect(queHacer(observacion({ parada: 'relevo', fallo: LIMITE }))).toEqual(limite);
    expect(queHacer(observacion({ parada: 'decision', fallo: LIMITE }))).toEqual(limite);
    expect(queHacer(observacion({ parada: 'con-cambios', fallo: LIMITE, pr: pr({ ci: 'rojo' }) }))).toEqual(limite);
  });

  it('una cuenta caída (no es el límite) se salta, con el texto del stream como motivo', () => {
    expect(queHacer(observacion({ parada: 'sin-cambios', fallo: CUENTA_CAIDA }))).toEqual({
      tipo: 'cuenta-caida',
      motivo: 'Your organization has disabled Claude subscription access',
    });
  });
});

describe('queHacer: lo que la tabla no nombra', () => {
  it('otro error de la sesión (un corte de red) reanuda como sin cambios, hasta 2 veces; después, cola', () => {
    expect(queHacer(observacion({ parada: 'sin-cambios', fallo: CORTE_DE_RED }))).toEqual({ tipo: 'reanudar' });
    expect(queHacer(observacion({ fallo: CORTE_DE_RED, reanudaciones: MAXIMO_DE_REANUDACIONES }))).toEqual({
      tipo: 'cola',
      motivo: 'terminó con un error: connection_failed, también tras reanudarla 2 veces',
    });
  });

  it('un relevo con PR abierto sigue siendo un relevo: el trabajo no ha terminado', () => {
    expect(queHacer(observacion({ parada: 'relevo', pr: pr({}) }))).toEqual({ tipo: 'sesion-nueva' });
  });

  it('un PR cerrado sin fusionar, o con la CI sin terminar a tiempo, va a la cola con su motivo', () => {
    const cerrado = queHacer(observacion({ pr: pr({ estado: 'cerrado' }) }));
    expect(cerrado).toEqual({ tipo: 'cola', motivo: 'el PR #42 está cerrado sin fusionar' });
    const pendiente = queHacer(observacion({ pr: pr({ ci: 'pendiente' }) }));
    expect(pendiente).toEqual({ tipo: 'cola', motivo: 'el PR #42 sigue con la CI sin terminar' });
  });

  it('una sesión sin parada anotada y sin PR va a la cola', () => {
    expect(queHacer(observacion({}))).toEqual({
      tipo: 'cola',
      motivo: 'la sesión terminó sin que el hook Stop anotara su parada, y sin PR',
    });
  });
});

describe('esParadaDeSesion', () => {
  it('son paradas de sesión las que tienen regla; «espera» y las del push, no', () => {
    expect(PARADAS_DE_SESION).toEqual(['relevo', 'decision', 'con-cambios', 'sin-cambios']);
    for (const parada of PARADAS_DE_SESION) {
      expect(esParadaDeSesion(parada)).toBe(true);
    }
    for (const otra of ['espera', 'push-verde', 'push-bloqueo', 'implementador-bloqueo', '']) {
      expect(esParadaDeSesion(otra)).toBe(false);
    }
  });
});

describe('leerPr y hayQueEsperarAlPr', () => {
  const bien = { status: 'COMPLETED', conclusion: 'SUCCESS' };

  function deGitHub(statusCheckRollup: unknown[], autoMergeRequest: unknown = null): unknown {
    return { number: 7, state: 'OPEN', autoMergeRequest, statusCheckRollup };
  }

  it('la CI: rojo si algo ha fallado, pendiente si falta algo o no hay nada, verde si todo ha pasado', () => {
    expect(leerPr(deGitHub([bien, { status: 'COMPLETED', conclusion: 'SKIPPED' }]))?.ci).toBe('verde');
    expect(leerPr(deGitHub([bien, { status: 'IN_PROGRESS', conclusion: '' }]))?.ci).toBe('pendiente');
    expect(leerPr(deGitHub([]))?.ci).toBe('pendiente');
    const fallo = { status: 'COMPLETED', conclusion: 'FAILURE' };
    expect(leerPr(deGitHub([fallo, { status: 'QUEUED', conclusion: '' }]))?.ci).toBe('rojo');
    expect(leerPr(deGitHub([{ state: 'ERROR' }]))?.ci).toBe('rojo');
  });

  it('el estado y la fusión automática', () => {
    expect(leerPr(deGitHub([bien]))).toEqual({
      numero: 7,
      estado: 'abierto',
      ci: 'verde',
      fusionAutomatica: false,
    });
    expect(leerPr(deGitHub([bien], { enabledAt: '2026-11-15' }))?.fusionAutomatica).toBe(true);
    expect(leerPr({ number: 7, state: 'MERGED', statusCheckRollup: [bien] })?.estado).toBe('fusionado');
    expect(leerPr({ number: 7, state: 'CLOSED', statusCheckRollup: [bien] })?.estado).toBe('cerrado');
    expect(leerPr(undefined)).toBeUndefined();
    expect(leerPr({ number: 7, state: 'RARO' })).toBeUndefined();
  });

  it('se espera mientras la CI no termina, o está en verde y el PR se fusiona solo', () => {
    const abierto = { numero: 7, estado: 'abierto', ci: 'verde', fusionAutomatica: false } as const;
    expect(hayQueEsperarAlPr(abierto)).toBe(false);
    expect(hayQueEsperarAlPr({ ...abierto, fusionAutomatica: true })).toBe(true);
    expect(hayQueEsperarAlPr({ ...abierto, ci: 'pendiente' })).toBe(true);
    expect(hayQueEsperarAlPr({ ...abierto, ci: 'rojo', fusionAutomatica: true })).toBe(false);
    expect(hayQueEsperarAlPr({ ...abierto, estado: 'fusionado', fusionAutomatica: true })).toBe(false);
  });
});
