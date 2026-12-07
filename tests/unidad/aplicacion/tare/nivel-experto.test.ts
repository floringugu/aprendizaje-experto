import { describe, expect, it } from 'vitest';
import { enDominio } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ExamenEntregado } from '../../../../src/aplicacion/tare/estado-examen.ts';
import { evaluarNivelExperto } from '../../../../src/aplicacion/tare/nivel-experto.ts';
import { EXAMEN_CON_ABIERTAS } from './correccion-auxiliar.ts';
import {
  DOMINIO,
  EXAMEN_COMPROBADO,
  FIN_DEL_EXAMEN,
  INICIO,
  dominarTodos,
  prepararExamen,
  type Preparado,
} from './preparacion-examen.ts';

// El nivel experto de la aplicación (TARE-3): lo dan los exámenes finales entregados y aprobados, con las cifras de
// la configuración. La regla de las fechas la prueban los tests del dominio; aquí, que se le den bien los exámenes
// y las cifras, y lo que lleva la respuesta.

const PETICION = { dominio: DOMINIO };

/** Las cifras de los antecedentes de TARE-3: el 85 %, dos exámenes y 3 meses de separación. */
const CONFIGURACION: Record<string, { valor: unknown }> = {
  acierto_examen_final: { valor: 0.85 },
  examenes_finales_requeridos: { valor: 2 },
  separacion_minima_examenes_finales_meses: { valor: 3 },
};

const AVISOS = ['nivel_experto_lo_dan_examenes_finales', 'definicion_es_convencion_no_estandar', 'no_da_titulos'];

/** Un examen entregado ese día (a mediodía, en UTC) con ese porcentaje de acierto: 100 cerradas, las primeras acertadas. */
function examenDel(dia: string, acierto: number): ExamenEntregado {
  return {
    entregadoEn: new Date(`${dia}T12:00:00Z`),
    preguntas: Array.from({ length: 100 }, (_, posicion) => ({
      id: `P${String(posicion + 1)}`,
      objetivo: 'O1',
      tipo: 'cerrada',
      enunciado: `Enunciado de P${String(posicion + 1)}`,
      respuesta: 'b',
      resultado: posicion < acierto ? 'acertada' : 'fallada',
    })),
  };
}

/** Un dominio con esos exámenes entregados, en ese orden, y `CONFIGURACION` con los cambios de `cifras`. */
function conExamenesYCifras(examenes: readonly ExamenEntregado[], cifras: ParametrosJson): Preparado {
  const preparado = prepararExamen(INICIO, { ...CONFIGURACION, ...cifras });
  examenes.forEach((examen) => {
    preparado.estado.examen.registrar(examen);
  });
  return preparado;
}

/** Un dominio con esos exámenes entregados y la configuración de los antecedentes. */
const conExamenes = (...examenes: readonly ExamenEntregado[]): Preparado => conExamenesYCifras(examenes, {});

const evaluar = ({ entorno }: Preparado) => evaluarNivelExperto(entorno, PETICION);
const cumple = (preparado: Preparado): boolean | undefined => {
  const nivel = evaluar(preparado);
  return nivel.ok ? nivel.valor.cumpleDefinicionOperativa : undefined;
};
const otroAprobadoDesde = (preparado: Preparado): string | undefined => {
  const nivel = evaluar(preparado);
  return nivel.ok ? nivel.valor.otroAprobadoDesde : undefined;
};

describe('evaluarNivelExperto', () => {
  it('@TARE-3.1 dos exámenes aprobados separados 3 meses dan el nivel, con los tres avisos y sin fecha que esperar', () => {
    const preparado = conExamenes(examenDel('2026-01-15', 85), examenDel('2026-04-15', 92));
    expect(evaluar(preparado)).toStrictEqual(
      aceptar({ cumpleDefinicionOperativa: true, avisos: AVISOS, otroAprobadoDesde: undefined }),
    );
  });

  it('@TARE-3.1 los tres avisos acompañan también al que no alcanza el nivel', () => {
    const nivel = evaluar(conExamenes());
    expect(nivel.ok && nivel.valor.avisos).toStrictEqual(AVISOS);
  });

  it.each<[string, number]>([
    ['2026-04-15', 84],
    ['2026-04-14', 90],
  ])('@TARE-3.2 el examen del %s con un acierto del %i %% no cuenta: no alcanza el nivel', (dia, acierto) => {
    const preparado = conExamenes(examenDel('2026-01-15', 90), examenDel(dia, acierto));
    expect(cumple(preparado)).toBe(false);
    // El primer aprobado fija la fecha desde la que otro lo daría.
    expect(otroAprobadoDesde(preparado)).toBe('2026-04-15');
  });

  it('@TARE-3.4 dominar todos los objetivos en la fase avanzado_experto no da el nivel sin exámenes aprobados', () => {
    const preparado = conExamenes();
    preparado.estado.avance.cambiarFase(INICIO, 'avanzado_experto');
    dominarTodos(preparado.estado);
    expect(evaluar(preparado)).toStrictEqual(
      aceptar({ cumpleDefinicionOperativa: false, avisos: AVISOS, otroAprobadoDesde: undefined }),
    );
  });

  it('@TARE-3.5 el acierto mínimo se lee de la configuración: con el 90 %, el 88 % no cuenta', () => {
    const preparado = conExamenesYCifras([examenDel('2026-01-15', 88), examenDel('2026-04-15', 92)], {
      acierto_examen_final: { valor: 0.9 },
    });
    expect(cumple(preparado)).toBe(false);
    // Solo el segundo aprobó: otro, 3 meses después del suyo, daría el nivel.
    expect(otroAprobadoDesde(preparado)).toBe('2026-07-15');
  });

  it('@TARE-3.5 las cifras se leen en cada evaluación: un cambio en la configuración se nota enseguida', () => {
    const parametros = { ...CONFIGURACION };
    const preparado = prepararExamen(INICIO, parametros);
    preparado.estado.examen.registrar(examenDel('2026-01-15', 88));
    preparado.estado.examen.registrar(examenDel('2026-04-15', 92));
    expect(cumple(preparado)).toBe(true);
    parametros['acierto_examen_final'] = { valor: 0.9 };
    expect(cumple(preparado)).toBe(false);
    parametros['acierto_examen_final'] = { valor: 0.85 };
    parametros['separacion_minima_examenes_finales_meses'] = { valor: 4 };
    expect(cumple(preparado)).toBe(false);
  });

  it('@TARE-3.1 los exámenes requeridos salen de la configuración: con 1 basta un aprobado, con 3 no bastan dos', () => {
    const examenes = [examenDel('2026-01-15', 90), examenDel('2026-04-15', 90)];
    const con = (requeridos: number): Preparado =>
      conExamenesYCifras(examenes, { examenes_finales_requeridos: { valor: requeridos } });
    expect(cumple(con(1))).toBe(true);
    expect(cumple(con(3))).toBe(false);
    expect(otroAprobadoDesde(con(3))).toBe('2026-07-15');
  });

  it('@TARE-3.2 la separación mínima sale de la configuración: con 1 mes, el 15 de febrero ya vale', () => {
    const examenes = [examenDel('2026-01-15', 90), examenDel('2026-02-15', 90)];
    const con = (meses: number): Preparado =>
      conExamenesYCifras(examenes, { separacion_minima_examenes_finales_meses: { valor: meses } });
    expect(cumple(con(1))).toBe(true);
    expect(cumple(con(3))).toBe(false);
  });

  it('@TARE-3.6 los 3 meses cuentan entre los dos aprobados, aunque haya un suspenso entre ellos', () => {
    const preparado = conExamenes(
      examenDel('2026-01-15', 90),
      examenDel('2026-02-20', 70),
      examenDel('2026-04-15', 88),
    );
    expect(cumple(preparado)).toBe(true);
  });

  it('@TARE-3.7 tras el primer aprobado dice desde qué día otro daría el nivel, y aún no lo alcanza', () => {
    const preparado = conExamenes(examenDel('2026-01-15', 90));
    expect(evaluar(preparado)).toStrictEqual(
      aceptar({ cumpleDefinicionOperativa: false, avisos: AVISOS, otroAprobadoDesde: '2026-04-15' }),
    );
  });

  it('@TARE-3.7 la fecha es el día en UTC del examen, sin la hora', () => {
    const tarde = { ...examenDel('2026-01-15', 90), entregadoEn: new Date('2026-01-15T23:59:00Z') };
    expect(otroAprobadoDesde(conExamenes(tarde))).toBe('2026-04-15');
  });

  it('@TARE-3.1 sin ningún examen entregado no hay fecha ni nivel', () => {
    const preparado = conExamenes();
    expect(cumple(preparado)).toBe(false);
    expect(otroAprobadoDesde(preparado)).toBeUndefined();
  });

  it('@TARE-3 un examen que aún espera a la IA no cuenta como entregado', () => {
    const preparado = conExamenes(examenDel('2026-01-15', 90));
    preparado.estado.examen.restaurar(undefined, preparado.estado.examen.entregados, {
      examen: EXAMEN_CON_ABIERTAS,
      empezadoEn: new Date('2026-04-15T10:00:00Z'),
      respuestas: new Map(),
      entregadoEn: new Date('2026-04-15T11:30:00Z'),
    });
    expect(cumple(preparado)).toBe(false);
    expect(otroAprobadoDesde(preparado)).toBe('2026-04-15');
  });

  it('@TARE-3 evaluar el nivel no cambia nada de lo que se guarda', () => {
    const preparado = conExamenes(examenDel('2026-01-15', 90));
    // Sembrar el examen ya contó un cambio: lo que importa es que evaluar no cuente ninguno más.
    const cambios = preparado.entorno.persona.cambios;
    evaluar(preparado);
    expect(preparado.entorno.persona.cambios).toBe(cambios);
  });

  it('@TARE-3 falta una cifra en la configuración: falla diciendo cuál', () => {
    const { entorno } = prepararExamen();
    expect(() => evaluarNivelExperto(entorno, PETICION)).toThrow('examenes_finales_requeridos');
  });

  it('@TARE-3 rechaza un dominio que no existe, igual que enDominio', () => {
    const { entorno } = conExamenes();
    const esperado = enDominio(entorno, 'no-existe', () => aceptar(null));
    expect(esperado.ok).toBe(false);
    expect(evaluarNivelExperto(entorno, { dominio: 'no-existe' })).toStrictEqual(esperado);
  });

  it('@TARE-2.10 antes de evaluar entrega el examen en curso cuyo tiempo se acabó, como los casos del examen', () => {
    const preparado = conExamenes();
    preparado.estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    preparado.fijarAhora(FIN_DEL_EXAMEN);
    evaluar(preparado);
    expect(preparado.estado.examen.enCurso).toBeUndefined();
    expect(preparado.estado.examen.entregados.map(({ entregadoEn }) => entregadoEn)).toStrictEqual([FIN_DEL_EXAMEN]);
  });
});
