import { describe, expect, it } from 'vitest';
import { APARTADO_DEL_AVISO, TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import { cuerpoDelBloqueDelAviso } from '../../../../src/interfaz/render/bloque-del-aviso.ts';

// El bloque «Qué es esta aplicación» (@PANT-9.1, @PANT-9.5): el mismo en el aviso de Hoy y en el apartado de Ajustes.

describe('cuerpoDelBloqueDelAviso', () => {
  it('es una sección con su título «Qué es esta aplicación» y el texto en un párrafo (@PANT-9.1)', () => {
    expect(cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO)).toBe(
      '<section class="bloque" aria-labelledby="titulo-aviso">' +
        `<h2 id="titulo-aviso">${APARTADO_DEL_AVISO}</h2><p>${TEXTO_DEL_AVISO}</p></section>`,
    );
  });

  it('escapa el texto como HTML: nada de lo que trae se interpreta como marcado', () => {
    const html = cuerpoDelBloqueDelAviso('<b>"a" & \'b\'</b>');
    expect(html).toContain('<p>&lt;b&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/b&gt;</p>');
    expect(html).not.toContain('<b>');
  });

  it('no lleva botón ni formulario: no hay nada que aceptar (@PANT-9.5)', () => {
    const html = cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO);
    expect(html).not.toMatch(/<(button|form|input|a)[ >]/);
  });
});
