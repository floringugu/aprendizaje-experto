import { describe, expect, it } from 'vitest';
import type { ModeloDeBucle } from '../../../../../src/aplicacion/pant/pantalla-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../../src/dominio/bucl/pasos.ts';
import { cuerpoDeResultados } from '../../../../../src/interfaz/pantallas/bucl/resultados.ts';

// El paso 1 del bucle, «Resultados» (BUCL-1): el acierto sin ayuda de cada objetivo en la semana.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function modelo(resultados: ModeloDeBucle['resultados']): ModeloDeBucle {
  return {
    paso: 'resultados',
    pasos: PASOS_DEL_BUCLE,
    resultados,
    calibracion: { hayRespuestas: false, siluetas: [], tarjetas: [], textos: [] },
    ajuste: { primerBucle: true, cambios: [], siguenIgual: [] },
    repasos: { ventanaDias: 7, cantidad: 0 },
    plan: {
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      puedeConfirmarAnterior: false,
      recordatorioSueno: false,
    },
  };
}

describe('cuerpoDeResultados', () => {
  it('pone la etiqueta del paso y el título (BUCL-1)', () => {
    const html = cuerpoDeResultados(modelo([]));

    expect(html).toContain('<p class="etiqueta texto-suave">Paso 1 de 5 · Resultados</p>');
    expect(html).toContain('<h2 class="ficha__texto">Acierto sin ayuda en las pruebas de esta semana</h2>');
  });

  it('por cada objetivo, su nombre, su porcentaje y su barra (BUCL-1)', () => {
    const html = cuerpoDeResultados(
      modelo([
        { objetivo: 'obj-fuerza', porcentaje: 90 },
        { objetivo: 'obj-energia', porcentaje: 0 },
      ]),
    );

    expect(html).toContain('<span class="bucle__objetivo">obj-fuerza</span><span class="bucle__valor">90 %</span>');
    expect(html).toContain('<progress class="bucle__barra" max="100" value="90" aria-label="obj-fuerza: 90 %">');
    expect(html).toContain('<span class="bucle__valor">0 %</span>');
    expect(html).toContain('value="0" aria-label="obj-energia: 0 %"');
    expect(html.indexOf('obj-fuerza')).toBeLessThan(html.indexOf('obj-energia'));
  });

  it('un objetivo al cien por cien enseña 100 % (BUCL-1)', () => {
    expect(cuerpoDeResultados(modelo([{ objetivo: 'a', porcentaje: 100 }]))).toContain(
      'value="100" aria-label="a: 100 %"',
    );
  });

  it('sin resultados, lo dice y no pone barras (BUCL-1)', () => {
    const html = cuerpoDeResultados(modelo([]));

    expect(html).toContain('<p>Esta semana no hay problemas respondidos sin ayuda.</p>');
    expect(html).not.toContain('<progress');
    expect(html).not.toContain('bucle__resultado');
  });

  it('con resultados, no pone el aviso de que no hay (BUCL-1)', () => {
    expect(cuerpoDeResultados(modelo([{ objetivo: 'a', porcentaje: 50 }]))).not.toContain('no hay problemas');
  });

  it('lleva «Qué cuenta aquí» cerrado, con lo que cuenta (BUCL-1)', () => {
    const html = cuerpoDeResultados(modelo([]));

    expect(html).toContain('<details class="desplegable">');
    expect(html).toContain('Qué cuenta aquí</summary>');
    expect(html).toContain('No cuentan las prepreguntas ni el primer intento de un tema nuevo.');
  });

  it('no enseña el recuento «N de M» (BUCL-1)', () => {
    const html = cuerpoDeResultados(modelo([{ objetivo: 'a', porcentaje: 90 }]));

    // Sin la etiqueta «Paso 1 de 5», que lleva su propio «de».
    expect(html.replace('Paso 1 de 5', '')).not.toMatch(/\d+ de \d+/);
  });

  it('escapa el objetivo en el texto y en el aria-label (BUCL-1)', () => {
    const html = cuerpoDeResultados(modelo([{ objetivo: HOSTIL, porcentaje: 50 }]));

    expect(html).toContain(`<span class="bucle__objetivo">${HOSTIL_ESCAPADO}</span>`);
    expect(html).toContain(`aria-label="${HOSTIL_ESCAPADO}: 50 %"`);
    expect(html).not.toContain('<b a=');
  });
});
