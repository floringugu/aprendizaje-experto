import { describe, expect, it } from 'vitest';
import { TEXTO_DEL_AVISO } from '../../../../../src/aplicacion/pant/aviso.ts';
import { cuerpoDelNivelExperto, fechaEnEspanol } from '../../../../../src/interfaz/pantallas/tare/nivel-experto.ts';

// La vista «Nivel experto» (TARE-3, PANT-9): lo da el examen final aprobado, con el aviso de que no da títulos.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function vista(cumple: boolean, otroAprobadoDesde: string | undefined, dominio = 'Microeconomía'): string {
  return cuerpoDelNivelExperto({
    dominio,
    nivel: { cumpleDefinicionOperativa: cumple, avisos: [], otroAprobadoDesde },
  });
}

describe('fechaEnEspanol', () => {
  it('escribe el día sin cero, el mes en español y el año (TARE-3.7)', () => {
    expect(fechaEnEspanol('2026-01-15')).toBe('15 de enero de 2026');
    expect(fechaEnEspanol('2026-03-05')).toBe('5 de marzo de 2026');
  });

  it('cubre el primer y el último mes del año (TARE-3.7)', () => {
    expect(fechaEnEspanol('2026-01-01')).toBe('1 de enero de 2026');
    expect(fechaEnEspanol('2026-12-31')).toBe('31 de diciembre de 2026');
  });

  it('da bien los doce meses (TARE-3.7)', () => {
    const meses = [
      'enero',
      'febrero',
      'marzo',
      'abril',
      'mayo',
      'junio',
      'julio',
      'agosto',
      'septiembre',
      'octubre',
      'noviembre',
      'diciembre',
    ];
    meses.forEach((mes, indice) => {
      const numero = String(indice + 1).padStart(2, '0');
      expect(fechaEnEspanol(`2027-${numero}-10`)).toBe(`10 de ${mes} de 2027`);
    });
  });

  it('acepta el 29 de febrero de un año bisiesto y no el de otro (TARE-3.7)', () => {
    expect(fechaEnEspanol('2028-02-29')).toBe('29 de febrero de 2028');
    expect(fechaEnEspanol('2027-02-29')).toBe('2027-02-29');
  });

  it('una cadena que no es AAAA-MM-DD válida vuelve tal cual (TARE-3.7)', () => {
    for (const rara of ['', 'ayer', '2026-13-01', '2026-00-10', '2026-04-31', '2026-01-00', '2026-1-5', '15/01/2026']) {
      expect(fechaEnEspanol(rara)).toBe(rara);
    }
  });
});

describe('cuerpoDelNivelExperto: quien cumple la definición', () => {
  const html = vista(true, undefined);

  it('va en el marco «Nivel experto» con la equis «Volver al dominio» a Hoy (TARE-3.7)', () => {
    expect(html).toContain('<h1 class="titulo-barra">Nivel experto</h1>');
    expect(html).toContain('href="/" aria-label="Volver al dominio"');
  });

  it('el bloque es menta, con el dominio y el titular afirmativo (TARE-3.7)', () => {
    expect(html).toContain('<section class="bloque bloque--menta" aria-labelledby="titulo-nivel">');
    expect(html).toContain('<p class="etiqueta texto-suave">Microeconomía</p>');
    expect(html).toContain('<h2 id="titulo-nivel">Nivel experto según los exámenes finales de la app</h2>');
    expect(html).not.toContain('Todavía no');
  });
});

describe('cuerpoDelNivelExperto: quien no la cumple', () => {
  const html = vista(false, undefined);

  it('el bloque es neutro y el titular dice que todavía no (TARE-3.7)', () => {
    expect(html).toContain('<section class="bloque" aria-labelledby="titulo-nivel">');
    expect(html).not.toContain('bloque--menta');
    expect(html).toContain('<h2 id="titulo-nivel">Todavía no tienes el nivel experto</h2>');
    expect(html).not.toContain('Nivel experto según');
  });
});

describe('cuerpoDelNivelExperto: el aviso y la convención', () => {
  it('lleva siempre el aviso de que no da títulos (PANT-9)', () => {
    for (const cumple of [true, false]) {
      expect(vista(cumple, undefined)).toContain(`<p class="bucle__aviso" role="note">${TEXTO_DEL_AVISO}</p>`);
    }
  });

  it('sin `otroAprobadoDesde` no dice desde cuándo (TARE-3.7)', () => {
    expect(vista(false, undefined)).not.toContain('Otro examen final');
  });

  it('con `otroAprobadoDesde` lo dice con la fecha en español, tras el aviso (TARE-3.7)', () => {
    const html = vista(false, '2026-12-03');
    const frase = '<p>Otro examen final aprobado te dará el nivel desde el 3 de diciembre de 2026.</p>';
    expect(html).toContain(frase);
    expect(html.indexOf('bucle__aviso')).toBeLessThan(html.indexOf(frase));
  });

  it('explica cómo se define, sin cifras (TARE-3.7)', () => {
    const html = vista(true, undefined);
    expect(html).toContain('<h2 id="titulo-convencion">Cómo se define</h2>');
    expect(html).toContain(
      '<p>Dos exámenes finales aprobados, con preguntas que no habías visto. Esta definición de nivel experto es una ' +
        'convención propuesta, no un estándar validado.</p>',
    );
    expect(html).not.toContain('meses');
  });

  it('escapa el dominio (TARE-3.7)', () => {
    const html = vista(true, undefined, HOSTIL);
    expect(html).toContain(`<p class="etiqueta texto-suave">${HOSTIL_ESCAPADO}</p>`);
    expect(html).not.toContain(HOSTIL);
  });
});
