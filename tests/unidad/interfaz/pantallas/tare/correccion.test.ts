import { describe, expect, it } from 'vitest';
import type { CorreccionDelExamen, ResultadoDelExamen } from '../../../../../src/aplicacion/tare/examen-final.ts';
import { cuerpoDeCorreccion, rutaDeLaCorreccion } from '../../../../../src/interfaz/pantallas/tare/correccion.ts';

// La vista de la corrección de una pregunta abierta, un criterio por ficha (TARE-4.3, TARE-4.5).

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';
const NOTA_DUDOSA = 'Nota dudosa: no cuenta para el aprobado';

type PreguntaDeResultado = ResultadoDelExamen['preguntas'][number];
type Criterio = CorreccionDelExamen['criterios'][number];

function criterio(nombre: string, nivel: number, nivelQueBasta?: number): Criterio {
  return {
    criterio: nombre,
    nivel,
    ...(nivelQueBasta === undefined ? {} : { nivelQueBasta }),
    descriptorNivel: `descriptor ${nombre}`,
    descriptorNivelMaximo: `máximo ${nombre}`,
    justificacion: `porque ${nombre}`,
    notas: [nivel, nivel, nivel],
  };
}

function resultadoCon(resultado: PreguntaDeResultado['resultado']): ResultadoDelExamen {
  return {
    corrigiendo: false,
    aprobado: false,
    acierto: { acertadas: 1, cuentan: 2 },
    aciertoParaAprobar: 85,
    preguntas: [
      { id: 'p1', objetivo: 'Oferta', tipo: 'cerrada', resultado: 'acertada', respondida: true },
      { id: 'p2', objetivo: 'Elasticidad', tipo: 'abierta', resultado, respondida: true },
    ],
    objetivosFallados: [],
  };
}

function correccion(
  resultado: CorreccionDelExamen['resultado'],
  criterios: readonly Criterio[],
  notaDudosa = false,
): CorreccionDelExamen {
  return {
    pregunta: 'p2',
    enunciado: 'Enunciado de la segunda',
    respuesta: 'Respuesta de la persona',
    criterios,
    resultado,
    avisos: ['la_nota_de_la_ia_puede_tener_errores'],
    notaDudosa,
  };
}

const TRES = [criterio('Argumento', 1), criterio('Teoría', 2), criterio('Claridad', 2)];

function vista(
  numero: number,
  corr: CorreccionDelExamen = correccion('fallada', TRES),
  res: ResultadoDelExamen = resultadoCon('fallada'),
): string {
  return cuerpoDeCorreccion({ dominio: 'Micro 1', resultado: res, pregunta: 'p2', correccion: corr, criterio: numero });
}

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

const ENLACE = '/examen/correccion?dominio=Micro%201&amp;pregunta=p2&amp;criterio=';

describe('rutaDeLaCorreccion', () => {
  it('lleva el dominio, la pregunta y el criterio, codificados (TARE-4.5)', () => {
    expect(rutaDeLaCorreccion('Micro 1', 'p2', 3)).toBe('/examen/correccion?dominio=Micro%201&pregunta=p2&criterio=3');
    expect(rutaDeLaCorreccion('A&B', 'x#y', 1)).toBe('/examen/correccion?dominio=A%26B&pregunta=x%23y&criterio=1');
  });
});

describe('cuerpoDeCorreccion: el marco y la pregunta', () => {
  const html = vista(1);

  it('va en el marco «Corrección de la P2» con la equis «Volver al resultado» (TARE-4.5)', () => {
    expect(html).toContain('<h1 class="titulo-barra">Corrección de la P2</h1>');
    expect(html).toContain('href="/examen/resultado?dominio=Micro%201" aria-label="Volver al resultado"');
  });

  it('dice la etiqueta, el objetivo y que es abierta (TARE-4.5)', () => {
    expect(html).toContain(
      '<section class="bloque" aria-labelledby="titulo-pregunta">' +
        '<p class="etiqueta texto-suave" id="titulo-pregunta">P2 · Elasticidad · abierta</p><p class="enunciado">',
    );
  });

  it('avisa de que la nota de la IA puede tener errores (TARE-4.5)', () => {
    expect(html).toContain('<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>');
  });

  it('sin nota dudosa, no lleva el bloque de nota dudosa (TARE-4.3)', () => {
    expect(html).not.toContain('titulo-dudosa');
    expect(html).not.toContain(NOTA_DUDOSA);
  });

  it('no lleva estilos en línea (TARE-4.5)', () => {
    expect(html).not.toContain('style=');
  });
});

describe('cuerpoDeCorreccion: la ficha del primer criterio', () => {
  const html = vista(1);

  it('es una sola ficha con su posición y su texto (TARE-4.5)', () => {
    expect(cuenta(html, '<article class="ficha"')).toBe(1);
    expect(html).toContain('<article class="ficha" aria-label="Criterio 1 de 3">');
    expect(html).toContain('<p class="etiqueta texto-suave">Criterio 1 de 3</p>');
    expect(html).toContain('<p class="ficha__texto">Argumento</p>');
  });

  it('enseña el nivel con su descriptor, el descriptor del más alto y la justificación (TARE-4.5)', () => {
    expect(html).toContain(
      '<div class="cambio"><div class="dato"><p class="dato__nombre">Tu nivel</p>' +
        '<p><span class="marca">Nivel 1</span></p><p>descriptor Argumento</p></div></div>',
    );
    expect(html).toContain(
      '<div class="cambio"><div class="dato"><p class="dato__nombre">El nivel más alto</p><p>máximo Argumento</p></div></div>',
    );
    expect(html).toContain(
      '<div class="cambio"><div class="dato"><p class="dato__nombre">Por qué</p><p>porque Argumento</p></div></div>',
    );
  });

  it('el nivel más alto sale sin marca ni número, y «Tu nivel» sin color de acierto ni de fallo (TARE-4.5)', () => {
    expect(html).not.toContain('marca--hecho">Nivel');
    expect(html).not.toContain('marca--fallo">Nivel');
    expect(cuenta(html, '<span class="marca">Nivel')).toBe(1);
  });

  it('la barra de progreso tiene un segmento por criterio, lleno el primero (TARE-4.5)', () => {
    expect(html).toContain(
      '<ol class="fichas__progreso" aria-hidden="true"><li class="fichas__segmento fichas__segmento--lleno"></li>' +
        '<li class="fichas__segmento"></li><li class="fichas__segmento"></li></ol>',
    );
  });

  it('el pie solo tiene «Siguiente», con el enlace escapado al segundo criterio (TARE-4.5)', () => {
    expect(html).toContain(`<div class="fichas__pie"><a class="boton" href="${ENLACE}2">Siguiente</a></div>`);
    expect(html).not.toContain('Anterior');
    expect(html).not.toContain('fichas__final');
  });
});

describe('cuerpoDeCorreccion: un criterio del medio', () => {
  const html = vista(2);

  it('enseña ese criterio y llena los dos primeros segmentos (TARE-4.5)', () => {
    expect(html).toContain('<article class="ficha" aria-label="Criterio 2 de 3">');
    expect(html).toContain('<p class="ficha__texto">Teoría</p>');
    expect(html).toContain(
      '<li class="fichas__segmento fichas__segmento--lleno"></li>'.repeat(2) + '<li class="fichas__segmento"></li>',
    );
  });

  it('el pie tiene «Anterior» y «Siguiente» (TARE-4.5)', () => {
    expect(html).toContain(
      `<div class="fichas__pie"><a class="boton boton--secundario" href="${ENLACE}1">Anterior</a>` +
        `<a class="boton" href="${ENLACE}3">Siguiente</a></div>`,
    );
  });
});

describe('cuerpoDeCorreccion: el último criterio', () => {
  const html = vista(3);

  it('tiene «Anterior» y, en lugar de «Siguiente», el bloque final melocotón con la marca de la pregunta (TARE-4.5)', () => {
    expect(html).toContain(
      `<a class="boton boton--secundario" href="${ENLACE}2">Anterior</a><div class="fichas__final">`,
    );
    expect(html).not.toContain('Siguiente');
    expect(html).toContain('<section class="bloque bloque--melocoton" aria-labelledby="titulo-resultado">');
    expect(html).toContain(
      '<div class="fila"><h2 id="titulo-resultado">La P2</h2><span class="marca marca--fallo">Fallada</span></div>',
    );
  });

  it('el bloque final vuelve al resultado con un botón ancho (TARE-4.5)', () => {
    expect(html).toContain(
      '<a class="boton boton--ancho" href="/examen/resultado?dominio=Micro%201">Volver al resultado</a></section></div></div>',
    );
  });

  it('llena todos los segmentos (TARE-4.5)', () => {
    expect(cuenta(html, 'fichas__segmento--lleno')).toBe(3);
  });

  it('con la pregunta acertada, el bloque final es menta con «Acertada» (TARE-4.5)', () => {
    const acertada = vista(3, correccion('acertada', TRES), resultadoCon('acertada'));
    expect(acertada).toContain('<section class="bloque bloque--menta" aria-labelledby="titulo-resultado">');
    expect(acertada).toContain('<span class="marca marca--hecho">Acertada</span>');
  });
});

describe('cuerpoDeCorreccion: un solo criterio', () => {
  it('no tiene «Anterior» ni «Siguiente»: va directo al bloque final (TARE-4.5)', () => {
    const html = vista(1, correccion('fallada', [criterio('Argumento', 1)]));
    expect(html).toContain('<article class="ficha" aria-label="Criterio 1 de 1">');
    expect(html).not.toContain('Anterior');
    expect(html).not.toContain('Siguiente');
    expect(html).toContain('<div class="fichas__pie"><div class="fichas__final">');
  });
});

describe('cuerpoDeCorreccion: criterio fuera de rango', () => {
  it('uno por debajo de 1 o que no es un entero lleva al primero (TARE-4.5)', () => {
    for (const fuera of [0, -4, 1.5, Number.NaN]) {
      expect(vista(fuera)).toContain('aria-label="Criterio 1 de 3"');
    }
  });

  it('uno por encima del último lleva al último (TARE-4.5)', () => {
    const html = vista(9);
    expect(html).toContain('aria-label="Criterio 3 de 3"');
    expect(html).toContain('fichas__final');
  });
});

describe('cuerpoDeCorreccion: nota dudosa', () => {
  const dudosa = correccion('dudosa', [criterio('Argumento', 1)], true);
  const html = vista(1, dudosa, resultadoCon('dudosa'));

  it('abre con el bloque limón que explica que no cuenta ni como acertada ni como fallada (TARE-4.3)', () => {
    expect(html).toContain('<section class="bloque bloque--limon" aria-labelledby="titulo-dudosa">');
    expect(html).toContain(`<h2 id="titulo-dudosa">${NOTA_DUDOSA}</h2>`);
    expect(html).toContain(
      '<p>La IA corrigió esta pregunta tres veces y en un criterio sus notas se separan más de un nivel. ' +
        'No cuenta ni como acertada ni como fallada.</p>',
    );
    expect(html.indexOf('titulo-dudosa')).toBeLessThan(html.indexOf('titulo-pregunta'));
  });

  it('la ficha lleva la marca de aviso y llama al primer dato «Nivel que quedó (la nota del medio)» (TARE-4.3)', () => {
    expect(html).toContain(
      `<p class="ficha__texto">Argumento</p><p><span class="marca marca--aviso">${NOTA_DUDOSA}</span></p>`,
    );
    expect(html).toContain('<p class="dato__nombre">Nivel que quedó (la nota del medio)</p>');
    expect(html).not.toContain('<p class="dato__nombre">Tu nivel</p>');
  });

  it('«Nivel que quedó…» lleva el color del nivel que basta y el final no da motivo de falla (TARE-4.3)', () => {
    const corto = correccion('dudosa', [{ ...criterio('Argumento', 1), nivelQueBasta: 2 }], true);
    const conBasta = vista(1, corto, resultadoCon('dudosa'));
    expect(conBasta).toContain('<span class="marca marca--fallo">Nivel 1</span>');
    expect(conBasta).not.toContain('Está fallada porque');
  });

  it('el bloque final es limón, con la marca de nota dudosa de la pregunta (TARE-4.3)', () => {
    expect(html).toContain('<section class="bloque bloque--limon" aria-labelledby="titulo-resultado">');
    expect(html).toContain(`<span class="marca marca--aviso">${NOTA_DUDOSA}</span></div>`);
  });
});

describe('cuerpoDeCorreccion: pregunta que espera a la IA o sin criterios', () => {
  it('con `corrigiendo`, no hay fichas: «Corrigiendo…» y el enlace de vuelta (TARE-2.10)', () => {
    const html = vista(1, correccion('corrigiendo', TRES), resultadoCon('corrigiendo'));
    expect(html).toContain(
      '<p role="status">Corrigiendo…</p><a class="boton boton--ancho" href="/examen/resultado?dominio=Micro%201">Volver al resultado</a>',
    );
    expect(html).not.toContain('class="fichas"');
    expect(html).not.toContain('<article');
    expect(html).toContain('<p class="bucle__aviso" role="note">');
  });

  it('sin criterios, también (TARE-4.5)', () => {
    const html = vista(1, correccion('fallada', []));
    expect(html).toContain('<p role="status">Corrigiendo…</p>');
    expect(html).not.toContain('<article');
    expect(html).not.toContain('Criterio');
  });
});

describe('cuerpoDeCorreccion: todo texto dinámico va escapado', () => {
  it('escapa el criterio, los descriptores, la justificación y el objetivo (TARE-4.5)', () => {
    const hostil: Criterio = {
      criterio: HOSTIL,
      nivel: 2,
      descriptorNivel: `n${HOSTIL}`,
      descriptorNivelMaximo: `m${HOSTIL}`,
      justificacion: `j${HOSTIL}`,
      notas: [2, 2, 2],
    };
    const res: ResultadoDelExamen = {
      ...resultadoCon('fallada'),
      preguntas: [{ id: 'p2', objetivo: HOSTIL, tipo: 'abierta', resultado: 'fallada', respondida: true }],
    };
    const html = vista(1, correccion('fallada', [hostil]), res);
    expect(html).toContain(`<p class="ficha__texto">${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(`<p>n${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(`<p>m${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(`<p>j${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(`P1 · ${HOSTIL_ESCAPADO} · abierta`);
    expect(html).not.toContain(HOSTIL);
  });

  it('escapa los enlaces con un id y un dominio con caracteres especiales (TARE-4.5)', () => {
    const res: ResultadoDelExamen = {
      ...resultadoCon('fallada'),
      preguntas: [{ id: 'a&b"<c>', objetivo: 'Oferta', tipo: 'abierta', resultado: 'fallada', respondida: true }],
    };
    const html = cuerpoDeCorreccion({
      dominio: 'A&B <x>',
      resultado: res,
      pregunta: 'a&b"<c>',
      correccion: correccion('fallada', TRES),
      criterio: 2,
    });
    expect(html).toContain(
      'href="/examen/correccion?dominio=A%26B%20%3Cx%3E&amp;pregunta=a%26b%22%3Cc%3E&amp;criterio=1"',
    );
    expect(html).toContain('href="/examen/resultado?dominio=A%26B%20%3Cx%3E"');
    expect(html).not.toContain('<c>');
    expect(html).not.toContain('<x>');
  });
});

describe('cuerpoDeCorreccion: pregunta que no es del resultado', () => {
  it('es un error de programa: lo dice con el id (TARE-4.5)', () => {
    const intento = (): string =>
      cuerpoDeCorreccion({
        dominio: 'Micro 1',
        resultado: resultadoCon('fallada'),
        pregunta: 'nada',
        correccion: correccion('fallada', TRES),
        criterio: 1,
      });
    expect(intento).toThrow('La pregunta nada no está en el resultado del examen.');
  });
});
