import { describe, expect, it } from 'vitest';
import type { OpcionDeTema, SelectorDeTema } from '../../../../../src/aplicacion/pant/temas.ts';
import {
  CAMPO_DEL_TEMA_ELEGIDO,
  cuerpoDelBloqueDelTema,
  RUTA_DE_ELEGIR_TEMA,
} from '../../../../../src/interfaz/pantallas/ajustes/bloque-del-tema.ts';
import { SELECTOR_NUEVO } from '../../../aplicacion/pant/tema-de-prueba.ts';
import { temaPersonal } from '../../render/tema-de-prueba.ts';

// El bloque «Tema» de Ajustes (@PANT-4.1 a @PANT-4.5): el selector de los temas base y los personales.

/** Un tema personal del selector, que se puede borrar y renombrar. */
function personal(nombre: string): OpcionDeTema {
  return { ...temaPersonal(nombre, 'Mar'), puedeBorrarse: true, puedeRenombrarse: true };
}

/** El selector de una instalación nueva con estos personales detrás y `elegido` marcado. */
function selectorCon(elegido: string, ...nombres: readonly string[]): SelectorDeTema {
  return { opciones: [...SELECTOR_NUEVO.opciones, ...nombres.map(personal)], elegido };
}

/** Las opciones que llevan `checked`, por su `value`. */
function marcadas(html: string): string[] {
  return [...html.matchAll(/<input type="radio" name="tema-elegido" value="([^"]*)" checked>/g)].map(
    ([, valor]) => valor ?? '',
  );
}

describe('constantes del bloque del tema', () => {
  it('envía a /ajustes/elegir-tema, con el campo tema-elegido', () => {
    expect(RUTA_DE_ELEGIR_TEMA).toBe('/ajustes/elegir-tema');
    expect(CAMPO_DEL_TEMA_ELEGIDO).toBe('tema-elegido');
  });
});

describe('cuerpoDelBloqueDelTema', () => {
  it('es el formulario del tema, entero, con los cuatro de fábrica en su orden y Base marcado (@PANT-4.1, @PANT-4.2)', () => {
    const radio = (nombre: string, marcado: string) =>
      `<li><label class="opcion"><input type="radio" name="tema-elegido" value="${nombre}"${marcado}>` +
      `<span class="opcion__marca" aria-hidden="true"></span>${nombre}</label></li>`;
    expect(cuerpoDelBloqueDelTema(SELECTOR_NUEVO)).toBe(
      '<form class="bloque" method="post" action="/ajustes/elegir-tema" aria-labelledby="titulo-tema-elegido">' +
        '<fieldset aria-describedby="ayuda-tema-elegido"><legend><h2 id="titulo-tema-elegido">Tema</h2></legend>' +
        `<ul class="opciones">${radio('Base', ' checked')}${radio('Mar', '')}${radio('Arcilla', '')}${radio('Prado', '')}</ul></fieldset>` +
        '<p class="texto-suave" id="ayuda-tema-elegido">Cambia los colores. El modo, claro u oscuro, se elige aparte.</p>' +
        '<button class="boton boton--ancho" type="submit">Usar este tema</button></form>',
    );
  });

  it.each(['Base', 'Mar', 'Arcilla', 'Prado', 'Bosque'])('marca solo el elegido (%s) (@PANT-4.3)', (elegido) => {
    expect(marcadas(cuerpoDelBloqueDelTema(selectorCon(elegido, 'Bosque')))).toEqual([elegido]);
  });

  it('un tema personal va detrás de los de fábrica, en el orden que trae, con «Personal» (@PANT-4.5)', () => {
    const html = cuerpoDelBloqueDelTema(selectorCon('Base', 'Bosque', 'Atardecer'));
    const valores = [...html.matchAll(/<input type="radio" name="tema-elegido" value="([^"]*)"/g)].map(([, v]) => v);
    expect(valores).toEqual(['Base', 'Mar', 'Arcilla', 'Prado', 'Bosque', 'Atardecer']);
    expect(html).toContain('</span>Bosque <span class="texto-suave">Personal</span></label></li>');
    expect(html).toContain('</span>Atardecer <span class="texto-suave">Personal</span></label></li>');
  });

  it('«Personal» solo sale en los personales', () => {
    expect(cuerpoDelBloqueDelTema(SELECTOR_NUEVO)).not.toContain('Personal');
    expect(cuerpoDelBloqueDelTema(selectorCon('Base', 'Bosque')).match(/Personal/g)).toHaveLength(1);
  });

  it('escapa el nombre, que lo escribe la persona, en el value y en el texto', () => {
    const nombre = `a<b>"c"&'d'`;
    const html = cuerpoDelBloqueDelTema(selectorCon(nombre, nombre));
    const escapado = 'a&lt;b&gt;&quot;c&quot;&amp;&#39;d&#39;';
    expect(html).toContain(
      `<input type="radio" name="tema-elegido" value="${escapado}" checked><span class="opcion__marca" aria-hidden="true"></span>${escapado} <span class="texto-suave">Personal</span>`,
    );
    expect(html).not.toContain(nombre);
  });

  it('el botón va siempre, también con el selector de una instalación nueva, fuera de <noscript> (@PANT-4.3)', () => {
    const html = cuerpoDelBloqueDelTema(SELECTOR_NUEVO);
    expect(html).toContain('<button class="boton boton--ancho" type="submit">Usar este tema</button></form>');
    expect(html).not.toContain('noscript');
  });
});
