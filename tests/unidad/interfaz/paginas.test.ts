import { describe, expect, it } from 'vitest';
import { paginaDeEmparejamiento, paginaProvisional } from '../../../src/interfaz/paginas.ts';

// Las páginas que da el servidor por sí mismo (PANT, «El servidor»).

describe('paginaDeEmparejamiento', () => {
  it('lleva el QR tal cual y el enlace escapado', () => {
    const html = paginaDeEmparejamiento('<svg id="qr"></svg>', 'http://x/entrar?clave=a&b="<c>');
    expect(html).toContain('<svg id="qr"></svg>');
    expect(html).toContain('<p>http://x/entrar?clave=a&amp;b=&quot;&lt;c&gt;</p>');
    expect(html).toContain('<title>Emparejar el móvil</title>');
  });

  it('es una página móvil en español, con el tema automático', () => {
    const html = paginaDeEmparejamiento('<svg></svg>', 'x');
    expect(html.startsWith('<!doctype html><html lang="es" data-tema="automatico">')).toBe(true);
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">');
    expect(html).toContain('<meta charset="utf-8">');
  });
});

describe('paginaProvisional', () => {
  it.each([
    ['hoy', 'Hoy'],
    ['practica', 'Sesión de práctica'],
    ['ajustes', 'Ajustes'],
  ] as const)('la pantalla %s lleva su título', (pantalla, titulo) => {
    const modelo =
      pantalla === 'ajustes'
        ? ({ pantalla, preferencias: { tema: 'claro', vibracion: true } } as const)
        : ({ pantalla } as const);
    const html = paginaProvisional(modelo, { tema: 'claro', vibracion: true });
    expect(html).toContain(`<title>${titulo}</title>`);
    expect(html).toContain(`<h1>${titulo}</h1>`);
  });

  it.each(['automatico', 'claro', 'oscuro'] as const)('pone el tema %s en <html data-tema>', (tema) => {
    const html = paginaProvisional({ pantalla: 'hoy' }, { tema, vibracion: false });
    expect(html).toContain(`<html lang="es" data-tema="${tema}">`);
  });
});
