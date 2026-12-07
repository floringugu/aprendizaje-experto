import { describe, expect, it } from 'vitest';
import type { ResultadoDelExamen } from '../../../../../src/aplicacion/tare/examen-final.ts';
import { cuerpoDeResultado } from '../../../../../src/interfaz/pantallas/tare/resultado.ts';

// La vista del resultado del examen final (TARE-4.3, TARE-4.4, TARE-5.1): aprobado, o suspendido con sus objetivos.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';
const PORCIENTO = ' %';

type PreguntaDeResultado = ResultadoDelExamen['preguntas'][number];

function cerrada(id: string, objetivo: string, res: PreguntaDeResultado['resultado']): PreguntaDeResultado {
  return { id, objetivo, tipo: 'cerrada', resultado: res, respondida: true };
}

function abierta(id: string, objetivo: string, res: PreguntaDeResultado['resultado']): PreguntaDeResultado {
  return { id, objetivo, tipo: 'abierta', resultado: res, respondida: true };
}

/** Un examen suspendido: «Elasticidad» 1 de 4 (falla), «Oferta» 3 de 3 y «Competencia» 2 de 2 con una dudosa. */
function suspendido(fallados: readonly string[] = ['Elasticidad']): ResultadoDelExamen {
  return {
    corrigiendo: false,
    aprobado: false,
    acierto: { acertadas: 6, cuentan: 9 },
    aciertoParaAprobar: 85,
    preguntas: [
      cerrada('p1', 'Oferta', 'acertada'),
      cerrada('p2', 'Oferta', 'acertada'),
      cerrada('p3', 'Oferta', 'acertada'),
      abierta('p4', 'Elasticidad', 'fallada'),
      cerrada('p5', 'Elasticidad', 'acertada'),
      cerrada('p6', 'Elasticidad', 'fallada'),
      cerrada('p7', 'Elasticidad', 'fallada'),
      abierta('p8', 'Competencia', 'dudosa'),
      cerrada('p9', 'Competencia', 'acertada'),
      cerrada('p10', 'Competencia', 'acertada'),
    ],
    objetivosFallados: fallados,
  };
}

function aprobado(preguntas: readonly PreguntaDeResultado[]): ResultadoDelExamen {
  return {
    corrigiendo: false,
    aprobado: true,
    acierto: { acertadas: 8, cuentan: 9 },
    aciertoParaAprobar: 85,
    preguntas,
    objetivosFallados: [],
  };
}

const PREGUNTAS_APROBADAS = [
  cerrada('p1', 'Oferta', 'acertada'),
  cerrada('p2', 'Oferta', 'fallada'),
  abierta('p3', 'Elasticidad', 'acertada'),
  abierta('p4', 'Elasticidad', 'dudosa'),
];

function vista(resultado: ResultadoDelExamen, dominio = 'Micro 1'): string {
  return cuerpoDeResultado({ dominio, resultado });
}

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

describe('cuerpoDeResultado: el marco y el aviso', () => {
  const html = vista(aprobado(PREGUNTAS_APROBADAS));

  it('va en el marco «Resultado del examen final» con la equis «Volver al dominio» a Hoy (TARE-4.4)', () => {
    expect(html).toContain('<h1 class="titulo-barra">Resultado del examen final</h1>');
    expect(html).toContain('href="/" aria-label="Volver al dominio"');
  });

  it('avisa de que la nota de la IA puede tener errores (TARE-4.5)', () => {
    expect(html).toContain('<p class="bucle__aviso" role="note">La nota de la IA puede tener errores.</p>');
  });

  it('no lleva formularios ni estilos en línea (TARE-4.4)', () => {
    expect(html).not.toContain('<form');
    expect(html).not.toContain('style=');
  });
});

describe('cuerpoDeResultado: aprobado', () => {
  const html = vista(aprobado(PREGUNTAS_APROBADAS));

  it('la sección de arriba es menta, con el dominio, «Aprobado» y la cifra de acierto (TARE-4.4)', () => {
    expect(html).toContain('<section class="bloque bloque--menta" aria-labelledby="titulo-acierto">');
    expect(html).toContain('<h2 id="titulo-acierto">Micro 1</h2><span class="marca marca--hecho">Aprobado</span>');
    expect(html).toContain(`<span class="cifra__valor">89${PORCIENTO}</span>`);
    expect(html).toContain(`<span class="cifra__nombre">de acierto: 8 de 9 (89${PORCIENTO})</span>`);
  });

  it('con una pregunta dudosa, lo dice en singular (TARE-4.3)', () => {
    expect(html).toContain('o más. La pregunta con nota dudosa no cuenta.</p>');
  });

  it('lista todas las preguntas, cerradas y abiertas, con su marca (TARE-4.4)', () => {
    expect(html).toContain('<h2 id="titulo-preguntas">Las preguntas</h2>');
    expect(html).toContain(
      '<li><span class="pregunta__nombre"><span>P1 · Oferta</span><span class="texto-suave">Cerrada</span></span>' +
        '<span class="marca marca--hecho">Acertada</span></li>',
    );
    expect(html).toContain('<span class="marca marca--fallo">Fallada</span>');
    expect(html).toContain('<span class="marca marca--aviso">Nota dudosa: no cuenta para el aprobado</span>');
  });

  it('cada abierta lleva el enlace «Ver la corrección» al primer criterio, con el href escapado (TARE-4.5)', () => {
    expect(html).toContain(
      '<li><span class="pregunta__nombre"><span>P3 · Elasticidad</span>' +
        '<a href="/examen/correccion?dominio=Micro%201&amp;pregunta=p3&amp;criterio=1">Ver la corrección</a></span>',
    );
    expect(cuenta(html, 'Ver la corrección')).toBe(2);
  });

  it('no enseña los objetivos ni la práctica, que son del suspenso (TARE-5.1)', () => {
    expect(html).not.toContain('Los objetivos');
    expect(html).not.toContain('Ir a la práctica');
    expect(html).not.toContain('Las preguntas abiertas');
  });
});

describe('cuerpoDeResultado: las preguntas con nota dudosa', () => {
  it('sin ninguna dudosa, no dice nada de ellas (TARE-4.3)', () => {
    const html = vista(aprobado([cerrada('p1', 'Oferta', 'acertada')]));
    expect(html).not.toContain('nota dudosa no cuent');
  });

  it('con varias, lo dice en plural con su número (TARE-4.3)', () => {
    const html = vista(
      aprobado([
        abierta('p1', 'Oferta', 'dudosa'),
        abierta('p2', 'Oferta', 'dudosa'),
        cerrada('p3', 'Oferta', 'acertada'),
      ]),
    );
    expect(html).toContain('o más. Las 2 preguntas con nota dudosa no cuentan.</p>');
    expect(html).not.toContain('La pregunta con nota dudosa');
  });

  it('con 0 preguntas que cuentan, el acierto es 0 % y no se divide por cero (TARE-4.4)', () => {
    const resultado: ResultadoDelExamen = {
      ...suspendido([]),
      acierto: { acertadas: 0, cuentan: 0 },
      preguntas: [abierta('p1', 'Oferta', 'dudosa')],
    };
    const html = vista(resultado);
    expect(html).toContain(`<span class="cifra__valor">0${PORCIENTO}</span>`);
    expect(html).toContain(`de acierto: 0 de 0 (0${PORCIENTO})`);
  });

  it('el porcentaje se redondea al entero (TARE-4.4)', () => {
    const resultado: ResultadoDelExamen = { ...suspendido(), acierto: { acertadas: 2, cuentan: 3 } };
    expect(vista(resultado)).toContain(`<span class="cifra__valor">67${PORCIENTO}</span>`);
  });
});

describe('cuerpoDeResultado: suspendido', () => {
  const html = vista(suspendido());

  it('la sección de arriba es melocotón con «Suspendido» y la cifra (TARE-4.4)', () => {
    expect(html).toContain('<section class="bloque bloque--melocoton" aria-labelledby="titulo-acierto">');
    expect(html).toContain('<span class="marca marca--fallo">Suspendido</span>');
    expect(html).toContain(`<span class="cifra__valor">67${PORCIENTO}</span>`);
    expect(html).toContain(`de acierto: 6 de 9 (67${PORCIENTO})`);
  });

  it('«Los objetivos» da cada uno con lo acertado, el porcentaje y su marca (TARE-5.1)', () => {
    expect(html).toContain('<h2 id="titulo-objetivos">Los objetivos</h2>');
    expect(html).toContain(
      `<li><span class="pregunta__nombre"><span>Oferta</span><span class="texto-suave">3 de 3 · 100${PORCIENTO}</span></span>` +
        '<span class="marca marca--hecho">Sigue dominado</span></li>',
    );
    expect(html).toContain(
      `<span>Elasticidad</span><span class="texto-suave">1 de 4 · 25${PORCIENTO}</span></span>` +
        '<span class="marca marca--fallo">Vuelve a la práctica</span></li>',
    );
  });

  it('un objetivo con una dudosa dice «1 nota dudosa» y sigue dominado (TARE-4.3, TARE-5.1)', () => {
    expect(html).toContain(
      `<span>Competencia</span><span class="texto-suave">2 de 2 · 100${PORCIENTO} · 1 nota dudosa</span></span>` +
        '<span class="marca marca--hecho">Sigue dominado</span>',
    );
  });

  it('un objetivo con varias dudosas dice «notas dudosas» (TARE-4.3)', () => {
    const resultado = suspendido();
    const conVarias: ResultadoDelExamen = {
      ...resultado,
      preguntas: [
        ...resultado.preguntas,
        abierta('p11', 'Competencia', 'dudosa'),
        abierta('p12', 'Competencia', 'dudosa'),
      ],
    };
    expect(vista(conVarias)).toContain('2 de 2 · 100 % · 3 notas dudosas');
  });

  it('sin preguntas que cuenten, el objetivo da 0 de 0 · 0 % (TARE-5.1)', () => {
    const resultado: ResultadoDelExamen = {
      ...suspendido([]),
      preguntas: [abierta('p1', 'Oferta', 'dudosa')],
    };
    expect(vista(resultado)).toContain(`0 de 0 · 0${PORCIENTO} · 1 nota dudosa`);
  });

  it('dice que la fase no retrocede (TARE-5.2)', () => {
    expect(html).toContain('Tu fase no retrocede.</p></section>');
  });

  it('«Qué sigue» explica lo del examen y lleva a la práctica del dominio (TARE-5.1)', () => {
    expect(html).toContain('<section class="bloque bloque--cielo" aria-labelledby="titulo-despues">');
    expect(html).toContain('<h2 id="titulo-despues">Qué sigue</h2>');
    expect(html).toContain(
      '<p>El examen final no se ofrece hasta que todos los objetivos estén dominados otra vez, y entonces tendrá preguntas ' +
        'nuevas. Solo cuentan los intentos que hagas desde ahora para volver a dominar los objetivos que fallaste.</p>',
    );
    expect(html).toContain('<a class="boton boton--ancho" href="/practica?dominio=Micro%201">Ir a la práctica</a>');
  });

  it('«Las preguntas abiertas» trae solo las abiertas, con su enlace, y no las cerradas (TARE-4.5)', () => {
    expect(html).toContain('<h2 id="titulo-abiertas">Las preguntas abiertas</h2>');
    expect(html).toContain('<p class="texto-suave">Las corrige la IA tres veces, criterio a criterio.</p>');
    expect(cuenta(html, 'Ver la corrección')).toBe(2);
    expect(html).toContain('href="/examen/correccion?dominio=Micro%201&amp;pregunta=p4&amp;criterio=1"');
    expect(html).toContain('href="/examen/correccion?dominio=Micro%201&amp;pregunta=p8&amp;criterio=1"');
    expect(html).not.toContain('<span>P1 · Oferta</span>');
    expect(html).not.toContain('Cerrada');
    expect(html).not.toContain('Las preguntas</h2>');
  });

  it('sin preguntas abiertas, no sale la sección de las abiertas (TARE-4.5)', () => {
    const resultado: ResultadoDelExamen = {
      ...suspendido(),
      preguntas: [cerrada('p1', 'Elasticidad', 'fallada')],
    };
    expect(vista(resultado)).not.toContain('Las preguntas abiertas');
  });
});

describe('cuerpoDeResultado: suspendido sin objetivos fallados', () => {
  const html = vista(suspendido([]));

  it('no se rompe: ningún objetivo vuelve a la práctica (TARE-5.1)', () => {
    expect(html).not.toContain('Vuelve a la práctica');
    expect(cuenta(html, 'Sigue dominado')).toBe(3);
  });

  it('sin enlace a la práctica, pero con el texto de lo que sigue (TARE-5.1)', () => {
    expect(html).not.toContain('Ir a la práctica');
    expect(html).not.toContain('/practica');
    expect(html).toContain('<h2 id="titulo-despues">Qué sigue</h2>');
  });
});

describe('cuerpoDeResultado: todo texto dinámico va escapado', () => {
  it('escapa el dominio, el objetivo y la etiqueta del aprobado (TARE-4.4)', () => {
    const html = vista(aprobado([abierta('p1', HOSTIL, 'acertada')]), HOSTIL);
    expect(html).toContain(`<h2 id="titulo-acierto">${HOSTIL_ESCAPADO}</h2>`);
    expect(html).toContain(`<span>P1 · ${HOSTIL_ESCAPADO}</span>`);
    expect(html).not.toContain(HOSTIL);
  });

  it('escapa los enlaces con un id y un dominio de caracteres especiales (TARE-4.5)', () => {
    const html = vista(aprobado([abierta('a&b "c"<d>', 'Oferta', 'acertada')]), 'Mi dominio & <más>');
    expect(html).toContain(
      'href="/examen/correccion?dominio=Mi%20dominio%20%26%20%3Cm%C3%A1s%3E&amp;pregunta=a%26b%20%22c%22%3Cd%3E&amp;criterio=1"',
    );
    expect(html).not.toContain('<d>');
  });

  it('escapa el objetivo del suspenso y el enlace de práctica (TARE-5.1)', () => {
    const resultado: ResultadoDelExamen = {
      ...suspendido([HOSTIL]),
      preguntas: [abierta('p1', HOSTIL, 'fallada')],
    };
    const html = vista(resultado, 'A&B');
    expect(html).toContain(`<span>${HOSTIL_ESCAPADO}</span><span class="texto-suave">0 de 1`);
    expect(html).toContain('href="/practica?dominio=A%26B"');
    expect(html).not.toContain(HOSTIL);
  });
});
