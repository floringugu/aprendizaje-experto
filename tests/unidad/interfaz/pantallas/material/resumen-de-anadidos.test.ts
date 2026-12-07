import { describe, expect, it } from 'vitest';
import {
  paginasEnTexto,
  resumenDeAnadidos,
} from '../../../../../src/interfaz/pantallas/material/resumen-de-anadidos.ts';
import type { ResultadoDeAnadir } from '../../../../../src/interfaz/pantallas/material/vista.ts';

// El resumen de una subida de ficheros (PANT, `pant-anadir-archivos`): el titular, un `li` por fichero y su motivo.
// Es una función pura: los resultados ya vienen reunidos.

const bien = (nombre: string, paginasSinTexto: readonly number[] = []): ResultadoDeAnadir => ({
  origen: 'fichero',
  ok: true,
  nombre,
  paginasSinTexto,
});
const mal = (nombre: string | undefined, motivo = 'No vale.'): ResultadoDeAnadir => ({
  origen: 'fichero',
  ok: false,
  motivo,
  ...(nombre === undefined ? {} : { nombre }),
});

/** El texto del `<p>` de titular, la primera línea del resumen. */
function titularDe(anadidos: readonly ResultadoDeAnadir[]): string {
  return /<p>([^<]*)<\/p><ul/.exec(resumenDeAnadidos(anadidos))?.[1] ?? '';
}

describe('resumenDeAnadidos: el titular', () => {
  it.each([
    ['un fichero añadido', [bien('a.pdf')], 'Se ha añadido el fichero.'],
    ['un fichero rechazado', [mal('a.pdf')], 'No se ha añadido el fichero.'],
    ['varios, todos añadidos', [bien('a.pdf'), bien('b.pdf'), bien('c.pdf')], 'Se han añadido los 3 ficheros.'],
    ['dos, los dos añadidos', [bien('a.pdf'), bien('b.pdf')], 'Se han añadido los 2 ficheros.'],
    ['varios, ninguno añadido', [mal('a.pdf'), mal('b.pdf')], 'No se ha añadido ningún fichero.'],
    ['varios, algunos añadidos', [bien('a.pdf'), mal('b.pdf'), bien('c.pdf')], 'Se han añadido 2 de 3 ficheros.'],
    ['varios, uno solo añadido', [mal('a.pdf'), bien('b.pdf')], 'Se han añadido 1 de 2 ficheros.'],
  ])('%s', (_caso, anadidos, titular) => {
    expect(titularDe(anadidos)).toBe(titular);
  });
});

describe('resumenDeAnadidos: la lista', () => {
  it('es un div con role status y tabindex -1, con el titular y la lista, y un li por fichero en orden', () => {
    expect(resumenDeAnadidos([bien('b.pdf'), mal('a.docx', 'Mal.')])).toBe(
      '<div id="anadido-ficheros" role="status" tabindex="-1"><p>Se han añadido 1 de 2 ficheros.</p>' +
        '<ul class="lista"><li><span>«b.pdf»</span><span class="marca">Añadido</span></li>' +
        '<li><span>«a.docx»</span><span class="marca">No añadido</span><p class="texto-suave">Mal.</p></li></ul></div>',
    );
  });

  it('escapa el nombre y el motivo de cada fichero', () => {
    const resumen = resumenDeAnadidos([bien('<b>x</b>.pdf'), mal('"y"&.pdf', 'Por <i>esto</i>')]);
    expect(resumen).toContain('<span>«&lt;b&gt;x&lt;/b&gt;.pdf»</span><span class="marca">Añadido</span>');
    expect(resumen).toContain('<span>«&quot;y&quot;&amp;.pdf»</span>');
    expect(resumen).toContain('<p class="texto-suave">Por &lt;i&gt;esto&lt;/i&gt;</p>');
    expect(resumen).not.toContain('<b>');
    expect(resumen).not.toContain('<i>');
  });

  // @MATE-1.7
  it('un fichero añadido con páginas sin texto las dice detrás de su marca', () => {
    expect(resumenDeAnadidos([bien('a.pdf', [2]), bien('b.pdf', [2, 5, 7])])).toContain(
      '<li><span>«a.pdf»</span><span class="marca">Añadido</span><p class="texto-suave">La página 2 no tiene texto.</p></li>' +
        '<li><span>«b.pdf»</span><span class="marca">Añadido</span>' +
        '<p class="texto-suave">Las páginas 2, 5 y 7 no tienen texto.</p></li>',
    );
  });

  it('un rechazo sin nombre lleva solo su motivo', () => {
    expect(resumenDeAnadidos([mal(undefined, 'Elige un fichero.')])).toBe(
      '<div id="anadido-ficheros" role="status" tabindex="-1"><p>No se ha añadido el fichero.</p>' +
        '<ul class="lista"><li><p class="texto-suave">Elige un fichero.</p></li></ul></div>',
    );
  });

  it('no cuenta ni pinta los resultados de la URL', () => {
    const url: ResultadoDeAnadir = { origen: 'url', ok: true, nombre: 'https://e.org', paginasSinTexto: [] };
    expect(titularDe([bien('a.pdf'), url])).toBe('Se ha añadido el fichero.');
    expect(resumenDeAnadidos([bien('a.pdf'), url])).not.toContain('e.org');
  });

  it('sin resultados de ficheros no hay resumen', () => {
    expect(resumenDeAnadidos([])).toBe('');
    expect(resumenDeAnadidos([{ origen: 'url', ok: false, motivo: 'Mal', url: 'https://e.org' }])).toBe('');
  });
});

describe('paginasEnTexto', () => {
  // @MATE-1.7
  it.each([
    [[2], 'La página 2 no tiene texto'],
    [[2, 5], 'Las páginas 2 y 5 no tienen texto'],
    [[2, 5, 7], 'Las páginas 2, 5 y 7 no tienen texto'],
  ])('%j dice «%s»', (paginas, texto) => {
    expect(paginasEnTexto(paginas)).toBe(texto);
  });
});
