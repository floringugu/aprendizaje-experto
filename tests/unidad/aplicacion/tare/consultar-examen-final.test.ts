import { describe, expect, it } from 'vitest';
import { enDominio } from '../../../../src/aplicacion/comun/estado.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { presentar } from '../../../../src/aplicacion/tare/examen-final.ts';
import { cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';
import {
  DOMINIO,
  EXAMEN_COMPROBADO,
  INICIO,
  UN_MINUTO,
  dominarTodos,
  prepararExamen,
  type Preparado,
} from './preparacion-examen.ts';

const PETICION = { dominio: DOMINIO };
const AVISO = 'el_examen_aparece_al_dominar_todos_los_objetivos';

describe('consultarOfertaExamenFinal', () => {
  it('@TARE-2.1 sin ningún objetivo dominado no se ofrece, y avisa de que aparece al dominarlos todos', () => {
    const { casos } = prepararExamen();
    expect(casos.consultarOfertaExamenFinal(PETICION)).toStrictEqual(aceptar({ ofrecido: false, avisos: [AVISO] }));
  });

  it('@TARE-2.1 con O1 y O2 dominados y O3 no, no se ofrece', () => {
    const { casos, estado } = prepararExamen();
    ['O1', 'O2'].forEach((objetivo) => {
      estado.avance.cambiarDominado({ fecha: INICIO, objetivo, dominado: true, acierto: 0.9 });
    });
    expect(casos.consultarOfertaExamenFinal(PETICION)).toStrictEqual(aceptar({ ofrecido: false, avisos: [AVISO] }));
  });

  it('@TARE-2.1 un objetivo que se dominó y se perdió ya no cuenta como dominado', () => {
    const { casos, estado } = prepararExamen();
    dominarTodos(estado);
    estado.avance.cambiarDominado({ fecha: INICIO, objetivo: 'O3', dominado: false, acierto: 0.5 });
    expect(casos.consultarOfertaExamenFinal(PETICION)).toStrictEqual(aceptar({ ofrecido: false, avisos: [AVISO] }));
  });

  it('@TARE-2.2 con todos los objetivos dominados se ofrece, sin avisos', () => {
    const { casos, estado } = prepararExamen();
    dominarTodos(estado);
    expect(casos.consultarOfertaExamenFinal(PETICION)).toStrictEqual(aceptar({ ofrecido: true, avisos: [] }));
  });

  it('@TARE-2.1 consultar la oferta no cambia nada de lo que se guarda', () => {
    const { casos, estado } = prepararExamen();
    casos.consultarOfertaExamenFinal(PETICION);
    expect(estado.examen.cambios).toBe(0);
  });
});

describe('consultarExamenFinal', () => {
  it('@TARE-2.6 con un examen en curso lo da presentado, con las respuestas que lleva y como entregado: false', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    estado.examen.responder('C1', 'b');
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: false, examen: presentar(EXAMEN_COMPROBADO, INICIO, new Map([['C1', 'b']])) }),
    );
  });

  it('@TARE-2.6 una respuesta guardada con responderPreguntaDelExamen aparece al consultar el examen', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'C2', respuesta: 'a' });
    casos.responderPreguntaDelExamen({ dominio: DOMINIO, pregunta: 'C2', respuesta: 'c' });
    const estadoDelExamen = casos.consultarExamenFinal(PETICION);
    const preguntas =
      estadoDelExamen.ok && !estadoDelExamen.valor.entregado ? estadoDelExamen.valor.examen.preguntas : [];
    // La última respuesta sustituye a la anterior; las preguntas sin responder no llevan la propiedad.
    expect(preguntas.map(({ id, respuesta }) => [id, respuesta])).toStrictEqual([
      ['C1', undefined],
      ['C2', 'c'],
      ['C3', undefined],
      ['A1', undefined],
    ]);
  });

  it('@TARE-2.10 sin examen en curso da el último entregado: cuántas preguntas tienen respuesta y cuántas no', async () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    estado.examen.responder('C2', 'a');
    await casos.entregarExamenFinal(PETICION);
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: true, respuestas: 1, sinResponder: 3, corrigiendo: false }),
    );
  });

  it('@TARE-2.10 un examen entregado sin ninguna respuesta tiene todas sus preguntas sin responder', async () => {
    const { casos, estado } = prepararExamen();
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    await casos.entregarExamenFinal(PETICION);
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: true, respuestas: 0, sinResponder: 4, corrigiendo: false }),
    );
  });

  it('@TARE-2.10 con un examen en curso y otros entregados, da el que está en curso', () => {
    const { casos, estado } = prepararExamen();
    estado.examen.registrar({ entregadoEn: INICIO, preguntas: [] });
    estado.examen.empezar(EXAMEN_COMPROBADO, INICIO);
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: false, examen: presentar(EXAMEN_COMPROBADO, INICIO, new Map()) }),
    );
  });

  it('@TARE-2.10 sin examen en curso ni entregados rechaza, y dice que no ha empezado ninguno', () => {
    const { casos } = prepararExamen();
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual({
      ok: false,
      motivo: 'Aún no has empezado ningún examen final.',
    });
  });

  it('@TARE-2.10 con varios entregados da el más reciente', () => {
    const { casos, estado } = prepararExamen();
    const pregunta = { id: 'C1', objetivo: 'O1', tipo: 'cerrada', enunciado: 'E', resultado: 'fallada' } as const;
    estado.examen.registrar({
      entregadoEn: INICIO,
      preguntas: [
        { ...pregunta, respuesta: 'a' },
        { ...pregunta, respuesta: 'b' },
      ],
    });
    estado.examen.registrar({ entregadoEn: INICIO, preguntas: [{ ...pregunta, respuesta: undefined }] });
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: true, respuestas: 0, sinResponder: 1, corrigiendo: false }),
    );
  });

  it('@TARE-2.10 las preguntas sin responder cuentan como falladas al acabarse el tiempo, con lo respondido tal cual', () => {
    const preguntas = Array.from({ length: 10 }, (_, posicion) => cerradaComprobada(`C${String(posicion + 1)}`, 'O1'));
    const examen = examenComprobado(
      [modelo({ documento: 'parcial.pdf', minutos: 90 })],
      { minutos: 90, propuesta_por_la_ia: false },
      preguntas,
    );
    const { casos, estado, fijarAhora } = prepararExamen();
    estado.examen.empezar(examen, INICIO);
    preguntas.slice(0, 7).forEach(({ id }) => {
      estado.examen.responder(id, 'b');
    });
    fijarAhora(new Date(INICIO.getTime() + 105 * UN_MINUTO));
    expect(casos.consultarExamenFinal(PETICION)).toStrictEqual(
      aceptar({ entregado: true, respuestas: 7, sinResponder: 3, corrigiendo: false }),
    );
    const entregado = estado.examen.entregados[0];
    expect(entregado?.preguntas.map(({ resultado }) => resultado)).toStrictEqual([
      ...Array<string>(7).fill('acertada'),
      ...Array<string>(3).fill('fallada'),
    ]);
  });
});

describe('los casos del examen rechazan un dominio que no existe, como enDominio', () => {
  const casos = [
    [
      'consultarOfertaExamenFinal',
      (preparado: Preparado, dominio: string) => preparado.casos.consultarOfertaExamenFinal({ dominio }),
    ],
    [
      'consultarExamenFinal',
      (preparado: Preparado, dominio: string) => preparado.casos.consultarExamenFinal({ dominio }),
    ],
    [
      'responderPreguntaDelExamen',
      (preparado: Preparado, dominio: string) =>
        preparado.casos.responderPreguntaDelExamen({ dominio, pregunta: 'C1', respuesta: 'b' }),
    ],
    [
      'consultarResultadoExamenFinal',
      (preparado: Preparado, dominio: string) => preparado.casos.consultarResultadoExamenFinal({ dominio }),
    ],
    [
      'registrarExamenEntregado',
      (preparado: Preparado, dominio: string) => preparado.casos.registrarExamenEntregado({ dominio, preguntas: [] }),
    ],
  ] as const;

  it.each(casos)(
    '@TARE-2 %s rechaza un dominio sin contenido, igual que enDominio, y no guarda nada',
    (_nombre, caso) => {
      const preparado = prepararExamen();
      const esperado = enDominio(preparado.entorno, 'no-existe', () => aceptar(null));
      expect(esperado.ok).toBe(false);
      expect(caso(preparado, 'no-existe')).toStrictEqual(esperado);
      expect(preparado.entorno.persona.cambios).toBe(0);
    },
  );

  it.each(casos)(
    '@TARE-2 %s rechaza un dominio que no se puede poner en una ruta, igual que enDominio',
    (_nombre, caso) => {
      const preparado = prepararExamen();
      const esperado = enDominio(preparado.entorno, '../fuera', () => aceptar(null));
      expect(esperado.ok).toBe(false);
      expect(caso(preparado, '../fuera')).toStrictEqual(esperado);
    },
  );

  it('@TARE-2 entregarExamenFinal rechaza un dominio que no existe, igual que enDominio', async () => {
    const preparado = prepararExamen();
    const esperado = enDominio(preparado.entorno, 'no-existe', () => aceptar(null));
    expect(await preparado.casos.entregarExamenFinal({ dominio: 'no-existe' })).toStrictEqual(esperado);
  });
});
