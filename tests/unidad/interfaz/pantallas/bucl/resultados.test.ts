import { describe, expect, it } from 'vitest';
import type { ModeloDeBucle } from '../../../../../src/aplicacion/pant/pantalla-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../../src/dominio/bucl/pasos.ts';
import { paradaDeObjetivo } from '../../../../../src/interfaz/render/parada-de-objetivo.ts';
import { cuerpoDeResultados } from '../../../../../src/interfaz/pantallas/bucl/resultados.ts';

// El paso 1 del bucle, «Resultados» (BUCL-1): el acierto sin ayuda de cada objetivo en la semana.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function modelo(resultados: ModeloDeBucle['resultados'], nombres: ModeloDeBucle['nombres'] = {}): ModeloDeBucle {
  return {
    paso: 'resultados',
    pasos: PASOS_DEL_BUCLE,
    nombres,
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

  it('por cada objetivo, su nombre, su porcentaje y su barra dentro de .bucle__resultado, en una fila (BUCL-1)', () => {
    const html = cuerpoDeResultados(
      modelo([
        { objetivo: 'obj-fuerza', porcentaje: 90 },
        { objetivo: 'obj-energia', porcentaje: 0 },
      ]),
    );

    expect(html).toContain(
      '<div class="bucle__fila"><div class="bucle__resultado">' +
        '<span class="bucle__objetivo"><span class="objetivo__nombre">obj-fuerza</span></span>' +
        '<span class="bucle__valor">90 %</span>' +
        '<progress class="bucle__barra" max="100" value="90" aria-label="obj-fuerza: 90 %"></progress></div></div>',
    );
    expect(html).toContain('<span class="bucle__valor">0 %</span>');
    expect(html).toContain('value="0" aria-label="obj-energia: 0 %"');
    expect(html.indexOf('obj-fuerza')).toBeLessThan(html.indexOf('obj-energia'));
  });

  it('sin parada, el objetivo se nombra por su nombre y no por su id; sin nombre, por el id (@PANT-14.1)', () => {
    const html = cuerpoDeResultados(
      modelo(
        [
          { objetivo: 'limites', porcentaje: 80 },
          { objetivo: 'sin-nombre', porcentaje: 10 },
        ],
        { limites: 'Límites' },
      ),
    );

    expect(html).toContain('<span class="objetivo__nombre">Límites</span>');
    expect(html).toContain('aria-label="Límites: 80 %"');
    expect(html).not.toContain('>limites<');
    expect(html).toContain('<span class="objetivo__nombre">sin-nombre</span>');
  });

  it('con parada, su círculo va delante del nombre, que es el de la parada (@PANT-11.9, @PANT-14.2)', () => {
    const parada = {
      nombre: 'Series',
      icono: 'serie',
      color: 'rango-bronce',
      candado: false,
      insignia: { forma: 'medalla', rango: 'Bronce', nivel: 'II' },
    } as const;
    const html = cuerpoDeResultados(modelo([{ objetivo: 'O2', porcentaje: 58, parada }]));

    expect(html).toContain(
      `<div class="bucle__resultado">${paradaDeObjetivo(parada)}<span class="bucle__objetivo">` +
        '<span class="objetivo__nombre">Series</span></span><span class="bucle__valor">58 %</span>',
    );
    expect(html).toContain('aria-label="Series: 58 %"');
    expect(html).not.toContain('O2');
  });

  it('con parada sin nombre, el nombre es el id del objetivo (@PANT-14.2)', () => {
    const html = cuerpoDeResultados(
      modelo([{ objetivo: 'O2', porcentaje: 58, parada: { color: 'sin-rango', candado: false } }]),
    );

    expect(html).toContain('<span class="objetivo__nombre">O2</span>');
    expect(html).toContain('aria-label="O2: 58 %"');
  });

  it('el cambio de rango va fuera de .bucle__resultado y dentro de la fila, con el punto del color de la parada (@PANT-11.9)', () => {
    const parada = { color: 'rango-oro', candado: false } as const;
    const html = cuerpoDeResultados(
      modelo([{ objetivo: 'O1', porcentaje: 92, parada, cambioDeRango: 'O1 sube a Oro' }]),
    );

    expect(html).toContain(
      '</progress></div><p class="bucle__cambio"><span class="punto rango--oro" aria-hidden="true"></span>O1 sube a Oro</p></div>',
    );
  });

  it('el cambio de rango sin parada o con parada sin color, lleva el punto sin clase de color (@PANT-11.9)', () => {
    const sinParada = cuerpoDeResultados(modelo([{ objetivo: 'O1', porcentaje: 92, cambioDeRango: 'cambio' }]));
    const sinColor = cuerpoDeResultados(
      modelo([
        { objetivo: 'O1', porcentaje: 92, parada: { color: 'sin-rango', candado: false }, cambioDeRango: 'cambio' },
      ]),
    );

    expect(sinParada).toContain('<p class="bucle__cambio"><span class="punto" aria-hidden="true"></span>cambio</p>');
    expect(sinColor).toContain('<p class="bucle__cambio"><span class="punto" aria-hidden="true"></span>cambio</p>');
  });

  it('sin cambio de rango no hay <p class="bucle__cambio"> (@PANT-11.9)', () => {
    expect(cuerpoDeResultados(modelo([{ objetivo: 'a', porcentaje: 50 }]))).not.toContain('bucle__cambio');
  });

  it('el nombre de la parada, el cambio de rango y el aria-label van escapados', () => {
    const parada = { nombre: HOSTIL, color: 'rango-oro', candado: false } as const;
    const html = cuerpoDeResultados(modelo([{ objetivo: 'O1', porcentaje: 50, parada, cambioDeRango: HOSTIL }]));

    expect(html).not.toContain('<b a=');
    expect(html).toContain(`<span class="objetivo__nombre">${HOSTIL_ESCAPADO}</span>`);
    expect(html).toContain(`aria-label="${HOSTIL_ESCAPADO}: 50 %"`);
    expect(html).toContain(`aria-hidden="true"></span>${HOSTIL_ESCAPADO}</p>`);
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

    expect(html).toContain(`<span class="objetivo__nombre">${HOSTIL_ESCAPADO}</span>`);
    expect(html).toContain(`aria-label="${HOSTIL_ESCAPADO}: 50 %"`);
    expect(html).not.toContain('<b a=');
  });
});
