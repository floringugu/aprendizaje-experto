import { describe, expect, it } from 'vitest';
import { paginaDeEmparejamiento, paginaSinEmparejar } from '../../../src/interfaz/paginas.ts';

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

describe('paginaSinEmparejar', () => {
  const html = paginaSinEmparejar();

  it('dice que el dispositivo no está emparejado y los pasos para hacerlo, en una lista numerada', () => {
    expect(html).toContain('<title>Este dispositivo no está emparejado</title>');
    expect(html).toContain('<h1>Este dispositivo no está emparejado</h1>');
    expect(html).toContain('<ol class="pasos"><li>En el PC, abre el enlace');
    expect(html).toContain('<li>Lee el QR de esa página con la cámara del móvil.</li>');
  });

  it('es la misma para toda pantalla, sin barra de pestañas y con el tema automático', () => {
    expect(html).not.toContain('<nav');
    expect(html).toContain('data-tema="automatico"');
    expect(paginaSinEmparejar()).toBe(html);
  });
});
