import { describe, expect, it } from 'vitest';
import { hojaDeFuente, idDeLaHoja } from '../../../../../src/interfaz/pantallas/material/hoja-de-fuente.ts';
import type { FuenteDeLaPieza } from '../../../../../src/interfaz/pantallas/material/vista-revision.ts';

// La hoja de «Ver fuente» de una pieza (@MATE-4.3, PANT `pant-pantallas-material`): el `<dialog>` con la cita y el
// fragmento marcado, o con el motivo del rechazo.

const FUENTE: FuenteDeLaPieza = {
  ok: true,
  documento: 'apuntes.pdf',
  lugar: 'página 12',
  fragmento: 'La regla R1',
  texto: 'Antes. La regla R1 se aplica. Después.',
};

describe('idDeLaHoja', () => {
  it('es fuente-<id>', () => {
    expect(idDeLaHoja('I7')).toBe('fuente-I7');
  });

  it('escapa el id', () => {
    expect(idDeLaHoja('a"<b')).toBe('fuente-a&quot;&lt;b');
  });
});

describe('hojaDeFuente', () => {
  // @MATE-4.3
  it('con la fuente abierta lleva, por orden, el asa, el título, el documento y el lugar, la cita y «Cerrar»', () => {
    expect(hojaDeFuente('I7', FUENTE)).toBe(
      '<dialog class="hoja" id="fuente-I7" closedby="any" aria-labelledby="titulo-fuente-I7">' +
        '<div class="hoja__asa" aria-hidden="true"></div><h2 id="titulo-fuente-I7">Fuente de I7</h2>' +
        '<p class="texto-suave">«apuntes.pdf», página 12</p>' +
        '<blockquote class="cita"><p>Antes. <mark>La regla R1</mark> se aplica. Después.</p></blockquote>' +
        '<button class="boton boton--ancho" type="button" command="close" commandfor="fuente-I7">Cerrar</button></dialog>',
    );
  });

  // @MATE-4.3
  it('marca solo la primera aparición del fragmento', () => {
    const fuente = { ...FUENTE, fragmento: 'R', texto: 'R y otra R' };
    expect(hojaDeFuente('I7', fuente)).toContain('<p><mark>R</mark> y otra R</p>');
  });

  // @MATE-4.3
  it('si el fragmento no está en el texto, pone el texto entero y luego el fragmento en <mark>', () => {
    const fuente = { ...FUENTE, fragmento: 'otra cosa', texto: 'Solo esto.' };
    expect(hojaDeFuente('I7', fuente)).toContain('<p>Solo esto.<mark>otra cosa</mark></p>');
  });

  // @MATE-4.3
  it('con un rechazo lleva solo el motivo, sin cita, y el botón de cerrar', () => {
    const cuerpo = hojaDeFuente('I7', { ok: false, motivo: 'El documento ya no está.' });
    expect(cuerpo).toContain('<h2 id="titulo-fuente-I7">Fuente de I7</h2><p>El documento ya no está.</p><button');
    expect(cuerpo).not.toContain('blockquote');
    expect(cuerpo).not.toContain('texto-suave');
    expect(cuerpo).toContain('commandfor="fuente-I7">Cerrar</button></dialog>');
  });

  it('escapa el id, el documento, el lugar, el texto y el fragmento', () => {
    const fuente: FuenteDeLaPieza = {
      ok: true,
      documento: 'a<b>.pdf',
      lugar: 'p"1"',
      fragmento: '<x>',
      texto: 'antes <x> & después',
    };
    const cuerpo = hojaDeFuente('I"7', fuente);
    expect(cuerpo).toContain('id="fuente-I&quot;7"');
    expect(cuerpo).toContain('Fuente de I&quot;7</h2>');
    expect(cuerpo).toContain('«a&lt;b&gt;.pdf», p&quot;1&quot;</p>');
    expect(cuerpo).toContain('<p>antes <mark>&lt;x&gt;</mark> &amp; después</p>');
    expect(cuerpo).not.toContain('<x>');
  });

  it('escapa el fragmento cuando no está en el texto', () => {
    const fuente: FuenteDeLaPieza = { ok: true, documento: 'd', lugar: 'l', fragmento: '<f>', texto: '<t>' };
    expect(hojaDeFuente('I7', fuente)).toContain('<p>&lt;t&gt;<mark>&lt;f&gt;</mark></p>');
  });

  it('escapa el motivo del rechazo', () => {
    const cuerpo = hojaDeFuente('I7', { ok: false, motivo: 'No vale "<b>"' });
    expect(cuerpo).toContain('<p>No vale &quot;&lt;b&gt;&quot;</p>');
  });
});
