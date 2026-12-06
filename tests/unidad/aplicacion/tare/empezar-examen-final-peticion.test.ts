import { describe, expect, it } from 'vitest';
import { empezarExamenFinal } from '../../../../src/aplicacion/tare/escribir-examen.ts';
import type { PreguntaCorregida } from '../../../../src/dominio/tare/examen-final.ts';
import { examenValido } from '../../dominio/tare/examen-auxiliar.ts';
import {
  DOMINIO,
  INICIO,
  anadirPaginaWeb,
  anadirPdf,
  dominarTodos,
  lecturaDelPdf,
  modeloReconocido,
  prepararExamen,
  type Preparado,
} from './preparacion-examen.ts';

// Lo que la aplicación le pide a la IA al empezar el examen (pasos 4 y 5 de `empezarExamenFinal`).

const PETICION = { dominio: DOMINIO };
const URL_DEL_EXAMEN = 'https://ejemplo.es/examen';

/** Todos los objetivos dominados y una IA que escribe un examen válido, para ver solo lo que se le pide. */
function listoParaEmpezar(): Preparado {
  const preparado = prepararExamen();
  dominarTodos(preparado.estado);
  preparado.ia.respuestaExamen = examenValido();
  return preparado;
}

/** Una pregunta de un examen ya entregado, con su enunciado «Enunciado de <id>». */
function preguntaEntregada(id: string): PreguntaCorregida {
  return {
    id,
    objetivo: 'O1',
    tipo: 'cerrada',
    enunciado: `Enunciado de ${id}`,
    respuesta: 'a',
    resultado: 'fallada',
  };
}

/** La ruta, en los ficheros, que acaba como `final`. */
function rutaQueAcabaEn(preparado: Preparado, final: string): string {
  const ruta = [...preparado.contenidos.keys()].find((candidata) => candidata.endsWith(final));
  if (ruta === undefined) {
    throw new Error(`No hay ningún fichero que acabe en ${final}`);
  }
  return ruta;
}

describe('los documentos que lee la IA para reconocer los exámenes', () => {
  it('@TARE-2.3 le da cada documento del material, en el orden del índice: el PDF como `pdf` y la página web como `texto`', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'parcial-2024.pdf');
    anadirPaginaWeb(preparado.ficheros, URL_DEL_EXAMEN, ['Primera parte', 'Segunda parte']);
    anadirPdf(preparado.ficheros, 'final-2023.pdf');
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.reconocimientos).toStrictEqual([
      [
        lecturaDelPdf('parcial-2024.pdf'),
        { documento: URL_DEL_EXAMEN, texto: 'Primera parte\nSegunda parte' },
        lecturaDelPdf('final-2023.pdf'),
      ],
    ]);
  });

  it('@TARE-2.3 un documento cuyo fichero ya no está se salta, y los demás se leen', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'perdido.pdf');
    anadirPaginaWeb(preparado.ficheros, URL_DEL_EXAMEN, ['Texto de la página']);
    anadirPdf(preparado.ficheros, 'final-2023.pdf');
    preparado.contenidos.delete(rutaQueAcabaEn(preparado, 'originales/perdido.pdf'));
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.reconocimientos).toStrictEqual([
      [{ documento: URL_DEL_EXAMEN, texto: 'Texto de la página' }, lecturaDelPdf('final-2023.pdf')],
    ]);
  });

  it('@TARE-2.3 una página web sin su texto guardado también se salta', async () => {
    const preparado = listoParaEmpezar();
    anadirPaginaWeb(preparado.ficheros, URL_DEL_EXAMEN, ['Texto de la página']);
    anadirPdf(preparado.ficheros, 'final-2023.pdf');
    preparado.contenidos.delete(rutaQueAcabaEn(preparado, 'web-1.texto.json'));
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.reconocimientos).toStrictEqual([[lecturaDelPdf('final-2023.pdf')]]);
  });

  it('@TARE-2.4 sin documentos en el material no se le pregunta a la IA qué exámenes hay', async () => {
    const preparado = listoParaEmpezar();
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.reconocimientos).toHaveLength(0);
    expect(preparado.ia.peticiones).toHaveLength(1);
  });

  it('@TARE-2.4 con todos los documentos ilegibles tampoco se le pregunta', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'perdido.pdf');
    preparado.contenidos.delete(rutaQueAcabaEn(preparado, 'originales/perdido.pdf'));
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.reconocimientos).toHaveLength(0);
    expect(preparado.ia.peticiones[0]?.puedeBuscarEnInternet).toBe(true);
  });
});

describe('los modelos y la búsqueda en internet', () => {
  it('@TARE-2.3 los modelos que reconoce la IA van en su orden, con la lectura de cada uno en el mismo orden', async () => {
    const preparado = listoParaEmpezar();
    ['a.pdf', 'b.pdf', 'c.pdf'].forEach((nombre) => {
      anadirPdf(preparado.ficheros, nombre);
    });
    preparado.ia.reconocidos = [modeloReconocido('c.pdf'), modeloReconocido('a.pdf')];
    await empezarExamenFinal(preparado.entorno, PETICION);
    const [peticion] = preparado.ia.peticiones;
    expect(peticion?.modelos).toStrictEqual([modeloReconocido('c.pdf'), modeloReconocido('a.pdf')]);
    expect(peticion?.documentosDeLosModelos).toStrictEqual([lecturaDelPdf('c.pdf'), lecturaDelPdf('a.pdf')]);
  });

  it('@TARE-2.3 con algún modelo en el material la IA no busca en internet', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'parcial-2024.pdf');
    preparado.ia.reconocidos = [modeloReconocido('parcial-2024.pdf')];
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.peticiones[0]?.puedeBuscarEnInternet).toBe(false);
  });

  it('@TARE-2.4 con documentos pero ningún examen entre ellos, la IA busca modelos en internet', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'apuntes.pdf');
    preparado.ia.reconocidos = [];
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.reconocimientos).toHaveLength(1);
    expect(preparado.ia.peticiones[0]).toMatchObject({
      modelos: [],
      documentosDeLosModelos: [],
      puedeBuscarEnInternet: true,
    });
  });

  it('@TARE-2.3 un modelo que la IA cita sin ser de ningún documento que se le dio no cuenta', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'parcial-2024.pdf');
    preparado.ia.reconocidos = [modeloReconocido('inventado.pdf'), modeloReconocido('parcial-2024.pdf')];
    await empezarExamenFinal(preparado.entorno, PETICION);
    const [peticion] = preparado.ia.peticiones;
    expect(peticion?.modelos).toStrictEqual([modeloReconocido('parcial-2024.pdf')]);
    expect(peticion?.documentosDeLosModelos).toStrictEqual([lecturaDelPdf('parcial-2024.pdf')]);
  });

  it('@TARE-2.4 si el único modelo que cita la IA es inventado, es como no tener ninguno y busca en internet', async () => {
    const preparado = listoParaEmpezar();
    anadirPdf(preparado.ficheros, 'parcial-2024.pdf');
    preparado.ia.reconocidos = [modeloReconocido('inventado.pdf')];
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.peticiones[0]).toMatchObject({ modelos: [], puedeBuscarEnInternet: true });
  });
});

describe('los objetivos y los enunciados que ya vio la persona', () => {
  it('@TARE-2.6 los objetivos van con su instrucción, en el orden del contenido', async () => {
    const preparado = listoParaEmpezar();
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.peticiones[0]?.objetivos).toStrictEqual([
      { id: 'O1', instruccion: 'Instrucción de O1' },
      { id: 'O2', instruccion: 'Instrucción de O2' },
      { id: 'O3', instruccion: 'Instrucción de O3' },
    ]);
  });

  it('@TARE-3.3 sin exámenes entregados, los enunciados vistos son los de los ítems del contenido', async () => {
    const preparado = listoParaEmpezar();
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.peticiones[0]?.enunciadosVistos).toStrictEqual([
      'Enunciado de I1',
      'Enunciado de I2',
      'Enunciado de I3',
      'Enunciado de I4',
    ]);
  });

  it('@TARE-3.3 tras los del contenido van los de los exámenes entregados, por orden de entrega y de pregunta', async () => {
    const preparado = listoParaEmpezar();
    preparado.estado.examen.registrar({ entregadoEn: INICIO, preguntas: ['X1', 'X2'].map(preguntaEntregada) });
    preparado.estado.examen.registrar({ entregadoEn: INICIO, preguntas: [preguntaEntregada('Y1')] });
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.peticiones[0]?.enunciadosVistos).toStrictEqual([
      'Enunciado de I1',
      'Enunciado de I2',
      'Enunciado de I3',
      'Enunciado de I4',
      'Enunciado de X1',
      'Enunciado de X2',
      'Enunciado de Y1',
    ]);
  });

  it('@TARE-3.3 pide el examen una sola vez por llamada', async () => {
    const preparado = listoParaEmpezar();
    await empezarExamenFinal(preparado.entorno, PETICION);
    expect(preparado.ia.peticiones).toHaveLength(1);
  });
});
