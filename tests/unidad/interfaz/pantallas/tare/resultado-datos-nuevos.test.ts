import { describe, expect, it } from 'vitest';
import type { ResultadoDelExamen } from '../../../../../src/aplicacion/tare/examen-final.ts';
import { cuerpoDeResultado } from '../../../../../src/interfaz/pantallas/tare/resultado.ts';

// Los datos que trae `ResultadoDelExamen` desde el ticket `tare-examen-pantallas`: el acierto para aprobar, las preguntas sin
// responder (TARE-2.10) y el enlace al nivel experto (TARE-3), en el resultado aprobado y en el suspendido.

type PreguntaDeResultado = ResultadoDelExamen['preguntas'][number];

const ENLACE_AL_NIVEL =
  '<a class="boton boton--ancho" href="/nivel-experto?dominio=Micro%201">Ver mi nivel experto</a>';
const SIN_RESPONDER = '<span class="marca marca--fallo">Sin responder</span>';

function pregunta(
  id: string,
  tipo: PreguntaDeResultado['tipo'],
  extra: Partial<PreguntaDeResultado>,
): PreguntaDeResultado {
  return { id, objetivo: 'Oferta', tipo, resultado: 'acertada', respondida: true, ...extra };
}

function examen(aprobado: boolean, preguntas: readonly PreguntaDeResultado[], umbral = 85): ResultadoDelExamen {
  return {
    corrigiendo: false,
    aprobado,
    acierto: { acertadas: 1, cuentan: 2 },
    aciertoParaAprobar: umbral,
    preguntas,
    objetivosFallados: aprobado ? [] : ['Oferta'],
  };
}

function vista(resultado: ResultadoDelExamen): string {
  return cuerpoDeResultado({ dominio: 'Micro 1', resultado });
}

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

describe('cuerpoDeResultado: el acierto para aprobar', () => {
  it('aprobado, sin dudosas, dice la cifra de la configuración con espacio duro y nada más (TARE-4.4)', () => {
    const html = vista(examen(true, [pregunta('p1', 'cerrada', {})], 70));
    expect(html).toContain('<p>Se aprueba con un acierto del 70 % o más.</p>');
    expect(html).not.toContain('dudosa');
  });

  it('aprobado, con una dudosa, la frase de las dudosas sigue en el mismo párrafo (TARE-4.3)', () => {
    const html = vista(examen(true, [pregunta('p1', 'abierta', { resultado: 'dudosa' })]));
    expect(html).toContain('<p>Se aprueba con un acierto del 85 % o más. La pregunta con nota dudosa no cuenta.</p>');
  });

  it('suspendido, el umbral va también en la frase de los objetivos (TARE-5.1)', () => {
    const html = vista(examen(false, [pregunta('p1', 'cerrada', { resultado: 'fallada' })], 90));
    expect(html).toContain(
      '<p>Un objetivo con menos del 90 % de acierto en el examen deja de estar dominado y vuelve a la práctica. ' +
        'Tu fase no retrocede.</p>',
    );
  });

  it('suspendido, el párrafo del acierto también dice con cuánto se aprueba (TARE-4.4)', () => {
    const html = vista(examen(false, [pregunta('p1', 'cerrada', { resultado: 'fallada' })], 90));
    expect(html).toContain('<p>Se aprueba con un acierto del 90 % o más.</p>');
  });
});

describe('cuerpoDeResultado: las preguntas sin responder', () => {
  const preguntas = [
    pregunta('p1', 'cerrada', { resultado: 'fallada', respondida: false }),
    pregunta('p2', 'abierta', { resultado: 'fallada', respondida: false }),
    pregunta('p3', 'abierta', { resultado: 'acertada' }),
    pregunta('p4', 'cerrada', { resultado: 'fallada' }),
  ];

  it('aprobado: «Sin responder» con su tipo, y solo las abiertas respondidas llevan el enlace (TARE-2.10)', () => {
    const html = vista(examen(true, preguntas));
    expect(html).toContain(`<span>P1 · Oferta</span><span class="texto-suave">Cerrada</span></span>${SIN_RESPONDER}`);
    expect(html).toContain(`<span>P2 · Oferta</span><span class="texto-suave">Abierta</span></span>${SIN_RESPONDER}`);
    expect(cuenta(html, SIN_RESPONDER)).toBe(2);
    expect(cuenta(html, 'Ver la corrección')).toBe(1);
    expect(html).toContain('pregunta=p3&amp;criterio=1');
    expect(html).not.toContain('pregunta=p2');
  });

  it('suspendido: en «Las preguntas abiertas», la sin responder lleva «Abierta» y no el enlace (TARE-2.10)', () => {
    const html = vista(examen(false, preguntas));
    expect(html).toContain(`<span>P2 · Oferta</span><span class="texto-suave">Abierta</span></span>${SIN_RESPONDER}`);
    expect(html).not.toContain('<span>P1 · Oferta</span>');
    expect(cuenta(html, 'Ver la corrección')).toBe(1);
  });

  it('una pregunta respondida y fallada sigue como «Fallada» (TARE-4.4)', () => {
    const html = vista(examen(true, preguntas));
    expect(html).toContain('<span class="marca marca--fallo">Fallada</span>');
  });
});

describe('cuerpoDeResultado: el enlace al nivel experto', () => {
  const preguntas = [pregunta('p1', 'cerrada', {})];

  it('aprobado: es lo último del cuerpo, con el dominio en la ruta (TARE-3.1)', () => {
    const html = vista(examen(true, preguntas));
    expect(cuenta(html, 'Ver mi nivel experto')).toBe(1);
    expect(html).toContain(ENLACE_AL_NIVEL);
    expect(html.indexOf(ENLACE_AL_NIVEL)).toBeGreaterThan(html.indexOf('Las preguntas</h2>'));
  });

  it('suspendido: sale también, tras las secciones y una sola vez (TARE-3.1)', () => {
    const html = vista(examen(false, [pregunta('p1', 'abierta', { resultado: 'fallada' })]));
    expect(cuenta(html, 'Ver mi nivel experto')).toBe(1);
    expect(html.indexOf(ENLACE_AL_NIVEL)).toBeGreaterThan(html.indexOf('Las preguntas abiertas</h2>'));
  });

  it('escapa el dominio de la ruta (TARE-3.1)', () => {
    const html = cuerpoDeResultado({ dominio: 'A&B <c>', resultado: examen(true, preguntas) });
    expect(html).toContain('href="/nivel-experto?dominio=A%26B%20%3Cc%3E"');
  });
});
