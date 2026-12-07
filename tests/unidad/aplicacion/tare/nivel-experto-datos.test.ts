import { describe, expect, it } from 'vitest';
import type { ExamenEntregado } from '../../../../src/aplicacion/tare/estado-examen.ts';
import { INICIO, prepararExamen } from './preparacion-examen.ts';
import { CONFIGURACION, conExamenes, evaluar, examenConAciertos, examenDel } from './nivel-auxiliar.ts';

// Los datos que enseña la pantalla del nivel experto (TARE-3): los exámenes aprobados con su fecha y su porcentaje, y
// las cifras de la regla que citan sus textos, leídas de la configuración y no escritas a mano.

/** Los exámenes aprobados que da `evaluarNivelExperto`; nada si lo rechaza. */
function aprobados(...entregados: readonly ExamenEntregado[]) {
  const nivel = evaluar(conExamenes(...entregados));
  return nivel.ok ? nivel.valor.examenesAprobados : undefined;
}

/** La regla que da `evaluarNivelExperto` con esa configuración; nada si lo rechaza. */
function reglaCon(configuracion: Record<string, { valor: unknown }>) {
  const nivel = evaluar(prepararExamen(INICIO, configuracion));
  return nivel.ok ? nivel.valor.regla : undefined;
}

describe('NivelExperto.examenesAprobados', () => {
  it('@TARE-3.7 lista los aprobados del más antiguo al más reciente, cada uno con su día, su acierto y su porcentaje', () => {
    expect(aprobados(examenDel('2026-01-15', 85), examenDel('2026-04-15', 92))).toStrictEqual([
      { fecha: '2026-01-15', acierto: { acertadas: 85, cuentan: 100 }, porcentaje: 85 },
      { fecha: '2026-04-15', acierto: { acertadas: 92, cuentan: 100 }, porcentaje: 92 },
    ]);
  });

  it('@TARE-3.2 un examen suspendido no sale en la lista, aunque esté entre dos aprobados', () => {
    const lista = aprobados(examenDel('2026-01-15', 90), examenDel('2026-02-20', 70), examenDel('2026-04-15', 88));
    expect(lista?.map(({ fecha }) => fecha)).toStrictEqual(['2026-01-15', '2026-04-15']);
  });

  it('@TARE-3.7 salen todos los aprobados, aunque no cuenten para la separación mínima', () => {
    const lista = aprobados(examenDel('2026-01-15', 90), examenDel('2026-01-20', 95));
    expect(lista?.map(({ fecha }) => fecha)).toStrictEqual(['2026-01-15', '2026-01-20']);
  });

  it('@TARE-3.7 la fecha es el día en UTC del examen, sin la hora', () => {
    const tarde = { ...examenDel('2026-01-15', 90), entregadoEn: new Date('2026-01-15T23:59:00Z') };
    expect(aprobados(tarde)?.[0]?.fecha).toBe('2026-01-15');
  });

  it('@TARE-3.7 el porcentaje es un entero redondeado: 7 de 8 es el 88 %, no el 87,5', () => {
    expect(aprobados(examenConAciertos('2026-01-15', 7, 8))?.[0]).toStrictEqual({
      fecha: '2026-01-15',
      acierto: { acertadas: 7, cuentan: 8 },
      porcentaje: 88,
    });
  });

  it('@TARE-3.7 sin ningún examen entregado, la lista está vacía', () => {
    expect(aprobados()).toStrictEqual([]);
  });
});

describe('NivelExperto.regla', () => {
  it('@TARE-3.5 da los exámenes requeridos, el acierto para aprobar en porcentaje entero y la separación en meses', () => {
    expect(reglaCon(CONFIGURACION)).toStrictEqual({
      examenesRequeridos: 2,
      aciertoParaAprobar: 85,
      separacionMinimaMeses: 3,
    });
  });

  it('@TARE-3.5 cambia con la configuración: sus cifras no están escritas a mano', () => {
    const regla = reglaCon({
      acierto_examen_final: { valor: 0.9 },
      examenes_finales_requeridos: { valor: 3 },
      separacion_minima_examenes_finales_meses: { valor: 6 },
    });
    expect(regla).toStrictEqual({ examenesRequeridos: 3, aciertoParaAprobar: 90, separacionMinimaMeses: 6 });
  });

  it('@TARE-3.5 las cifras se leen en cada evaluación, no al arrancar', () => {
    const parametros = { ...CONFIGURACION };
    const preparado = prepararExamen(INICIO, parametros);
    parametros['separacion_minima_examenes_finales_meses'] = { valor: 4 };
    const nivel = evaluar(preparado);
    expect(nivel.ok && nivel.valor.regla.separacionMinimaMeses).toBe(4);
  });
});
