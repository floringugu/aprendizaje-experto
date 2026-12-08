import { describe, expect, it } from 'vitest';
import type { ModeloDeBucle } from '../../../../../src/aplicacion/pant/pantalla-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../../src/dominio/bucl/pasos.ts';
import { cuerpoDePlan } from '../../../../../src/interfaz/pantallas/bucl/plan.ts';

// El paso 5 del bucle, «Tu plan» (BUCL-3.1, BUCL-3.2): la intención «si X, entonces Y» antes de terminar.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

const PISTA_CON_ANTERIOR =
  '<p class="bucle__pista texto-suave" id="pista-intencion">Para terminar, mantén tu intención o escribe otra con su «si» y su «entonces».</p>';
const PISTA_SIN_ANTERIOR =
  '<p class="bucle__pista texto-suave" id="pista-intencion">Para terminar, escribe tu intención con su «si» y su «entonces».</p>';
const OCULTO_OTRA = '<input type="hidden" name="intencion" value="otra" form="terminar-bucle">';

function modelo(plan: Partial<ModeloDeBucle['plan']>): ModeloDeBucle {
  return {
    paso: 'revision_plan',
    pasos: PASOS_DEL_BUCLE,
    nombres: {},
    resultados: [],
    calibracion: { hayRespuestas: false, siluetas: [], tarjetas: [], textos: [] },
    ajuste: { primerBucle: false, cambios: [], siguenIgual: [] },
    repasos: { ventanaDias: 7, cantidad: 0 },
    plan: {
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      puedeConfirmarAnterior: false,
      recordatorioSueno: false,
      ...plan,
    },
  };
}

const CON_ANTERIOR = { puedeConfirmarAnterior: true, intencionAnterior: 'Si son las 7:00, empiezo a estudiar.' };

describe('cuerpoDePlan', () => {
  it('pone la etiqueta del paso y el título (BUCL-3.1)', () => {
    const html = cuerpoDePlan(modelo({}), 'fisica');

    expect(html).toContain('<p class="etiqueta texto-suave">Paso 5 de 5 · Tu plan</p>');
    expect(html).toContain('<h2 class="ficha__texto">Cuándo y dónde vas a estudiar esta semana</h2>');
  });

  describe('con intención anterior', () => {
    it('enseña la intención y dos radios de «intencion» asociados al formulario (BUCL-3.2)', () => {
      const html = cuerpoDePlan(modelo(CON_ANTERIOR), 'fisica');

      expect(html).toContain('<fieldset class="bucle__intencion"><legend>Tu intención de la semana pasada</legend>');
      expect(html).toContain('<p>Si son las 7:00, empiezo a estudiar.</p>');
      expect(html).toContain(
        '<input type="radio" name="intencion" value="mantener" form="terminar-bucle"> Mantenerla</label>',
      );
      expect(html).toContain(
        '<input type="radio" name="intencion" value="otra" form="terminar-bucle"> Escribir otra</label>',
      );
      expect(html).not.toContain(OCULTO_OTRA);
    });

    it('mete los campos nuevos en el contenedor que el CSS despliega con «Escribir otra» (BUCL-3.2)', () => {
      const html = cuerpoDePlan(modelo(CON_ANTERIOR), 'fisica');

      expect(html).toContain('<div class="bucle__intencion-nueva"><div class="campo"><label for="si">');
      expect(html.indexOf('bucle__intencion-nueva')).toBeLessThan(html.indexOf('id="entonces"'));
    });

    it('la pista pide mantenerla o escribir otra (BUCL-3.2)', () => {
      const html = cuerpoDePlan(modelo(CON_ANTERIOR), 'fisica');

      expect(html).toContain(PISTA_CON_ANTERIOR);
      expect(html).not.toContain(PISTA_SIN_ANTERIOR);
    });

    it('escapa la intención anterior (BUCL-3.2)', () => {
      const html = cuerpoDePlan(modelo({ ...CON_ANTERIOR, intencionAnterior: HOSTIL }), 'fisica');

      expect(html).toContain(`<p>${HOSTIL_ESCAPADO}</p>`);
      expect(html).not.toContain('<b a=');
    });
  });

  describe('sin intención anterior', () => {
    it('no pone radios y manda «otra» en un campo oculto (BUCL-3.1)', () => {
      const html = cuerpoDePlan(modelo({}), 'fisica');

      expect(html).toContain(OCULTO_OTRA);
      expect(html).not.toContain('type="radio"');
      expect(html).not.toContain('<fieldset');
    });

    it('los campos nuevos van sin contenedor, siempre a la vista (BUCL-3.1)', () => {
      const html = cuerpoDePlan(modelo({}), 'fisica');

      expect(html).not.toContain('bucle__intencion-nueva');
      expect(html).toContain('<div class="campo"><label for="si">Si…</label>');
    });

    it('la pista pide escribir la intención (BUCL-3.1)', () => {
      const html = cuerpoDePlan(modelo({}), 'fisica');

      expect(html).toContain(PISTA_SIN_ANTERIOR);
      expect(html).not.toContain(PISTA_CON_ANTERIOR);
    });

    it('si puede confirmar pero no hay intención guardada, tampoco hay radios (BUCL-3.1)', () => {
      const html = cuerpoDePlan(modelo({ puedeConfirmarAnterior: true }), 'fisica');

      expect(html).toContain(OCULTO_OTRA);
      expect(html).not.toContain('type="radio"');
    });

    it('si hay intención guardada pero no puede confirmarla, tampoco hay radios (BUCL-3.1)', () => {
      const html = cuerpoDePlan(modelo({ puedeConfirmarAnterior: false, intencionAnterior: 'Si x, y.' }), 'fisica');

      expect(html).toContain(OCULTO_OTRA);
      expect(html).not.toContain('Si x, y.');
    });
  });

  it('los dos campos de la intención nueva llevan su etiqueta, su nombre y su formulario (BUCL-3.1)', () => {
    const html = cuerpoDePlan(modelo({}), 'fisica');

    expect(html).toContain(
      '<div class="campo"><label for="si">Si…</label><input type="text" id="si" name="si" form="terminar-bucle" autocomplete="off" aria-describedby="pista-intencion"></div>',
    );
    expect(html).toContain(
      '<div class="campo"><label for="entonces">…entonces</label><input type="text" id="entonces" name="entonces" form="terminar-bucle" autocomplete="off" aria-describedby="pista-intencion"></div>',
    );
  });

  describe('el recordatorio de sueño', () => {
    it('sale con `recordatorioSueno` (BUCL-3.1)', () => {
      expect(cuerpoDePlan(modelo({ recordatorioSueno: true }), 'fisica')).toContain(
        '<p class="bucle__sueno">No recortes sueño para estudiar. Dormir lo de siempre ayuda a fijar lo que practicas.</p>',
      );
    });

    it('no sale sin él (BUCL-3.1)', () => {
      expect(cuerpoDePlan(modelo({ recordatorioSueno: false }), 'fisica')).not.toContain('bucle__sueno');
    });
  });

  describe('el formulario', () => {
    it('envía a «/bucle/terminar» con solo el dominio dentro (BUCL-3.1)', () => {
      const html = cuerpoDePlan(modelo({}), 'fisica');

      expect(html).toContain(
        '<form id="terminar-bucle" method="post" action="/bucle/terminar" data-intencion><input type="hidden" name="dominio" value="fisica"></form>',
      );
    });

    it('escapa el dominio (BUCL-3.1)', () => {
      const html = cuerpoDePlan(modelo({}), HOSTIL);

      expect(html).toContain(`name="dominio" value="${HOSTIL_ESCAPADO}"`);
      expect(html).not.toContain('<b a=');
    });

    it('va después de los campos, que quedan fuera y asociados por `form=` (BUCL-3.1)', () => {
      const html = cuerpoDePlan(modelo(CON_ANTERIOR), 'fisica');

      expect(html.indexOf('<form id="terminar-bucle"')).toBeGreaterThan(html.indexOf('name="entonces"'));
      expect(html.split('form="terminar-bucle"').length).toBe(5);
    });
  });
});
