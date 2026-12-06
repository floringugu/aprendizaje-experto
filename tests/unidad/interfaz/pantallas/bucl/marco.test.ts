import { describe, expect, it } from 'vitest';
import { PASOS_DEL_BUCLE } from '../../../../../src/dominio/bucl/pasos.ts';
import {
  desplegable,
  etiquetaDelPaso,
  marcoDelBucle,
  pieDeLosPasos,
} from '../../../../../src/interfaz/pantallas/bucl/marco.ts';

// El marco común de las fichas del bucle semanal (BUCL-2.1): cabecera, progreso, aviso, hoja de salida y pie.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

describe('etiquetaDelPaso', () => {
  it('dice el número, el total y el nombre del paso (BUCL-2.1)', () => {
    expect(etiquetaDelPaso(PASOS_DEL_BUCLE, 'resultados')).toBe('Paso 1 de 5 · Resultados');
    expect(etiquetaDelPaso(PASOS_DEL_BUCLE, 'ajuste_ayuda')).toBe('Paso 3 de 5 · Ajuste de la ayuda');
    expect(etiquetaDelPaso(PASOS_DEL_BUCLE, 'revision_plan')).toBe('Paso 5 de 5 · Tu plan');
  });
});

describe('desplegable', () => {
  it('lleva la flecha y el título, y el contenido tal cual (BUCL-2.1)', () => {
    const html = desplegable('Qué cuenta aquí', '<p>Texto</p>', false);

    expect(html).toBe(
      '<details class="desplegable"><summary class="desplegable__titulo">' +
        '<svg class="desplegable__flecha" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>' +
        'Qué cuenta aquí</summary><p>Texto</p></details>',
    );
  });

  it('abierto pone el atributo open, y cerrado no (BUCL-2.1)', () => {
    expect(desplegable('T', '', true)).toContain('<details class="desplegable" open>');
    expect(desplegable('T', '', false)).not.toContain(' open');
  });

  it('escapa el título pero no el contenido, que escapa quien llama (BUCL-2.1)', () => {
    const html = desplegable(HOSTIL, '<p>ya escapado</p>', false);

    expect(html).toContain(`${HOSTIL_ESCAPADO}</summary>`);
    expect(html).toContain('<p>ya escapado</p>');
  });
});

describe('marcoDelBucle', () => {
  const base = {
    dominio: 'mate',
    total: 5,
    numero: 2,
    ficha: '<article class="ficha">F</article>',
    pie: '<div>PIE</div>',
  };

  it('pone la cabecera con la equis que abre la hoja y el título (BUCL-2.1)', () => {
    const html = marcoDelBucle(base);

    expect(html).toContain('<main class="pantalla pantalla--sin-pestanas">');
    expect(html).toContain('aria-label="Dejar la revisión" command="show-modal" commandfor="salir-del-bucle"');
    expect(html).toContain('<h1 class="titulo-barra">Revisión semanal</h1>');
  });

  it('llena tantos segmentos como `numero` de los `total` (BUCL-2.1)', () => {
    const html = marcoDelBucle(base);

    expect(cuenta(html, '<li class="fichas__segmento')).toBe(5);
    expect(cuenta(html, 'fichas__segmento--lleno')).toBe(2);
  });

  it('en la entrada, con numero 0, no llena ninguno (BUCL-2.1)', () => {
    expect(cuenta(marcoDelBucle({ ...base, numero: 0 }), 'fichas__segmento--lleno')).toBe(0);
  });

  it('pone la ficha y el pie dentro del main, por ese orden, y la hoja fuera (BUCL-2.1)', () => {
    const html = marcoDelBucle(base);
    const cierreDelMain = html.indexOf('</main>');

    expect(html.indexOf('F</article>')).toBeLessThan(html.indexOf('<div>PIE</div>'));
    expect(html.indexOf('<div>PIE</div>')).toBeLessThan(cierreDelMain);
    expect(html.indexOf('<dialog class="hoja" id="salir-del-bucle"')).toBeGreaterThan(cierreDelMain);
  });

  it('la hoja de salida pregunta, deja seguir y deja salir a Hoy (BUCL-2.1)', () => {
    const html = marcoDelBucle(base);

    expect(html).toContain('¿Dejar la revisión para luego?');
    expect(html).toContain('La próxima vez sigues en el paso en que lo dejaste.');
    expect(html).toContain('command="close" commandfor="salir-del-bucle">Seguir con la revisión</button>');
    expect(html).toContain('<a class="boton" href="/">Salir</a>');
  });

  it('el aviso sale con role status si lo hay, y sin él no sale (BUCL-2.1)', () => {
    expect(marcoDelBucle({ ...base, aviso: 'Guardado' })).toContain(
      '<p role="status" class="bucle__aviso">Guardado</p>',
    );
    expect(marcoDelBucle(base)).not.toContain('bucle__aviso');
  });

  it('no lleva estilos en línea ni style (BUCL-2.1)', () => {
    const html = marcoDelBucle(base);

    expect(html).not.toContain('style=');
    expect(html).not.toContain('<style');
  });
});

describe('pieDeLosPasos', () => {
  const pasos = PASOS_DEL_BUCLE;

  it('en el primer paso no hay «Anterior» (BUCL-2.1)', () => {
    const html = pieDeLosPasos({ dominio: 'mate', pasos, vista: 'resultados', guardado: 'resultados' });

    expect(html).not.toContain('Anterior');
  });

  it('con la vista en el paso guardado, «Siguiente» es un formulario que avanza (BUCL-2.1)', () => {
    const html = pieDeLosPasos({ dominio: 'mate', pasos, vista: 'calibracion', guardado: 'calibracion' });

    expect(html).toContain('<form method="post" action="/bucle/avanzar">');
    expect(html).toContain('<input type="hidden" name="dominio" value="mate">');
    expect(html).toContain('<button type="submit" class="boton">Siguiente</button>');
    expect(html).toContain(
      '<a class="boton boton--secundario" href="/bucle?dominio=mate&amp;ver=resultados">Anterior</a>',
    );
  });

  it('con la vista antes del paso guardado, «Siguiente» es un enlace y no hay formulario (BUCL-2.1)', () => {
    const html = pieDeLosPasos({ dominio: 'mate', pasos, vista: 'calibracion', guardado: 'repasos' });

    expect(html).toContain('<a class="boton" href="/bucle?dominio=mate&amp;ver=ajuste_ayuda">Siguiente</a>');
    expect(html).not.toContain('<form');
  });

  it('en el último paso ofrece terminar, que envía el formulario del plan, y no «Siguiente» (BUCL-3.1)', () => {
    const html = pieDeLosPasos({ dominio: 'mate', pasos, vista: 'revision_plan', guardado: 'revision_plan' });

    expect(html).toContain('<button type="submit" form="terminar-bucle" class="boton">Terminar la revisión</button>');
    expect(html).not.toContain('Siguiente');
    expect(html).not.toContain('aria-disabled');
    expect(html).toContain('ver=repasos">Anterior</a>');
  });

  it('codifica el dominio en la dirección y lo escapa en el campo (BUCL-2.1)', () => {
    const enlace = pieDeLosPasos({ dominio: 'a b&c', pasos, vista: 'calibracion', guardado: 'repasos' });
    const formulario = pieDeLosPasos({ dominio: HOSTIL, pasos, vista: 'calibracion', guardado: 'calibracion' });

    expect(enlace).toContain('href="/bucle?dominio=a%20b%26c&amp;ver=resultados"');
    expect(formulario).toContain(`name="dominio" value="${HOSTIL_ESCAPADO}"`);
    expect(formulario).not.toContain('<b a=');
  });
});
