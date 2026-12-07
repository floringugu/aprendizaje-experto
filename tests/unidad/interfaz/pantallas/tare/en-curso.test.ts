import { describe, expect, it } from 'vitest';
import type { ExamenPresentado } from '../../../../../src/aplicacion/tare/examen-final.ts';
import { cuerpoEnCurso, terminaEn } from '../../../../../src/interfaz/pantallas/tare/en-curso.ts';

// La vista del examen en curso (TARE-2.1, TARE-2.10): una pregunta por página, con el tiempo que queda.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';
const EMPEZADO = '2026-12-07T10:00:00.000Z';

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

function examen(empezadoEn = EMPEZADO): ExamenPresentado {
  return {
    preguntas: [
      { id: 'p1', objetivo: 'Oferta', tipo: 'cerrada', enunciado: 'Primera', opciones: ['Elástica', 'Inelástica'] },
      { id: 'p2', objetivo: 'Elasticidad', tipo: 'abierta', enunciado: 'Segunda', opciones: [] },
      { id: 'p3', objetivo: 'Competencia', tipo: 'cerrada', enunciado: 'Tercera', opciones: ['a', 'b', 'c'] },
    ],
    modelos: [],
    duracion: { minutos: 90, origen: 'ia', preguntas: 3 },
    empezadoEn,
  };
}

function vista(n: number, respuesta?: string, ex: ExamenPresentado = examen()): string {
  const ahora = new Date('2026-12-07T10:17:20.000Z');
  // Con `exactOptionalPropertyTypes`, sin respuesta la clave no va, en vez de ir con `undefined`.
  const guardada = respuesta === undefined ? {} : { respuesta };
  return cuerpoEnCurso({ dominio: 'Micro 1', examen: ex, n, ahora, ...guardada });
}

describe('terminaEn', () => {
  it('suma la duración al inicio y da ISO 8601 (TARE-2.10)', () => {
    expect(terminaEn(examen())).toBe('2026-12-07T11:30:00.000Z');
  });

  it('con un `empezadoEn` ilegible lo devuelve tal cual (TARE-2.10)', () => {
    expect(terminaEn(examen('no es una fecha'))).toBe('no es una fecha');
  });
});

describe('cuerpoEnCurso: cabecera, reloj y progreso', () => {
  const html = vista(2);

  it('va en el marco «Examen final» con la equis que sale a Hoy (TARE-2.1)', () => {
    expect(html).toContain('<h1 class="titulo-barra">Examen final</h1>');
    expect(html).toContain('href="/" aria-label="Salir del examen: el tiempo sigue contando"');
  });

  it('el reloj trae el valor del momento y el instante final para el navegador (TARE-2.10)', () => {
    expect(html).toContain(
      '<p class="tiempo" role="timer" aria-label="Tiempo que queda"><span class="tiempo__nombre">Tiempo que queda</span>',
    );
    expect(html).toContain('<time class="tiempo__valor" data-termina="2026-12-07T11:30:00.000Z">1:12:40</time>');
  });

  it('el progreso tiene un segmento por pregunta y llenos los n primeros (TARE-2.1)', () => {
    expect(html).toContain('<ol class="fichas__progreso" aria-hidden="true">');
    expect(cuenta(html, '<li class="fichas__segmento')).toBe(3);
    expect(cuenta(html, 'fichas__segmento--lleno')).toBe(2);
  });
});

describe('cuerpoEnCurso: una cerrada', () => {
  it('el formulario guarda en /examen/responder con los campos ocultos (TARE-2.1)', () => {
    const html = vista(1);
    expect(html).toContain('<form class="pregunta" id="pregunta-actual" method="post" action="/examen/responder">');
    expect(html).toContain('<input type="hidden" name="dominio" value="Micro 1">');
    expect(html).toContain('<input type="hidden" name="pregunta" value="p1">');
    expect(html).toContain('<input type="hidden" name="n" value="1">');
  });

  it('enseña la etiqueta, el enunciado y una opción por radio (TARE-2.1)', () => {
    const html = vista(1);
    expect(html).toContain('<p class="etiqueta texto-suave">Pregunta 1 de 3 · Oferta</p>');
    expect(html).toContain('<h2 class="enunciado">Primera</h2>');
    expect(html).toContain('<legend class="etiqueta">Elige una respuesta</legend>');
    expect(cuenta(html, 'type="radio" name="respuesta"')).toBe(2);
    expect(html).toContain(
      '<li><label class="opcion"><input type="radio" name="respuesta" value="Elástica">' +
        '<span class="opcion__marca" aria-hidden="true"></span>Elástica</label></li>',
    );
  });

  it('sin respuesta guardada no marca ninguna opción (TARE-2.1)', () => {
    expect(cuenta(vista(1), ' checked')).toBe(0);
  });

  it('con respuesta guardada marca solo la opción igual a ella (TARE-2.1)', () => {
    const html = vista(1, 'Inelástica');
    expect(cuenta(html, ' checked')).toBe(1);
    expect(html).toContain('value="Inelástica" checked>');
  });

  it('una respuesta guardada que no es ninguna opción no marca nada (TARE-2.1)', () => {
    expect(cuenta(vista(1, 'otra'), ' checked')).toBe(0);
  });

  it('no lleva cuadro de texto (TARE-2.1)', () => {
    expect(vista(1)).not.toContain('<textarea');
  });
});

describe('cuerpoEnCurso: una abierta', () => {
  it('lleva « · abierta» en la etiqueta y un cuadro de texto, sin radios (TARE-2.1)', () => {
    const html = vista(2);
    expect(html).toContain('<p class="etiqueta texto-suave">Pregunta 2 de 3 · Elasticidad · abierta</p>');
    expect(html).toContain(
      '<div class="campo"><label for="respuesta-abierta">Tu respuesta</label>' +
        '<textarea id="respuesta-abierta" name="respuesta" rows="8"></textarea></div>',
    );
    expect(html).not.toContain('type="radio"');
  });

  it('pone dentro del cuadro la respuesta guardada, escapada (TARE-2.1)', () => {
    const html = vista(2, `x ${HOSTIL}`);
    expect(html).toContain(`rows="8">x ${HOSTIL_ESCAPADO}</textarea>`);
    expect(html).not.toContain(HOSTIL);
  });
});

describe('cuerpoEnCurso: el pie y la entrega', () => {
  it('en la primera pregunta no hay «Anterior» y sí «Siguiente» (TARE-2.1)', () => {
    const html = vista(1);
    expect(html).not.toContain('Anterior');
    expect(html).toContain('<button type="submit" name="va" value="siguiente" class="boton">Siguiente</button>');
  });

  it('en una pregunta del medio hay los dos botones, «Anterior» primero (TARE-2.1)', () => {
    const html = vista(2);
    const anterior =
      '<button type="submit" name="va" value="anterior" class="boton boton--secundario">Anterior</button>';
    const siguiente = '<button type="submit" name="va" value="siguiente" class="boton">Siguiente</button>';
    expect(html).toContain(`<div class="fichas__pie">${anterior}${siguiente}</div>`);
  });

  it('en la última no hay «Siguiente» y sí «Anterior» (TARE-2.1)', () => {
    const html = vista(3);
    expect(html).not.toContain('Siguiente');
    expect(html).toContain('value="anterior" class="boton boton--secundario">Anterior</button>');
  });

  it('«Entregar el examen» va fuera del formulario y lo envía con `form` (TARE-2.1)', () => {
    const html = vista(2);
    const entregar =
      '<button type="submit" form="pregunta-actual" formaction="/examen/entregar" ' +
      'class="boton boton--secundario boton--ancho">Entregar el examen</button>';
    expect(html.indexOf('</form>')).toBeLessThan(html.indexOf(entregar));
    expect(html).toContain(
      '<p class="texto-suave">El tiempo sigue contando aunque salgas de la aplicación. Al acabarse, se entrega lo que haya.</p>',
    );
  });
});

describe('cuerpoEnCurso: bordes', () => {
  it('una n por debajo de 1 se lleva a la primera (TARE-2.1)', () => {
    const html = vista(0);
    expect(html).toContain('Pregunta 1 de 3');
    expect(html).toContain('<input type="hidden" name="n" value="1">');
  });

  it('una n por encima del total se lleva a la última (TARE-2.1)', () => {
    const html = vista(99);
    expect(html).toContain('Pregunta 3 de 3');
    expect(cuenta(html, 'fichas__segmento--lleno')).toBe(3);
  });

  it('una n que no es un número se lleva a la primera (TARE-2.1)', () => {
    expect(vista(Number.NaN)).toContain('Pregunta 1 de 3');
  });

  it('sin preguntas saca solo la cabecera y el tiempo (TARE-2.1)', () => {
    const html = vista(1, undefined, { ...examen(), preguntas: [] });
    expect(html).toContain('<h1 class="titulo-barra">Examen final</h1>');
    expect(html).toContain('<time class="tiempo__valor"');
    expect(html).not.toContain('<form');
    expect(html).not.toContain('Entregar el examen');
  });

  it('escapa el dominio, el objetivo, el enunciado, la opción y el id (TARE-2.1)', () => {
    const peligrosa: ExamenPresentado = {
      ...examen(),
      preguntas: [{ id: HOSTIL, objetivo: HOSTIL, tipo: 'cerrada', enunciado: HOSTIL, opciones: [HOSTIL] }],
    };
    const html = cuerpoEnCurso({ dominio: HOSTIL, examen: peligrosa, n: 1, ahora: new Date(EMPEZADO) });
    expect(html).not.toContain(HOSTIL);
    expect(cuenta(html, HOSTIL_ESCAPADO)).toBe(6);
  });
});
