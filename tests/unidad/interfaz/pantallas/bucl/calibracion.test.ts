import { describe, expect, it } from 'vitest';
import type { Calibracion, Silueta, Tarjeta } from '../../../../../src/aplicacion/bucl/bucle.ts';
import type { ModeloDeBucle } from '../../../../../src/aplicacion/pant/pantalla-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../../src/dominio/bucl/pasos.ts';
import { cuerpoDeCalibracion } from '../../../../../src/interfaz/pantallas/bucl/calibracion.ts';

// El paso 2 del bucle, «Calibración» (CALI-4 a CALI-6): cifras, tarjetas, siluetas o el aviso de que no hay nada.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

// El plan y los repasos no importan en este paso: valores cualesquiera, pero válidos.
const PLAN_DE_RELLENO: ModeloDeBucle['plan'] = {
  formatoIntencion: 'si X, entonces Y',
  pideIntencion: false,
  puedeConfirmarAnterior: false,
  recordatorioSueno: false,
};

function modelo(calibracion: Partial<Calibracion>, nombres: ModeloDeBucle['nombres'] = {}): ModeloDeBucle {
  return {
    paso: 'calibracion',
    pasos: PASOS_DEL_BUCLE,
    nombres,
    resultados: [],
    calibracion: { hayRespuestas: true, siluetas: [], tarjetas: [], textos: [], ...calibracion },
    ajuste: { primerBucle: true, cambios: [], siguenIgual: [] },
    repasos: { ventanaDias: 7, cantidad: 0 },
    plan: PLAN_DE_RELLENO,
  };
}

function conCifras(diferencia: number): Partial<Calibracion> {
  return { confianzaMedia: 72, acierto: 64, diferencia };
}

const DIBUJO = {
  contorno: 80,
  relleno: 50,
  frecuencia: '6 de 10',
  forma: 'contorno_sobresale',
  frase: 'La confianza supera al acierto en 30 puntos',
} as const;

const SILUETA_CON_DIBUJO: Silueta = {
  objetivo: 'O1',
  grupo: 'practicados',
  titulo: 'O1, ítems practicados',
  texto: 'no se ve',
  dibujo: DIBUJO,
};

const SILUETA_SIN_DIBUJO: Silueta = {
  objetivo: 'O2',
  grupo: 'reservados',
  titulo: 'O2, ítems reservados',
  texto: 'Aún no hay datos suficientes: 4 de 5 ítems',
};

function tarjeta(estado: Tarjeta['estado'], item = 'Ítem 1'): Tarjeta {
  return { objetivo: 'O1', item, estado };
}

describe('cuerpoDeCalibracion', () => {
  it('pone la etiqueta del paso y el título (CALI-4)', () => {
    const html = cuerpoDeCalibracion(modelo({}));

    expect(html).toContain('<p class="etiqueta texto-suave">Paso 2 de 5 · Calibración</p>');
    expect(html).toContain('<h2 class="ficha__texto">Confianza y acierto de esta semana</h2>');
  });

  describe('las cifras', () => {
    it('enseñan confianza, acierto y la diferencia positiva con «+» (CALI-4)', () => {
      const html = cuerpoDeCalibracion(modelo(conCifras(8)));

      expect(html).toContain(
        '<span class="cifra__valor">72 %</span><span class="cifra__nombre">confianza media</span>',
      );
      expect(html).toContain('<span class="cifra__valor">64 %</span><span class="cifra__nombre">acierto</span>');
      expect(html).toContain(
        '<span class="cifra__valor">+8</span><span class="cifra__nombre">puntos de diferencia</span>',
      );
    });

    it('con diferencia negativa usan el signo menos U+2212, no el guion (CALI-4)', () => {
      const html = cuerpoDeCalibracion(modelo(conCifras(-3)));

      expect(html).toContain('<span class="cifra__valor">−3</span>');
      expect(html).not.toContain('-3');
    });

    it('con diferencia cero enseñan «0», sin signo (CALI-4)', () => {
      const html = cuerpoDeCalibracion(modelo(conCifras(0)));

      expect(html).toContain(
        '<span class="cifra__valor">0</span><span class="cifra__nombre">puntos de diferencia</span>',
      );
      expect(html).not.toContain('+0');
    });

    it('si falta cualquiera de las tres, no enseñan ninguna (CALI-4)', () => {
      expect(cuerpoDeCalibracion(modelo({ confianzaMedia: 72, acierto: 64 }))).not.toContain('class="cifras"');
      expect(cuerpoDeCalibracion(modelo({ confianzaMedia: 72, diferencia: 8 }))).not.toContain('class="cifras"');
      expect(cuerpoDeCalibracion(modelo({ acierto: 64, diferencia: 8 }))).not.toContain('class="cifras"');
    });
  });

  describe('las tarjetas', () => {
    it('enseñan el recuento y una línea por tarjeta con su marca (CALI-5)', () => {
      const html = cuerpoDeCalibracion(
        modelo({
          tarjetas: [tarjeta('sigue_en_pie', 'Ítem 1'), tarjeta('fallada_en_la_prueba', 'Ítem 2')],
          recuento: 'Siguen en pie 1 de 2',
        }),
      );

      expect(html).toContain('<p>Siguen en pie 1 de 2</p>');
      expect(html).toContain('<ul class="lista">');
      expect(html).toContain('O1: Ítem 1 <span class="marca marca--hecho">Sigue en pie</span>');
      expect(html).toContain('O1: Ítem 2 <span class="marca marca--aviso">Fallada en la prueba</span>');
      expect(html.indexOf('Ítem 1')).toBeLessThan(html.indexOf('Ítem 2'));
    });

    it('nombran el objetivo por su nombre y no por su id (@PANT-14.1)', () => {
      const html = cuerpoDeCalibracion(
        modelo({ tarjetas: [{ objetivo: 'limites', item: 'Ítem 1', estado: 'sigue_en_pie' }] }, { limites: 'Límites' }),
      );

      expect(html).toContain('Límites: Ítem 1 ');
      expect(html).not.toContain('limites');
    });

    it('sin recuento no ponen el párrafo, y no se abren: sin enlaces (CALI-5)', () => {
      const html = cuerpoDeCalibracion(modelo({ tarjetas: [tarjeta('sigue_en_pie')] }));

      expect(html).not.toContain('Siguen en pie');
      expect(html).not.toContain('<a ');
    });

    it('van antes que las siluetas: con las dos, solo salen las tarjetas (CALI-6)', () => {
      const html = cuerpoDeCalibracion(modelo({ tarjetas: [tarjeta('sigue_en_pie')], siluetas: [SILUETA_CON_DIBUJO] }));

      expect(html).toContain('class="lista"');
      expect(html).not.toContain('class="silueta"');
      expect(html).not.toContain('silueta__leyenda');
    });

    it('escapan el objetivo, el ítem y el recuento (CALI-5)', () => {
      const html = cuerpoDeCalibracion(
        modelo({
          tarjetas: [{ objetivo: HOSTIL, item: HOSTIL, estado: 'sigue_en_pie' }],
          recuento: HOSTIL,
        }),
      );

      expect(html).toContain(`<p>${HOSTIL_ESCAPADO}</p>`);
      expect(html).toContain(`<li>${HOSTIL_ESCAPADO}: ${HOSTIL_ESCAPADO} <span`);
      expect(html).not.toContain('<b a=');
    });
  });

  describe('las siluetas', () => {
    it('ponen la leyenda con sus dos muestras (CALI-4)', () => {
      const html = cuerpoDeCalibracion(modelo({ siluetas: [SILUETA_CON_DIBUJO] }));

      expect(html).toContain('<ul class="silueta__leyenda">');
      expect(html).toContain(
        '<span class="silueta__muestra silueta__muestra--contorno" aria-hidden="true"></span>confianza',
      );
      expect(html).toContain(
        '<span class="silueta__muestra silueta__muestra--relleno" aria-hidden="true"></span>acierto sin ayuda',
      );
    });

    it('con dibujo, enseñan el título, el svg con sus anchos, la frase y la frecuencia (CALI-4)', () => {
      const html = cuerpoDeCalibracion(modelo({ siluetas: [SILUETA_CON_DIBUJO] }));

      expect(html).toContain('<span class="silueta__titulo">O1, ítems practicados</span>');
      expect(html).toContain(
        '<svg class="silueta__dibujo" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="La confianza supera al acierto en 30 puntos">',
      );
      expect(html).toContain('<rect class="silueta__relleno" x="0" y="1" width="50" height="8"/>');
      expect(html).toContain('<rect class="silueta__contorno" x="0" y="0" width="80" height="10"/>');
      expect(html).toContain('<p class="silueta__frase">La confianza supera al acierto en 30 puntos</p>');
      expect(html).toContain('<span class="silueta__frecuencia">6 de 10</span>');
      expect(html).not.toContain('no se ve');
    });

    it('sin dibujo, solo enseñan el texto: ni svg ni frecuencia (CALI-4)', () => {
      const html = cuerpoDeCalibracion(modelo({ siluetas: [SILUETA_SIN_DIBUJO] }));

      expect(html).toContain('<span class="silueta__titulo">O2, ítems reservados</span>');
      expect(html).toContain('<p class="silueta__frase">Aún no hay datos suficientes: 4 de 5 ítems</p>');
      expect(html).not.toContain('<svg');
      expect(html).not.toContain('silueta__frecuencia');
    });

    it('varias siluetas salen en su orden, con una sola leyenda (CALI-4)', () => {
      const html = cuerpoDeCalibracion(modelo({ siluetas: [SILUETA_CON_DIBUJO, SILUETA_SIN_DIBUJO] }));

      expect(html.indexOf('O1, ítems practicados')).toBeLessThan(html.indexOf('O2, ítems reservados'));
      expect(html.split('silueta__leyenda').length).toBe(2);
      expect(html.split('<div class="silueta">').length).toBe(3);
    });

    it('escapan el título, el texto, la frase y la frecuencia, también en el aria-label (CALI-4)', () => {
      const conDibujo: Silueta = {
        ...SILUETA_CON_DIBUJO,
        titulo: HOSTIL,
        dibujo: { ...DIBUJO, frase: HOSTIL, frecuencia: HOSTIL },
      };
      const sinDibujo: Silueta = { ...SILUETA_SIN_DIBUJO, texto: HOSTIL };
      const html = cuerpoDeCalibracion(modelo({ siluetas: [conDibujo, sinDibujo] }));

      expect(html).toContain(`<span class="silueta__titulo">${HOSTIL_ESCAPADO}</span>`);
      expect(html).toContain(`aria-label="${HOSTIL_ESCAPADO}"`);
      expect(html).toContain(`<span class="silueta__frecuencia">${HOSTIL_ESCAPADO}</span>`);
      expect(html).toContain(`<p class="silueta__frase">${HOSTIL_ESCAPADO}</p>`);
      expect(html).not.toContain('<b a=');
    });
  });

  describe('sin tarjetas ni siluetas', () => {
    it('con respuestas, dice que aún no hay datos suficientes (CALI-6)', () => {
      const html = cuerpoDeCalibracion(modelo({ hayRespuestas: true }));

      expect(html).toContain('<p>Aún no hay datos suficientes para enseñar tu calibración.</p>');
      expect(html).not.toContain('no declaraste');
    });

    it('sin respuestas, dice que no declaró su confianza (CALI-6)', () => {
      const html = cuerpoDeCalibracion(modelo({ hayRespuestas: false }));

      expect(html).toContain(
        '<p>Esta semana no declaraste tu confianza en ninguna respuesta, así que no hay calibración que enseñar.</p>',
      );
      expect(html).not.toContain('Aún no hay datos');
    });

    it('con siluetas o tarjetas, no sale ningún aviso (CALI-6)', () => {
      expect(cuerpoDeCalibracion(modelo({ siluetas: [SILUETA_SIN_DIBUJO] }))).not.toContain('calibración que enseñar');
      expect(cuerpoDeCalibracion(modelo({ tarjetas: [tarjeta('sigue_en_pie')] }))).not.toContain('Aún no hay datos');
    });
  });
});
