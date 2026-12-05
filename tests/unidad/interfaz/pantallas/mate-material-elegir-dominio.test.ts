import { describe, expect, it } from 'vitest';
import { cuerpoDeElegirDominio } from '../../../../src/interfaz/pantallas/material/elegir-dominio.ts';
import type { VistaDeMaterial } from '../../../../src/interfaz/pantallas/material/vista.ts';
import { cuerpoDeMaterial } from '../../../../src/interfaz/pantallas/mate-material.ts';

// El HTML de Material sin dominio (PANT, `pant-pantallas-material`, decisión 9): los dominios para elegir y el
// formulario para escribir el nombre. `cuerpoDeElegirDominio` es pura: la vista ya viene reunida.

/** La vista sin dominio abierto; cada prueba cambia lo suyo. */
function vistaDe(cambios: Partial<VistaDeMaterial> = {}): VistaDeMaterial {
  return { dominios: [], documentos: [], borrador: { estado: 'ninguno' }, ...cambios };
}

const ABRIR =
  '<main class="pantalla"><h1>Material</h1>' +
  '<section class="bloque" aria-labelledby="titulo-dominio"><h2 id="titulo-dominio">Dominio</h2>';
const SIN_DOMINIOS = '<p>Aún no hay ningún dominio con contenido aprobado.</p>';
const INPUT =
  '<input id="dominio" name="dominio" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required';
const BOTON = '<button class="boton boton--ancho" type="submit">Abrir el dominio</button></form>';

/** El formulario sin error, tal como lo dice la interfaz. */
const FORMULARIO =
  '<form method="get" action="/material"><div class="campo">' +
  `<label for="dominio">Nombre del dominio</label>${INPUT}></div>${BOTON}`;

describe('cuerpoDeElegirDominio: la página entera', () => {
  it('con dominios es la cabecera, su lista de enlaces, el formulario sin error y el cierre', () => {
    expect(cuerpoDeElegirDominio(vistaDe({ dominios: ['ficticio', 'otro'] }))).toBe(
      ABRIR +
        '<ul class="lista"><li><a href="/material?dominio=ficticio">ficticio</a></li>' +
        '<li><a href="/material?dominio=otro">otro</a></li></ul>' +
        FORMULARIO +
        '</section></main>',
    );
  });

  it('sin dominios dice que aún no hay ninguno, en lugar de la lista, y deja el formulario', () => {
    expect(cuerpoDeElegirDominio(vistaDe())).toBe(ABRIR + SIN_DOMINIOS + FORMULARIO + '</section></main>');
  });

  it('con dominios no dice que no haya ninguno, y sin ellos no deja una lista vacía', () => {
    expect(cuerpoDeElegirDominio(vistaDe({ dominios: ['ficticio'] }))).not.toContain(SIN_DOMINIOS);
    expect(cuerpoDeElegirDominio(vistaDe())).not.toContain('<ul');
  });

  it('cuerpoDeMaterial sin dominio devuelve este mismo cuerpo', () => {
    const vista = vistaDe({ dominios: ['ficticio'], errorDelDominio: 'No vale.' });
    expect(cuerpoDeMaterial(vista)).toBe(cuerpoDeElegirDominio(vista));
  });
});

describe('cuerpoDeElegirDominio: los enlaces de los dominios', () => {
  it('codifican el nombre en la URL y lo escapan en el texto del enlace', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ dominios: ['a b&<c>'] }));
    expect(cuerpo).toContain('<li><a href="/material?dominio=a%20b%26%3Cc%3E">a b&amp;&lt;c&gt;</a></li>');
    expect(cuerpo).not.toContain('a b&<c>');
  });
});

describe('cuerpoDeElegirDominio: el formulario', () => {
  it('sin error es un GET a /material sin marcas de error', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe());
    expect(cuerpo).toContain('<form method="get" action="/material">');
    expect(cuerpo).toContain('<label for="dominio">Nombre del dominio</label>');
    expect(cuerpo).not.toContain('aria-invalid');
    expect(cuerpo).not.toContain('aria-describedby');
    expect(cuerpo).not.toContain('campo--error');
    expect(cuerpo).not.toContain('campo__error');
  });

  it('con error marca el campo, el input y enlaza el motivo, que va después del input', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ errorDelDominio: 'No vale.' }));
    expect(cuerpo).toContain(
      '<div class="campo campo--error"><label for="dominio">Nombre del dominio</label>' +
        `${INPUT} aria-invalid="true" aria-describedby="error-dominio">` +
        '<p class="campo__error" id="error-dominio">No vale.</p></div>' +
        '<button class="boton boton--ancho" type="submit">Abrir el dominio</button>',
    );
  });

  it('escapa el motivo', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ errorDelDominio: 'a"<b>&' }));
    expect(cuerpo).toContain('<p class="campo__error" id="error-dominio">a&quot;&lt;b&gt;&amp;</p>');
    expect(cuerpo).not.toContain('a"<b>');
  });
});
