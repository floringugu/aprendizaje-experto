import { describe, expect, it } from 'vitest';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ResultadoDelExamen } from '../../../../src/aplicacion/tare/examen-final.ts';
import { conExamenRespondido, EXAMEN_CON_ABIERTAS, niveles } from './correccion-auxiliar.ts';
import {
  DOMINIO,
  FIN_DEL_EXAMEN,
  INICIO,
  UN_MINUTO,
  dominarTodos,
  prepararExamen,
  type Preparado,
} from './preparacion-examen.ts';

// La entrega del examen con la corrección de las abiertas por la IA (TARE-4). Las cerradas y el cálculo del acierto
// están en `entregar-examen-final.test.ts`.

const PETICION = { dominio: DOMINIO };

/** Un examen con P1 (cerrada, de O1) acertada y las abiertas P4 (de O2) y P5 (de O3) respondidas, empezado en `INICIO`. */
const conAbiertasRespondidas = (parametros: ParametrosJson = {}): Preparado =>
  conExamenRespondido(['P4', 'P5'], parametros);

/** Lo que salió de cada pregunta del examen entregado, en su orden; nada si la entrega se rechazó. */
const notasDe = (entrega: Resultado<ResultadoDelExamen>): readonly string[] =>
  entrega.ok ? entrega.valor.preguntas.map(({ resultado }) => resultado) : [];

describe('entregarExamenFinal corrige las abiertas con la IA', () => {
  it('@TARE-4.2 con las notas 2, 2, 1 en P4 y 2, 2, 2 en P5 las dos quedan acertadas y el examen, aprobado', async () => {
    const { casos, ia, estado } = conAbiertasRespondidas();
    ia.pasadaDe = niveles(2, 2, 1, 2, 2, 2);
    expect(await casos.entregarExamenFinal(PETICION)).toStrictEqual(
      aceptar({
        corrigiendo: false,
        aprobado: true,
        acierto: { acertadas: 3, cuentan: 3 },
        aciertoParaAprobar: 70,
        preguntas: [
          { id: 'P1', objetivo: 'O1', tipo: 'cerrada', resultado: 'acertada', respondida: true },
          { id: 'P4', objetivo: 'O2', tipo: 'abierta', resultado: 'acertada', respondida: true },
          { id: 'P5', objetivo: 'O3', tipo: 'abierta', resultado: 'acertada', respondida: true },
        ],
        objetivosFallados: [],
      }),
    );
    // La corrección se guarda con la pregunta: la corrección de TARE-4.5 se lee del examen entregado.
    const criterios = estado.examen.entregados[0]?.preguntas[1]?.criterios;
    expect(criterios?.map(({ criterio, notas, mediana }) => ({ criterio, notas, mediana }))).toStrictEqual([
      { criterio: 'Argumento', notas: [2, 2, 1], mediana: 2 },
    ]);
  });

  it('@TARE-4.2 las notas 1, 2, 1 dan la mediana 1 en P4: queda fallada, y P1 y P5 la acompañan al resultado', async () => {
    const { casos, ia } = conAbiertasRespondidas();
    ia.pasadaDe = niveles(1, 2, 1, 2, 2, 2);
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.preguntas.map(({ id, resultado: nota }) => [id, nota])).toStrictEqual([
      ['P1', 'acertada'],
      ['P4', 'fallada'],
      ['P5', 'acertada'],
    ]);
    expect(resultado.ok && resultado.valor.acierto).toStrictEqual({ acertadas: 2, cuentan: 3 });
  });

  it('@TARE-4.3 las notas 0, 2 y 1 de P4 la dejan dudosa: no cuenta ni como acertada ni como fallada', async () => {
    const { casos, ia } = conAbiertasRespondidas();
    ia.pasadaDe = niveles(0, 2, 1, 2, 2, 2);
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.preguntas[1]).toStrictEqual({
      id: 'P4',
      objetivo: 'O2',
      tipo: 'abierta',
      resultado: 'dudosa',
      respondida: true,
    });
    expect(resultado.ok && resultado.valor.acierto).toStrictEqual({ acertadas: 2, cuentan: 2 });
    // O2 solo tiene a P4, dudosa: no está fallado.
    expect(resultado.ok && resultado.valor.objetivosFallados).toStrictEqual([]);
  });

  it('@TARE-4.3 si la IA falla en todas las pasadas de una abierta, queda dudosa y la entrega sigue adelante', async () => {
    const { casos } = conAbiertasRespondidas();
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(notasDe(resultado)).toStrictEqual(['acertada', 'dudosa', 'dudosa']);
  });

  it('@TARE-4.3 sin IA configurada las abiertas respondidas quedan dudosas y no se pide nada', async () => {
    const { casos, ia, quitarLaIa } = conAbiertasRespondidas();
    quitarLaIa();
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(notasDe(resultado)).toStrictEqual(['acertada', 'dudosa', 'dudosa']);
    expect(ia.correcciones).toHaveLength(0);
  });

  it('@TARE-4.1 una abierta sin responder no se pide a la IA y queda fallada', async () => {
    const { casos, ia, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_CON_ABIERTAS, INICIO);
    estado.examen.responder('P4', 'Respuesta a P4');
    ia.pasadaDe = niveles(2, 2, 2);
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(notasDe(resultado)).toStrictEqual(['fallada', 'acertada', 'fallada']);
    expect(ia.correcciones).toHaveLength(3);
  });

  it('@TARE-4.2 las cifras de la corrección salen de la configuración: con 2 pasadas por abierta, 4 peticiones en total', async () => {
    const { casos, ia } = conAbiertasRespondidas({ correcciones_por_pregunta_abierta: { valor: 2 } });
    ia.pasadaDe = niveles(2, 2, 2, 2);
    await casos.entregarExamenFinal(PETICION);
    expect(ia.correcciones).toHaveLength(4);
  });

  it('@TARE-4.3 la diferencia máxima sale de la configuración: con 2 niveles, las notas 0, 2 y 1 ya no dejan P4 dudosa', async () => {
    const { casos, ia } = conAbiertasRespondidas({ diferencia_maxima_nota_dudosa: { valor: 2 } });
    ia.pasadaDe = niveles(0, 2, 1, 2, 2, 2);
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.preguntas[1]?.resultado).toBe('fallada');
  });
});

describe('entregarExamenFinal mientras espera a la IA', () => {
  it('@TARE-2.10 se entrega con la hora de cuando la persona entregó, no con la de cuando acabó la IA', async () => {
    const { casos, ia, estado, fijarAhora } = conAbiertasRespondidas();
    const entrega = new Date(INICIO.getTime() + UN_MINUTO);
    fijarAhora(entrega);
    ia.pasadaDe = niveles(2, 2, 2, 2, 2, 2);
    // La IA tarda: cuando contesta, el reloj va 10 minutos por delante, pero todavía queda tiempo de examen.
    ia.alCorregir = () => {
      fijarAhora(new Date(entrega.getTime() + 10 * UN_MINUTO));
    };
    await casos.entregarExamenFinal(PETICION);
    expect(estado.examen.entregados.map(({ entregadoEn }) => entregadoEn)).toStrictEqual([entrega]);
  });

  it('@TARE-2.10 si la persona cambia una respuesta mientras espera, no se entrega lo que ya no es el examen corregido', async () => {
    const { casos, ia, estado } = conAbiertasRespondidas();
    ia.pasadaDe = niveles(2, 2, 2, 2, 2, 2);
    const entrega = casos.entregarExamenFinal(PETICION);
    // La respuesta cambia el examen en curso antes de que la IA conteste: lo que corrige la IA es otra versión.
    const cambio = casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'P1', respuesta: 'a' });
    const resultado = await entrega;
    expect(cambio).toStrictEqual(aceptar(null));
    expect(resultado).toStrictEqual(rechazar('Aún no has entregado ningún examen final.'));
    expect(estado.examen.entregados).toHaveLength(0);
    expect(estado.examen.enCurso?.respuestas.get('P1')).toBe('a');
  });

  it('@TARE-2.10 dos entregas a la vez entregan el examen una sola vez, y las dos dan el mismo resultado', async () => {
    const { casos, ia, estado } = conAbiertasRespondidas();
    ia.pasadaDe = niveles(2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2);
    const [primera, segunda] = await Promise.all([
      casos.entregarExamenFinal(PETICION),
      casos.entregarExamenFinal(PETICION),
    ]);
    expect(estado.examen.entregados).toHaveLength(1);
    expect(segunda).toStrictEqual(primera);
    expect(primera.ok).toBe(true);
  });

  it('@TARE-2.10 si mientras espera empieza otro examen, no entrega el nuevo y no hay resultado que dar', async () => {
    const { casos, ia, estado } = conAbiertasRespondidas();
    ia.pasadaDe = niveles(2, 2, 2, 2, 2, 2);
    // Otro examen sustituye al que se estaba entregando: lo entregado ya no es lo que se corrigió.
    ia.alCorregir = () => {
      estado.examen.empezar(EXAMEN_CON_ABIERTAS, INICIO);
    };
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado).toStrictEqual(rechazar('Aún no has entregado ningún examen final.'));
    expect(estado.examen.entregados).toHaveLength(0);
    expect(estado.examen.enCurso?.respuestas.size).toBe(0);
  });

  it('@TARE-2.10 si mientras espera se acaba el tiempo, el examen queda por corregir y el resultado dice que corrige', async () => {
    const { casos, ia, estado, fijarAhora } = conAbiertasRespondidas();
    ia.pasadaDe = niveles(2, 2, 2, 2, 2, 2);
    ia.alCorregir = () => {
      fijarAhora(FIN_DEL_EXAMEN);
    };
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(estado.examen.entregados).toHaveLength(0);
    expect(estado.examen.porCorregir?.entregadoEn).toStrictEqual(FIN_DEL_EXAMEN);
    expect(resultado.ok && resultado.valor.corrigiendo).toBe(true);
  });
});

describe('entregarExamenFinal aplica TARE-5 con lo que corrige la IA', () => {
  it('@TARE-5.1 si una abierta fallada deja el examen suspendido, su objetivo deja de estar dominado', async () => {
    const { casos, ia, estado } = conAbiertasRespondidas();
    dominarTodos(estado);
    // P4 (de O2) con la mediana 1 queda fallada: 2 de 3 con el 0,7 de la prueba suspende.
    ia.pasadaDe = niveles(1, 1, 1, 2, 2, 2);
    const resultado = await casos.entregarExamenFinal(PETICION);
    expect(resultado.ok && resultado.valor.aprobado).toBe(false);
    expect(resultado.ok && resultado.valor.objetivosFallados).toStrictEqual(['O2']);
    expect([...estado.avance.dominados]).toStrictEqual(['O1', 'O3']);
  });

  it('@TARE-5.1 si el examen se aprueba, ningún objetivo deja de estar dominado', async () => {
    const { casos, ia, estado } = conAbiertasRespondidas();
    dominarTodos(estado);
    ia.pasadaDe = niveles(2, 2, 2, 2, 2, 2);
    await casos.entregarExamenFinal(PETICION);
    expect([...estado.avance.dominados]).toStrictEqual(['O1', 'O2', 'O3']);
  });

  it('@TARE-5.1 lo que la IA deja dudoso no cuenta: un objetivo con todo dudoso no está fallado', async () => {
    const { casos, ia, estado } = conAbiertasRespondidas();
    dominarTodos(estado);
    ia.pasadaDe = niveles(0, 2, 1, 2, 2, 2);
    await casos.entregarExamenFinal(PETICION);
    expect([...estado.avance.dominados]).toStrictEqual(['O1', 'O2', 'O3']);
  });
});
