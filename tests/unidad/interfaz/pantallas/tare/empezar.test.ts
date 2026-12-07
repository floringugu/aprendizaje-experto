import { describe, expect, it } from 'vitest';
import type { ExamenPresentado } from '../../../../../src/aplicacion/tare/examen-final.ts';
import { cuerpoDeEmpezar, cuerpoDeNoCumple } from '../../../../../src/interfaz/pantallas/tare/empezar.ts';

// Las vistas de «Empezar el examen» (TARE-2.3 a TARE-2.9): el examen que cumple y el que no se presenta.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

function pregunta(id: string, tipo: 'cerrada' | 'abierta'): ExamenPresentado['preguntas'][number] {
  return { id, objetivo: 'O', tipo, enunciado: 'E', opciones: tipo === 'cerrada' ? ['a', 'b'] : [] };
}

const DE_UN_DOCUMENTO: ExamenPresentado['duracion'] = {
  minutos: 90,
  origen: 'modelo',
  documento: 'parcial-2024.pdf',
};

function examen(
  modelos: ExamenPresentado['modelos'],
  duracion: ExamenPresentado['duracion'] = DE_UN_DOCUMENTO,
): ExamenPresentado {
  return {
    preguntas: [
      pregunta('p1', 'cerrada'),
      pregunta('p2', 'cerrada'),
      pregunta('p3', 'cerrada'),
      pregunta('p4', 'abierta'),
    ],
    modelos,
    duracion,
    empezadoEn: '2026-12-07T10:00:00.000Z',
  };
}

describe('cuerpoDeEmpezar: la cabecera y las cifras', () => {
  const html = cuerpoDeEmpezar('Microeconomía', examen([{ documento: 'parcial-2024.pdf' }]));

  it('va dentro del marco con el título «Examen final» y la equis que vuelve a Hoy (TARE-2.3)', () => {
    expect(html).toContain('<main class="pantalla pantalla--sin-pestanas">');
    expect(html).toContain('<h1 class="titulo-barra">Examen final</h1>');
    expect(html).toContain('href="/" aria-label="Volver al dominio"');
  });

  it('enseña el dominio, cuántas preguntas hay y las tres cifras (TARE-2.3)', () => {
    expect(html).toContain(
      '<section class="bloque bloque--cielo" aria-labelledby="titulo-examen"><h2 id="titulo-examen">Microeconomía</h2>',
    );
    expect(html).toContain('<p>4 preguntas que cubren todos los objetivos.</p>');
    expect(html).toContain(
      '<p class="cifra"><span class="cifra__valor">3</span><span class="cifra__nombre">cerradas</span></p>',
    );
    expect(html).toContain(
      '<p class="cifra"><span class="cifra__valor">1</span><span class="cifra__nombre">abiertas</span></p>',
    );
    expect(html).toContain(
      '<p class="cifra"><span class="cifra__valor">90</span><span class="cifra__nombre">minutos</span></p>',
    );
  });

  it('dice cómo cuenta el tiempo, con el texto del dueño (TARE-2.3)', () => {
    expect(html).toContain('<h2 id="titulo-tiempo">El tiempo</h2>');
    expect(html).toContain(
      '<p>El tiempo ya cuenta desde que pediste el examen, aunque salgas de la aplicación. Al acabarse, se entrega lo que haya.</p>',
    );
  });

  it('acaba con el botón de empezar, con el dominio codificado y el href escapado (TARE-2.3)', () => {
    const otro = cuerpoDeEmpezar('Micro 1', examen([{ documento: 'p.pdf' }]));

    expect(otro).toContain(
      '<a class="boton boton--ancho" href="/examen?dominio=Micro%201&amp;n=1">Empezar el examen</a>',
    );
    expect(otro).not.toContain('&n=1');
  });

  it('escapa el dominio en el título y en la dirección (TARE-2.3)', () => {
    const peligroso = cuerpoDeEmpezar(HOSTIL, examen([{ documento: 'p.pdf' }]));

    expect(peligroso).toContain(`<h2 id="titulo-examen">${HOSTIL_ESCAPADO}</h2>`);
    expect(peligroso).not.toContain('<b a=');
    expect(peligroso).toContain('href="/examen?dominio=%3Cb%20a%3D%221%22');
  });

  it('no lleva estilos en línea ni etiquetas style (TARE-2.3)', () => {
    expect(html).not.toContain('style=');
    expect(html).not.toContain('<style');
  });
});

describe('cuerpoDeEmpezar: modelos del material', () => {
  it('con un modelo con documento, «Su modelo», el nombre con «Tu material» y la frase de la duración (TARE-2.8)', () => {
    const html = cuerpoDeEmpezar('M', examen([{ documento: 'parcial-2024.pdf' }]));

    expect(html).toContain('<h2 id="titulo-modelo">Su modelo</h2>');
    expect(html).toContain(
      '<ul class="lista"><li><span>parcial-2024.pdf</span><span class="marca marca--cielo">Tu material</span></li></ul>',
    );
    expect(html).toContain('<p>Dura 90 minutos porque es lo que dura parcial-2024.pdf.</p>');
    expect(html).not.toContain('texto-suave');
  });

  it('con varios modelos, «Sus modelos» y un li por modelo (TARE-2.8)', () => {
    const html = cuerpoDeEmpezar('M', examen([{ documento: 'a.pdf' }, { documento: 'b.pdf' }]));

    expect(html).toContain('<h2 id="titulo-modelo">Sus modelos</h2>');
    expect(cuenta(html, '<li>')).toBe(2);
  });

  it('escapa el nombre del documento, también en la frase de la duración (TARE-2.8)', () => {
    const html = cuerpoDeEmpezar(
      'M',
      examen([{ documento: HOSTIL }], { minutos: 90, origen: 'modelo', documento: HOSTIL }),
    );

    expect(html).toContain(`<li><span>${HOSTIL_ESCAPADO}</span>`);
    expect(html).toContain(`lo que dura ${HOSTIL_ESCAPADO}.</p>`);
    expect(html).not.toContain('<b a=');
  });

  it('la frase de los modelos sin documento sale tal cual la da fraseDeLaDuracion (TARE-2.8)', () => {
    const html = cuerpoDeEmpezar('M', examen([{ documento: 'a.pdf' }], { minutos: 90, origen: 'modelo' }));

    expect(html).toContain('<p>Dura 90 minutos porque es lo que duran sus modelos.</p>');
  });
});

describe('cuerpoDeEmpezar: modelos de internet', () => {
  const internet = [
    { universidad: 'Universidad Meridiana', direccion: 'https://www.meridiana.example/micro.pdf' },
    { universidad: 'Costa Alta', direccion: 'http://costaalta.example/junio.pdf' },
  ];
  const ia = { minutos: 60, origen: 'ia' as const, preguntas: 4 };

  it('con todos de internet, sale el aviso suave de la maqueta antes de la lista (TARE-2.9)', () => {
    const html = cuerpoDeEmpezar('M', examen(internet, ia));

    expect(html).toContain(
      '<h2 id="titulo-modelo">Sus modelos</h2><p class="texto-suave">No hay ningún examen en tu material:',
    );
    expect(html.indexOf('texto-suave">No hay ningún')).toBeLessThan(html.indexOf('<ul class="lista">'));
  });

  it('cada uno lleva la universidad y su dirección como enlace si es http o https (TARE-2.9)', () => {
    const html = cuerpoDeEmpezar('M', examen(internet, ia));

    expect(html).toContain(
      '<li><span class="pregunta__nombre"><span class="texto-suave">Universidad Meridiana</span>' +
        '<a href="https://www.meridiana.example/micro.pdf">https://www.meridiana.example/micro.pdf</a></span></li>',
    );
    expect(html).toContain('<a href="http://costaalta.example/junio.pdf">http://costaalta.example/junio.pdf</a>');
  });

  it('una dirección de otro esquema va como texto, sin enlace (TARE-2.9)', () => {
    const html = cuerpoDeEmpezar('M', examen([{ universidad: 'U', direccion: 'javascript:alert(1)' }], ia));

    expect(html).toContain('<span>javascript:alert(1)</span>');
    expect(html).not.toContain('<a href="javascript');
    expect(html).not.toContain('<a href="https');
  });

  it('una dirección que solo parece http, sin las barras, tampoco es enlace (TARE-2.9)', () => {
    const html = cuerpoDeEmpezar('M', examen([{ universidad: 'U', direccion: 'https:evil.example' }], ia));

    expect(html).toContain('<span>https:evil.example</span>');
    expect(html).not.toContain('<a href');
  });

  it('sin dirección, solo la universidad (TARE-2.9)', () => {
    const html = cuerpoDeEmpezar('M', examen([{ universidad: 'Sin Web' }], ia));

    expect(html).toContain('<li><span class="pregunta__nombre"><span class="texto-suave">Sin Web</span></span></li>');
    expect(html).not.toContain('<a href');
  });

  it('escapa la universidad y la dirección, también en el enlace (TARE-2.9)', () => {
    const direccion = 'https://a.example/?x="1"&y=<2>';
    const html = cuerpoDeEmpezar('M', examen([{ universidad: HOSTIL, direccion }], ia));

    expect(html).toContain(`<span class="texto-suave">${HOSTIL_ESCAPADO}</span>`);
    expect(html).toContain('<a href="https://a.example/?x=&quot;1&quot;&amp;y=&lt;2&gt;">');
    expect(html).not.toContain('<b a=');
    expect(html).not.toContain('y=<2>');
  });

  it('la frase de la duración propuesta por la IA sale tras la lista (TARE-2.9)', () => {
    const html = cuerpoDeEmpezar('M', examen(internet, ia));

    expect(html).toContain(
      '</ul><p>Dura 60 minutos: es la duración que propone la IA para 4 preguntas, porque sus modelos no dicen cuánto duran.</p>',
    );
  });

  it('con un solo modelo de internet, «Su modelo» y el aviso suave (TARE-2.9)', () => {
    const html = cuerpoDeEmpezar('M', examen(internet.slice(0, 1), ia));

    expect(html).toContain('<h2 id="titulo-modelo">Su modelo</h2>');
    expect(html).toContain('texto-suave">No hay ningún examen en tu material');
  });
});

describe('cuerpoDeEmpezar: modelos mezclados', () => {
  it('con material e internet a la vez, no sale el aviso de «ningún examen en tu material» (TARE-2.9)', () => {
    const html = cuerpoDeEmpezar(
      'M',
      examen([{ documento: 'a.pdf' }, { universidad: 'U', direccion: 'https://u.example' }]),
    );

    expect(html).toContain('<h2 id="titulo-modelo">Sus modelos</h2>');
    expect(html).not.toContain('No hay ningún examen en tu material');
    expect(html).toContain('<span class="marca marca--cielo">Tu material</span>');
    expect(html).toContain('<a href="https://u.example">https://u.example</a>');
    expect(cuenta(html, '<li>')).toBe(2);
  });
});

describe('cuerpoDeEmpezar: sin modelos', () => {
  const html = cuerpoDeEmpezar('M', examen([]));

  it('no hay sección de modelos (TARE-2.5)', () => {
    expect(html).not.toContain('titulo-modelo');
    expect(html).not.toContain('<ul class="lista">');
  });

  it('la frase de la duración va en «El tiempo», antes de su aviso, y una sola vez (TARE-2.5)', () => {
    const frase = '<p>Dura 90 minutos porque es lo que dura parcial-2024.pdf.</p>';

    expect(cuenta(html, frase)).toBe(1);
    expect(html.indexOf('<h2 id="titulo-tiempo">El tiempo</h2>')).toBeLessThan(html.indexOf(frase));
    expect(html.indexOf(frase)).toBeLessThan(html.indexOf('El tiempo ya cuenta'));
  });
});

describe('cuerpoDeNoCumple: pedirlo otra vez', () => {
  const vista = {
    dominio: 'Micro 1',
    faltas: ['No tiene ninguna pregunta de «Competencia perfecta».', 'No dice cuánto dura.'],
    ofrece: 'pedirlo_otra_vez' as const,
  };

  it('dentro del marco, con el título y el aviso de estado de la maqueta (TARE-2.7)', () => {
    const html = cuerpoDeNoCumple(vista);

    expect(html).toContain('<h1 class="titulo-barra">Examen final</h1>');
    expect(html).toContain(
      '<section class="bloque bloque--melocoton" role="status" aria-labelledby="titulo-no-cumple">' +
        '<h2 id="titulo-no-cumple">El examen no se presenta</h2>',
    );
    expect(html).toContain('<p>El examen que ha escrito la IA no cumple lo que se puede comprobar. Le falta esto:</p>');
  });

  it('una línea por falta (TARE-2.7)', () => {
    const html = cuerpoDeNoCumple(vista);

    expect(cuenta(html, '<li>')).toBe(2);
    expect(html).toContain(
      '<li>No tiene ninguna pregunta de «Competencia perfecta».</li><li>No dice cuánto dura.</li>',
    );
  });

  it('el botón es un formulario que pide el examen otra vez con el dominio (TARE-2.7)', () => {
    const html = cuerpoDeNoCumple(vista);

    expect(html).toContain(
      '<form method="post" action="/examen/empezar"><input type="hidden" name="dominio" value="Micro 1">' +
        '<button type="submit" class="boton boton--ancho">Pedirlo otra vez</button></form>',
    );
    expect(html).not.toContain('Subir un examen');
  });

  it('escapa las faltas y el dominio (TARE-2.7)', () => {
    const html = cuerpoDeNoCumple({ ...vista, dominio: HOSTIL, faltas: [HOSTIL] });

    expect(html).toContain(`<li>${HOSTIL_ESCAPADO}</li>`);
    expect(html).toContain(`value="${HOSTIL_ESCAPADO}"`);
    expect(html).not.toContain('<b a=');
  });

  it('sin faltas, no sale la lista ni su frase, pero sí el botón (TARE-2.7)', () => {
    const html = cuerpoDeNoCumple({ ...vista, faltas: [] });

    expect(html).not.toContain('<ul');
    expect(html).not.toContain('Le falta esto');
    expect(html).toContain('Pedirlo otra vez</button>');
  });
});

describe('cuerpoDeNoCumple: subir un examen al material', () => {
  const html = cuerpoDeNoCumple({
    dominio: 'Micro 1',
    faltas: ['No hay exámenes de modelo.'],
    ofrece: 'subir_examen_al_material',
  });

  it('dice que no hay examen todavía y que se puede subir uno (TARE-2.5)', () => {
    expect(html).toContain(
      '<section class="bloque bloque--melocoton" role="status" aria-labelledby="titulo-sin-modelos">' +
        '<h2 id="titulo-sin-modelos">No hay examen todavía</h2>',
    );
    expect(html).toContain('<p>No se han encontrado exámenes de modelo. Puedes subir uno al material.</p>');
  });

  it('enlaza al material y ofrece pedirlo otra vez con el botón secundario (TARE-2.5)', () => {
    expect(html).toContain('<a class="boton boton--ancho" href="/material">Subir un examen al material</a>');
    expect(html).toContain(
      '<button type="submit" class="boton boton--secundario boton--ancho">Pedirlo otra vez</button>',
    );
    expect(html).toContain('<input type="hidden" name="dominio" value="Micro 1">');
  });

  it('no enseña la lista de faltas ni el título de «no se presenta» (TARE-2.5)', () => {
    expect(html).not.toContain('<ul');
    expect(html).not.toContain('El examen no se presenta');
  });

  it('escapa el dominio del formulario (TARE-2.5)', () => {
    const otro = cuerpoDeNoCumple({ dominio: HOSTIL, faltas: [], ofrece: 'subir_examen_al_material' });

    expect(otro).toContain(`value="${HOSTIL_ESCAPADO}"`);
    expect(otro).not.toContain('<b a=');
  });
});
