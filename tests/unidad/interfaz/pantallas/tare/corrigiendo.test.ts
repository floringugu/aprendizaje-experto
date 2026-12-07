import { describe, expect, it } from 'vitest';
import type { ResultadoDelExamen } from '../../../../../src/aplicacion/tare/examen-final.ts';
import { cuerpoDeCorrigiendo } from '../../../../../src/interfaz/pantallas/tare/corrigiendo.ts';

// La vista «Corrigiendo el examen» (TARE-2.10): se entregó al acabarse el tiempo y las abiertas esperan a la IA.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function resultado(objetivo = 'Elasticidad'): ResultadoDelExamen {
  return {
    corrigiendo: true,
    aprobado: false,
    acierto: { acertadas: 1, cuentan: 2 },
    aciertoParaAprobar: 85,
    preguntas: [
      { id: 'p1', objetivo, tipo: 'cerrada', resultado: 'acertada', respondida: true },
      { id: 'p2', objetivo, tipo: 'cerrada', resultado: 'fallada', respondida: true },
      { id: 'p3', objetivo: 'Oferta', tipo: 'abierta', resultado: 'corrigiendo', respondida: true },
    ],
    objetivosFallados: [],
  };
}

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

function vista(respuestas: number, sinResponder: number, res = resultado()): string {
  return cuerpoDeCorrigiendo({ dominio: 'Micro 1', respuestas, sinResponder, resultado: res });
}

describe('cuerpoDeCorrigiendo: la cabecera y el aviso', () => {
  const html = vista(7, 3);

  it('va en el marco «Examen final» con la equis «Volver al dominio» a Hoy (TARE-2.10)', () => {
    expect(html).toContain('<h1 class="titulo-barra">Examen final</h1>');
    expect(html).toContain('href="/" aria-label="Volver al dominio"');
  });

  it('dice que la IA está corrigiendo, con una barra sin valor (TARE-2.10)', () => {
    expect(html).toContain('<section class="bloque bloque--limon" role="status" aria-labelledby="titulo-corrigiendo">');
    expect(html).toContain('<h2 id="titulo-corrigiendo">Corrigiendo el examen</h2>');
    expect(html).toContain(
      '<p>Se acabó el tiempo y se entregó con tus 7 respuestas. La IA está corrigiendo las preguntas abiertas.</p>',
    );
    expect(html).toContain('<progress class="bucle__barra" aria-label="Corrigiendo el examen"></progress>');
  });

  it('el acierto y el aprobado van con una raya y las sin responder con su número (TARE-2.10)', () => {
    expect(html).toContain('<span class="cifra__valor">—</span><span class="cifra__nombre">acierto</span>');
    expect(html).toContain('<span class="cifra__valor">—</span><span class="cifra__nombre">aprobado</span>');
    expect(html).toContain('<span class="cifra__valor">3</span><span class="cifra__nombre">sin responder</span>');
  });

  it('avisa de que las sin responder cuentan como falladas (TARE-2.10)', () => {
    expect(html).toContain(
      '<p class="texto-suave">El acierto y si has aprobado se sabrán al acabar la corrección. ' +
        'Las 3 preguntas sin responder cuentan como falladas.</p>',
    );
  });

  it('no lleva campos ni formularios (TARE-2.10)', () => {
    expect(html).not.toContain('<form');
    expect(html).not.toContain('<input');
  });
});

describe('cuerpoDeCorrigiendo: singular y plural', () => {
  it('con una respuesta dice «tu respuesta» (TARE-2.10)', () => {
    const html = vista(1, 0);
    expect(html).toContain('se entregó con tu respuesta. La IA');
    expect(html).not.toContain('tus 1');
  });

  it('con una sin responder usa el singular (TARE-2.10)', () => {
    const html = vista(5, 1);
    expect(html).toContain('La pregunta sin responder cuenta como fallada.');
    expect(html).not.toContain('falladas');
  });

  it('sin ninguna sin responder no lleva esa frase pero sí el resto (TARE-2.10)', () => {
    const html = vista(5, 0);
    expect(html).toContain(
      '<p class="texto-suave">El acierto y si has aprobado se sabrán al acabar la corrección.</p>',
    );
    expect(html).not.toContain('sin responder cuenta');
    expect(html).toContain('<span class="cifra__valor">0</span><span class="cifra__nombre">sin responder</span>');
  });
});

describe('cuerpoDeCorrigiendo: las preguntas', () => {
  const html = vista(2, 1);

  it('lista cada pregunta con etiqueta, objetivo, tipo y marca (TARE-2.10)', () => {
    expect(html).toContain('<h2 id="titulo-preguntas">Las preguntas</h2>');
    expect(html).toContain('<ul class="lista lista--preguntas">');
    expect(html).toContain(
      '<li><span class="pregunta__nombre"><span>P1 · Elasticidad</span><span class="texto-suave">Cerrada</span></span>' +
        '<span class="marca marca--hecho">Acertada</span></li>',
    );
    expect(html).toContain('<span class="marca marca--fallo">Fallada</span></li>');
    expect(html).toContain(
      '<li><span class="pregunta__nombre"><span>P3 · Oferta</span><span class="texto-suave">Abierta</span></span>' +
        '<span class="marca marca--aviso">Corrigiendo…</span></li>',
    );
  });

  it('una pregunta sin responder, cerrada o abierta, lleva «Sin responder» en rojo y su tipo (TARE-2.10)', () => {
    const sinResponder: ResultadoDelExamen = {
      ...resultado(),
      preguntas: [
        { id: 'p1', objetivo: 'Oferta', tipo: 'cerrada', resultado: 'fallada', respondida: false },
        { id: 'p2', objetivo: 'Oferta', tipo: 'abierta', resultado: 'fallada', respondida: false },
        { id: 'p3', objetivo: 'Oferta', tipo: 'cerrada', resultado: 'fallada', respondida: true },
      ],
    };
    const lista = vista(1, 2, sinResponder);
    expect(lista).toContain(
      '<span>P1 · Oferta</span><span class="texto-suave">Cerrada</span></span>' +
        '<span class="marca marca--fallo">Sin responder</span></li>',
    );
    expect(lista).toContain(
      '<span>P2 · Oferta</span><span class="texto-suave">Abierta</span></span>' +
        '<span class="marca marca--fallo">Sin responder</span></li>',
    );
    expect(lista).toContain('<span class="marca marca--fallo">Fallada</span></li>');
    expect(cuenta(lista, '>Sin responder</span>')).toBe(2);
  });

  it('escapa el objetivo de las preguntas (TARE-2.10)', () => {
    const peligroso = vista(2, 1, resultado(HOSTIL));
    expect(peligroso).not.toContain(HOSTIL);
    expect(peligroso).toContain(`<span>P1 · ${HOSTIL_ESCAPADO}</span>`);
  });
});
