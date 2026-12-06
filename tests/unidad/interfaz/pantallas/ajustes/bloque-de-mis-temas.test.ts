import { describe, expect, it } from 'vitest';
import type { OpcionDeTema, SelectorDeTema } from '../../../../../src/aplicacion/pant/temas.ts';
import {
  cuerpoDelBloqueDeMisTemas,
  RUTA_DE_BORRAR_TEMA,
  RUTA_DE_EXPORTAR_TEMA,
  RUTA_DE_IMPORTAR_TEMA,
  RUTA_DE_RENOMBRAR_TEMA,
} from '../../../../../src/interfaz/pantallas/ajustes/bloque-de-mis-temas.ts';
import { SELECTOR_NUEVO } from '../../../aplicacion/pant/tema-de-prueba.ts';
import { temaPersonal } from '../../render/tema-de-prueba.ts';

// El bloque «Mis temas» de Ajustes (@PANT-5.1, @PANT-7.1, @PANT-7.2, @PANT-8.1, @PANT-8.3, @PANT-8.5): crear, editar,
// exportar, renombrar, borrar e importar.

/** Un tema personal del selector; por defecto se puede borrar y renombrar. */
function personal(nombre: string, permisos: Partial<OpcionDeTema> = {}): OpcionDeTema {
  return { ...temaPersonal(nombre, 'Mar'), puedeBorrarse: true, puedeRenombrarse: true, ...permisos };
}

/** El selector de una instalación nueva con estos personales detrás. */
function selectorCon(...personales: readonly OpcionDeTema[]): SelectorDeTema {
  return { opciones: [...SELECTOR_NUEVO.opciones, ...personales], elegido: 'Base' };
}

/** El bloque sin personales ni rechazo. */
const SIN_PERSONALES = cuerpoDelBloqueDeMisTemas({ selector: SELECTOR_NUEVO });

describe('las rutas del bloque', () => {
  it('son las de las acciones y el recurso de pant-ajustes', () => {
    expect([RUTA_DE_RENOMBRAR_TEMA, RUTA_DE_BORRAR_TEMA, RUTA_DE_IMPORTAR_TEMA, RUTA_DE_EXPORTAR_TEMA]).toEqual([
      '/temas/renombrar',
      '/temas/borrar',
      '/temas/importar',
      '/temas/exportar',
    ]);
  });
});

describe('cuerpoDelBloqueDeMisTemas, sin temas personales (@PANT-5.1, @PANT-8.5)', () => {
  it('es una sección con su título, el formulario de crear y el de importar, en ese orden, y sin lista', () => {
    expect(SIN_PERSONALES.startsWith('<section class="bloque mis-temas" aria-labelledby="titulo-mis-temas">')).toBe(
      true,
    );
    expect(SIN_PERSONALES.endsWith('</section>')).toBe(true);
    expect(SIN_PERSONALES).toContain('<h2 id="titulo-mis-temas">Mis temas</h2>');
    expect(SIN_PERSONALES).not.toContain('<ul');
    expect(SIN_PERSONALES.indexOf('Crear un tema a partir de')).toBeLessThan(
      SIN_PERSONALES.indexOf('Importar un tema'),
    );
  });

  it('crear es un GET al editor con los cuatro temas de fábrica como base, en su orden', () => {
    expect(SIN_PERSONALES).toContain(
      '<form class="campo" method="get" action="/temas/editar">' +
        '<label for="base-del-tema-nuevo">Crear un tema a partir de</label>' +
        '<select id="base-del-tema-nuevo" name="base">' +
        '<option value="Base">Base</option><option value="Mar">Mar</option>' +
        '<option value="Arcilla">Arcilla</option><option value="Prado">Prado</option></select>' +
        '<button class="boton boton--ancho" type="submit">Crear un tema</button></form>',
    );
  });

  it('importar es un POST multipart con un campo de fichero obligatorio que acepta JSON (@PANT-7.2)', () => {
    expect(SIN_PERSONALES).toContain(
      '<form class="campo" method="post" action="/temas/importar" enctype="multipart/form-data">' +
        '<label for="fichero-de-tema">Importar un tema</label>' +
        '<input id="fichero-de-tema" name="fichero" type="file" accept=".json,application/json" required aria-describedby="ayuda-fichero-de-tema">' +
        '<p class="texto-suave" id="ayuda-fichero-de-tema">Elige un fichero .json exportado desde aquí. Antes de guardarlo lo repasas y puedes cambiarle el nombre.</p>' +
        '<button class="boton boton--ancho" type="submit">Importar el tema</button></form>',
    );
  });

  it('los temas de fábrica no se pueden editar, exportar, renombrar ni borrar desde aquí (@PANT-8.5)', () => {
    for (const nombre of ['Base', 'Mar', 'Arcilla', 'Prado']) {
      expect(SIN_PERSONALES).not.toContain(`<summary>${nombre}</summary>`);
    }
    expect(SIN_PERSONALES).not.toContain('Renombrar');
    expect(SIN_PERSONALES).not.toContain('Borrar');
    expect(SIN_PERSONALES).not.toContain('Exportar');
  });
});

describe('cuerpoDelBloqueDeMisTemas, con temas personales (@PANT-7.1, @PANT-8.1, @PANT-8.3)', () => {
  it('un tema personal es un <li> con su <details>, el nombre como <summary> y sus cuatro acciones, en orden', () => {
    const html = cuerpoDelBloqueDeMisTemas({ selector: selectorCon(personal('Bosque')) });
    expect(html).toContain(
      '<ul class="temas-personales"><li><details class="tema-personal"><summary>Bosque</summary>' +
        '<a class="boton boton--secundario" href="/temas/editar?reemplaza=Bosque" aria-label="Editar «Bosque»">Editar</a>' +
        '<a class="boton boton--secundario" href="/temas/exportar?nombre=Bosque" download aria-label="Exportar «Bosque»">Exportar</a>' +
        '<form class="campo" method="post" action="/temas/renombrar">' +
        '<input type="hidden" name="nombre" value="Bosque">' +
        '<label for="nuevo-nombre-0">Nuevo nombre</label>' +
        '<input id="nuevo-nombre-0" name="nuevoNombre" type="text" autocomplete="off" required>' +
        '<button class="boton boton--secundario boton--ancho" type="submit" aria-label="Renombrar «Bosque»">Renombrar</button></form>' +
        '<form class="campo tema-personal__borrar" method="post" action="/temas/borrar">' +
        '<input type="hidden" name="nombre" value="Bosque">' +
        '<button class="boton boton--secundario boton--ancho" type="submit" aria-label="Borrar «Bosque»">Borrar</button>' +
        '<p class="texto-suave">Si es el tema que usas, vuelve Base. Puedes exportarlo antes.</p></form>' +
        '</details></li></ul>',
    );
  });

  it('la lista va entre crear e importar', () => {
    const html = cuerpoDelBloqueDeMisTemas({ selector: selectorCon(personal('Bosque')) });
    expect(html.indexOf('Crear un tema a partir de')).toBeLessThan(html.indexOf('<ul class="temas-personales">'));
    expect(html.indexOf('</ul>')).toBeLessThan(html.indexOf('Importar un tema'));
  });

  it('pinta un <li> por tema personal, en el orden del selector, con ids de renombrar que no se repiten', () => {
    const html = cuerpoDelBloqueDeMisTemas({ selector: selectorCon(personal('Duna'), personal('Bosque')) });
    const nombres = [...html.matchAll(/<summary>([^<]*)<\/summary>/g)].map(([, nombre]) => nombre);
    expect(nombres).toEqual(['Duna', 'Bosque']);
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain('id="nuevo-nombre-0"');
    expect(html).toContain('id="nuevo-nombre-1"');
    expect(html).toContain('<label for="nuevo-nombre-1">');
  });

  it('solo pinta renombrar y borrar si el tema lo permite', () => {
    const sinRenombrar = cuerpoDelBloqueDeMisTemas({
      selector: selectorCon(personal('Bosque', { puedeRenombrarse: false })),
    });
    expect(sinRenombrar).not.toContain('Renombrar');
    expect(sinRenombrar).toContain('Borrar');
    const sinBorrar = cuerpoDelBloqueDeMisTemas({
      selector: selectorCon(personal('Bosque', { puedeBorrarse: false })),
    });
    expect(sinBorrar).toContain('Renombrar');
    expect(sinBorrar).not.toContain('Borrar');
    expect(sinBorrar).toContain('Exportar');
  });

  it.each([
    ['<b>', '&lt;b&gt;', '%3Cb%3E'],
    ['Tom & Jerry', 'Tom &amp; Jerry', 'Tom+%26+Jerry'],
    ['a"b', 'a&quot;b', 'a%22b'],
  ])('el nombre %j va escapado en el texto, en el campo oculto y en los enlaces', (nombre, escapado, codificado) => {
    const html = cuerpoDelBloqueDeMisTemas({ selector: selectorCon(personal(nombre)) });
    expect(html).toContain(`<summary>${escapado}</summary>`);
    expect(html.match(new RegExp(`name="nombre" value="${escapado}"`, 'g'))).toHaveLength(2);
    expect(html).toContain(`href="/temas/editar?reemplaza=${codificado}"`);
    expect(html).toContain(`href="/temas/exportar?nombre=${codificado}" download`);
    // El nombre accesible de cada acción lleva el nombre, escapado, y empieza por el texto visible.
    for (const accion of ['Editar', 'Exportar', 'Renombrar', 'Borrar']) {
      expect(html).toContain(`aria-label="${accion} «${escapado}»">${accion}</`);
    }
    // Lo que escribió la persona no llega como HTML: ningún `<b>` ni comilla suelta en un atributo.
    expect(html).not.toContain('<b>');
    expect(html).not.toContain('value="a"b"');
  });

  it('un nombre con & y = se codifica en el enlace, de modo que no parte la consulta', () => {
    const html = cuerpoDelBloqueDeMisTemas({ selector: selectorCon(personal('x&y=z')) });
    expect(html).toContain('href="/temas/editar?reemplaza=x%26y%3Dz"');
  });
});

describe('el rechazo en el bloque', () => {
  it('sin rechazo no hay párrafo de error', () => {
    expect(SIN_PERSONALES).not.toContain('error-temas');
    expect(SIN_PERSONALES).not.toContain('role="alert"');
  });

  it('con rechazo, va detrás del título y antes de crear, con el foco posible y el motivo escapado', () => {
    const html = cuerpoDelBloqueDeMisTemas({ selector: SELECTOR_NUEVO, rechazo: 'Ya hay un tema <Bosque> & "otro".' });
    const error =
      '<p class="campo__error" id="error-temas" role="alert" tabindex="-1">' +
      'Ya hay un tema &lt;Bosque&gt; &amp; &quot;otro&quot;.</p>';
    expect(html).toContain(`<h2 id="titulo-mis-temas">Mis temas</h2>${error}<form class="campo" method="get"`);
  });

  it('un rechazo vacío es un rechazo: se pinta el párrafo', () => {
    expect(cuerpoDelBloqueDeMisTemas({ selector: SELECTOR_NUEVO, rechazo: '' })).toContain('id="error-temas"');
  });
});
