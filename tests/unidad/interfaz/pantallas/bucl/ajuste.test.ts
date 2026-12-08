import { describe, expect, it } from 'vitest';
import type { ModeloDeBucle } from '../../../../../src/aplicacion/pant/pantalla-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../../src/dominio/bucl/pasos.ts';
import { cuerpoDeAjuste } from '../../../../../src/interfaz/pantallas/bucl/ajuste.ts';

// El paso 3 del bucle, «Ajuste de la ayuda» (AYUD-2): una frase por objetivo que cambia y una línea con los que no.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

const FRASE_MENOS = '<p>Un paso menos: el último paso de cada ejemplo lo resuelves tú.</p>';
const FRASE_MAS = '<p>Un paso más: el ejemplo vuelve a enseñarte el último paso.</p>';

function modelo(
  ajuste: Partial<ModeloDeBucle['ajuste']>,
  resultados: ModeloDeBucle['resultados'] = [],
  nombres: ModeloDeBucle['nombres'] = {},
): ModeloDeBucle {
  return {
    paso: 'ajuste_ayuda',
    pasos: PASOS_DEL_BUCLE,
    nombres,
    resultados,
    calibracion: { hayRespuestas: false, siluetas: [], tarjetas: [], textos: [] },
    ajuste: { primerBucle: false, cambios: [], siguenIgual: [], ...ajuste },
    repasos: { ventanaDias: 7, cantidad: 0 },
    plan: {
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      puedeConfirmarAnterior: true,
      recordatorioSueno: false,
    },
  };
}

describe('cuerpoDeAjuste', () => {
  it('pone la etiqueta del paso y el título (AYUD-2)', () => {
    const html = cuerpoDeAjuste(modelo({}));

    expect(html).toContain('<p class="etiqueta texto-suave">Paso 3 de 5 · Ajuste de la ayuda</p>');
    expect(html).toContain('<h2 class="ficha__texto">Tus ejemplos resueltos, desde hoy</h2>');
  });

  describe('el párrafo explicativo', () => {
    it('sale solo en el primer bucle (AYUD-2)', () => {
      const primero = cuerpoDeAjuste(modelo({ primerBucle: true }));
      const despues = cuerpoDeAjuste(modelo({ primerBucle: false }));

      expect(primero).toContain('<p>Un ejemplo resuelto te enseña un problema paso a paso.');
      expect(primero).toContain('Si te cuesta, vuelve a enseñártelo.</p>');
      expect(despues).not.toContain('Un ejemplo resuelto te enseña');
    });
  });

  describe('los nombres de los objetivos (@PANT-14.1)', () => {
    const NOMBRES = { limites: 'Límites', derivadas: 'Derivadas', integrales: 'Integrales' };

    it('un cambio nombra el objetivo por su nombre y no por su id', () => {
      const html = cuerpoDeAjuste(modelo({ cambios: [{ objetivo: 'limites', cambio: 'menos' }] }, [], NOMBRES));

      expect(html).toContain('<span class="bucle__objetivo">Límites</span>');
      expect(html).not.toContain('>limites<');
    });

    it('la frase de los que siguen igual los nombra por su nombre, y un id sin nombre sale tal cual', () => {
      const html = cuerpoDeAjuste(modelo({ siguenIgual: ['limites', 'derivadas', 'sin-nombre'] }, [], NOMBRES));

      expect(html).toContain('<p>Límites, Derivadas y sin-nombre siguen igual.</p>');
    });
  });

  describe('los cambios', () => {
    it('«menos» lleva su marca, su frase y el acierto del objetivo (AYUD-2)', () => {
      const html = cuerpoDeAjuste(
        modelo({ cambios: [{ objetivo: 'O1', cambio: 'menos' }] }, [{ objetivo: 'O1', porcentaje: 90 }]),
      );

      expect(html).toContain('<div class="cambio"><span class="bucle__objetivo">O1</span>');
      expect(html).toContain('<span class="marca marca--hecho">Menos ayuda</span>');
      expect(html).toContain(FRASE_MENOS);
      expect(html).toContain('<p class="texto-suave">90 % de acierto sin ayuda</p>');
      expect(html).not.toContain('Más ayuda');
      expect(html).not.toContain(FRASE_MAS);
    });

    it('«mas» lleva su marca y su frase (AYUD-2)', () => {
      const html = cuerpoDeAjuste(
        modelo({ cambios: [{ objetivo: 'O1', cambio: 'mas' }] }, [{ objetivo: 'O1', porcentaje: 40 }]),
      );

      expect(html).toContain('<span class="marca marca--aviso">Más ayuda</span>');
      expect(html).toContain(FRASE_MAS);
      expect(html).toContain('40 % de acierto sin ayuda');
      expect(html).not.toContain('Menos ayuda');
      expect(html).not.toContain(FRASE_MENOS);
    });

    it('un objetivo que no está en los resultados no enseña acierto (AYUD-2)', () => {
      const html = cuerpoDeAjuste(
        modelo({ cambios: [{ objetivo: 'O1', cambio: 'menos' }] }, [{ objetivo: 'O2', porcentaje: 90 }]),
      );

      expect(html).not.toContain('de acierto sin ayuda');
    });

    it('un acierto del cero por ciento se enseña (AYUD-2)', () => {
      const html = cuerpoDeAjuste(
        modelo({ cambios: [{ objetivo: 'O1', cambio: 'mas' }] }, [{ objetivo: 'O1', porcentaje: 0 }]),
      );

      expect(html).toContain('0 % de acierto sin ayuda');
    });

    it('varios salen en su orden y no ponen el aviso de que nada cambia (AYUD-2)', () => {
      const html = cuerpoDeAjuste(
        modelo({
          cambios: [
            { objetivo: 'O1', cambio: 'menos' },
            { objetivo: 'O2', cambio: 'mas' },
          ],
        }),
      );

      expect(html.indexOf('O1')).toBeLessThan(html.indexOf('O2'));
      expect(html.split('<div class="cambio">').length).toBe(3);
      expect(html).not.toContain('no cambia en ningún objetivo');
    });

    it('escapan el objetivo (AYUD-2)', () => {
      const html = cuerpoDeAjuste(modelo({ cambios: [{ objetivo: HOSTIL, cambio: 'menos' }] }));

      expect(html).toContain(`<span class="bucle__objetivo">${HOSTIL_ESCAPADO}</span>`);
      expect(html).not.toContain('<b a=');
    });
  });

  describe('los que siguen igual', () => {
    it('uno: «A sigue igual.» (AYUD-2)', () => {
      expect(cuerpoDeAjuste(modelo({ siguenIgual: ['O1'] }))).toContain('<p>O1 sigue igual.</p>');
    });

    it('dos: «A y B siguen igual.» (AYUD-2)', () => {
      expect(cuerpoDeAjuste(modelo({ siguenIgual: ['O1', 'O2'] }))).toContain('<p>O1 y O2 siguen igual.</p>');
    });

    it('tres: «A, B y C siguen igual.» (AYUD-2)', () => {
      expect(cuerpoDeAjuste(modelo({ siguenIgual: ['O1', 'O2', 'O3'] }))).toContain('<p>O1, O2 y O3 siguen igual.</p>');
    });

    it('ninguno: no hay línea (AYUD-2)', () => {
      expect(cuerpoDeAjuste(modelo({ siguenIgual: [] }))).not.toContain('igual.');
    });

    it('escapan los objetivos (AYUD-2)', () => {
      const html = cuerpoDeAjuste(modelo({ siguenIgual: [HOSTIL, 'O2'] }));

      expect(html).toContain(`<p>${HOSTIL_ESCAPADO} y O2 siguen igual.</p>`);
      expect(html).not.toContain('<b a=');
    });
  });

  describe('sin cambios', () => {
    it('dice que la ayuda no cambia en ningún objetivo (AYUD-2)', () => {
      const html = cuerpoDeAjuste(modelo({}));

      expect(html).toContain('<p><strong>Esta semana tu ayuda no cambia en ningún objetivo.</strong></p>');
      expect(html).not.toContain('class="cambio"');
    });

    it('los que siguen igual van tras el aviso (AYUD-2)', () => {
      const html = cuerpoDeAjuste(modelo({ siguenIgual: ['O1'] }));

      expect(html.indexOf('no cambia en ningún objetivo')).toBeLessThan(html.indexOf('O1 sigue igual.'));
    });
  });

  describe('«Cómo se decide»', () => {
    it('va plegado salvo en el primer bucle (AYUD-2)', () => {
      const primero = cuerpoDeAjuste(modelo({ primerBucle: true }));
      const despues = cuerpoDeAjuste(modelo({ primerBucle: false }));

      expect(primero).toContain('<details class="desplegable" open>');
      expect(despues).toContain('<details class="desplegable">');
      expect(despues).not.toContain(' open>');
    });

    it('lleva su título y el texto de la maqueta (AYUD-2)', () => {
      const html = cuerpoDeAjuste(modelo({}));

      expect(html).toContain('Cómo se decide</summary>');
      expect(html).toContain('Con un 85 % o más de aciertos, el ejemplo te enseña un paso menos');
      expect(html).toContain('ese objetivo se practica solo con problemas.</p></details>');
    });
  });
});
