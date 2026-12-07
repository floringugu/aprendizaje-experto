import { describe, expect, it } from 'vitest';
import { cuerpoDeElegirDominio } from '../../../../src/interfaz/pantallas/material/elegir-dominio.ts';
import { botonDeAnadir, hojaDeAnadir } from '../../../../src/interfaz/pantallas/material/hoja-de-anadir.ts';
import type { VistaDeMaterial } from '../../../../src/interfaz/pantallas/material/vista.ts';
import { cuerpoDeMaterial } from '../../../../src/interfaz/pantallas/mate-material.ts';

// El HTML de Material sin dominio (PANT, `pant-pantallas-material`, decisión 9): los dominios para elegir y el
// formulario para escribir el nombre. `cuerpoDeElegirDominio` es pura: la vista ya viene reunida.

/** La vista sin dominio abierto; cada prueba cambia lo suyo. */
function vistaDe(cambios: Partial<VistaDeMaterial> = {}): VistaDeMaterial {
  return { dominios: [], documentos: [], borrador: { estado: 'ninguno' }, ...cambios };
}

const CABECERA = '<main class="pantalla"><h1>Material</h1>';
// El botón «Añadir archivos» va antes del bloque del dominio y la hoja, tras él, al final del `<main>`.
const ABRIR =
  CABECERA +
  botonDeAnadir() +
  '<section class="bloque" aria-labelledby="titulo-dominio"><h2 id="titulo-dominio">Dominio</h2>';
/** El cierre del bloque, la hoja con los dominios dados y el cierre del `<main>`. */
const cerrar = (dominios: readonly string[] = []): string => `</section>${hojaDeAnadir(dominios)}</main>`;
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
        cerrar(['ficticio', 'otro']),
    );
  });

  it('sin dominios dice que aún no hay ninguno, en lugar de la lista, y deja el formulario', () => {
    expect(cuerpoDeElegirDominio(vistaDe())).toBe(ABRIR + SIN_DOMINIOS + FORMULARIO + cerrar());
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
    // La hoja de añadir lleva sus propios `aria-describedby`: se mira solo el bloque del dominio.
    const cuerpo = cuerpoDeElegirDominio(vistaDe()).split('</section>')[0] ?? '';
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

describe('cuerpoDeElegirDominio: las descargas de cada dominio (MATE-9)', () => {
  const ENLACE_DEL_DOMINIO = '<li><a href="/material?dominio=ficticio">ficticio</a>';

  it('con la descarga disponible, tras el enlace van dos botones secundarios: para leer y para Anki, este con download', () => {
    const descargas = new Map([['ficticio', 'disponible' as const]]);
    expect(cuerpoDeElegirDominio(vistaDe({ dominios: ['ficticio'], descargas }))).toContain(
      `${ENLACE_DEL_DOMINIO}<div class="descargas">` +
        '<a class="boton boton--secundario" href="/material/descargar?dominio=ficticio">Descargar para leer</a>' +
        '<a class="boton boton--secundario" href="/material/descargar/anki?dominio=ficticio" download>' +
        'Descargar para Anki</a></div></li>',
    );
  });

  it('el nombre del dominio va codificado en la URL de los dos enlaces de descarga', () => {
    const descargas = new Map([['a b&c', 'disponible' as const]]);
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ dominios: ['a b&c'], descargas }));
    expect(cuerpo).toContain('href="/material/descargar?dominio=a%20b%26c"');
    expect(cuerpo).toContain('href="/material/descargar/anki?dominio=a%20b%26c" download');
  });

  it('con el diagnóstico sin terminar no hay enlaces: un párrafo dice que se puede descargar después', () => {
    const descargas = new Map([['ficticio', 'tras_el_diagnostico' as const]]);
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ dominios: ['ficticio'], descargas }));
    expect(cuerpo).toContain(
      `${ENLACE_DEL_DOMINIO}<p class="descargas">Se puede descargar después del diagnóstico</p></li>`,
    );
    expect(cuerpo).not.toContain('Descargar para');
    expect(cuerpo).not.toContain('/material/descargar');
  });

  it('sin `descargas` en la vista, o sin entrada del dominio, no sale nada tras el enlace', () => {
    const sinMapa = cuerpoDeElegirDominio(vistaDe({ dominios: ['ficticio'] }));
    const sinEntrada = cuerpoDeElegirDominio(vistaDe({ dominios: ['ficticio'], descargas: new Map() }));
    for (const cuerpo of [sinMapa, sinEntrada]) {
      expect(cuerpo).toContain(`${ENLACE_DEL_DOMINIO}</li>`);
      expect(cuerpo).not.toContain('descargas');
    }
  });

  it('cada dominio lleva lo suyo: uno disponible, otro pendiente y otro sin nada', () => {
    const descargas = new Map([
      ['uno', 'disponible' as const],
      ['dos', 'tras_el_diagnostico' as const],
    ]);
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ dominios: ['uno', 'dos', 'tres'], descargas }));
    expect(cuerpo).toContain('href="/material/descargar?dominio=uno"');
    expect(cuerpo).not.toContain('/material/descargar?dominio=dos');
    expect(cuerpo.match(/Se puede descargar después del diagnóstico/g)).toHaveLength(1);
    expect(cuerpo).toContain('<li><a href="/material?dominio=tres">tres</a></li>');
  });
});

describe('cuerpoDeElegirDominio: el aviso de una subida que no añadió nada', () => {
  it('va tras el título y antes del bloque del dominio, con role status y tabindex -1', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ avisoDeSubida: 'No se ha añadido nada.' }));
    expect(cuerpo).toBe(
      CABECERA +
        '<div class="bloque bloque--limon" id="aviso-de-subida" role="status" tabindex="-1"><p>No se ha añadido nada.</p></div>' +
        ABRIR.slice(CABECERA.length) +
        SIN_DOMINIOS +
        FORMULARIO +
        cerrar(),
    );
  });

  it('escapa el texto', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ avisoDeSubida: 'Mal <b>"x"</b> & más' }));
    expect(cuerpo).toContain('<p>Mal &lt;b&gt;&quot;x&quot;&lt;/b&gt; &amp; más</p></div>');
    expect(cuerpo).not.toContain('<b>');
  });

  it('sin aviso no hay bloque', () => {
    expect(cuerpoDeElegirDominio(vistaDe())).not.toContain('aviso-de-subida');
  });
});

describe('cuerpoDeElegirDominio: el botón «Añadir archivos» y su hoja', () => {
  it('sin dominio abierto salen el botón y la hoja, y el botón abre la hoja por su id', () => {
    const cuerpo = cuerpoDeMaterial(vistaDe());
    expect(cuerpo).toContain(botonDeAnadir());
    expect(cuerpo).toContain(hojaDeAnadir([]));
    expect(cuerpo).toContain('command="show-modal" commandfor="hoja-anadir"');
    expect(cuerpo).toContain('<dialog class="hoja" id="hoja-anadir"');
  });

  it('con un dominio abierto, la página del dominio no lleva ni el botón ni la hoja', () => {
    const cuerpo = cuerpoDeMaterial(vistaDe({ dominio: 'ficticio', dominios: ['ficticio'] }));
    expect(cuerpo).not.toContain('Añadir archivos');
    expect(cuerpo).not.toContain('hoja-anadir');
    expect(cuerpo).not.toContain('<dialog');
  });

  it('el botón va antes de la lista de dominios y la hoja, al final del main y tras el bloque', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ dominios: ['ficticio'] }));
    expect(cuerpo.indexOf(botonDeAnadir())).toBeLessThan(cuerpo.indexOf('<ul class="lista">'));
    expect(cuerpo.indexOf(botonDeAnadir())).toBeLessThan(cuerpo.indexOf('<section'));
    expect(cuerpo.endsWith(`</section>${hojaDeAnadir(['ficticio'])}</main>`)).toBe(true);
  });

  it('con un aviso de subida, el aviso va antes del botón', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ avisoDeSubida: 'No se ha añadido nada.' }));
    expect(cuerpo.indexOf('aviso-de-subida')).toBeLessThan(cuerpo.indexOf(botonDeAnadir()));
  });

  it('la hoja ofrece como opciones los dominios de la vista, y es lo único que sube ficheros desde la página', () => {
    const cuerpo = cuerpoDeElegirDominio(vistaDe({ dominios: ['uno', 'dos'] }));
    expect(cuerpo).toContain('<option value="uno"><option value="dos"></datalist>');
    expect(cuerpo.match(/type="file"/g)).toHaveLength(1);
    expect(cuerpo.match(/enctype="multipart\/form-data"/g)).toHaveLength(1);
  });
});
