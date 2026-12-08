import { describe, expect, it } from 'vitest';
import type { ModeloDeBucle } from '../../../../../src/aplicacion/pant/pantalla-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../../src/dominio/bucl/pasos.ts';
import { cuerpoDeRepasos } from '../../../../../src/interfaz/pantallas/bucl/repasos.ts';

// El paso 4 del bucle, «Repasos» (BUCL-2.3): cuántos repasos vienen y que sus fechas se han recalculado.

function modelo(cantidad: number, ventanaDias: number): ModeloDeBucle {
  return {
    paso: 'repasos',
    pasos: PASOS_DEL_BUCLE,
    nombres: {},
    resultados: [],
    calibracion: { hayRespuestas: false, siluetas: [], tarjetas: [], textos: [] },
    ajuste: { primerBucle: true, cambios: [], siguenIgual: [] },
    repasos: { ventanaDias, cantidad },
    plan: {
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      puedeConfirmarAnterior: false,
      recordatorioSueno: false,
    },
  };
}

function cifra(cantidad: number, ventanaDias: number): string {
  const html = cuerpoDeRepasos(modelo(cantidad, ventanaDias));
  return html.slice(html.indexOf('<p class="cifra'), html.indexOf('</p>', html.indexOf('<p class="cifra')));
}

describe('cuerpoDeRepasos', () => {
  it('pone la etiqueta del paso (BUCL-2.3)', () => {
    expect(cuerpoDeRepasos(modelo(23, 7))).toContain('<p class="etiqueta texto-suave">Paso 4 de 5 · Repasos</p>');
  });

  it('enseña la cantidad y la ventana en plural (BUCL-2.3)', () => {
    expect(cifra(23, 7)).toBe(
      '<p class="cifra cifra--grande"><span class="cifra__valor">23</span><span class="cifra__nombre">repasos en los próximos 7 días</span>',
    );
  });

  it('con un repaso, «repaso» en singular (BUCL-2.3)', () => {
    expect(cifra(1, 7)).toContain('>1</span><span class="cifra__nombre">repaso en los próximos 7 días');
  });

  it('con cero repasos, «repasos» en plural (BUCL-2.3)', () => {
    expect(cifra(0, 7)).toContain('>0</span><span class="cifra__nombre">repasos en los próximos 7 días');
  });

  it('con ventana de un día, «día» en singular (BUCL-2.3)', () => {
    expect(cifra(5, 1)).toContain('repasos en los próximos 1 día</span>');
    expect(cifra(1, 1)).toContain('repaso en los próximos 1 día</span>');
  });

  it('dice que las fechas se han vuelto a calcular (BUCL-2.3)', () => {
    expect(cuerpoDeRepasos(modelo(3, 7))).toContain(
      '<p>Las fechas de los repasos se han vuelto a calcular con lo que respondiste esta semana, hasta la próxima revisión.</p>',
    );
  });

  it('lleva «Por qué cambian las fechas» cerrado, con su explicación (BUCL-2.3)', () => {
    const html = cuerpoDeRepasos(modelo(3, 7));

    expect(html).toContain('<details class="desplegable">');
    expect(html).toContain('Por qué cambian las fechas</summary>');
    expect(html).toContain('los que costaron vuelven antes y los que salieron fáciles, más tarde.');
  });
});
