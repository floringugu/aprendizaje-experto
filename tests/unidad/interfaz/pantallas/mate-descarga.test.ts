import { describe, expect, it } from 'vitest';
import { aceptar, rechazar, rechazarElCampo, rechazarPorCausa } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { DocumentoParaLeer, TarjetasParaAnki } from '../../../../src/aplicacion/mate/descarga.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-descarga.ts';
import { cuerpoDelDocumento } from '../../../../src/interfaz/pantallas/material/documento-para-leer.ts';
import { ficheroDeAnki } from '../../../../src/interfaz/pantallas/material/fichero-de-anki.ts';
import {
  RUTA_DE_DESCARGAR,
  RUTA_DEL_DIAGRAMA_DE_DESCARGA,
  RUTA_DEL_FICHERO_DE_ANKI,
} from '../../../../src/interfaz/pantallas/material/vista-descarga.ts';
import type { PeticionDePantalla, Recurso } from '../../../../src/interfaz/render/pantalla-web.ts';
import { conCasos, paginaSincrona, peticionEmparejada } from './peticion-de-prueba.ts';

// La descarga de lo aprobado de un dominio (MATE-9): cómo la pantalla pide a la aplicación el documento y las tarjetas y
// los sirve. El HTML y el texto los prueban `material/documento-para-leer.test.ts` y `material/fichero-de-anki.test.ts`;
// la lógica de lo aprobado, `tests/unidad/aplicacion/mate/descarga-de-contenido.test.ts`.

const SVG_DEL_OBJETIVO = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';
const SVG_DEL_EJEMPLO = '<svg xmlns="http://www.w3.org/2000/svg"><rect width="2" height="2"/></svg>';
const MOTIVO_PENDIENTE = 'Se puede descargar después del diagnóstico';

/** Un documento con un objetivo con diagrama y dos ejemplos, uno con diagrama y otro sin él, y otro objetivo sin diagrama. */
const DOCUMENTO: DocumentoParaLeer = {
  dominio: 'ficticio',
  objetivos: [
    {
      id: 'O1',
      nombre: 'Fracciones',
      icono: 'limites',
      instruccion: 'Instrucción de O1',
      diagrama: SVG_DEL_OBJETIVO,
      ejemplos: [
        { id: 'E1', pasos: ['P1'], diagrama: SVG_DEL_EJEMPLO },
        { id: 'E2', pasos: ['P1'] },
      ],
      preguntas: [],
    },
    {
      id: 'O2',
      nombre: 'Decimales',
      icono: 'derivadas',
      instruccion: 'Instrucción de O2',
      ejemplos: [],
      preguntas: [],
    },
  ],
  tareas: [],
  solucionario: { respuestas: [], rubricas: [] },
};

const TARJETAS: TarjetasParaAnki = {
  dominio: 'ficticio',
  tarjetas: [
    {
      item: 'I1',
      delante: { enunciado: 'Pregunta' },
      detras: { respuestas: ['Respuesta'], feedback: 'Feedback' },
      etiqueta: 'ficticio::O1',
    },
  ],
};

/** La petición con los casos de descarga que dan este documento y estas tarjetas, y que anotan el dominio que reciben. */
function peticionConDescarga(consultados: string[] = []): PeticionDePantalla {
  return conCasos(peticionEmparejada(), {
    descargarParaLeer: ({ dominio }) => {
      consultados.push(dominio);
      return aceptar(DOCUMENTO);
    },
    descargarParaAnki: ({ dominio }) => {
      consultados.push(dominio);
      return aceptar(TARJETAS);
    },
  });
}

/** La petición cuyos casos de descarga rechazan con este motivo. */
function peticionQueRechaza(rechazo: Resultado<never>): PeticionDePantalla {
  return conCasos(peticionEmparejada(), { descargarParaLeer: () => rechazo, descargarParaAnki: () => rechazo });
}

function pedirPagina(peticion: PeticionDePantalla, consulta: string) {
  return paginaSincrona(pantalla, { ...peticion, parametros: new URLSearchParams(consulta) });
}

/** El recurso de esa ruta de la pantalla para `GET <ruta>?<consulta>`; falla si la pantalla no lo tiene. */
function pedirRecurso(ruta: string, peticion: PeticionDePantalla, consulta: string): Resultado<Recurso> {
  const recurso = pantalla.recursos?.[ruta];
  if (recurso === undefined) {
    throw new Error(`La pantalla no tiene el recurso ${ruta}`);
  }
  return recurso({ ...peticion, parametros: new URLSearchParams(consulta) });
}

describe('la pantalla de descarga: rutas', () => {
  it('va en /material/descargar y tiene los recursos del fichero de Anki y del diagrama', () => {
    expect(pantalla.ruta).toBe(RUTA_DE_DESCARGAR);
    expect(Object.keys(pantalla.recursos ?? {}).sort()).toStrictEqual(
      [RUTA_DEL_DIAGRAMA_DE_DESCARGA, RUTA_DEL_FICHERO_DE_ANKI].sort(),
    );
  });
});

describe('GET /material/descargar?dominio=<dominio>', () => {
  it('@MATE-9.1 es el documento para leer con el título «<dominio>, para leer» y sin pestaña', () => {
    expect(pedirPagina(peticionConDescarga(), 'dominio=ficticio')).toStrictEqual(
      aceptar({ titulo: 'ficticio, para leer', cuerpo: cuerpoDelDocumento(DOCUMENTO) }),
    );
  });

  it('el título sale del dominio del documento, no del de la consulta', () => {
    const pagina = pedirPagina(peticionConDescarga(), 'dominio=otro');
    expect(pagina.ok && pagina.valor.titulo).toBe('ficticio, para leer');
  });

  it('pide a la aplicación el documento del dominio de la consulta, y sin dominio pide el vacío', () => {
    const consultados: string[] = [];
    pedirPagina(peticionConDescarga(consultados), 'dominio=ficticio');
    pedirPagina(peticionConDescarga(consultados), '');
    expect(consultados).toStrictEqual(['ficticio', '']);
  });

  it('@MATE-9.13 si la aplicación rechaza, devuelve su rechazo, sin página', () => {
    const rechazo = rechazarPorCausa('diagnostico_pendiente', MOTIVO_PENDIENTE);
    expect(pedirPagina(peticionQueRechaza(rechazo), 'dominio=ficticio')).toStrictEqual(rechazo);
  });

  it('@MATE-9.13 con la aplicación de verdad, un dominio sin el diagnóstico terminado se rechaza', () => {
    expect(pedirPagina(peticionEmparejada(), 'dominio=ficticio')).toMatchObject({
      ok: false,
      causa: 'diagnostico_pendiente',
      motivo: MOTIVO_PENDIENTE,
    });
  });

  it('con un dominio que no vale, la aplicación de verdad rechaza por el campo dominio', () => {
    expect(pedirPagina(peticionEmparejada(), 'dominio=../x')).toMatchObject({ ok: false, campo: 'dominio' });
  });
});

describe('GET /material/descargar/anki?dominio=<dominio>', () => {
  it('@MATE-9.9 es el fichero de Anki como texto, adjunto con el nombre «<dominio>-anki.txt»', () => {
    expect(pedirRecurso(RUTA_DEL_FICHERO_DE_ANKI, peticionConDescarga(), 'dominio=ficticio')).toStrictEqual(
      aceptar({
        tipo: 'text/plain; charset=utf-8',
        cuerpo: ficheroDeAnki(TARJETAS),
        adjunto: 'ficticio-anki.txt',
      }),
    );
  });

  it('el nombre del adjunto sale del dominio de la consulta y se pide ese dominio a la aplicación', () => {
    const consultados: string[] = [];
    const recurso = pedirRecurso(RUTA_DEL_FICHERO_DE_ANKI, peticionConDescarga(consultados), 'dominio=otro_dominio-2');
    expect(recurso.ok && recurso.valor.adjunto).toBe('otro_dominio-2-anki.txt');
    expect(consultados).toStrictEqual(['otro_dominio-2']);
  });

  it('@MATE-9.13 si la aplicación rechaza, devuelve su rechazo, sin fichero', () => {
    const rechazo = rechazarElCampo('dominio', 'El dominio no vale.');
    expect(pedirRecurso(RUTA_DEL_FICHERO_DE_ANKI, peticionQueRechaza(rechazo), 'dominio=x')).toStrictEqual(rechazo);
  });

  it('@MATE-9.13 con la aplicación de verdad, un dominio sin el diagnóstico terminado se rechaza', () => {
    expect(pedirRecurso(RUTA_DEL_FICHERO_DE_ANKI, peticionEmparejada(), 'dominio=ficticio')).toMatchObject({
      ok: false,
      causa: 'diagnostico_pendiente',
    });
  });
});

describe('GET /material/descargar/diagrama?dominio=&objetivo=[&ejemplo=]', () => {
  const diagrama = (consulta: string) => pedirRecurso(RUTA_DEL_DIAGRAMA_DE_DESCARGA, peticionConDescarga(), consulta);

  it('@MATE-9.4 sin ejemplo es el SVG de la instrucción del objetivo, como imagen SVG', () => {
    expect(diagrama('dominio=ficticio&objetivo=O1')).toStrictEqual(
      aceptar({ tipo: 'image/svg+xml', cuerpo: SVG_DEL_OBJETIVO }),
    );
  });

  it('@MATE-9.4 con ejemplo es el SVG de ese ejemplo del objetivo, no el de la instrucción', () => {
    expect(diagrama('dominio=ficticio&objetivo=O1&ejemplo=E1')).toStrictEqual(
      aceptar({ tipo: 'image/svg+xml', cuerpo: SVG_DEL_EJEMPLO }),
    );
  });

  it('el diagrama no es un adjunto: el navegador lo muestra', () => {
    const recurso = diagrama('dominio=ficticio&objetivo=O1');
    expect(recurso.ok && recurso.valor).not.toHaveProperty('adjunto');
  });

  it('un objetivo sin diagrama, un ejemplo sin diagrama y los que no existen son «No hay diagrama.»', () => {
    const sinDiagrama = rechazar('No hay diagrama.');
    expect(diagrama('dominio=ficticio&objetivo=O2')).toStrictEqual(sinDiagrama);
    expect(diagrama('dominio=ficticio&objetivo=O1&ejemplo=E2')).toStrictEqual(sinDiagrama);
    expect(diagrama('dominio=ficticio&objetivo=O1&ejemplo=E9')).toStrictEqual(sinDiagrama);
    expect(diagrama('dominio=ficticio&objetivo=O9')).toStrictEqual(sinDiagrama);
    expect(diagrama('dominio=ficticio')).toStrictEqual(sinDiagrama);
  });

  it('el ejemplo se busca en el objetivo pedido: el E1 de otro objetivo no cuenta', () => {
    expect(diagrama('dominio=ficticio&objetivo=O2&ejemplo=E1')).toStrictEqual(rechazar('No hay diagrama.'));
  });

  it('@MATE-9.13 si la aplicación rechaza, devuelve su rechazo y no «No hay diagrama.»', () => {
    const rechazo = rechazarPorCausa('diagnostico_pendiente', MOTIVO_PENDIENTE);
    expect(
      pedirRecurso(RUTA_DEL_DIAGRAMA_DE_DESCARGA, peticionQueRechaza(rechazo), 'dominio=ficticio&objetivo=O1'),
    ).toStrictEqual(rechazo);
  });
});
