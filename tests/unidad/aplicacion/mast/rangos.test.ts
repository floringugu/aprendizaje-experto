import { describe, expect, it } from 'vitest';
import type { Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { consultarRangoDeDominio, consultarRangoDeObjetivo } from '../../../../src/aplicacion/mast/rangos.ts';
import type { ExamenEntregado } from '../../../../src/aplicacion/tare/estado-examen.ts';
import { DOMINIO, prepararExamen } from '../tare/preparacion-examen.ts';
import {
  conO1Dominado,
  DOMINADO,
  instantanea,
  ITEMS_DE_O1,
  PARAMETROS,
  preparar,
  pruebaDeRetencion,
  rangoDeO1,
  responder,
  responderO1,
  SEMANA_1,
  SEMANA_4,
  type Preparado,
} from './preparacion-rangos.ts';

// Los rangos de MAST aplicados a la persona (MAST-9 a MAST-12): que se le den a la regla del dominio los ítems, los
// intentos y las cifras de la configuración. Los bordes de la regla los prueban los tests del dominio.

describe('consultarRangoDeObjetivo', () => {
  it('rechaza un objetivo que no existe, como evaluarObjetivo', () => {
    const resultado = consultarRangoDeObjetivo(preparar().entorno, { dominio: DOMINIO, objetivo: 'O9' });
    expect(resultado).toStrictEqual({ ok: false, motivo: 'No existe el objetivo O9.' });
  });

  it('@MAST-9.1 sin ningún intento, el objetivo no tiene rango', () => {
    expect(rangoDeO1(preparar())).toStrictEqual({ objetivo: 'O1' });
  });

  it('@MAST-9.2 solo con el intento de exploración, sin rango', () => {
    const preparado = preparar();
    responder(preparado, { item: 'K1', objetivo: 'O4', fecha: DOMINADO, correcta: true, contexto: 'exploracion' });
    const resultado = consultarRangoDeObjetivo(preparado.entorno, { dominio: DOMINIO, objetivo: 'O4' });
    expect(resultado).toStrictEqual(aceptar({ objetivo: 'O4' }));
  });

  it('@MAST-9.3 con intentos y sin dominar, Bronce con el nivel del acierto', () => {
    const preparado = preparar();
    responderO1(preparado, 8);
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Bronce', nivel: 'I' });
  });

  it.each<[number, string]>([
    [10, 'II'],
    [14, 'III'],
  ])('@MAST-10.1 con %i aciertos de 20, Bronce %s', (aciertos, nivel) => {
    const preparado = preparar();
    responderO1(preparado, aciertos);
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Bronce', nivel });
  });

  it('regla que la feature no cubre: con intentos pero sin todos los ítems respondidos, no hay acierto medido y es Bronce I', () => {
    const preparado = preparar();
    ITEMS_DE_O1.slice(0, 5).forEach((id) => {
      responder(preparado, { item: id, fecha: DOMINADO, correcta: true });
    });
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Bronce', nivel: 'I' });
  });

  it('@MAST-10.2 los cortes se leen de la configuración de cada consulta', () => {
    const parametros = { ...PARAMETROS, corte_bronce_ii: { valor: 0.6 }, corte_bronce_iii: { valor: 0.8 } };
    const preparado = preparar(parametros);
    responderO1(preparado, 11);
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Bronce', nivel: 'I' });
  });

  it('@MAST-10.1 con el acierto del umbral, Plata y sin nivel', () => {
    expect(rangoDeO1(conO1Dominado())).toStrictEqual({ objetivo: 'O1', rango: 'Plata' });
  });

  it('@MAST-9.4 dominado y con la prueba de la semana 1, Oro; con la de la semana 4 también, Diamante', () => {
    const preparado = conO1Dominado();
    pruebaDeRetencion(preparado, SEMANA_1);
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Oro' });
    pruebaDeRetencion(preparado, SEMANA_4);
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Diamante' });
  });

  it('@MAST-9.6 las semanas se leen de la configuración: con 2 y 8, la prueba de la semana 1 no cuenta', () => {
    const preparado = conO1Dominado({ ...PARAMETROS, retencion_diferida_semanas: { valor: [2, 8] } });
    pruebaDeRetencion(preparado, SEMANA_1);
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Plata' });
  });

  it('@MAST-11.1 fallar un repaso devuelve a Bronce con el nivel del acierto, aunque hubiera pruebas hechas', () => {
    const preparado = conO1Dominado();
    pruebaDeRetencion(preparado, SEMANA_1);
    // Un fallo deja 16 de 20 (80 %): por debajo del umbral y en Bronce III.
    ITEMS_DE_O1.slice(0, 1).forEach((id) => {
      responder(preparado, { item: id, fecha: new Date('2026-03-10T10:00:00Z'), correcta: false, contexto: 'repaso' });
    });
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Bronce', nivel: 'III' });
  });

  it('@MAST-11.3 una prueba de retención anterior a volver a dominar el objetivo no cuenta', () => {
    const preparado = conO1Dominado();
    pruebaDeRetencion(preparado, SEMANA_1);
    const nuevoDominio = new Date('2026-05-11T10:00:00Z');
    const fallados = ITEMS_DE_O1.slice(0, 1);
    fallados.forEach((id) => {
      responder(preparado, { item: id, fecha: new Date('2026-05-04T10:00:00Z'), correcta: false, contexto: 'repaso' });
    });
    fallados.forEach((id) => {
      responder(preparado, { item: id, fecha: nuevoDominio, correcta: true });
    });
    expect(rangoDeO1(preparado, new Date('2026-05-12T10:00:00Z'))).toStrictEqual({ objetivo: 'O1', rango: 'Plata' });
    // La prueba de la ventana nueva (1 semana tras 2026-05-11) sí cuenta.
    pruebaDeRetencion(preparado, new Date('2026-05-18T10:00:00Z'));
    expect(rangoDeO1(preparado, new Date('2026-05-19T10:00:00Z'))).toStrictEqual({ objetivo: 'O1', rango: 'Oro' });
  });

  it('@MAST-9.7 consultar el rango no cambia el estado ni escribe ningún fichero', () => {
    const preparado = conO1Dominado();
    pruebaDeRetencion(preparado, SEMANA_1);
    const antes = instantanea(preparado);
    rangoDeO1(preparado);
    consultarRangoDeObjetivo(preparado.entorno, { dominio: DOMINIO, objetivo: 'O2' });
    expect(instantanea(preparado)).toStrictEqual(antes);
  });

  it('regla que la feature no cubre: un ítem reservado no cuenta, ni siquiera con su intento de transferencia', () => {
    const preparado = preparar();
    responder(preparado, { item: 'R1', objetivo: 'O2', fecha: DOMINADO, correcta: true, contexto: 'transferencia' });
    const resultado = consultarRangoDeObjetivo(preparado.entorno, { dominio: DOMINIO, objetivo: 'O2' });
    expect(resultado).toStrictEqual(aceptar({ objetivo: 'O2' }));
  });

  it('regla que la feature no cubre: un reintento no es un intento del ítem y no da rango por sí solo', () => {
    const preparado = preparar();
    responder(preparado, { item: 'J1', objetivo: 'O2', fecha: DOMINADO, correcta: true, contexto: 'reintento' });
    const resultado = consultarRangoDeObjetivo(preparado.entorno, { dominio: DOMINIO, objetivo: 'O2' });
    expect(resultado).toStrictEqual(aceptar({ objetivo: 'O2' }));
  });

  it('regla que la feature no cubre: un reintento acertado de un ítem fallado no sube el acierto', () => {
    const preparado = preparar();
    responderO1(preparado, 8);
    // I20 se falló en la práctica; acertarlo en un reintento no cambia su último intento.
    responder(preparado, { item: 'I20', fecha: SEMANA_1, correcta: true, contexto: 'reintento' });
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Bronce', nivel: 'I' });
  });

  it('regla que la feature no cubre: solo cuentan los intentos posteriores a un examen final suspendido que falló el objetivo (TARE-5)', () => {
    const preparado = preparar();
    responderO1(preparado, 8);
    // Un examen suspendido con las 100 preguntas de O1 falladas, entregado después de esos intentos.
    preparado.estado.examen.registrar({
      entregadoEn: new Date('2026-03-20T12:00:00Z'),
      preguntas: examenAprobadoDel('2026-03-20').preguntas.map((pregunta) => ({ ...pregunta, resultado: 'fallada' })),
    });
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1' });
    // Un intento posterior a la entrega vuelve a dar rango.
    responder(preparado, { item: 'I1', fecha: new Date('2026-03-25T10:00:00Z'), correcta: true });
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Bronce', nivel: 'I' });
  });
});

/** Una pregunta cerrada acertada, la número `numero` del examen. */
const preguntaAcertada = (numero: number): ExamenEntregado['preguntas'][number] => ({
  id: `P${String(numero)}`,
  objetivo: 'O1',
  tipo: 'cerrada',
  enunciado: `Enunciado ${String(numero)}`,
  respuesta: 'b',
  resultado: 'acertada',
});

/** Un examen entregado ese día (a mediodía, en UTC) con sus 100 preguntas acertadas. */
const examenAprobadoDel = (dia: string): ExamenEntregado => ({
  entregadoEn: new Date(`${dia}T12:00:00Z`),
  preguntas: Array.from({ length: 100 }, (_, posicion) => preguntaAcertada(posicion + 1)),
});

/** Las cifras de TARE-3: el 85 %, dos exámenes y 3 meses de separación. */
const CIFRAS_DEL_EXAMEN: ParametrosJson = {
  acierto_examen_final: { valor: 0.85 },
  examenes_finales_requeridos: { valor: 2 },
  separacion_minima_examenes_finales_meses: { valor: 3 },
};

/** Un dominio en esa fase con esos exámenes entregados. */
function enLaFase(
  fase: Parameters<Preparado['estado']['avance']['cambiarFase']>[1],
  examenes: readonly ExamenEntregado[],
) {
  const preparado = prepararExamen(undefined, CIFRAS_DEL_EXAMEN);
  preparado.estado.avance.cambiarFase(new Date('2026-03-02T10:00:00Z'), fase);
  examenes.forEach((examen) => {
    preparado.estado.examen.registrar(examen);
  });
  return preparado.entorno;
}

const rangoDelDominio = (entorno: Entorno): unknown => {
  const resultado = consultarRangoDeDominio(entorno, { dominio: DOMINIO });
  return resultado.ok ? resultado.valor : resultado;
};

describe('consultarRangoDeDominio', () => {
  it('@MAST-12.2 en el diagnóstico, el dominio no tiene rango', () => {
    expect(rangoDelDominio(enLaFase('diagnostico', []))).toStrictEqual({});
  });

  it.each<[Parameters<typeof enLaFase>[0], string]>([
    ['novato', 'Novato'],
    ['intermedio', 'Intermedio'],
  ])('@MAST-12.1 en la fase %s, el rango es %s', (fase, rango) => {
    expect(rangoDelDominio(enLaFase(fase, []))).toStrictEqual({ rango });
  });

  it('@MAST-12.1 en avanzado_experto sin exámenes finales, Avanzado', () => {
    expect(rangoDelDominio(enLaFase('avanzado_experto', []))).toStrictEqual({ rango: 'Avanzado' });
  });

  it('@MAST-12.1 en avanzado_experto con dos exámenes aprobados separados 3 meses, Experto', () => {
    const entorno = enLaFase('avanzado_experto', [examenAprobadoDel('2026-01-15'), examenAprobadoDel('2026-04-15')]);
    expect(rangoDelDominio(entorno)).toStrictEqual({ rango: 'Experto' });
  });

  it('regla que la feature no cubre (TARE-3): dos exámenes aprobados con menos de 3 meses de separación no dan el nivel: Avanzado', () => {
    const entorno = enLaFase('avanzado_experto', [examenAprobadoDel('2026-01-15'), examenAprobadoDel('2026-04-14')]);
    expect(rangoDelDominio(entorno)).toStrictEqual({ rango: 'Avanzado' });
  });

  it('regla que la feature no cubre: el nivel experto no cuenta fuera de avanzado_experto', () => {
    const entorno = enLaFase('intermedio', [examenAprobadoDel('2026-01-15'), examenAprobadoDel('2026-04-15')]);
    expect(rangoDelDominio(entorno)).toStrictEqual({ rango: 'Intermedio' });
  });

  it('rechaza un dominio que no existe', () => {
    const entorno = enLaFase('novato', []);
    const resultado = consultarRangoDeDominio(entorno, { dominio: 'no-existe' });
    expect(resultado.ok).toBe(false);
  });
});
