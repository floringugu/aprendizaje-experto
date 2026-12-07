import { describe, expect, it } from 'vitest';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { DOMINIO, INICIO, UN_MINUTO, dominarTodos, prepararExamen, type Preparado } from './preparacion-examen.ts';

// TARE-5: un examen suspendido devuelve a la práctica los objetivos fallados. Aquí se prueba con exámenes ya
// entregados (`registrarExamenEntregado`, que los siembra); que lo hagan también la entrega y la corrección de las
// abiertas lo cubren sus propios ficheros.

const AVISO = 'el_examen_aparece_al_dominar_todos_los_objetivos';
const ACIERTO_DEL_ESCENARIO = { valor: 0.85 };

/** Cuántas preguntas tiene un objetivo en el examen sembrado y cómo salieron. */
interface ResultadoPorObjetivo {
  readonly objetivo: string;
  readonly preguntas: number;
  readonly dudosas: number;
  readonly acertadas: number;
}

/** El resultado por objetivo de los antecedentes de TARE-5.1: 10 de 14 sin las dudosas, el 71 %. */
const ESCENARIO: readonly ResultadoPorObjetivo[] = [
  { objetivo: 'O1', preguntas: 5, dudosas: 0, acertadas: 5 },
  { objetivo: 'O2', preguntas: 5, dudosas: 0, acertadas: 1 },
  { objetivo: 'O3', preguntas: 5, dudosas: 1, acertadas: 4 },
];

/** Las preguntas de un objetivo: primero las acertadas, luego las dudosas y las demás falladas. */
function preguntasDe({ objetivo, preguntas, dudosas, acertadas }: ResultadoPorObjetivo) {
  return Array.from({ length: preguntas }, (_, posicion) => ({
    id: `${objetivo}-P${String(posicion + 1)}`,
    objetivo,
    enunciado: `Enunciado de ${objetivo}-P${String(posicion + 1)}`,
    resultado:
      posicion < acertadas
        ? ('acertada' as const)
        : posicion < acertadas + dudosas
          ? ('dudosa' as const)
          : ('fallada' as const),
  }));
}

/** La persona en `avanzado_experto` con los tres objetivos dominados y `acierto_examen_final` del 85 % del escenario. */
function enAvanzadoExperto(parametros = { acierto_examen_final: ACIERTO_DEL_ESCENARIO }): Preparado {
  const preparado = prepararExamen(INICIO, parametros);
  preparado.estado.avance.cambiarFase(INICIO, 'avanzado_experto');
  dominarTodos(preparado.estado);
  return preparado;
}

/** Entrega sembrado el examen con ese resultado por objetivo. */
function sembrar({ casos }: Preparado, resultados: readonly ResultadoPorObjetivo[]) {
  return casos.registrarExamenEntregado({ dominio: DOMINIO, preguntas: resultados.flatMap(preguntasDe) });
}

describe('un examen suspendido devuelve a la práctica los objetivos fallados (TARE-5.1)', () => {
  it('@TARE-5.1 con 10 de 14 (71 %) el examen está suspendido, y solo O2, con el 20 %, es objetivo fallado', () => {
    const preparado = enAvanzadoExperto();
    const resultado = sembrar(preparado, ESCENARIO);
    expect(resultado.ok && resultado.valor.aprobado).toBe(false);
    expect(resultado.ok && resultado.valor.acierto).toStrictEqual({ acertadas: 10, cuentan: 14 });
    expect(resultado.ok && resultado.valor.objetivosFallados).toStrictEqual(['O2']);
  });

  it('@TARE-5.1 O2 deja de estar dominado, y O1 y O3 siguen', () => {
    const preparado = enAvanzadoExperto();
    sembrar(preparado, ESCENARIO);
    expect([...preparado.estado.avance.dominados]).toStrictEqual(['O1', 'O3']);
  });

  it('@TARE-5.1 el cambio de O2 lleva la fecha de la entrega y su acierto en el examen: 1 de 5', () => {
    const preparado = enAvanzadoExperto();
    const entrega = new Date(INICIO.getTime() + 30 * UN_MINUTO);
    preparado.fijarAhora(entrega);
    sembrar(preparado, ESCENARIO);
    expect(preparado.estado.avance.cambiosDominado.at(-1)).toStrictEqual({
      fecha: entrega,
      objetivo: 'O2',
      dominado: false,
      acierto: 0.2,
    });
    // Tres objetivos dominados al empezar y uno que se pierde: ningún otro cambio.
    expect(preparado.estado.avance.cambiosDominado).toHaveLength(4);
  });

  it('@TARE-5.1 el acierto del objetivo no cuenta sus dudosas: 2 acertadas de 4 que cuentan, y no de 5', () => {
    // Con el 95 %, 12 de 14 (el 86 %) suspende: O1 y O2 llegan, y O3 se queda en 2 de 4.
    const preparado = enAvanzadoExperto({ acierto_examen_final: { valor: 0.95 } });
    sembrar(preparado, [
      { objetivo: 'O1', preguntas: 5, dudosas: 0, acertadas: 5 },
      { objetivo: 'O2', preguntas: 5, dudosas: 0, acertadas: 5 },
      { objetivo: 'O3', preguntas: 5, dudosas: 1, acertadas: 2 },
    ]);
    expect([...preparado.estado.avance.dominados]).toStrictEqual(['O1', 'O2']);
    expect(preparado.estado.avance.cambiosDominado.at(-1)).toStrictEqual({
      fecha: INICIO,
      objetivo: 'O3',
      dominado: false,
      acierto: 0.5,
    });
  });

  it('@TARE-5.1 si fallan varios objetivos, todos dejan de estar dominados, en el orden del examen', () => {
    const preparado = enAvanzadoExperto();
    sembrar(preparado, [
      { objetivo: 'O1', preguntas: 5, dudosas: 0, acertadas: 5 },
      { objetivo: 'O2', preguntas: 5, dudosas: 0, acertadas: 0 },
      { objetivo: 'O3', preguntas: 4, dudosas: 0, acertadas: 1 },
    ]);
    expect([...preparado.estado.avance.dominados]).toStrictEqual(['O1']);
    expect(
      preparado.estado.avance.cambiosDominado.slice(-2).map(({ objetivo, acierto }) => [objetivo, acierto]),
    ).toStrictEqual([
      ['O2', 0],
      ['O3', 0.25],
    ]);
  });

  it('@TARE-5.1 la fase sigue siendo avanzado_experto y no se registra ningún cambio de fase más', () => {
    const preparado = enAvanzadoExperto();
    sembrar(preparado, ESCENARIO);
    expect(preparado.estado.avance.fase).toBe('avanzado_experto');
    expect(preparado.estado.avance.cambiosFase).toHaveLength(1);
  });

  it('@TARE-5.1 la aplicación no le ofrece el examen final, y avisa de que aparece al dominar todos los objetivos', () => {
    const preparado = enAvanzadoExperto();
    expect(preparado.casos.consultarOfertaExamenFinal({ dominio: DOMINIO })).toStrictEqual(
      aceptar({ ofrecido: true, avisos: [] }),
    );
    sembrar(preparado, ESCENARIO);
    expect(preparado.casos.consultarOfertaExamenFinal({ dominio: DOMINIO })).toStrictEqual(
      aceptar({ ofrecido: false, avisos: [AVISO] }),
    );
  });

  it('@TARE-5.1 un objetivo fallado que ya no estaba dominado no registra ningún cambio', () => {
    const preparado = prepararExamen(INICIO, { acierto_examen_final: ACIERTO_DEL_ESCENARIO });
    preparado.estado.avance.cambiarFase(INICIO, 'avanzado_experto');
    sembrar(preparado, ESCENARIO);
    expect(preparado.estado.avance.cambiosDominado).toStrictEqual([]);
  });

  it('@TARE-5.1 el mínimo de acierto sale de la configuración: con el 70 % el mismo 71 % aprueba y no devuelve nada', () => {
    const preparado = enAvanzadoExperto({ acierto_examen_final: { valor: 0.7 } });
    const resultado = sembrar(preparado, ESCENARIO);
    expect(resultado.ok && resultado.valor.aprobado).toBe(true);
    expect([...preparado.estado.avance.dominados]).toStrictEqual(['O1', 'O2', 'O3']);
    expect(preparado.estado.avance.cambiosDominado).toHaveLength(3);
  });
});
