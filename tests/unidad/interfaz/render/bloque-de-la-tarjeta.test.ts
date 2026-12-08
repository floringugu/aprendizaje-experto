import { describe, expect, it } from 'vitest';
import {
  bloqueDeLaTarjeta,
  cuerpoDeLaTarjeta,
  hojaDeLaTarjeta,
} from '../../../../src/interfaz/render/bloque-de-la-tarjeta.ts';

// La tarjeta de los rangos (@PANT-12.1, @PANT-12.2): el mismo cuerpo en el bloque de Hoy y en la hoja de «Progreso».

const RANGOS =
  '<ul class="tarjeta__lista" aria-label="Los rangos">' +
  '<li><span class="rango rango--bronce">Bronce</span></li>' +
  '<li><span class="rango rango--plata">Plata</span></li>' +
  '<li><span class="rango rango--oro">Oro</span></li>' +
  '<li><span class="rango rango--diamante">Diamante</span></li></ul>';

const FASES =
  '<ul class="tarjeta__lista" aria-label="Las fases">' +
  '<li><span class="rango fase--novato">Novato</span></li>' +
  '<li><span class="rango fase--intermedio">Intermedio</span></li>' +
  '<li><span class="rango fase--avanzado">Avanzado</span></li>' +
  '<li><span class="rango fase--experto">Experto</span></li></ul>';

describe('cuerpoDeLaTarjeta', () => {
  it('es el texto en un párrafo y, detrás, la lista de los rangos y la de las fases', () => {
    expect(cuerpoDeLaTarjeta('Texto de la tarjeta.')).toBe(`<p>Texto de la tarjeta.</p>${RANGOS}${FASES}`);
  });

  it('escapa el texto como HTML', () => {
    const html = cuerpoDeLaTarjeta('<b>"a" & \'b\'</b>');
    expect(html).toContain('<p>&lt;b&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/b&gt;</p>');
    expect(html).not.toContain('<b>');
  });
});

describe('bloqueDeLaTarjeta', () => {
  const html = bloqueDeLaTarjeta('Texto.');

  it('es una sección con el título «Los rangos» y el cuerpo de la tarjeta (@PANT-12.1)', () => {
    expect(html).toBe(
      '<section class="bloque bloque--cielo" aria-labelledby="titulo-rangos">' +
        `<h2 id="titulo-rangos">Los rangos</h2>${cuerpoDeLaTarjeta('Texto.')}</section>`,
    );
  });

  it('no lleva botón, enlace ni formulario: no hay nada que aceptar (@PANT-12.2)', () => {
    expect(html).not.toMatch(/<(button|form|input|a)[ >]/);
  });
});

describe('hojaDeLaTarjeta', () => {
  const html = hojaDeLaTarjeta('Texto.');

  it('es un <dialog> con su asa, su título, el cuerpo de la tarjeta y el botón que la cierra', () => {
    expect(html).toBe(
      '<dialog class="hoja" id="hoja-rangos" closedby="any" aria-labelledby="titulo-hoja-rangos">' +
        '<div class="hoja__asa" aria-hidden="true"></div>' +
        `<h2 id="titulo-hoja-rangos">Los rangos</h2>${cuerpoDeLaTarjeta('Texto.')}` +
        '<button class="boton boton--ancho" type="button" command="close" commandfor="hoja-rangos">Cerrar</button></dialog>',
    );
  });
});
