import { describe, expect, it } from 'vitest';
import type { DocumentoParaLeer, ObjetivoParaLeer } from '../../../../../src/aplicacion/mate/descarga.ts';
import { FLECHA_DE_VOLVER } from '../../../../../src/interfaz/pantallas/material/cuerpo-de-revision.ts';
import { cuerpoDelDocumento } from '../../../../../src/interfaz/pantallas/material/documento-para-leer.ts';

// El cuerpo de la página «para leer» (MATE-9, @MATE-9.1, @MATE-9.2, @MATE-9.4): una función pura sobre el modelo
// `DocumentoParaLeer`, sin aplicación.

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';
const FUENTE = { documento: 'apuntes.pdf', lugar: 'página 12' };

/** Un objetivo sin ejemplos ni preguntas; cada prueba añade lo suyo. */
function objetivoDe(cambios: Partial<ObjetivoParaLeer> = {}): ObjetivoParaLeer {
  return {
    id: 'O1',
    nombre: 'Fracciones',
    icono: 'limites',
    instruccion: 'Instrucción de O1',
    ejemplos: [],
    preguntas: [],
    ...cambios,
  };
}

/** Un documento sin tareas ni solucionario con estos objetivos. */
function documentoDe(...objetivos: readonly ObjetivoParaLeer[]): DocumentoParaLeer {
  return { dominio: 'ficticio', objetivos, tareas: [], solucionario: { respuestas: [], rubricas: [] } };
}

/** El documento de dos objetivos, con las preguntas numeradas seguidas a través de ellos. */
const DOCUMENTO_CON_PREGUNTAS = documentoDe(
  objetivoDe({
    preguntas: [
      { numero: 1, id: 'I1', enunciado: 'Primera', opciones: ['uno', 'dos'], fuente: FUENTE },
      { numero: 2, id: 'I2', enunciado: 'Segunda' },
    ],
  }),
  objetivoDe({
    id: 'O2',
    nombre: 'Decimales',
    icono: 'derivadas',
    instruccion: 'Instrucción de O2',
    preguntas: [{ numero: 3, id: 'I3', enunciado: 'Tercera' }],
  }),
);

describe('cuerpoDelDocumento: el armazón', () => {
  const cuerpo = cuerpoDelDocumento(documentoDe(objetivoDe()));

  it('@MATE-9.1 es un main sin pestañas con las acciones, volver a Material y guardar como PDF, que no se imprimen', () => {
    expect(cuerpo.startsWith('<main class="pantalla pantalla--sin-pestanas para-leer">')).toBe(true);
    expect(cuerpo.endsWith('</main>')).toBe(true);
    expect(cuerpo).toContain(
      '<div class="para-leer__acciones">' +
        `<a class="boton boton--secundario boton--volver" href="/material">${FLECHA_DE_VOLVER}Volver a Material</a>` +
        '<button class="boton" type="button" data-imprimir>Guardar como PDF</button></div>',
    );
  });

  it('@MATE-9.1 el título es el dominio y «, para leer», justo después de las acciones', () => {
    expect(cuerpo).toContain('</div><h1>ficticio, para leer</h1><section class="para-leer__objetivo"');
  });

  it('el documento sin tareas no pinta su sección, y el solucionario vacío no pinta respuestas ni rúbricas', () => {
    expect(cuerpo).not.toContain('para-leer__tareas');
    expect(cuerpo).toContain('<h2 id="titulo-solucionario">Solucionario</h2></section>');
    expect(cuerpo).not.toContain('<h3>Respuestas</h3>');
    expect(cuerpo).not.toContain('<h3>Rúbricas</h3>');
  });
});

describe('cuerpoDelDocumento: los objetivos', () => {
  it('@MATE-9.1 cada objetivo es su sección con su cabecera y su instrucción, en el orden del documento', () => {
    const cuerpo = cuerpoDelDocumento(DOCUMENTO_CON_PREGUNTAS);
    expect(cuerpo).toContain(
      '<section class="para-leer__objetivo" aria-labelledby="objetivo-O1"><h2 id="objetivo-O1" class="objetivo">',
    );
    expect(cuerpo).toContain('</h2><p class="para-leer__texto">Instrucción de O1</p>');
    expect(cuerpo).toContain('</h2><p class="para-leer__texto">Instrucción de O2</p>');
    expect(cuerpo.indexOf('Fracciones')).toBeLessThan(cuerpo.indexOf('Decimales'));
  });

  it('@PANT-14.1 el título de cada objetivo es su nombre con su icono, escapado, y el id no sale como texto', () => {
    const cuerpo = cuerpoDelDocumento(documentoDe(objetivoDe({ id: 'OBJ-7', nombre: 'Sumar <a> & "b"' })));
    const titulo = /<h2 id="objetivo-OBJ-7"[^>]*>(.*?)<\/h2>/.exec(cuerpo)?.[1];
    expect(titulo).toContain('<span class="objetivo__nombre">Sumar &lt;a&gt; &amp; &quot;b&quot;</span>');
    expect(titulo).toContain('data-icono="limites"');
    expect(titulo?.replace(/<svg[\s\S]*?<\/svg>/, '').replace(/<[^>]*>/g, '')).not.toContain('OBJ-7');
    expect(cuerpo).not.toContain('Objetivo OBJ-7');
  });

  it('sin ejemplos ni preguntas, el objetivo no lleva sus cabeceras', () => {
    const cuerpo = cuerpoDelDocumento(documentoDe(objetivoDe()));
    expect(cuerpo).not.toContain('Ejemplos resueltos');
    expect(cuerpo).not.toContain('<h3>Preguntas</h3>');
  });

  it('los ejemplos resueltos llevan sus pasos en una lista ordenada', () => {
    const cuerpo = cuerpoDelDocumento(
      documentoDe(objetivoDe({ ejemplos: [{ id: 'E1', pasos: ['Paso uno', 'Paso dos'], fuente: FUENTE }] })),
    );
    expect(cuerpo).toContain(
      '<h3>Ejemplos resueltos</h3><article class="para-leer__pieza"><h4>Ejemplo resuelto E1</h4>' +
        '<ol class="para-leer__pasos"><li>Paso uno</li><li>Paso dos</li></ol>' +
        '<p class="para-leer__fuente">Fuente: apuntes.pdf, página 12</p></article>',
    );
  });
});

describe('cuerpoDelDocumento: las preguntas', () => {
  const cuerpo = cuerpoDelDocumento(DOCUMENTO_CON_PREGUNTAS);

  it('@MATE-9.1 cada pregunta lleva su número y los números siguen a través de los objetivos', () => {
    expect(cuerpo).toContain('<h3>Preguntas</h3><ol class="para-leer__preguntas"><li value="1">');
    expect(cuerpo).toContain('<li value="2"><p class="para-leer__enunciado">Segunda</p>');
    expect(cuerpo).toContain('<li value="3"><p class="para-leer__enunciado">Tercera</p></li>');
  });

  it('@MATE-9.1 un ítem de opciones enseña todas sus opciones, sin señalar ninguna', () => {
    expect(cuerpo).toContain(
      '<p class="para-leer__enunciado">Primera</p><ul class="para-leer__opciones"><li>uno</li><li>dos</li></ul>',
    );
    expect(cuerpo).not.toContain('correcta');
    expect(cuerpo).not.toContain('checked');
  });

  it('un ítem sin opciones no lleva lista de opciones', () => {
    expect(cuerpo.match(/para-leer__opciones/g)).toHaveLength(1);
  });

  it('@MATE-9.1 la pregunta no lleva su respuesta: va en el solucionario', () => {
    const conRespuesta: DocumentoParaLeer = {
      ...DOCUMENTO_CON_PREGUNTAS,
      solucionario: {
        respuestas: [{ numero: 1, pregunta: 'I1', respuestas: ['RESPUESTA-SECRETA'], feedback: 'Porque sí' }],
        rubricas: [],
      },
    };
    const enteroPorLeer = cuerpoDelDocumento(conRespuesta);
    const limite = enteroPorLeer.indexOf('para-leer__solucionario');
    expect(enteroPorLeer.slice(0, limite)).not.toContain('RESPUESTA-SECRETA');
    expect(enteroPorLeer.slice(limite)).toContain('RESPUESTA-SECRETA');
  });
});

describe('cuerpoDelDocumento: las fuentes', () => {
  it('@MATE-9.1 una fuente se dice «Fuente: documento, lugar» y sin fuente no sale nada', () => {
    const cuerpo = cuerpoDelDocumento(DOCUMENTO_CON_PREGUNTAS);
    expect(cuerpo).toContain('<p class="para-leer__fuente">Fuente: apuntes.pdf, página 12</p></li>');
    expect(cuerpo.match(/para-leer__fuente/g)).toHaveLength(1);
  });

  it('la fuente de una instrucción, de un ejemplo y de una tarea sale también, sin fragmento', () => {
    const conFragmento = { ...FUENTE, fragmento: 'TEXTO-CITADO' };
    const cuerpo = cuerpoDelDocumento({
      ...documentoDe(
        objetivoDe({ fuente: conFragmento, ejemplos: [{ id: 'E1', pasos: ['P'], fuente: conFragmento }] }),
      ),
      tareas: [{ id: 'T1', enunciado: 'Haz algo', fuente: conFragmento }],
    });
    expect(cuerpo.match(/Fuente: apuntes\.pdf, página 12/g)).toHaveLength(3);
    expect(cuerpo).not.toContain('TEXTO-CITADO');
  });
});

describe('cuerpoDelDocumento: los diagramas', () => {
  it('@MATE-9.4 el diagrama de una instrucción es una imagen que apunta al recurso, no el SVG dentro de la página', () => {
    const cuerpo = cuerpoDelDocumento(documentoDe(objetivoDe({ diagrama: SVG })));
    expect(cuerpo).toContain(
      '<div class="diagrama"><img src="/material/descargar/diagrama?dominio=ficticio&amp;objetivo=O1" ' +
        'alt="Diagrama de la instrucción de Fracciones"></div>',
    );
    expect(cuerpo).not.toContain('<svg xmlns');
  });

  it('@MATE-9.4 el diagrama de un ejemplo lleva además el id del ejemplo', () => {
    const cuerpo = cuerpoDelDocumento(
      documentoDe(objetivoDe({ ejemplos: [{ id: 'E1', pasos: ['P'], diagrama: SVG }] })),
    );
    expect(cuerpo).toContain(
      '<img src="/material/descargar/diagrama?dominio=ficticio&amp;objetivo=O1&amp;ejemplo=E1" ' +
        'alt="Diagrama del ejemplo E1">',
    );
  });

  it('sin diagrama no hay imagen', () => {
    const cuerpo = cuerpoDelDocumento(documentoDe(objetivoDe({ ejemplos: [{ id: 'E1', pasos: ['P'] }] })));
    expect(cuerpo).not.toContain('<img');
    expect(cuerpo).not.toContain('class="diagrama"');
  });

  it('el id del objetivo va codificado en la consulta del diagrama', () => {
    const cuerpo = cuerpoDelDocumento(documentoDe(objetivoDe({ id: 'O 1', diagrama: SVG })));
    expect(cuerpo).toContain('?dominio=ficticio&amp;objetivo=O+1"');
  });
});

describe('cuerpoDelDocumento: las tareas y el solucionario', () => {
  const completo: DocumentoParaLeer = {
    ...DOCUMENTO_CON_PREGUNTAS,
    tareas: [{ id: 'T1', enunciado: 'Demuestra algo' }],
    solucionario: {
      respuestas: [{ numero: 2, pregunta: 'I2', respuestas: ['4', '4,0 m'], feedback: 'Porque suma' }],
      rubricas: [
        {
          tarea: 'T1',
          criterios: [
            {
              criterio: 'Planteamiento',
              niveles: [
                { nivel: 0, descriptor: 'No plantea' },
                { nivel: 1, descriptor: 'Plantea bien' },
              ],
            },
          ],
        },
      ],
    },
  };
  const cuerpo = cuerpoDelDocumento(completo);

  it('@MATE-9.2 las tareas van en su sección, con el enunciado y sin su rúbrica', () => {
    const tareas = cuerpo.slice(cuerpo.indexOf('para-leer__tareas'), cuerpo.indexOf('para-leer__solucionario'));
    expect(tareas).toContain(
      '<h2 id="titulo-tareas">Tareas</h2><ul class="para-leer__lista"><li><h3>Tarea T1</h3>' +
        '<p class="para-leer__enunciado">Demuestra algo</p></li></ul>',
    );
    expect(tareas).not.toContain('Planteamiento');
  });

  it('@MATE-9.2 el solucionario va el último, con todas las respuestas aceptadas bajo el número de su pregunta', () => {
    expect(cuerpo.indexOf('para-leer__objetivo')).toBeLessThan(cuerpo.indexOf('para-leer__tareas'));
    expect(cuerpo.indexOf('para-leer__tareas')).toBeLessThan(cuerpo.indexOf('para-leer__solucionario'));
    expect(cuerpo).toContain(
      '<h3>Respuestas</h3><ol class="para-leer__respuestas"><li value="2">' +
        '<ul class="para-leer__aceptadas"><li>4</li><li>4,0 m</li></ul>' +
        '<p class="para-leer__feedback">Porque suma</p></li></ol>',
    );
  });

  it('@MATE-9.2 las rúbricas llevan cada criterio con sus niveles', () => {
    expect(cuerpo).toContain(
      '<h3>Rúbricas</h3><ul class="para-leer__lista"><li><h4>Tarea T1</h4><ul class="para-leer__criterios">' +
        '<li><strong>Planteamiento</strong><ul><li>Nivel 0: No plantea</li><li>Nivel 1: Plantea bien</li></ul></li>' +
        '</ul></li></ul>',
    );
  });
});

describe('cuerpoDelDocumento: el escape', () => {
  it('escapa todo texto de fuera: el dominio, los enunciados, las opciones, las respuestas y las rúbricas', () => {
    const malo = '<b>"x" & \'y\'</b>';
    const escapado = '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;';
    const cuerpo = cuerpoDelDocumento({
      dominio: malo,
      objetivos: [
        objetivoDe({
          id: malo,
          instruccion: malo,
          fuente: { documento: malo, lugar: malo },
          ejemplos: [{ id: malo, pasos: [malo] }],
          preguntas: [{ numero: 1, id: 'I1', enunciado: malo, opciones: [malo] }],
        }),
      ],
      tareas: [{ id: malo, enunciado: malo }],
      solucionario: {
        respuestas: [{ numero: 1, pregunta: 'I1', respuestas: [malo], feedback: malo }],
        rubricas: [{ tarea: malo, criterios: [{ criterio: malo, niveles: [{ nivel: 0, descriptor: malo }] }] }],
      },
    });
    expect(cuerpo).not.toContain('<b>');
    expect(cuerpo).not.toContain('"x"');
    expect(cuerpo).toContain(`<h1>${escapado}, para leer</h1>`);
    expect(cuerpo).toContain(`<li>${escapado}</li>`);
    expect(cuerpo).toContain(`Fuente: ${escapado}, ${escapado}`);
    expect(cuerpo).toContain(`<strong>${escapado}</strong>`);
    expect(cuerpo).toContain(`Nivel 0: ${escapado}`);
  });
});
