import { describe, expect, it } from 'vitest';
import { campoDelDominio, marcoDelExamen, rutaDelDominio } from '../../../../../src/interfaz/pantallas/tare/marco.ts';

// El marco común de las vistas del examen final y del nivel experto (TARE-2.3): el `<main>` sin pestañas y su cabecera.

const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

describe('marcoDelExamen', () => {
  const salida = { href: '/', etiqueta: 'Volver al dominio' };

  it('abre el main sin pestañas y pone primero la cabecera con la equis y el título (TARE-2.3)', () => {
    const html = marcoDelExamen('Examen final', salida, '<p>C</p>');

    expect(html).toBe(
      '<main class="pantalla pantalla--sin-pestanas"><div class="cabecera">' +
        '<a class="boton boton--secundario boton--icono" href="/" aria-label="Volver al dominio">' +
        '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>' +
        '<h1 class="titulo-barra">Examen final</h1></div><p>C</p></main>',
    );
  });

  it('pone el contenido tal cual, sin escaparlo, que lo escapa quien llama (TARE-2.3)', () => {
    expect(marcoDelExamen('T', salida, '<p>ya escapado &amp; listo</p>')).toContain(
      '<p>ya escapado &amp; listo</p></main>',
    );
  });

  it('escapa el título, el href y la etiqueta (TARE-2.3)', () => {
    const html = marcoDelExamen(HOSTIL, { href: HOSTIL, etiqueta: HOSTIL }, '');

    expect(html).toContain(`href="${HOSTIL_ESCAPADO}"`);
    expect(html).toContain(`aria-label="${HOSTIL_ESCAPADO}"`);
    expect(html).toContain(`<h1 class="titulo-barra">${HOSTIL_ESCAPADO}</h1>`);
    expect(html).not.toContain('<b a=');
  });
});

describe('rutaDelDominio', () => {
  it('añade el dominio codificado a la ruta (TARE-2.3)', () => {
    expect(rutaDelDominio('/examen', 'Micro 1')).toBe('/examen?dominio=Micro%201');
  });

  it('codifica lo que rompería la consulta, como & y # (TARE-2.3)', () => {
    expect(rutaDelDominio('/examen', 'a&b#c')).toBe('/examen?dominio=a%26b%23c');
  });
});

describe('campoDelDominio', () => {
  it('es el campo oculto con el dominio (TARE-2.3)', () => {
    expect(campoDelDominio('mate')).toBe('<input type="hidden" name="dominio" value="mate">');
  });

  it('escapa el dominio (TARE-2.3)', () => {
    expect(campoDelDominio(HOSTIL)).toBe(`<input type="hidden" name="dominio" value="${HOSTIL_ESCAPADO}">`);
  });
});
