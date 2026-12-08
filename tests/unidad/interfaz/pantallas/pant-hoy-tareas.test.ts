import { describe, expect, it } from 'vitest';
import type { DominioDeHoy } from '../../../../src/aplicacion/pant/pantallas.ts';
import { cuerpoDeHoy } from '../../../../src/interfaz/pantallas/pant-hoy.ts';
import { TEMA_BASE } from '../../aplicacion/pant/tema-de-prueba.ts';

// Hoy en la fase avanzada (TARE-1.1, ticket `tare-practica-pantallas`): con `tareas`, el botón «Tarea de práctica» y, aparte de la
// sección del dominio, el bloque «Tareas de práctica». Sin `tareas`, el HTML es el de siempre.

const BOTON_DE_LA_TAREA =
  '<form method="post" action="/tarea/pedir"><input type="hidden" name="dominio" value="ficticio">' +
  '<button class="boton boton--secundario boton--ancho" type="submit">Tarea de práctica</button></form>';

const BOTON_DE_LA_PRACTICA = '<form method="post" action="/practica/empezar">';

function hoyCon(...dominios: readonly DominioDeHoy[]): string {
  return cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios });
}

function enCursoCon(
  tareas: { readonly practicadas: number; readonly total: number } | undefined,
  resto: Partial<DominioDeHoy> = {},
): DominioDeHoy {
  return {
    dominio: 'ficticio',
    estado: 'en_curso',
    fase: 'avanzado_experto',
    objetivos: [{ objetivo: 'O1', estado: 'dominado' }],
    repasosPendientes: false,
    tareas,
    ...resto,
  } as DominioDeHoy;
}

/** El bloque aparte de las tareas: lo que hay desde su `<section>` hasta el final. */
function bloqueDeLasTareas(html: string): string {
  return html.slice(html.indexOf('<section class="bloque" aria-labelledby="titulo-tareas-'));
}

describe('cuerpoDeHoy con `tareas` (@TARE-1.1)', () => {
  it('el botón «Tarea de práctica» es un formulario POST a /tarea/pedir, secundario, antes de «Empezar la práctica»', () => {
    const html = hoyCon(enCursoCon({ practicadas: 2, total: 5 }));
    expect(html).toContain(BOTON_DE_LA_TAREA);
    expect(html.indexOf(BOTON_DE_LA_TAREA)).toBeLessThan(html.indexOf(BOTON_DE_LA_PRACTICA));
  });

  it('el bloque «Tareas de práctica» va detrás de la sección del dominio, no dentro, con el enlace a las practicadas', () => {
    const html = hoyCon(enCursoCon({ practicadas: 2, total: 5 }));
    expect(html).toContain(
      '</section><section class="bloque" aria-labelledby="titulo-tareas-0"><h2 id="titulo-tareas-0">Tareas de práctica</h2>' +
        '<p>Has practicado 2 de 5 tareas.</p>' +
        '<a class="boton boton--secundario boton--ancho" href="/tareas?dominio=ficticio">Ver las tareas practicadas</a></section></main>',
    );
  });

  it('con una sola tarea el texto va en singular', () => {
    expect(hoyCon(enCursoCon({ practicadas: 1, total: 1 }))).toContain('<p>Has practicado 1 de 1 tarea.</p>');
  });

  it('con 0 practicadas lo dice, y el botón sigue ahí', () => {
    const html = hoyCon(enCursoCon({ practicadas: 0, total: 3 }));
    expect(html).toContain('<p>Has practicado 0 de 3 tareas.</p>');
    expect(html).toContain(BOTON_DE_LA_TAREA);
  });

  it('con el examen final ofrecido, el orden es examen final, «Tarea de práctica» y «Empezar la práctica»', () => {
    const html = hoyCon(enCursoCon({ practicadas: 2, total: 5 }, { examenFinal: 'ofrecido' }));
    const examen = html.indexOf('Examen final</a>');
    expect(examen).toBeGreaterThan(-1);
    expect(html.indexOf(BOTON_DE_LA_TAREA)).toBeGreaterThan(examen);
    expect(html.indexOf(BOTON_DE_LA_PRACTICA)).toBeGreaterThan(html.indexOf(BOTON_DE_LA_TAREA));
  });

  it('el número del bloque sale de la posición del dominio', () => {
    const html = hoyCon(enCursoCon(undefined, { dominio: 'otro' }), enCursoCon({ practicadas: 1, total: 2 }));
    expect(html).toContain('aria-labelledby="titulo-tareas-1"');
    expect(html).toContain('<h2 id="titulo-tareas-1">Tareas de práctica</h2>');
    expect(html).not.toContain('titulo-tareas-0');
  });

  it('el dominio va escapado en el campo oculto y con encodeURIComponent en el enlace', () => {
    const html = hoyCon(enCursoCon({ practicadas: 1, total: 2 }, { dominio: '<b>"x"</b> & y' }));
    expect(html).not.toContain('<b>"x"</b>');
    expect(html).toContain('name="dominio" value="&lt;b&gt;&quot;x&quot;&lt;/b&gt; &amp; y"');
    expect(bloqueDeLasTareas(html)).toContain(`href="/tareas?dominio=${encodeURIComponent('<b>"x"</b> & y')}"`);
  });
});

describe('cuerpoDeHoy sin `tareas`', () => {
  it('no lleva ni el botón ni el bloque de las tareas', () => {
    const html = hoyCon(enCursoCon(undefined));
    expect(html).not.toContain('Tarea de práctica');
    expect(html).not.toContain('Tareas de práctica');
    expect(html).not.toContain('/tarea/pedir');
    expect(html).not.toContain('/tareas?');
  });

  it('con diagnóstico pendiente o sin poder abrirse no lleva nada de las tareas', () => {
    const html = hoyCon(
      { dominio: 'ficticio_b', estado: 'diagnostico_pendiente' },
      { dominio: 'ficticio_c', estado: 'no_se_puede_abrir', motivo: 'No se puede abrir.' },
    );
    expect(html).not.toContain('Tarea de práctica');
    expect(html).not.toContain('Tareas de práctica');
    expect(html).not.toContain('titulo-tareas');
  });
});
