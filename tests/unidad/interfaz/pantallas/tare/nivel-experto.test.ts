import { describe, expect, it } from 'vitest';
import { TEXTO_DEL_AVISO } from '../../../../../src/aplicacion/pant/aviso.ts';
import type { ExamenAprobado, NivelExperto } from '../../../../../src/aplicacion/tare/tareas.ts';
import { cuerpoDelNivelExperto, fechaEnEspanol } from '../../../../../src/interfaz/pantallas/tare/nivel-experto.ts';

// La vista «Nivel experto» (TARE-3, PANT-9): lo da el examen final aprobado, con el aviso de que no da títulos.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

const REGLA = { examenesRequeridos: 2, aciertoParaAprobar: 85, separacionMinimaMeses: 3 };

/** La vista de un dominio «Micro» con los datos del nivel que se le cambien. */
function vistaCon(resto: Partial<NivelExperto>, dominio = 'Micro'): string {
  return cuerpoDelNivelExperto({
    dominio,
    nivel: {
      cumpleDefinicionOperativa: false,
      examenesAprobados: [],
      regla: REGLA,
      avisos: [],
      otroAprobadoDesde: undefined,
      ...resto,
    },
  });
}

function vista(cumple: boolean, otroAprobadoDesde: string | undefined, dominio = 'Microeconomía'): string {
  return vistaCon({ cumpleDefinicionOperativa: cumple, otroAprobadoDesde }, dominio);
}

function examen(fecha: string, porcentaje: number): ExamenAprobado {
  return { fecha, acierto: { acertadas: porcentaje, cuentan: 100 }, porcentaje };
}

const ESPACIO_DURO = '\u00a0';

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

  it('explica cómo se define, con las cifras de la regla (TARE-3.7)', () => {
    const html = vista(true, undefined);
    expect(html).toContain('<h2 id="titulo-convencion">Cómo se define</h2>');
    expect(html).toContain(
      '<p>2 exámenes finales aprobados, separados al menos 3 meses y con preguntas que no habías visto. Esta definición ' +
        'de nivel experto es una convención propuesta, no un estándar validado.</p>',
    );
  });

  it('usa las cifras de la regla que le llegan, no las de la maqueta (TARE-3.7)', () => {
    const regla = { examenesRequeridos: 3, aciertoParaAprobar: 85, separacionMinimaMeses: 6 };
    const html = vistaCon({ regla });
    expect(html).toContain('<p>3 exámenes finales aprobados, separados al menos 6 meses y con');
    expect(html).not.toContain('2 exámenes');
  });

  it('escribe «1 mes» en singular cuando la separación es de un mes (TARE-3.7)', () => {
    const regla = { examenesRequeridos: 2, aciertoParaAprobar: 85, separacionMinimaMeses: 1 };
    const html = vistaCon({ regla });
    expect(html).toContain('separados al menos 1 mes y con preguntas');
    expect(html).not.toContain('1 meses');
  });

  it('no pinta el acierto para aprobar en la convención (TARE-3.7)', () => {
    expect(vista(true, undefined)).not.toContain('85');
  });

  it('escapa el dominio (TARE-3.7)', () => {
    const html = vista(true, undefined, HOSTIL);
    expect(html).toContain(`<p class="etiqueta texto-suave">${HOSTIL_ESCAPADO}</p>`);
    expect(html).not.toContain(HOSTIL);
  });
});

describe('cuerpoDelNivelExperto: la lista de exámenes aprobados', () => {
  it('sin exámenes no hay lista (TARE-3.7)', () => {
    expect(vista(false, undefined)).not.toContain('<ul');
  });

  it('con un examen, una fila con la fecha en español y el porcentaje con espacio duro (TARE-3.7)', () => {
    const html = vistaCon({ examenesAprobados: [examen('2026-01-15', 85)] });
    expect(html).toContain(
      `<ul class="lista"><li><span>15 de enero de 2026</span><span class="marca marca--hecho">85${ESPACIO_DURO}% · Aprobado</span></li></ul>`,
    );
  });

  it('con dos exámenes, una fila por examen y en su orden (TARE-3.7)', () => {
    const html = vistaCon({
      examenesAprobados: [examen('2026-01-15', 85), examen('2026-04-15', 92)],
    });
    expect(html.match(/<li>/gu)).toHaveLength(2);
    expect(html).toContain(`92${ESPACIO_DURO}% · Aprobado`);
    expect(html.indexOf('15 de enero de 2026')).toBeLessThan(html.indexOf('15 de abril de 2026'));
  });

  it('va dentro del bloque del nivel, tras el titular, tanto si cumple como si no (TARE-3.7)', () => {
    for (const cumple of [true, false]) {
      const html = vistaCon({ cumpleDefinicionOperativa: cumple, examenesAprobados: [examen('2026-01-15', 85)] });
      const lista = html.indexOf('<ul class="lista">');
      expect(lista).toBeGreaterThan(html.indexOf('</h2>'));
      expect(lista).toBeLessThan(html.indexOf('</section>'));
    }
  });

  it('escapa la fecha que no es una fecha válida (TARE-3.7)', () => {
    const html = vistaCon({ examenesAprobados: [examen(HOSTIL, 85)] });
    expect(html).toContain(`<span>${HOSTIL_ESCAPADO}</span>`);
    expect(html).not.toContain(HOSTIL);
  });
});
