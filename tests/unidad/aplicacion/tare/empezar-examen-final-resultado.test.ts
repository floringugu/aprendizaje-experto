import { describe, expect, it } from 'vitest';
import { enDominio } from '../../../../src/aplicacion/comun/estado.ts';
import { aceptar, rechazar, rechazarPorCausa } from '../../../../src/aplicacion/comun/resultado.ts';
import { empezarExamenFinal } from '../../../../src/aplicacion/tare/escribir-examen.ts';
import type { PreguntaCorregida } from '../../../../src/dominio/tare/examen-final.ts';
import { abierta, cerrada, conDuracionDeLaIa, conPreguntas, examenValido } from '../../dominio/tare/examen-auxiliar.ts';
import {
  DOMINIO,
  INICIO,
  UN_MINUTO,
  anadirPdf,
  dominarTodos,
  modeloReconocido,
  prepararExamen,
  type Preparado,
} from './preparacion-examen.ts';

// Qué pasa al empezar el examen según lo que responde la IA y el estado de la persona (pasos 1 a 3 y 6 a 8 de
// `empezarExamenFinal`; los pasos 4 y 5, lo que se le pide a la IA, están en `empezar-examen-final-peticion.test.ts`).

const PETICION = { dominio: DOMINIO };
const SIN_RESPUESTA_DE_IA = new Error('La IA no responde');

/** Todos los objetivos dominados y una IA que escribe un examen válido. */
function listoParaEmpezar(): Preparado {
  const preparado = prepararExamen();
  dominarTodos(preparado.estado);
  preparado.ia.respuestaExamen = examenValido();
  return preparado;
}

/** Que la IA no haya llegado a trabajar: ni reconoció exámenes ni escribió ninguno. */
function laIaNoTrabajo({ ia }: Preparado): void {
  expect(ia.reconocimientos).toHaveLength(0);
  expect(ia.peticiones).toHaveLength(0);
}

/** Lo que se guarda de la persona al dominar todos los objetivos, y nada más: lo que hay justo antes de empezar. */
function cambiosAlDominarTodos(): number {
  const preparado = prepararExamen();
  dominarTodos(preparado.estado);
  return preparado.entorno.persona.cambios;
}

/** Que no haya examen en curso ni entregado y que lo que se guarda siga como estaba antes de empezar. */
function sinCambios({ estado, entorno }: Preparado): void {
  expect(estado.examen.enCurso).toBeUndefined();
  expect(estado.examen.entregados).toHaveLength(0);
  expect(entorno.persona.cambios).toBe(cambiosAlDominarTodos());
}

function preguntaEntregada(id: string, enunciado: string): PreguntaCorregida {
  return { id, objetivo: 'O1', tipo: 'cerrada', enunciado, respuesta: 'a', resultado: 'fallada' };
}

describe('lo que impide empezar el examen', () => {
  it('@TARE-2 un dominio que no existe o no vale se rechaza igual que en enDominio, sin llamar a la IA', async () => {
    const preparado = listoParaEmpezar();
    for (const dominio of ['no-existe', '../fuera']) {
      const esperado = enDominio(preparado.entorno, dominio, () => aceptar(null));
      expect(esperado.ok).toBe(false);
      expect(await empezarExamenFinal(preparado.entorno, { dominio })).toStrictEqual(esperado);
    }
    laIaNoTrabajo(preparado);
  });

  it('@TARE-2.1 sin todos los objetivos dominados se rechaza con el motivo, sin llamar a la IA', async () => {
    const preparado = prepararExamen();
    ['O1', 'O2'].forEach((objetivo) => {
      preparado.estado.avance.cambiarDominado({ fecha: INICIO, objetivo, dominado: true, acierto: 0.9 });
    });
    expect(await empezarExamenFinal(preparado.entorno, PETICION)).toStrictEqual(
      rechazar('El examen final aparece al dominar todos los objetivos del dominio.'),
    );
    laIaNoTrabajo(preparado);
    expect(preparado.estado.examen.cambios).toBe(0);
  });

  it('@TARE-2.1 con otro examen en curso se rechaza con el motivo, sin llamar a la IA ni tocar el que hay', async () => {
    const preparado = listoParaEmpezar();
    preparado.estado.examen.empezar(
      { modelos: [], duracion: { minutos: 90, propuesta_por_la_ia: true }, preguntas: [] },
      INICIO,
    );
    const enCurso = preparado.estado.examen.enCurso;
    expect(await empezarExamenFinal(preparado.entorno, PETICION)).toStrictEqual(
      rechazar('Ya hay un examen final en curso: termínalo antes de empezar otro.'),
    );
    laIaNoTrabajo(preparado);
    expect(preparado.estado.examen.enCurso).toBe(enCurso);
  });

  it('@TARE-2.1 sin IA configurada se rechaza con la causa `sin_ia`', async () => {
    const preparado = listoParaEmpezar();
    preparado.quitarLaIa();
    expect(await empezarExamenFinal(preparado.entorno, PETICION)).toStrictEqual(
      rechazarPorCausa('sin_ia', 'Para escribir el examen final hay que configurar una IA en Ajustes.'),
    );
    sinCambios(preparado);
  });

  it('@TARE-2.1 sin IA y sin todos dominados, manda el motivo de los objetivos: se comprueba antes', async () => {
    const preparado = prepararExamen();
    preparado.quitarLaIa();
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado).toStrictEqual(rechazar('El examen final aparece al dominar todos los objetivos del dominio.'));
  });

  it('@TARE-2.1 sin IA y con un examen en curso, manda el motivo del examen en curso: se comprueba antes', async () => {
    const preparado = listoParaEmpezar();
    preparado.quitarLaIa();
    preparado.estado.examen.empezar(
      { modelos: [], duracion: { minutos: 90, propuesta_por_la_ia: true }, preguntas: [] },
      INICIO,
    );
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado).toStrictEqual(rechazar('Ya hay un examen final en curso: termínalo antes de empezar otro.'));
  });

  it('@TARE-2.5 si la IA no halla modelos en internet (null) no hay examen y se ofrece subir uno al material', async () => {
    const preparado = listoParaEmpezar();
    preparado.ia.respuestaExamen = null;
    expect(await empezarExamenFinal(preparado.entorno, PETICION)).toStrictEqual(
      aceptar({ presentado: false, faltas: [{ codigo: 'sin_modelos' }], ofrece: 'subir_examen_al_material' }),
    );
    sinCambios(preparado);
  });
});

describe('un examen de la IA que no cumple', () => {
  /** Lo que da empezar con ese examen: las faltas y la oferta, sin examen en curso. */
  async function faltasDe(respuestaExamen: unknown) {
    const preparado = listoParaEmpezar();
    preparado.ia.respuestaExamen = respuestaExamen;
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    sinCambios(preparado);
    return { resultado, preparado };
  }

  it('@TARE-2.7 un objetivo sin pregunta se señala y se ofrece pedirlo otra vez', async () => {
    const sinO3 = conPreguntas(cerrada('C1', 'O1'), cerrada('C2', 'O2'), abierta('A1', 'O1'));
    const { resultado } = await faltasDe(sinO3);
    expect(resultado).toStrictEqual(
      aceptar({
        presentado: false,
        faltas: [{ codigo: 'sin_pregunta_de_objetivo', objetivo: 'O3' }],
        ofrece: 'pedirlo_otra_vez',
      }),
    );
  });

  it('@TARE-3.3 una pregunta con el enunciado de un ítem del contenido se señala, aunque cambien mayúsculas y espacios', async () => {
    const repetida = conPreguntas(
      cerrada('C1', 'O1', { enunciado: '  ENUNCIADO  de   I1 ' }),
      cerrada('C2', 'O2'),
      cerrada('C3', 'O3'),
      abierta('A1', 'O1'),
    );
    const { resultado } = await faltasDe(repetida);
    expect(resultado).toStrictEqual(
      aceptar({
        presentado: false,
        faltas: [{ codigo: 'repite_enunciado_del_contenido', pregunta: 'C1' }],
        ofrece: 'pedirlo_otra_vez',
      }),
    );
  });

  it('@TARE-3.3 una pregunta con el enunciado de un examen ya entregado se señala por separado', async () => {
    const preparado = listoParaEmpezar();
    preparado.estado.examen.registrar({
      entregadoEn: INICIO,
      preguntas: [preguntaEntregada('X1', 'Enunciado de C2')],
    });
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado).toStrictEqual(
      aceptar({
        presentado: false,
        faltas: [{ codigo: 'repite_enunciado_de_examen_anterior', pregunta: 'C2', examenDel: '2026-03-02' }],
        ofrece: 'pedirlo_otra_vez',
      }),
    );
    expect(preparado.estado.examen.enCurso).toBeUndefined();
    expect(preparado.estado.examen.entregados).toHaveLength(1);
  });

  it('@TARE-2.7 un examen que no tiene el formato se rechaza con `formato_no_valido` y se ofrece pedirlo otra vez', async () => {
    const { resultado } = await faltasDe({});
    expect(resultado).toStrictEqual(
      aceptar({
        presentado: false,
        faltas: [{ codigo: 'formato_no_valido' }, { codigo: 'sin_duracion' }],
        ofrece: 'pedirlo_otra_vez',
      }),
    );
  });

  it('@TARE-2.7 con un examen que no cumple no se guarda nada aunque haya modelos en el material', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'parcial-2024.pdf');
    preparado.ia.reconocidos = [modeloReconocido('parcial-2024.pdf')];
    preparado.ia.respuestaExamen = { modelos: 'no' };
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado.ok && resultado.valor.presentado).toBe(false);
    sinCambios(preparado);
  });
});

describe('un examen que cumple', () => {
  it('@TARE-2.6 se presenta sin las respuestas y empieza a contar desde ahora', async () => {
    const preparado = listoParaEmpezar();
    expect(await empezarExamenFinal(preparado.entorno, PETICION)).toStrictEqual(
      aceptar({
        presentado: true,
        examen: {
          preguntas: [
            { id: 'C1', objetivo: 'O1', tipo: 'cerrada', enunciado: 'Enunciado de C1', opciones: ['a', 'b', 'c'] },
            { id: 'C2', objetivo: 'O2', tipo: 'cerrada', enunciado: 'Enunciado de C2', opciones: ['a', 'b', 'c'] },
            { id: 'C3', objetivo: 'O3', tipo: 'cerrada', enunciado: 'Enunciado de C3', opciones: ['a', 'b', 'c'] },
            { id: 'A1', objetivo: 'O1', tipo: 'abierta', enunciado: 'Enunciado de A1', opciones: [] },
          ],
          modelos: [{ documento: 'parcial-2024.pdf' }],
          duracion: { minutos: 90, origen: 'modelo', documento: 'parcial-2024.pdf' },
          empezadoEn: '2026-03-02T10:00:00.000Z',
        },
      }),
    );
  });

  it('@TARE-2.6 el examen queda en curso, sin respuestas, y es un cambio más de lo que se guarda', async () => {
    const preparado = listoParaEmpezar();
    const antes = preparado.estado.examen.cambios;
    await empezarExamenFinal(preparado.entorno, PETICION);
    const { enCurso } = preparado.estado.examen;
    expect(enCurso?.empezadoEn).toStrictEqual(INICIO);
    expect(enCurso?.examen.preguntas.map(({ id }) => id)).toStrictEqual(['C1', 'C2', 'C3', 'A1']);
    expect(enCurso?.respuestas.size).toBe(0);
    expect(preparado.estado.examen.cambios).toBe(antes + 1);
  });

  it('@TARE-2.6 las preguntas no pasan por el borrador ni por la revisión: los ficheros quedan como estaban', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'parcial-2024.pdf');
    preparado.ia.reconocidos = [modeloReconocido('parcial-2024.pdf')];
    const antes = new Map(preparado.contenidos);
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.contenidos).toStrictEqual(antes);
  });

  it('@TARE-2.8 la duración de un examen que sale de un modelo dice de qué documento', async () => {
    const preparado = listoParaEmpezar();
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado.ok && resultado.valor.presentado && resultado.valor.examen.duracion).toStrictEqual({
      minutos: 90,
      origen: 'modelo',
      documento: 'parcial-2024.pdf',
    });
  });

  it('@TARE-2.9 la duración propuesta por la IA dice cuántas preguntas tiene el examen', async () => {
    const preparado = listoParaEmpezar();
    preparado.ia.respuestaExamen = conDuracionDeLaIa({});
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado.ok && resultado.valor.presentado && resultado.valor.examen.duracion).toStrictEqual({
      minutos: 60,
      origen: 'ia',
      preguntas: 4,
    });
  });

  it('@TARE-2.10 el tiempo cuenta desde que la IA entrega el examen, no desde que se pidió', async () => {
    const preparado = listoParaEmpezar();
    const entrega = new Date(INICIO.getTime() + 5 * UN_MINUTO);
    // La IA tarda cinco minutos en escribirlo: la persona no los pierde.
    preparado.ia.alEscribir = () => {
      preparado.fijarAhora(entrega);
    };
    const resultado = await empezarExamenFinal(preparado.entorno, PETICION);
    expect(resultado.ok && resultado.valor.presentado && resultado.valor.examen.empezadoEn).toBe(entrega.toISOString());
    expect(preparado.estado.examen.enCurso?.empezadoEn).toStrictEqual(entrega);
  });
});

describe('cuando la IA rechaza su promesa', () => {
  it('@TARE-2.7 si falla al escribir el examen, la promesa se rechaza con el mismo error y no cambia nada', async () => {
    const preparado = listoParaEmpezar();
    preparado.ia.rechazoAlEscribir = SIN_RESPUESTA_DE_IA;
    await expect(empezarExamenFinal(preparado.entorno, PETICION)).rejects.toBe(SIN_RESPUESTA_DE_IA);
    sinCambios(preparado);
  });

  it('@TARE-2.3 si falla al reconocer los exámenes, la promesa se rechaza con el mismo error y no escribe nada', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'parcial-2024.pdf');
    preparado.ia.rechazoAlReconocer = SIN_RESPUESTA_DE_IA;
    await expect(empezarExamenFinal(preparado.entorno, PETICION)).rejects.toBe(SIN_RESPUESTA_DE_IA);
    expect(preparado.ia.peticiones).toHaveLength(0);
    sinCambios(preparado);
  });
});
