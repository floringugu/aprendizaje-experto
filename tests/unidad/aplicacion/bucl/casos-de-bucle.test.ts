import { describe, expect, it } from 'vitest';
import type { IntencionDelPlan } from '../../../../src/aplicacion/bucl/bucle.ts';
import { crearCasosDeBucle } from '../../../../src/aplicacion/bucl/casos-de-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../src/dominio/bucl/pasos.ts';
import { DOMINIO, INICIO, despues, prepararBucle, registrar, registrarVarios } from './preparacion-bucle.ts';

const PETICION = { dominio: DOMINIO };
/** El fin del diagnóstico: antes que `INICIO`, para ver cuál de las dos bases se usa. */
const FIN_DEL_DIAGNOSTICO = new Date('2026-02-10T18:30:00Z');
const UN_MILISEGUNDO = 1;

/** Un bucle ya empezado en `INICIO`, en el primer paso. */
function conBucleEmpezado() {
  const preparado = prepararBucle(despues(INICIO, 1));
  preparado.estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
  return preparado;
}

describe('abrirSesion: cuándo toca el bucle', () => {
  it('@BUCL-1.1 no toca un instante antes de cumplirse la periodicidad, y no cambia nada', () => {
    const { estado, entorno, fijarAhora } = prepararBucle();
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    estado.bucle.terminar('si llueve, entonces repaso');
    fijarAhora(despues(INICIO, 7, -UN_MILISEGUNDO));
    const cambios = estado.bucle.cambios;
    const apertura = crearCasosDeBucle(entorno).abrirSesion(PETICION);
    expect(apertura).toStrictEqual({
      ok: true,
      valor: { bucles: 0, proximoBucle: despues(INICIO, 7), bucleEnCurso: false },
    });
    expect(estado.bucle.cambios).toBe(cambios);
  });

  it('@BUCL-1.4 toca justo al cumplirse la periodicidad, hora incluida', () => {
    const { estado, entorno, fijarAhora } = prepararBucle();
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    fijarAhora(despues(INICIO, 7));
    const apertura = crearCasosDeBucle(entorno).abrirSesion(PETICION);
    expect(apertura).toStrictEqual({
      ok: true,
      valor: { bucles: 1, proximoBucle: despues(INICIO, 14), bucleEnCurso: true },
    });
  });

  it('@BUCL-1.1 toca un instante después de la periodicidad y empieza el bucle con la hora del reloj', () => {
    const { estado, entorno, fijarAhora } = prepararBucle();
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    estado.bucle.terminar('si llueve, entonces repaso');
    const ahora = despues(INICIO, 7, UN_MILISEGUNDO);
    fijarAhora(ahora);
    const apertura = crearCasosDeBucle(entorno).abrirSesion(PETICION);
    expect(apertura).toStrictEqual({
      ok: true,
      valor: { bucles: 1, proximoBucle: despues(ahora, 7), bucleEnCurso: true },
    });
    expect(estado.bucle.enCurso).toMatchObject({ inicio: ahora, paso: 'resultados' });
  });

  it('@BUCL-1.2 tras semanas sin abrir empieza un solo bucle y el siguiente cuenta desde ahora', () => {
    const { estado, entorno, fijarAhora } = prepararBucle();
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    estado.bucle.terminar('si llueve, entonces repaso');
    const ahora = despues(INICIO, 30);
    fijarAhora(ahora);
    const casos = crearCasosDeBucle(entorno);
    expect(casos.abrirSesion(PETICION)).toStrictEqual({
      ok: true,
      valor: { bucles: 1, proximoBucle: despues(ahora, 7), bucleEnCurso: true },
    });
    // Abrir otra vez enseguida no empieza otro: el atraso no se acumula.
    expect(casos.abrirSesion(PETICION)).toMatchObject({ ok: true, valor: { bucles: 0 } });
  });

  it('@BUCL-1.3 sin bucle, la cuenta parte del fin del diagnóstico y no de otro cambio de fase', () => {
    const { estado, entorno, fijarAhora } = prepararBucle();
    estado.avance.cambiarFase(FIN_DEL_DIAGNOSTICO, 'novato');
    estado.avance.cambiarFase(despues(FIN_DEL_DIAGNOSTICO, 3), 'avanzado_experto');
    const casos = crearCasosDeBucle(entorno);
    fijarAhora(despues(FIN_DEL_DIAGNOSTICO, 7, -UN_MILISEGUNDO));
    expect(casos.abrirSesion(PETICION)).toStrictEqual({
      ok: true,
      valor: { bucles: 0, proximoBucle: despues(FIN_DEL_DIAGNOSTICO, 7), bucleEnCurso: false },
    });
    fijarAhora(despues(FIN_DEL_DIAGNOSTICO, 7));
    expect(casos.abrirSesion(PETICION)).toMatchObject({ ok: true, valor: { bucles: 1, bucleEnCurso: true } });
  });

  it('@BUCL-1.3 con un bucle, la cuenta parte de su inicio aunque el diagnóstico sea anterior', () => {
    const { estado, entorno, fijarAhora } = prepararBucle(despues(INICIO, 6));
    estado.avance.cambiarFase(FIN_DEL_DIAGNOSTICO, 'novato');
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    const casos = crearCasosDeBucle(entorno);
    expect(casos.abrirSesion(PETICION)).toMatchObject({ ok: true, valor: { bucles: 0 } });
    fijarAhora(despues(INICIO, 7));
    expect(casos.abrirSesion(PETICION)).toMatchObject({ ok: true, valor: { bucles: 1 } });
  });

  it('@BUCL-1.3 sin bucle ni diagnóstico terminado no toca nunca y el próximo cuenta desde ahora', () => {
    const { estado, entorno } = prepararBucle(despues(INICIO, 400));
    const apertura = crearCasosDeBucle(entorno).abrirSesion(PETICION);
    expect(apertura).toStrictEqual({
      ok: true,
      valor: { bucles: 0, proximoBucle: despues(INICIO, 407), bucleEnCurso: false },
    });
    expect(estado.bucle.cambios).toBe(0);
  });

  it('@BUCL-1.4 lee la periodicidad en cada llamada', () => {
    const { estado, entorno, fijarAhora, fijarParametros } = prepararBucle();
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    estado.bucle.terminar('si llueve, entonces repaso');
    const casos = crearCasosDeBucle(entorno);
    fijarAhora(despues(INICIO, 10));
    fijarParametros({ ...entorno.dependencias.leerParametros(), periodicidad_bucle_dias: { valor: 11 } });
    expect(casos.abrirSesion(PETICION)).toStrictEqual({
      ok: true,
      valor: { bucles: 0, proximoBucle: despues(INICIO, 11), bucleEnCurso: false },
    });
    fijarParametros({ ...entorno.dependencias.leerParametros(), periodicidad_bucle_dias: { valor: 9 } });
    expect(casos.abrirSesion(PETICION)).toMatchObject({ ok: true, valor: { bucles: 1 } });
  });

  it('@BUCL-1.1 un bucle sin terminar que no toca sigue en curso, sin empezar otro', () => {
    const { casos, estado } = conBucleEmpezado();
    estado.bucle.irAlPaso('repasos');
    expect(casos.abrirSesion(PETICION)).toStrictEqual({
      ok: true,
      valor: { bucles: 0, proximoBucle: despues(INICIO, 7), bucleEnCurso: true },
    });
    expect(estado.bucle.enCurso?.paso).toBe('repasos');
  });

  it('@BUCL-1.2 un bucle sin terminar al que ya le toca otro se sustituye por uno nuevo en el primer paso', () => {
    const { casos, estado, fijarAhora } = conBucleEmpezado();
    registrar(estado, { item: 'H1', objetivo: 'O1' });
    registrar(estado, { item: 'H2', objetivo: 'O1' });
    estado.bucle.irAlPaso('calibracion');
    fijarAhora(despues(INICIO, 8));
    expect(casos.abrirSesion(PETICION)).toMatchObject({ ok: true, valor: { bucles: 1, bucleEnCurso: true } });
    expect(estado.bucle.enCurso).toMatchObject({ inicio: despues(INICIO, 8), paso: 'resultados', desde: 0, hasta: 2 });
  });

  it('@BUCL-1.2 el bucle nuevo empieza en el intento donde acababa el anterior y aplica su ajuste', () => {
    const { casos, estado, fijarAhora } = prepararBucle();
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 3, ajustes: [] });
    estado.bucle.terminar('si llueve, entonces repaso');
    registrar(estado, { item: 'H1', objetivo: 'O1' });
    registrar(estado, { item: 'H2', objetivo: 'O1' });
    registrar(estado, { item: 'H3', objetivo: 'O1' });
    registrarVarios(estado, { item: 'P1', objetivo: 'O1' }, { total: 4, aciertos: 4 });
    fijarAhora(despues(INICIO, 7));
    casos.abrirSesion(PETICION);
    expect(estado.bucle.enCurso).toMatchObject({ desde: 3, hasta: 7 });
    expect(estado.ayuda.pasosRetiradosDe('O1')).toBe(2);
  });

  it('@BUCL-1.1 rechaza un dominio que no existe', () => {
    const { entorno } = prepararBucle();
    const apertura = crearCasosDeBucle(entorno).abrirSesion({ dominio: 'no-existe' });
    expect(apertura.ok).toBe(false);
  });
});

describe('avanzarPaso', () => {
  it('@BUCL-2.1 pasa por los cinco pasos en orden y deja cada uno guardado', () => {
    const { casos, estado } = conBucleEmpezado();
    const cambiosAntes = estado.bucle.cambios;
    PASOS_DEL_BUCLE.slice(1).forEach((paso, indice) => {
      expect(casos.avanzarPaso(PETICION)).toStrictEqual({ ok: true, valor: paso });
      expect(estado.bucle.enCurso?.paso).toBe(paso);
      expect(estado.bucle.cambios).toBe(cambiosAntes + indice + 1);
    });
  });

  it('@BUCL-2.1 rechaza si no hay bucle en curso, también si el último ya se terminó', () => {
    const { casos, estado } = prepararBucle();
    const mensaje = 'No hay un bucle semanal en curso.';
    expect(casos.avanzarPaso(PETICION)).toStrictEqual({ ok: false, motivo: mensaje });
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    estado.bucle.terminar('si llueve, entonces repaso');
    const cambios = estado.bucle.cambios;
    expect(casos.avanzarPaso(PETICION)).toStrictEqual({ ok: false, motivo: mensaje });
    expect(estado.bucle.cambios).toBe(cambios);
  });

  it('@BUCL-3.1 en el último paso rechaza y no cambia nada: se acaba con la intención', () => {
    const { casos, estado } = conBucleEmpezado();
    estado.bucle.irAlPaso('revision_plan');
    const cambios = estado.bucle.cambios;
    expect(casos.avanzarPaso(PETICION)).toStrictEqual({
      ok: false,
      motivo: 'El último paso se acaba con la intención de implementación.',
    });
    expect(estado.bucle.enCurso?.paso).toBe('revision_plan');
    expect(estado.bucle.cambios).toBe(cambios);
  });

  it('@BUCL-2.1 rechaza un dominio que no existe', () => {
    const { casos } = conBucleEmpezado();
    expect(casos.avanzarPaso({ dominio: 'no-existe' }).ok).toBe(false);
  });
});

describe('terminarBucle', () => {
  const INTENCION = 'si son las 7:00 y estoy en la mesa, empiezo con 10 preguntas';

  /** Con un bucle en curso, esa intención se rechaza señalando la casilla y no cambia nada (BUCL-3.1, BUCL-3.2). */
  function esperarRechazoDeLaIntencion(intencion: IntencionDelPlan | undefined): void {
    const { casos, estado } = conBucleEmpezado();
    const cambios = estado.bucle.cambios;
    const resultado = casos.terminarBucle(
      intencion === undefined ? { dominio: DOMINIO } : { dominio: DOMINIO, intencion },
    );
    expect(resultado).toMatchObject({ ok: false, campo: 'intencion' });
    expect(resultado.ok ? '' : resultado.motivo).not.toBe('');
    expect(estado.bucle.enCurso).toBeDefined();
    expect(estado.bucle.intencion).toBeUndefined();
    expect(estado.bucle.cambios).toBe(cambios);
  }

  it('@BUCL-3.1 termina con una intención nueva, que guarda sin los espacios de los extremos', () => {
    const { casos, estado } = conBucleEmpezado();
    const cambios = estado.bucle.cambios;
    const resultado = casos.terminarBucle({
      dominio: DOMINIO,
      intencion: { accion: 'nueva', texto: `  ${INTENCION}\n` },
    });
    expect(resultado).toStrictEqual({ ok: true, valor: null });
    expect(estado.bucle.intencion).toBe(INTENCION);
    expect(estado.bucle.enCurso).toBeUndefined();
    expect(estado.bucle.ultimo?.paso).toBeUndefined();
    expect(estado.bucle.cambios).toBe(cambios + 1);
  });

  it('@BUCL-3.1 sin intención no se termina el bucle, y el rechazo señala la casilla', () => {
    esperarRechazoDeLaIntencion(undefined);
  });

  it.each([
    ['vacío', ''],
    ['solo espacios', '   \n\t '],
  ])('@BUCL-3.1 rechaza un texto %s', (_nombre, texto) => {
    esperarRechazoDeLaIntencion({ accion: 'nueva', texto });
  });

  it('@BUCL-3.2 confirmar la anterior la deja como estaba', () => {
    const { casos, estado } = conBucleEmpezado();
    estado.bucle.terminar(INTENCION);
    estado.bucle.empezar({ inicio: despues(INICIO, 7), desde: 0, hasta: 0, ajustes: [] });
    const resultado = casos.terminarBucle({ dominio: DOMINIO, intencion: { accion: 'confirmar_anterior' } });
    expect(resultado).toStrictEqual({ ok: true, valor: null });
    expect(estado.bucle.intencion).toBe(INTENCION);
    expect(estado.bucle.enCurso).toBeUndefined();
  });

  it('@BUCL-3.2 confirmar la anterior sin ninguna se rechaza, con su casilla', () => {
    esperarRechazoDeLaIntencion({ accion: 'confirmar_anterior' });
  });

  it('@BUCL-3.1 sin bucle en curso rechaza lo primero, aunque la intención sea buena o falte', () => {
    const { casos, estado } = prepararBucle();
    const sinBucle = { ok: false, motivo: 'No hay un bucle semanal en curso.' };
    const buena = { dominio: DOMINIO, intencion: { accion: 'nueva', texto: INTENCION } } as const;
    expect(casos.terminarBucle(buena)).toStrictEqual(sinBucle);
    expect(casos.terminarBucle({ dominio: DOMINIO })).toStrictEqual(sinBucle);
    estado.bucle.empezar({ inicio: INICIO, desde: 0, hasta: 0, ajustes: [] });
    estado.bucle.terminar(INTENCION);
    // Un bucle ya terminado tampoco se vuelve a terminar.
    expect(casos.terminarBucle(buena)).toStrictEqual(sinBucle);
    expect(estado.bucle.cambios).toBe(2);
  });

  it('@BUCL-3.4 terminar solo cambia el bucle: ni respuestas, ni fase, ni pasos retirados, ni repasos', () => {
    const { casos, estado, entorno } = conBucleEmpezado();
    estado.avance.cambiarFase(FIN_DEL_DIAGNOSTICO, 'novato');
    const antes = entorno.persona.cambios;
    casos.terminarBucle({ dominio: DOMINIO, intencion: { accion: 'nueva', texto: INTENCION } });
    expect(entorno.persona.cambios).toBe(antes + 1);
    expect(estado.ayuda.cambios).toBe(0);
    expect(estado.repasos.cambios).toBe(0);
    expect(estado.avance.fase).toBe('novato');
  });

  it('@BUCL-3.1 rechaza un dominio que no existe', () => {
    const { casos } = conBucleEmpezado();
    const resultado = casos.terminarBucle({ dominio: 'no-existe', intencion: { accion: 'nueva', texto: INTENCION } });
    expect(resultado.ok).toBe(false);
  });
});
