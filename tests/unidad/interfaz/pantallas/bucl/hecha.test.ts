import { describe, expect, it } from 'vitest';
import { cuerpoDeHecha, pieDeHecha } from '../../../../../src/interfaz/pantallas/bucl/hecha.ts';

// La ficha «Revisión hecha» (BUCL-3.1): cuándo toca la próxima revisión y la intención que se acaba de dejar.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';
// Hora local (mes 11 = diciembre): el lunes 14 de diciembre de 2026.
const LUNES = new Date(2026, 11, 14, 9, 30);

describe('cuerpoDeHecha', () => {
  it('dice cuándo toca la próxima revisión, con el día de la semana y sin año ni coma (BUCL-3.1)', () => {
    const html = cuerpoDeHecha({ proximoBucle: LUNES });

    expect(html).toContain(
      '<p>La próxima revisión toca el lunes 14 de diciembre, en tu primera sesión de ese día o de después.</p>',
    );
    expect(html).not.toContain('2026');
  });

  it('pone el título y la etiqueta de la ficha (BUCL-3.1)', () => {
    const html = cuerpoDeHecha({ proximoBucle: LUNES });

    expect(html).toContain('<p class="etiqueta texto-suave">Revisión hecha</p>');
    expect(html).toContain('<h2 class="ficha__texto">Ahora, la práctica de hoy</h2>');
  });

  it('con intención, la enseña entre comillas angulares (BUCL-3.1)', () => {
    const html = cuerpoDeHecha({ proximoBucle: LUNES, intencion: 'Repasar el lunes por la tarde' });

    expect(html).toContain('<p class="bucle__intencion">Tu intención: «Repasar el lunes por la tarde»</p>');
  });

  it('sin intención, no sale el párrafo (BUCL-3.1)', () => {
    expect(cuerpoDeHecha({ proximoBucle: LUNES })).not.toContain('Tu intención');
  });

  it('escapa la intención (BUCL-3.1)', () => {
    const html = cuerpoDeHecha({ proximoBucle: LUNES, intencion: HOSTIL });

    expect(html).toContain(`«${HOSTIL_ESCAPADO}»`);
    expect(html).not.toContain('<b a=');
  });
});

describe('pieDeHecha', () => {
  it('lleva el formulario que empieza la práctica, con el dominio oculto (BUCL-3.1)', () => {
    expect(pieDeHecha('mate')).toBe(
      '<div class="fichas__pie"><form method="post" action="/practica/empezar">' +
        '<input type="hidden" name="dominio" value="mate">' +
        '<button type="submit" class="boton boton--ancho">Empezar la práctica</button></form></div>',
    );
  });

  it('escapa el dominio en el campo (BUCL-3.1)', () => {
    expect(pieDeHecha(HOSTIL)).toContain(`value="${HOSTIL_ESCAPADO}"`);
  });
});
