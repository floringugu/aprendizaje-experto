import { describe, expect, it } from 'vitest';
import {
  esParadaDeSesion,
  FRASE_SIN_PR,
  hayQueEsperarAlPr,
  hayQueQuitarLaFusion,
  leerPr,
  MAXIMO_DE_REANUDACIONES,
  MAXIMO_DE_RELEVOS,
  MAXIMO_DE_REVISIONES,
  PARADAS_DE_SESION,
  queHacer,
} from '../../scripts/arnes/orquestador/reglas-de-parada.ts';
import type { Observacion, PrDelCarril } from '../../scripts/arnes/orquestador/reglas-de-parada.ts';
import type { Fallo } from '../../scripts/arnes/orquestador/stream.ts';

/** Una sesión que termina sin nada que contar, salvo lo que diga `cambios`. */
function observacion(cambios: Partial<Observacion>): Observacion {
  return {
    parada: undefined,
    pr: undefined,
    fallo: undefined,
    dudas: [],
    faltas: [],
    esperado: false,
    relevos: 0,
    reanudaciones: 0,
    revisiones: 0,
    ...cambios,
  };
}

function pr(cambios: Partial<PrDelCarril>): PrDelCarril {
  return { numero: 42, estado: 'abierto', ci: 'verde', rojas: [], fusionAutomatica: false, ...cambios };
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

  it('sin cambios ni PR vuelve al hijo con el fallo, hasta 2 veces; después, cola', () => {
    const reanudar = { tipo: 'reanudar', frase: FRASE_SIN_PR };
    expect(queHacer(observacion({ parada: 'sin-cambios' }))).toEqual(reanudar);
    const penultima = observacion({ parada: 'sin-cambios', reanudaciones: MAXIMO_DE_REANUDACIONES - 1 });
    expect(queHacer(penultima)).toEqual(reanudar);
    const agotadas = observacion({ parada: 'sin-cambios', reanudaciones: MAXIMO_DE_REANUDACIONES });
    expect(queHacer(agotadas)).toEqual({
      tipo: 'cola',
      motivo: 'paró sin cambios ni PR, también tras reanudarla 2 veces',
    });
  });

  it('un PR con la CI en rojo vuelve al hijo con el fallo, hasta 2 veces; después, cola', () => {
    const rojo = pr({ ci: 'rojo', rojas: ['check', 'rutas'] });
    const frase =
      'La CI del PR #42 está en rojo (check, rutas). Mira el fallo con gh pr checks 42, arréglalo, commitea y ' +
      'sube la rama, y termina sin activar la fusión automática del PR del carril: la activa el orquestador.';
    expect(queHacer(observacion({ parada: 'sin-cambios', pr: rojo }))).toEqual({ tipo: 'reanudar', frase });
    const penultima = observacion({ pr: rojo, reanudaciones: MAXIMO_DE_REANUDACIONES - 1 });
    expect(queHacer(penultima)).toEqual({ tipo: 'reanudar', frase });
    expect(queHacer(observacion({ pr: rojo, reanudaciones: MAXIMO_DE_REANUDACIONES }))).toEqual({
      tipo: 'cola',
      motivo: 'el PR #42 tiene la CI en rojo, también tras reanudarla 2 veces',
    });
  });

  it('un PR abierto con la revisión completa recibe la fusión automática, también con la CI sin terminar', () => {
    const fusionar = { tipo: 'fusionar', pr: 42 };
    expect(queHacer(observacion({ parada: 'sin-cambios', pr: pr({}) }))).toEqual(fusionar);
    expect(queHacer(observacion({ parada: 'sin-cambios', pr: pr({ ci: 'pendiente' }) }))).toEqual(fusionar);
  });

  it('con la fusión automática activada espera a GitHub; si tras esperar sigue abierto con la CI en verde, espera tu visto bueno', () => {
    const conFusion = pr({ fusionAutomatica: true });
    expect(queHacer(observacion({ pr: conFusion }))).toEqual({ tipo: 'esperar' });
    expect(queHacer(observacion({ pr: conFusion, esperado: true }))).toEqual({ tipo: 'visto-bueno', pr: 42 });
  });

  it('las dudas del ticket van a la cola con sus preguntas, aunque haya PR y le falte la revisión', () => {
    const dudas = ['¿Cuál de las dos?', '¿Y si no?'];
    expect(queHacer(observacion({ dudas }))).toEqual({ tipo: 'dudas', preguntas: dudas });
    expect(queHacer(observacion({ parada: 'sin-cambios', dudas }))).toEqual({ tipo: 'dudas', preguntas: dudas });
    const conPr = observacion({ dudas, pr: pr({}), faltas: ['llama a revisor-codigo'] });
    expect(queHacer(conPr)).toEqual({ tipo: 'dudas', preguntas: dudas });
  });

  it('las dudas van tras el relevo: un relevo con dudas sigue siendo un relevo', () => {
    const dudas = ['¿Cuál de las dos?'];
    expect(queHacer(observacion({ parada: 'relevo', dudas }))).toEqual({ tipo: 'sesion-nueva' });
    const agotados = observacion({ parada: 'relevo', dudas, relevos: MAXIMO_DE_RELEVOS });
    expect(queHacer(agotados).tipo).toBe('cola');
  });

  it('las dudas van antes que la parada «decision»: con dudas, la decisión pendiente se pregunta al dueño', () => {
    const dudas = ['¿Cuál de las dos?'];
    expect(queHacer(observacion({ parada: 'decision', dudas }))).toEqual({ tipo: 'dudas', preguntas: dudas });
    expect(queHacer(observacion({ parada: 'con-cambios', dudas }))).toEqual({ tipo: 'dudas', preguntas: dudas });
    expect(queHacer(observacion({ parada: 'decision' })).tipo).toBe('cola');
  });

  it('las dudas van tras el PR fusionado y tras un fallo de la sesión', () => {
    const dudas = ['¿Cuál de las dos?'];
    expect(queHacer(observacion({ dudas, pr: pr({ estado: 'fusionado' }) }))).toEqual({ tipo: 'hecho', pr: 42 });
    expect(queHacer(observacion({ dudas, fallo: LIMITE })).tipo).toBe('limite');
    expect(queHacer(observacion({ dudas, fallo: CUENTA_CAIDA })).tipo).toBe('cuenta-caida');
    expect(queHacer(observacion({ dudas, fallo: CORTE_DE_RED, reanudaciones: 0 })).tipo).toBe('reanudar');
  });

  it('a un PR al que le falta la revisión se le pide al hijo, hasta 2 veces; después, cola', () => {
    const faltas = ['llama a revisor-codigo: el PR toca src/, tests/', 'haz las capturas'];
    const frase = [
      'Al PR #42 le falta esto para que el orquestador active su fusión automática:',
      '- llama a revisor-codigo: el PR toca src/, tests/.',
      '- haz las capturas.',
      'Hazlo, commitea y sube la rama, y termina sin activar la fusión automática del PR del carril: la activa el orquestador.',
    ].join('\n');
    expect(queHacer(observacion({ parada: 'sin-cambios', pr: pr({}), faltas }))).toEqual({ tipo: 'revisar', frase });
    const penultima = observacion({ pr: pr({}), faltas, revisiones: MAXIMO_DE_REVISIONES - 1 });
    expect(queHacer(penultima)).toEqual({ tipo: 'revisar', frase });
    expect(queHacer(observacion({ pr: pr({}), faltas, revisiones: MAXIMO_DE_REVISIONES }))).toEqual({
      tipo: 'cola',
      motivo:
        'al PR #42 le falta la revisión también tras pedírsela 2 veces: llama a revisor-codigo: el PR toca src/, tests/; haz las capturas',
    });
  });

  it('la revisión va antes que la CI y que la fusión automática ya activada', () => {
    const faltas = ['llama a revisor-evidencia'];
    expect(queHacer(observacion({ pr: pr({ ci: 'rojo' }), faltas })).tipo).toBe('revisar');
    expect(queHacer(observacion({ pr: pr({ fusionAutomatica: true }), faltas })).tipo).toBe('revisar');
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
    expect(queHacer(observacion({ parada: 'sin-cambios', fallo: CORTE_DE_RED }))).toEqual({
      tipo: 'reanudar',
      frase: 'La sesión terminó con un error (connection_failed). Sigue con el encargo donde lo dejaste.',
    });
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
    const pendiente = queHacer(observacion({ pr: pr({ ci: 'pendiente', fusionAutomatica: true }), esperado: true }));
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

  it('las comprobaciones en rojo, por su nombre', () => {
    const fallo = { name: 'check', status: 'COMPLETED', conclusion: 'FAILURE' };
    const estado = { context: 'rutas', state: 'FAILURE' };
    expect(leerPr(deGitHub([{ name: 'ok', ...bien }, fallo, estado]))?.rojas).toEqual(['check', 'rutas']);
  });

  it('el estado y la fusión automática', () => {
    expect(leerPr(deGitHub([bien]))).toEqual({
      numero: 7,
      estado: 'abierto',
      ci: 'verde',
      rojas: [],
      fusionAutomatica: false,
    });
    expect(leerPr(deGitHub([bien], { enabledAt: '2026-11-15' }))?.fusionAutomatica).toBe(true);
    expect(leerPr({ number: 7, state: 'MERGED', statusCheckRollup: [bien] })?.estado).toBe('fusionado');
    expect(leerPr({ number: 7, state: 'CLOSED', statusCheckRollup: [bien] })?.estado).toBe('cerrado');
    expect(leerPr(undefined)).toBeUndefined();
    expect(leerPr({ number: 7, state: 'RARO' })).toBeUndefined();
  });

  it('se espera mientras la CI no termina, o está en verde y el PR se fusiona solo', () => {
    const abierto = { numero: 7, estado: 'abierto', ci: 'verde', rojas: [], fusionAutomatica: false } as const;
    expect(hayQueEsperarAlPr(abierto)).toBe(false);
    expect(hayQueEsperarAlPr({ ...abierto, fusionAutomatica: true })).toBe(true);
    expect(hayQueEsperarAlPr({ ...abierto, ci: 'pendiente' })).toBe(true);
    expect(hayQueEsperarAlPr({ ...abierto, ci: 'rojo', fusionAutomatica: true })).toBe(false);
    expect(hayQueEsperarAlPr({ ...abierto, estado: 'fusionado', fusionAutomatica: true })).toBe(false);
  });
});

describe('hayQueQuitarLaFusion', () => {
  it('se quita si el ticket vuelve al hijo con la fusión automática activada; si no, no', () => {
    const conFusion = pr({ fusionAutomatica: true });
    expect(hayQueQuitarLaFusion({ tipo: 'revisar', frase: 'x' }, conFusion)).toBe(true);
    expect(hayQueQuitarLaFusion({ tipo: 'reanudar', frase: 'x' }, conFusion)).toBe(true);
    expect(hayQueQuitarLaFusion({ tipo: 'sesion-nueva' }, conFusion)).toBe(true);
    expect(hayQueQuitarLaFusion({ tipo: 'dudas', preguntas: ['¿Cuál?'] }, conFusion)).toBe(true);
    expect(hayQueQuitarLaFusion({ tipo: 'cola', motivo: 'x' }, conFusion)).toBe(false);
    expect(hayQueQuitarLaFusion({ tipo: 'visto-bueno', pr: 42 }, conFusion)).toBe(false);
    expect(hayQueQuitarLaFusion({ tipo: 'revisar', frase: 'x' }, pr({}))).toBe(false);
    expect(hayQueQuitarLaFusion({ tipo: 'dudas', preguntas: ['¿Cuál?'] }, pr({}))).toBe(false);
    expect(hayQueQuitarLaFusion({ tipo: 'dudas', preguntas: ['¿Cuál?'] }, pr({ estado: 'cerrado' }))).toBe(false);
    expect(hayQueQuitarLaFusion({ tipo: 'dudas', preguntas: ['¿Cuál?'] }, undefined)).toBe(false);
    expect(hayQueQuitarLaFusion({ tipo: 'revisar', frase: 'x' }, undefined)).toBe(false);
  });
});
