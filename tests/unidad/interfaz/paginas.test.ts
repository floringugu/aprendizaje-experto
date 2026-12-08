import { describe, expect, it } from 'vitest';
import { paginaDeEmparejamiento, paginaSinEmparejar } from '../../../src/interfaz/paginas.ts';

// Las páginas que da el servidor por sí mismo (PANT, «El servidor»). Las de las pantallas se prueban en
// tests/unidad/interfaz/pantallas/.

const HUELLA = 'abc123def456';

describe('paginaDeEmparejamiento', () => {
  it('lleva el QR tal cual y el enlace escapado', () => {
    const html = paginaDeEmparejamiento('<svg id="qr"></svg>', 'http://x/entrar?clave=a&b="<c>', HUELLA);
    expect(html).toContain('<svg id="qr"></svg>');
    expect(html).toContain('<p>http://x/entrar?clave=a&amp;b=&quot;&lt;c&gt;</p>');
    expect(html).toContain('<title>Emparejar el móvil · Periciapp</title>');
  });

  it('es una página móvil en español, con el tema automático', () => {
    const html = paginaDeEmparejamiento('<svg></svg>', 'x', HUELLA);
    expect(html.startsWith('<!doctype html><html lang="es" data-tema="automatico" data-vibracion="no">')).toBe(true);
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
    expect(html).toContain('<meta charset="utf-8">');
  });

  it('no vibra: el PC no tiene a qué responder con un toque', () => {
    const html = paginaDeEmparejamiento('<svg></svg>', 'x', HUELLA);
    expect(html).toContain('data-vibracion="no"');
  });

  it('no lleva barra de pestañas: el PC no es el móvil', () => {
    expect(paginaDeEmparejamiento('<svg></svg>', 'x', HUELLA)).not.toContain('<nav');
  });
});

describe('paginaSinEmparejar', () => {
  const html = paginaSinEmparejar(HUELLA);

  it('dice que el dispositivo no está emparejado y los pasos para hacerlo, en una lista numerada', () => {
    expect(html).toContain('<title>Este dispositivo no está emparejado · Periciapp</title>');
    expect(html).toContain('<h1>Este dispositivo no está emparejado</h1>');
    expect(html).toContain('<ol class="pasos"><li>En el PC, abre el enlace');
    expect(html).toContain('<li>Lee el QR de esa página con la cámara del móvil.</li>');
  });

  it('es la misma para toda pantalla, sin barra de pestañas y con el tema automático', () => {
    expect(html).not.toContain('<nav');
    expect(html).toContain('data-tema="automatico"');
    expect(paginaSinEmparejar(HUELLA)).toBe(html);
  });
});

// @PANT: el CSS, la hoja de diálogos y el código se piden bajo `/v/<huella>/`, para que el móvil los guarde.
describe.each([
  ['paginaDeEmparejamiento', paginaDeEmparejamiento('<svg></svg>', 'x', HUELLA)],
  ['paginaSinEmparejar', paginaSinEmparejar(HUELLA)],
])('%s enlaza los estáticos con la versión', (_nombre, html) => {
  // El armado de las rutas, y que no quede ninguna sin versión, se prueba en `render/documento.test.ts`.
  it('lleva los enlaces con la huella que se le pasó', () => {
    expect(html).toContain(`href="/v/${HUELLA}/estilo/estilo.css"`);
    expect(html).toContain(`href="/v/${HUELLA}/hoja-dialogo.css"`);
    expect(html).toContain(`src="/v/${HUELLA}/cliente/principal.ts"`);
  });
});
