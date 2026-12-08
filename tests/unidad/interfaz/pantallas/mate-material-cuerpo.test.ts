import { describe, expect, it } from 'vitest';
import type { DocumentoDeMaterial } from '../../../../src/aplicacion/mate/paginas-a-redactar.ts';
import { cuerpoDeMaterial } from '../../../../src/interfaz/pantallas/mate-material.ts';
import type { ResultadoDeAnadir, VistaDeMaterial } from '../../../../src/interfaz/pantallas/material/vista.ts';

// El HTML de Material con un dominio abierto (PANT, `pant-pantallas-material`): cada estado del aviso del borrador, el
// material, el resultado de añadir y los dos formularios. `cuerpoDeMaterial` es pura: la vista ya viene reunida.

/** La vista de un dominio vacío, sin borrador ni resultado de añadir; cada prueba cambia lo suyo. */
function vistaDe(cambios: Partial<VistaDeMaterial> = {}): VistaDeMaterial {
  return { dominio: 'ficticio', dominios: [], documentos: [], borrador: { estado: 'ninguno' }, ...cambios };
}

const CABECERA = '<main class="pantalla"><h1>Material</h1>';
const SIN_AVISO = '<div id="aviso-del-borrador" role="status"></div>';
const SIN_MATERIAL =
  '<section class="bloque" aria-labelledby="titulo-material"><h2 id="titulo-material">Material de ficticio</h2>' +
  '<p>Aún no hay material de este dominio.</p></section>';
const OCULTO = '<input type="hidden" name="dominio" value="ficticio">';
const CAMBIAR_DE_DOMINIO =
  '<a class="boton boton--secundario boton--ancho" href="/material">Cambiar de dominio</a></main>';

const FORMULARIO_DE_SUBIR =
  `<form class="campo" method="post" action="/material/subir" enctype="multipart/form-data">${OCULTO}` +
  '<label for="fichero">Subir ficheros</label>' +
  '<input id="fichero" name="fichero" type="file" accept=".pdf,.pptx,.docx" multiple required aria-describedby="pista-fichero">' +
  '<p class="texto-suave" id="pista-fichero">PDF, PPTX o DOCX. Hasta 50 MB cada uno y 200 MB en total.</p>' +
  '<button class="boton boton--ancho" type="submit">Subir los ficheros</button></form>';
const FORMULARIO_DE_LA_URL =
  `<form class="campo" method="post" action="/material/url">${OCULTO}` +
  '<label for="direccion">Dirección de una página</label>' +
  '<input id="direccion" name="url" type="url" inputmode="url" autocomplete="off" spellcheck="false" required>' +
  '<button class="boton boton--ancho" type="submit">Añadir la página</button></form>';
const ABRIR_ANADIR =
  '<section class="bloque" aria-labelledby="titulo-anadir"><h2 id="titulo-anadir">Añadir material</h2>';
const BOTON_DE_REDACTAR =
  '<button class="boton boton--secundario boton--ancho" type="submit">Redactar un borrador</button>';

/** El contenedor del aviso del borrador, con `atributos` tras el `role` (solo `redactando` lleva `data-sondear`). */
const avisoCon = (atributos: string, parrafo: string): string =>
  `<div id="aviso-del-borrador" role="status"${atributos}>` +
  '<section class="bloque bloque--limon" aria-labelledby="titulo-borrador">' +
  `<h2 id="titulo-borrador">Borrador de ficticio</h2>${parrafo}</section></div>`;

describe('cuerpoDeMaterial: la página entera', () => {
  it('de un dominio sin material ni borrador es la cabecera, el aviso vacío, los dos bloques y el enlace', () => {
    expect(cuerpoDeMaterial(vistaDe())).toBe(
      CABECERA +
        SIN_AVISO +
        SIN_MATERIAL +
        ABRIR_ANADIR +
        FORMULARIO_DE_SUBIR +
        FORMULARIO_DE_LA_URL +
        '</section>' +
        CAMBIAR_DE_DOMINIO,
    );
  });

  it('escapa el dominio en los títulos y en los campos ocultos', () => {
    const cuerpo = cuerpoDeMaterial(vistaDe({ dominio: 'a"<b>&' }));
    expect(cuerpo).toContain('<h2 id="titulo-material">Material de a&quot;&lt;b&gt;&amp;</h2>');
    expect(cuerpo).toContain('<input type="hidden" name="dominio" value="a&quot;&lt;b&gt;&amp;">');
    expect(cuerpo).not.toContain('a"<b>');
  });
});

describe('cuerpoDeMaterial: el aviso del borrador', () => {
  const aviso = (borrador: VistaDeMaterial['borrador']): string =>
    cuerpoDeMaterial(vistaDe({ borrador }))
      .slice(CABECERA.length)
      .split('<section class="bloque" aria-labelledby')[0] ?? '';

  it('sin borrador es un elemento vacío, pero con su id: el sondeo lo busca por él', () => {
    expect(aviso({ estado: 'ninguno' })).toBe(SIN_AVISO);
  });

  it('con piezas pendientes lo dice, enlaza la Revisión del dominio y no se sondea', () => {
    expect(aviso({ estado: 'pendiente_de_revisar' })).toBe(
      avisoCon(
        '',
        '<p>Tiene piezas pendientes de revisar.</p>' +
          '<a class="boton boton--secundario boton--ancho" href="/material/revision?dominio=ficticio">Revisar el borrador</a>',
      ),
    );
  });

  it('solo con piezas pendientes enlaza la Revisión', () => {
    for (const estado of ['redactando', 'ninguno'] as const) {
      expect(aviso({ estado })).not.toContain('Revisar el borrador');
    }
  });

  it('redactando lleva data-sondear', () => {
    expect(aviso({ estado: 'redactando' })).toBe(avisoCon(' data-sondear', '<p>Redactando el borrador…</p>'));
  });

  it('con un fallo dice su texto, escapado, y no lleva data-sondear', () => {
    expect(aviso({ estado: 'fallo', texto: 'No <va> & "nada"' })).toBe(
      avisoCon('', '<p>No &lt;va&gt; &amp; &quot;nada&quot;</p>'),
    );
  });

  it('lleva role status en todos los estados, también vacío, y solo redactando lleva data-sondear', () => {
    const estados: readonly VistaDeMaterial['borrador'][] = [
      { estado: 'ninguno' },
      { estado: 'pendiente_de_revisar' },
      { estado: 'redactando' },
      { estado: 'fallo', texto: 'No va.' },
    ];
    for (const borrador of estados) {
      const abierto = aviso(borrador).split('>')[0];
      expect(abierto).toContain(' role="status"');
      expect(abierto?.includes(' data-sondear')).toBe(borrador.estado === 'redactando');
    }
  });
});

const filas = (...nombres: string[]): DocumentoDeMaterial[] => nombres.map((documento) => ({ documento }));

const FORMULARIO_DE_A =
  `<form method="post" action="/material/redactar">${OCULTO}` +
  `<input type="hidden" name="documento" value="a.pdf">${BOTON_DE_REDACTAR}</form>`;

describe('cuerpoDeMaterial: el material', () => {
  const marcasDe = (documentos: readonly DocumentoDeMaterial[]): string[] =>
    [...cuerpoDeMaterial(vistaDe({ documentos })).matchAll(/<span class="marca">([^<]*)<\/span>/g)].map(
      (coincidencia) => coincidencia[1] ?? '',
    );

  it.each([
    ['apuntes.pdf', 'PDF'],
    ['tema.PPTX', 'PPTX'],
    ['notas.docx', 'DOCX'],
    ['http://ejemplo.org/a.pdf', 'URL'],
    ['https://ejemplo.org/tema3', 'URL'],
  ])('%s lleva la marca %s', (documento, marca) => {
    expect(cuerpoDeMaterial(vistaDe({ documentos: filas(documento) }))).toContain(
      `<ul class="lista"><li><span>${documento}</span><span class="marca">${marca}</span><form`,
    );
  });

  it('pone una marca por documento, en el orden dado', () => {
    expect(marcasDe(filas('a.pdf', 'https://e.org/x', 'b.docx'))).toEqual(['PDF', 'URL', 'DOCX']);
  });

  it('escapa el nombre de un documento', () => {
    expect(cuerpoDeMaterial(vistaDe({ documentos: filas('<i>.pdf') }))).toContain('<li><span>&lt;i&gt;.pdf</span>');
  });

  it('@MATE-2.30 con un solo documento, su formulario lleva el documento en un campo oculto y su botón', () => {
    const redactar =
      `<form method="post" action="/material/redactar">${OCULTO}` +
      `<input type="hidden" name="documento" value="a&quot;.pdf">${BOTON_DE_REDACTAR}</form></li>`;
    expect(cuerpoDeMaterial(vistaDe({ documentos: filas('a".pdf') }))).toContain(redactar);
  });

  it('@MATE-2.30 con varios documentos, un botón «Redactar un borrador» por documento y ningún desplegable', () => {
    const cuerpo = cuerpoDeMaterial(vistaDe({ documentos: filas('a.pdf', 'https://e.org/x?a=1&b=2') }));
    expect(cuerpo.split(BOTON_DE_REDACTAR)).toHaveLength(3);
    expect(cuerpo).toContain(`<input type="hidden" name="documento" value="a.pdf">`);
    expect(cuerpo).toContain(`<input type="hidden" name="documento" value="https://e.org/x?a=1&amp;b=2">`);
    expect(cuerpo).not.toContain('<select');
    expect(cuerpo).not.toContain('<option');
  });

  it('un documento corto o una página web no lleva campos de páginas', () => {
    const cuerpo = cuerpoDeMaterial(vistaDe({ documentos: filas('a.pdf') }));
    expect(cuerpo).toContain(FORMULARIO_DE_A);
    expect(cuerpo).not.toContain('name="desde"');
    expect(cuerpo).not.toContain('name="hasta"');
  });

  it('redactando oculta el formulario de redactar, pero deja la lista', () => {
    const cuerpo = cuerpoDeMaterial(vistaDe({ documentos: filas('a.pdf'), borrador: { estado: 'redactando' } }));
    expect(cuerpo).toContain(
      '<ul class="lista"><li><span>a.pdf</span><span class="marca">PDF</span></li></ul></section>',
    );
    expect(cuerpo).not.toContain('/material/redactar');
  });

  it('sin documentos no ofrece redactar', () => {
    expect(cuerpoDeMaterial(vistaDe())).not.toContain('/material/redactar');
  });

  it.each(['ninguno', 'pendiente_de_revisar'] as const)('con el borrador «%s» sí ofrece redactar', (estado) => {
    expect(cuerpoDeMaterial(vistaDe({ documentos: filas('a.pdf'), borrador: { estado } }))).toContain(
      BOTON_DE_REDACTAR,
    );
  });
});

describe('cuerpoDeMaterial: un PDF de más páginas que el máximo (@MATE-2.31 a 2.33)', () => {
  const largo: DocumentoDeMaterial = {
    documento: 'libro.pdf',
    paginas: 50,
    redactado: '1–20, 41–50',
    propuesto: { desde: 21, hasta: 40 },
  };
  const cuerpo = cuerpoDeMaterial(vistaDe({ documentos: [largo] }));

  it('dice cuántas páginas tiene y qué lleva redactado', () => {
    expect(cuerpo).toContain('<p class="texto-suave">50 páginas</p>');
    expect(cuerpo).toContain('<p class="texto-suave">Redactado: págs. 1–20, 41–50</p>');
  });

  it('lleva los campos «Desde» y «Hasta» con su etiqueta, ya rellenos con lo propuesto, en el mismo formulario', () => {
    const formulario = cuerpo.split('<form method="post" action="/material/redactar">')[1]?.split('</form>')[0] ?? '';
    expect(formulario).toContain('<label for="desde-0">Desde</label>');
    expect(formulario).toMatch(/<input id="desde-0" name="desde" type="number"[^>]* min="1" max="50" value="21">/);
    expect(formulario).toContain('<label for="hasta-0">Hasta</label>');
    expect(formulario).toMatch(/<input id="hasta-0" name="hasta" type="number"[^>]* min="1" max="50" value="40">/);
    expect(formulario).toContain(BOTON_DE_REDACTAR);
    expect(formulario).toContain('name="documento" value="libro.pdf"');
  });

  it('sin nada redactado no dice «Redactado»', () => {
    const sin = cuerpoDeMaterial(
      vistaDe({ documentos: [{ documento: 'libro.pdf', paginas: 50, propuesto: { desde: 1, hasta: 20 } }] }),
    );
    expect(sin).not.toContain('Redactado');
    expect(sin).toContain('name="hasta" type="number" inputmode="numeric" min="1" max="50" value="20"');
  });

  it('cada documento largo lleva sus propios ids, para que las etiquetas no se crucen', () => {
    const dos = cuerpoDeMaterial(vistaDe({ documentos: [largo, { ...largo, documento: 'otro.pdf' }] }));
    expect(dos).toContain('id="desde-1"');
    expect(dos).toContain('for="hasta-1"');
  });

  it('no usa JavaScript: ni un script ni un manejador de eventos', () => {
    expect(cuerpo).not.toContain('<script');
    expect(cuerpo).not.toMatch(/ on[a-z]+=/);
  });
});

describe('cuerpoDeMaterial: añadir material', () => {
  const aviso = (anadido: ResultadoDeAnadir): string =>
    (cuerpoDeMaterial(vistaDe({ anadidos: [anadido] })).split(ABRIR_ANADIR)[1] ?? '').split('<form')[0] ?? '';

  // @MATE-1.7
  it('una URL añadida dice su nombre, escapado, y nada más si todas las páginas tienen texto', () => {
    expect(aviso({ origen: 'url', ok: true, nombre: '<a>.pdf', paginasSinTexto: [] })).toBe(
      '<p role="status" id="anadido" tabindex="-1">Se ha añadido «&lt;a&gt;.pdf».</p>',
    );
  });

  // @MATE-1.7
  it('con una página sin texto la nombra en singular', () => {
    expect(aviso({ origen: 'url', ok: true, nombre: 'a.pdf', paginasSinTexto: [2] })).toBe(
      '<p role="status" id="anadido" tabindex="-1">Se ha añadido «a.pdf».</p><p>La página 2 no tiene texto.</p>',
    );
  });

  // @MATE-1.7
  it.each([
    [[2, 5], 'Las páginas 2 y 5 no tienen texto'],
    [[2, 5, 7], 'Las páginas 2, 5 y 7 no tienen texto'],
  ])('con las páginas %j sin texto dice «%s»', (paginasSinTexto, texto) => {
    expect(aviso({ origen: 'url', ok: true, nombre: 'a.pdf', paginasSinTexto })).toContain(`<p>${texto}.</p>`);
  });

  it('el éxito de la URL no marca ningún campo como erróneo', () => {
    const cuerpo = cuerpoDeMaterial(
      vistaDe({ anadidos: [{ origen: 'url', ok: true, nombre: 'https://e.org', paginasSinTexto: [] }] }),
    );
    expect(cuerpo).toContain(FORMULARIO_DE_SUBIR + FORMULARIO_DE_LA_URL);
  });

  it('un fichero añadido no pinta el aviso de la URL: sale en el resumen, antes de los formularios', () => {
    const cuerpo = cuerpoDeMaterial(
      vistaDe({ anadidos: [{ origen: 'fichero', ok: true, nombre: 'a.pdf', paginasSinTexto: [] }] }),
    );
    expect(cuerpo).not.toContain('id="anadido"');
    expect(cuerpo).toContain(
      ABRIR_ANADIR +
        '<div id="anadido-ficheros" role="status" tabindex="-1"><p>Se ha añadido el fichero.</p>' +
        '<ul class="lista"><li><span>«a.pdf»</span><span class="marca">Añadido</span></li></ul></div>' +
        FORMULARIO_DE_SUBIR,
    );
  });

  it('un fichero rechazado no marca el campo del fichero: su motivo sale en el resumen, escapado', () => {
    const cuerpo = cuerpoDeMaterial(
      vistaDe({ anadidos: [{ origen: 'fichero', ok: false, motivo: 'Mal <b> "x"', nombre: 'a.pdf' }] }),
    );
    expect(cuerpo).toContain(
      '<li><span>«a.pdf»</span><span class="marca">No añadido</span>' +
        '<p class="texto-suave">Mal &lt;b&gt; &quot;x&quot;</p></li>',
    );
    expect(cuerpo).toContain(FORMULARIO_DE_SUBIR + FORMULARIO_DE_LA_URL);
    expect(cuerpo).not.toContain('aria-invalid');
    expect(cuerpo).not.toContain('campo--error');
  });

  it('el resumen y el éxito de la URL salen a la vez, el resumen primero', () => {
    const cuerpo = cuerpoDeMaterial(
      vistaDe({
        anadidos: [
          { origen: 'fichero', ok: true, nombre: 'a.pdf', paginasSinTexto: [] },
          { origen: 'url', ok: true, nombre: 'https://e.org', paginasSinTexto: [] },
        ],
      }),
    );
    expect(cuerpo.indexOf('id="anadido-ficheros"')).toBeGreaterThan(-1);
    expect(cuerpo.indexOf('id="anadido-ficheros"')).toBeLessThan(cuerpo.indexOf('id="anadido"'));
  });

  it('una URL rechazada marca el campo de la URL, que conserva lo escrito, escapado', () => {
    const cuerpo = cuerpoDeMaterial(
      vistaDe({ anadidos: [{ origen: 'url', ok: false, motivo: 'No <hay>', url: 'https://e.org/?a="1"&b' }] }),
    );
    expect(cuerpo).toContain(
      `<form class="campo campo--error" method="post" action="/material/url">${OCULTO}` +
        '<label for="direccion">Dirección de una página</label>' +
        '<input id="direccion" name="url" type="url" inputmode="url" autocomplete="off" spellcheck="false" value="https://e.org/?a=&quot;1&quot;&amp;b" required aria-invalid="true" aria-describedby="error-direccion">' +
        '<p class="campo__error" id="error-direccion" tabindex="-1">No &lt;hay&gt;</p>',
    );
    expect(cuerpo).toContain(FORMULARIO_DE_SUBIR);
    expect(cuerpo).not.toContain('anadido-ficheros');
  });

  it('una URL rechazada sin url no pone valor', () => {
    const cuerpo = cuerpoDeMaterial(vistaDe({ anadidos: [{ origen: 'url', ok: false, motivo: 'Mal' }] }));
    expect(cuerpo).toContain(
      'type="url" inputmode="url" autocomplete="off" spellcheck="false" required aria-invalid="true"',
    );
  });

  it('el campo de ficheros admite varios y se describe con su pista; el de la URL no autocompleta ni corrige', () => {
    const cuerpo = cuerpoDeMaterial(vistaDe());
    expect(cuerpo).toContain(
      'type="file" accept=".pdf,.pptx,.docx" multiple required aria-describedby="pista-fichero">',
    );
    expect(cuerpo).toContain(
      '<p class="texto-suave" id="pista-fichero">PDF, PPTX o DOCX. Hasta 50 MB cada uno y 200 MB en total.</p>',
    );
    expect(cuerpo).toContain('type="url" inputmode="url" autocomplete="off" spellcheck="false"');
  });

  it('acaba con el enlace para cambiar de dominio', () => {
    expect(cuerpoDeMaterial(vistaDe()).endsWith(`</section>${CAMBIAR_DE_DOMINIO}`)).toBe(true);
  });
});
