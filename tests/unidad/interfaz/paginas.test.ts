import { describe, expect, it } from 'vitest';
import { paginaDeEmparejamiento } from '../../../src/interfaz/paginas.ts';

// Las páginas que da el servidor por sí mismo (PANT, «El servidor»). Las de las pantallas se prueban en
// tests/unidad/interfaz/pantallas/.

describe('paginaDeEmparejamiento', () => {
  it('lleva el QR tal cual y el enlace escapado', () => {
    const html = paginaDeEmparejamiento('<svg id="qr"></svg>', 'http://x/entrar?clave=a&b="<c>');
    expect(html).toContain('<svg id="qr"></svg>');
    expect(html).toContain('<p>http://x/entrar?clave=a&amp;b=&quot;&lt;c&gt;</p>');
    expect(html).toContain('<title>Emparejar el móvil</title>');
  });

  it('es una página móvil en español, con el tema automático y la hoja de estilo', () => {
    const html = paginaDeEmparejamiento('<svg></svg>', 'x');
    expect(html.startsWith('<!doctype html><html lang="es" data-tema="automatico" data-vibracion="no">')).toBe(true);
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toContain('<link rel="stylesheet" href="/estilo/estilo.css">');
  });

  it('no vibra: el PC no tiene a qué responder con un toque, pero lleva el módulo del cliente como las demás páginas', () => {
    const html = paginaDeEmparejamiento('<svg></svg>', 'x');
    expect(html).toContain('data-vibracion="no"');
    expect(html).toContain('<script type="module" src="/cliente/principal.ts"></script>');
  });

  it('no lleva barra de pestañas: el PC no es el móvil', () => {
    expect(paginaDeEmparejamiento('<svg></svg>', 'x')).not.toContain('<nav');
  });
});
