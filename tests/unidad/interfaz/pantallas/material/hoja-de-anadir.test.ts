import { describe, expect, it } from 'vitest';
import {
  botonDeAnadir,
  hojaDeAnadir,
  ID_DE_LA_HOJA_DE_ANADIR,
} from '../../../../../src/interfaz/pantallas/material/hoja-de-anadir.ts';
import { RUTA_DE_SUBIR } from '../../../../../src/interfaz/pantallas/material/vista.ts';

// El botón «Añadir archivos» y la hoja `<dialog>` de Material sin dominio (PANT, `pant-anadir-archivos`): varios
// ficheros y el dominio, elegido o escrito, en un solo formulario `POST` multipart.

const CANCELAR =
  '<button class="boton boton--secundario boton--ancho" type="button" command="close" commandfor="hoja-anadir">Cancelar</button>';

describe('ID_DE_LA_HOJA_DE_ANADIR', () => {
  it('es hoja-anadir', () => {
    expect(ID_DE_LA_HOJA_DE_ANADIR).toBe('hoja-anadir');
  });
});

describe('botonDeAnadir', () => {
  it('es un botón ancho que abre la hoja como modal', () => {
    expect(botonDeAnadir()).toBe(
      '<button class="boton boton--ancho" type="button" command="show-modal" commandfor="hoja-anadir">Añadir archivos</button>',
    );
  });

  it('su commandfor es el id de la hoja', () => {
    expect(botonDeAnadir()).toContain(`commandfor="${ID_DE_LA_HOJA_DE_ANADIR}"`);
    expect(hojaDeAnadir([])).toContain(`id="${ID_DE_LA_HOJA_DE_ANADIR}"`);
  });
});

describe('hojaDeAnadir', () => {
  it('es la hoja entera, por orden: asa, título, formulario con los dos campos y «Añadir», y «Cancelar» fuera', () => {
    expect(hojaDeAnadir(['ficticio'])).toBe(
      '<dialog class="hoja" id="hoja-anadir" closedby="any" aria-labelledby="titulo-hoja-anadir">' +
        '<div class="hoja__asa" aria-hidden="true"></div><h2 id="titulo-hoja-anadir">Añadir archivos</h2>' +
        '<form method="post" action="/material/subir" enctype="multipart/form-data">' +
        '<div class="campo"><label for="archivos-de-la-hoja">Archivos</label>' +
        '<input id="archivos-de-la-hoja" name="fichero" type="file" accept=".pdf,.pptx,.docx" multiple required ' +
        'aria-describedby="pista-de-la-hoja">' +
        '<p class="texto-suave" id="pista-de-la-hoja">PDF, PPTX o DOCX. Hasta 50 MB cada uno y 200 MB en total.</p></div>' +
        '<div class="campo"><label for="dominio-de-la-hoja">Dominio</label>' +
        '<input id="dominio-de-la-hoja" name="dominio" type="text" list="dominios-de-la-hoja" autocomplete="off" ' +
        'autocapitalize="none" spellcheck="false" required aria-describedby="pista-del-dominio">' +
        '<datalist id="dominios-de-la-hoja"><option value="ficticio"></datalist>' +
        '<p class="texto-suave" id="pista-del-dominio">Elige uno o escribe uno nuevo.</p></div>' +
        '<button class="boton boton--ancho" type="submit">Añadir</button></form>' +
        `${CANCELAR}</dialog>`,
    );
  });

  it('es un dialog que se cierra tocando fuera y está etiquetado por su título', () => {
    const hoja = hojaDeAnadir([]);
    expect(
      hoja.startsWith('<dialog class="hoja" id="hoja-anadir" closedby="any" aria-labelledby="titulo-hoja-anadir">'),
    ).toBe(true);
    expect(hoja).toContain('<h2 id="titulo-hoja-anadir">Añadir archivos</h2>');
    expect(hoja.endsWith('</dialog>')).toBe(true);
  });

  it('el formulario es un POST multipart a la ruta de subir', () => {
    expect(RUTA_DE_SUBIR).toBe('/material/subir');
    expect(hojaDeAnadir([])).toContain(`<form method="post" action="${RUTA_DE_SUBIR}" enctype="multipart/form-data">`);
  });

  it('el campo de ficheros acepta varios, solo PDF, PPTX y DOCX, es obligatorio y se llama fichero', () => {
    const hoja = hojaDeAnadir([]);
    expect(hoja).toContain('name="fichero" type="file" accept=".pdf,.pptx,.docx" multiple required');
  });

  it('el campo del dominio es de texto, obligatorio, se llama dominio y apunta a su lista', () => {
    const hoja = hojaDeAnadir([]);
    expect(hoja).toContain('name="dominio" type="text" list="dominios-de-la-hoja"');
    expect(hoja).toContain('spellcheck="false" required');
  });

  it('cada pista está enlazada con su campo', () => {
    const hoja = hojaDeAnadir([]);
    expect(hoja).toContain('aria-describedby="pista-de-la-hoja"');
    expect(hoja).toContain('id="pista-de-la-hoja"');
    expect(hoja).toContain('aria-describedby="pista-del-dominio"');
    expect(hoja).toContain('id="pista-del-dominio"');
  });

  it('lleva una opción por dominio, en su orden', () => {
    const hoja = hojaDeAnadir(['uno', 'dos', 'tres']);
    expect(hoja).toContain(
      '<datalist id="dominios-de-la-hoja"><option value="uno"><option value="dos"><option value="tres"></datalist>',
    );
    expect(hoja.match(/<option /g)).toHaveLength(3);
  });

  it('escapa los nombres de dominio', () => {
    const hoja = hojaDeAnadir(['a"<b>&']);
    expect(hoja).toContain('<option value="a&quot;&lt;b&gt;&amp;">');
    expect(hoja).not.toContain('<b>');
  });

  it('sin dominios, la datalist va vacía', () => {
    const hoja = hojaDeAnadir([]);
    expect(hoja).toContain('<datalist id="dominios-de-la-hoja"></datalist>');
    expect(hoja).not.toContain('<option');
  });

  it('«Añadir» es el submit dentro del formulario y «Cancelar» queda fuera, hijo directo del dialog', () => {
    const hoja = hojaDeAnadir([]);
    const finDelFormulario = hoja.indexOf('</form>');
    expect(hoja.indexOf('type="submit">Añadir</button>')).toBeLessThan(finDelFormulario);
    expect(hoja.indexOf(CANCELAR)).toBeGreaterThan(finDelFormulario);
    expect(hoja.endsWith(`${CANCELAR}</dialog>`)).toBe(true);
  });
});
