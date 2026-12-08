import { describe, expect, it } from 'vitest';
import type {
  CorreccionDeTarea,
  CriterioDeTareaCorregido,
  TareaPresentada,
} from '../../../../../src/aplicacion/tare/tareas.ts';
import {
  cuerpoDeCorreccionDeTarea,
  rutaDeLaCorreccionDeTarea,
} from '../../../../../src/interfaz/pantallas/tare/tarea-correccion.ts';
import { HOSTIL, HOSTIL_ESCAPADO } from '../tare-de-prueba.ts';

// La vista de la corrección de una tarea, un criterio por ficha y sin nota en conjunto (TARE-1.7 a TARE-1.10).

const TAREA: TareaPresentada = {
  tarea: 'T3',
  enunciado: 'Escribe una recomendación breve.',
  rubrica: [
    {
      criterio: 'Planteamiento',
      niveles: [
        { nivel: 0, descriptor: 'no identifica' },
        { nivel: 2, descriptor: 'lo identifica y elige bien' },
        { nivel: 1, descriptor: 'lo identifica' },
      ],
    },
    {
      criterio: 'Elasticidad',
      niveles: [
        { nivel: 0, descriptor: 'no la usa' },
        { nivel: 3, descriptor: 'la interpreta' },
      ],
    },
    {
      criterio: 'Datos',
      niveles: [
        { nivel: 0, descriptor: 'no usa datos' },
        { nivel: 1, descriptor: 'usa datos' },
      ],
    },
  ],
  pideAutoevaluacion: false,
};

function criterio(cambios: Partial<CriterioDeTareaCorregido> = {}): CriterioDeTareaCorregido {
  return {
    criterio: 'Planteamiento',
    nivel: 1,
    notaDudosa: false,
    descriptorNivel: 'lo identifica',
    descriptorNivelMaximo: 'lo identifica y elige bien',
    justificacion: 'Lo identifica pero elige mal.',
    notas: [1, 1, 1],
    ...cambios,
  };
}

const DUDOSO = criterio({
  criterio: 'Elasticidad',
  nivel: undefined,
  notaDudosa: true,
  descriptorNivel: undefined,
  descriptorNivelMaximo: 'la interpreta',
  justificacion: undefined,
  notas: [0, 3, 1],
});

const TRES = [criterio(), DUDOSO, criterio({ criterio: 'Datos', nivel: 1, descriptorNivelMaximo: 'usa datos' })];

function correccion(
  criterios: readonly CriterioDeTareaCorregido[] = TRES,
  referencia = 'La referencia.',
): CorreccionDeTarea {
  return {
    tarea: 'T3',
    criterios,
    respuestaDeReferencia: referencia,
    avisos: ['la_nota_de_la_ia_puede_tener_errores'],
  };
}

interface Cambios {
  readonly dominio?: string;
  readonly tarea?: TareaPresentada;
  readonly trabajo?: string | null;
  readonly correccion?: CorreccionDeTarea;
  readonly criterio?: number;
}

function vista(numero: number, cambios: Cambios = {}): string {
  const trabajo = cambios.trabajo === undefined ? 'Mi trabajo' : cambios.trabajo;
  return cuerpoDeCorreccionDeTarea({
    dominio: cambios.dominio ?? 'Micro 1',
    tarea: cambios.tarea ?? TAREA,
    ...(trabajo === null ? {} : { trabajo }),
    correccion: cambios.correccion ?? correccion(),
    criterio: cambios.criterio ?? numero,
  });
}

const ENLACE = '/tarea/correccion?dominio=Micro%201&amp;tarea=T3&amp;criterio=';

describe('rutaDeLaCorreccionDeTarea', () => {
  it('@TARE-1.9 lleva el dominio, la tarea y el criterio, codificados', () => {
    expect(rutaDeLaCorreccionDeTarea('Micro 1', 'T3', 2)).toBe(
      '/tarea/correccion?dominio=Micro%201&tarea=T3&criterio=2',
    );
    expect(rutaDeLaCorreccionDeTarea('A&B', 'x#y', 1)).toBe('/tarea/correccion?dominio=A%26B&tarea=x%23y&criterio=1');
  });
});

describe('cuerpoDeCorreccionDeTarea: el marco y la tarea', () => {
  const html = vista(1);

  it('@TARE-1.9 va en el marco «Corrección de la T3» con la vuelta a las tareas', () => {
    expect(html).toContain('<h1 class="titulo-barra">Corrección de la T3</h1>');
    expect(html).toContain('href="/tareas?dominio=Micro%201" aria-label="Volver a las tareas"');
  });

  it('@TARE-1.9 dice el dominio y la tarea, el enunciado y el trabajo entregado', () => {
    expect(html).toContain(
      '<section class="bloque" aria-labelledby="titulo-tarea">' +
        '<p class="etiqueta texto-suave" id="titulo-tarea">Micro 1 · tarea T3</p>' +
        '<p>Escribe una recomendación breve.</p>' +
        '<blockquote class="cita cita--respuesta"><p>Tu trabajo</p><p>Mi trabajo</p></blockquote></section>',
    );
  });

  it('@TARE-1.9 sin trabajo (un reinicio lo borró) no hay cita', () => {
    const sinTrabajo = vista(1, { trabajo: null });

    expect(sinTrabajo).not.toContain('Tu trabajo');
    expect(sinTrabajo).not.toContain('<blockquote class="cita cita--respuesta"><p>Tu trabajo');
    expect(sinTrabajo).toContain('<p>Escribe una recomendación breve.</p></section>');
  });

  it('@TARE-1.9 avisa de que la nota de la IA puede tener errores', () => {
    expect(html).toContain('<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>');
  });

  it('@TARE-1.10 no dice acertada, fallada ni nota en conjunto con cifras', () => {
    expect(html).not.toMatch(/acertada|fallada|aprobado/i);
  });
});

describe('cuerpoDeCorreccionDeTarea: la ficha de un criterio', () => {
  it('@TARE-1.9 el primer criterio: progreso, ficha con los tres datos, «Siguiente» y sin «Anterior»', () => {
    const html = vista(1);

    expect(html).toContain(
      '<ol class="fichas__progreso" aria-hidden="true"><li class="fichas__segmento fichas__segmento--lleno"></li>' +
        '<li class="fichas__segmento"></li><li class="fichas__segmento"></li></ol>',
    );
    expect(html).toContain('<article class="ficha" aria-label="Criterio 1 de 3">');
    expect(html).toContain('<p class="etiqueta texto-suave">Criterio 1 de 3</p>');
    expect(html).toContain('<p class="ficha__texto">Planteamiento</p>');
    expect(html).toContain(
      '<div class="cambio"><div class="dato"><p class="dato__nombre">Tu nivel</p>' +
        '<p><span class="marca">Nivel 1</span></p><p>lo identifica</p></div></div>',
    );
    expect(html).toContain(
      '<div class="cambio"><div class="dato"><p class="dato__nombre">El nivel más alto</p>' +
        '<p><span class="marca marca--hecho">Nivel 2</span></p><p>lo identifica y elige bien</p></div></div>',
    );
    expect(html).toContain(
      '<div class="cambio"><div class="dato"><p class="dato__nombre">Por qué</p><p>Lo identifica pero elige mal.</p></div></div>',
    );
    expect(html).toContain(`<a class="boton" href="${ENLACE}2">Siguiente</a>`);
    expect(html).not.toContain('Anterior');
    expect(html).not.toContain('fichas__final');
  });

  it('@TARE-1.9 un criterio intermedio lleva «Anterior» y «Siguiente», y el progreso llega hasta él', () => {
    const html = vista(2, { correccion: correccion([criterio(), criterio(), criterio()]) });

    expect(html).toContain('<article class="ficha" aria-label="Criterio 2 de 3">');
    expect(html).toContain(`<a class="boton boton--secundario" href="${ENLACE}1">Anterior</a>`);
    expect(html).toContain(`<a class="boton" href="${ENLACE}3">Siguiente</a>`);
    expect(html.split('fichas__segmento--lleno').length - 1).toBe(2);
    expect(html).not.toContain('fichas__final');
  });

  it('@TARE-1.9 el último criterio lleva «Anterior», la referencia y el cierre sin nota, y no «Siguiente»', () => {
    const html = vista(3);

    expect(html).toContain(`<a class="boton boton--secundario" href="${ENLACE}2">Anterior</a>`);
    expect(html).not.toContain('Siguiente');
    expect(html).toContain(
      '<div class="fichas__final"><section class="bloque bloque--cielo" aria-labelledby="titulo-referencia">' +
        '<h2 id="titulo-referencia">La respuesta de referencia</h2>' +
        '<blockquote class="cita cita--respuesta"><p>La referencia.</p></blockquote></section>',
    );
    expect(html).toContain(
      '<section class="bloque" aria-labelledby="titulo-sin-nota"><h2 id="titulo-sin-nota">La tarea T3</h2>' +
        '<p>La corrección no tiene una nota en conjunto: es una ayuda para mejorar. No cuenta para tu dominio, tu ayuda ni tu fase.</p>' +
        '<a class="boton boton--ancho" href="/tareas?dominio=Micro%201">Ver las tareas practicadas</a></section></div>',
    );
  });

  it('@TARE-1.9 sin respuesta de referencia, el último criterio no lleva su sección', () => {
    const html = vista(3, { correccion: correccion(TRES, '') });

    expect(html).not.toContain('titulo-referencia');
    expect(html).toContain('titulo-sin-nota');
  });

  it('@TARE-1.9 un criterio que no es entero va al primero', () => {
    for (const raro of [1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(vista(raro)).toContain('aria-label="Criterio 1 de 3"');
    }
  });

  it('@TARE-1.9 un criterio fuera de rango va al borde', () => {
    expect(vista(0)).toContain('aria-label="Criterio 1 de 3"');
    expect(vista(-4)).toContain('aria-label="Criterio 1 de 3"');
    expect(vista(9)).toContain('aria-label="Criterio 3 de 3"');
  });

  it('@TARE-1.9 con un solo criterio no hay «Anterior» ni «Siguiente», solo el cierre', () => {
    const html = vista(1, { correccion: correccion([criterio()]) });

    expect(html).toContain('aria-label="Criterio 1 de 1"');
    expect(html).not.toContain('Anterior');
    expect(html).not.toContain('Siguiente');
    expect(html).toContain('fichas__final');
  });
});

describe('cuerpoDeCorreccionDeTarea: el nivel más alto', () => {
  it('@TARE-1.9 sale del nivel de mayor número de la rúbrica, aunque no sea el último de la lista', () => {
    // «Planteamiento» tiene los niveles 0, 2 y 1: el más alto es el 2.
    expect(vista(1)).toContain('<span class="marca marca--hecho">Nivel 2</span>');
  });

  it('@TARE-1.9 si el nivel de la persona es el más alto, se repite con el mismo número', () => {
    const html = vista(1, {
      correccion: correccion([criterio({ nivel: 2, descriptorNivel: 'lo identifica y elige bien' })]),
    });

    expect(html).toContain('<p><span class="marca">Nivel 2</span></p>');
    expect(html).toContain('<p><span class="marca marca--hecho">Nivel 2</span></p>');
  });

  it('@TARE-1.9 si el criterio no está en la rúbrica, «El nivel más alto» sale sin marca', () => {
    const html = vista(1, { correccion: correccion([criterio({ criterio: 'Otro' })]) });

    expect(html).toContain('<p class="dato__nombre">El nivel más alto</p><p>lo identifica y elige bien</p>');
    expect(html).not.toContain('marca--hecho');
  });

  it('@TARE-1.9 si el criterio está en la rúbrica sin niveles, tampoco lleva marca', () => {
    const tarea: TareaPresentada = { ...TAREA, rubrica: [{ criterio: 'Planteamiento', niveles: [] }] };
    const html = vista(1, { tarea });

    expect(html).not.toContain('marca--hecho');
    expect(html).not.toContain('Infinity');
  });

  it('@TARE-1.9 sin nivel en un criterio que no es dudoso, «Tu nivel» sale sin marca', () => {
    const html = vista(1, { correccion: correccion([criterio({ nivel: undefined })]) });

    expect(html).toContain('<p class="dato__nombre">Tu nivel</p><p>lo identifica</p>');
  });
});

describe('cuerpoDeCorreccionDeTarea: la nota dudosa', () => {
  const html = vista(2);

  it('@TARE-1.8 enseña el aviso y el motivo, sin nivel de la persona ni «Por qué»', () => {
    expect(html).toContain(
      '<p class="ficha__texto">Elasticidad</p><p><span class="marca marca--aviso">Nota dudosa</span></p>',
    );
    expect(html).toContain(
      '<p>La IA corrigió este criterio tres veces y sus notas se separan más de un nivel, así que no te enseña ningún nivel.</p>',
    );
    expect(html).not.toContain('Tu nivel');
    expect(html).not.toContain('Por qué');
  });

  it('@TARE-1.8 enseña un solo dato, «Lo que pide el nivel más alto», sin marca', () => {
    expect(html).toContain(
      '<div class="cambio"><div class="dato"><p class="dato__nombre">Lo que pide el nivel más alto</p>' +
        '<p>la interpreta</p></div></div></article>',
    );
    expect(html.split('<div class="cambio">').length - 1).toBe(1);
    expect(html).not.toContain('<span class="marca">Nivel');
    expect(html).not.toContain('marca--hecho');
  });
});

describe('cuerpoDeCorreccionDeTarea: el escapado', () => {
  it('escapa todo dato dinámico de la ficha', () => {
    const hostil = criterio({
      criterio: HOSTIL,
      descriptorNivel: HOSTIL,
      descriptorNivelMaximo: HOSTIL,
      justificacion: HOSTIL,
    });
    const tarea: TareaPresentada = { ...TAREA, tarea: HOSTIL, enunciado: HOSTIL };
    const html = vista(1, { dominio: HOSTIL, tarea, trabajo: HOSTIL, correccion: correccion([hostil], HOSTIL) });

    expect(html).not.toContain(HOSTIL);
    expect(html).toContain(`<p class="ficha__texto">${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(
      `<p class="dato__nombre">Tu nivel</p><p><span class="marca">Nivel 1</span></p><p>${HOSTIL_ESCAPADO}</p>`,
    );
    expect(html).toContain(`<p class="dato__nombre">El nivel más alto</p><p>${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(`<p class="dato__nombre">Por qué</p><p>${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(`<p>Tu trabajo</p><p>${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(
      `<p class="etiqueta texto-suave" id="titulo-tarea">${HOSTIL_ESCAPADO} · tarea ${HOSTIL_ESCAPADO}</p>`,
    );
    expect(html).toContain(`<h2 id="titulo-sin-nota">La tarea ${HOSTIL_ESCAPADO}</h2>`);
    expect(html).toContain(`<blockquote class="cita cita--respuesta"><p>${HOSTIL_ESCAPADO}</p></blockquote></section>`);
  });

  it('escapa la nota dudosa hostil y los enlaces con el dominio y la tarea hostiles', () => {
    const codificado = encodeURIComponent(HOSTIL).replaceAll("'", '&#39;');
    const dudoso = { ...DUDOSO, criterio: HOSTIL, descriptorNivelMaximo: HOSTIL };
    const tarea: TareaPresentada = { ...TAREA, tarea: HOSTIL };
    const html = vista(2, { dominio: HOSTIL, tarea, correccion: correccion([criterio(), dudoso, criterio()]) });

    expect(html).not.toContain(HOSTIL);
    expect(html).toContain(`<p>${HOSTIL_ESCAPADO}</p></div></div></article>`);
    expect(html).toContain(`href="/tarea/correccion?dominio=${codificado}&amp;tarea=${codificado}&amp;criterio=3"`);
    expect(html).toContain(`href="/tarea/correccion?dominio=${codificado}&amp;tarea=${codificado}&amp;criterio=1"`);
  });
});
