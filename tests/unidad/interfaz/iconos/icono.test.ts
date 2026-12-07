import { describe, expect, it } from 'vitest';
import { DIBUJOS } from '../../../../src/interfaz/iconos/dibujos.ts';
import { ICONO_GENERAL, iconoDeObjetivo } from '../../../../src/interfaz/iconos/icono.ts';

// El `<svg>` de un icono de objetivo (PANT-11, PANT-12, MATE-10): atributos de presentación, trazos del dibujo y el
// dibujo general para un id desconocido.

const IDS_DE_ICONOS = [...DIBUJOS.keys()];

describe('iconoDeObjetivo', () => {
  it('da un <svg> con su retícula, accesibilidad, presentación de línea y los trazos del dibujo', () => {
    const icono = iconoDeObjetivo('limites');
    expect(icono.startsWith('<svg ')).toBe(true);
    expect(icono.endsWith('</svg>')).toBe(true);
    for (const atributo of [
      'viewBox="0 0 24 24"',
      'aria-hidden="true"',
      'data-icono="limites"',
      'fill="none"',
      'stroke="currentColor"',
      'stroke-linecap="round"',
      'stroke-linejoin="round"',
      'stroke-width="1.5"',
      'width="1em"',
      'height="1em"',
    ]) {
      expect(icono, atributo).toContain(atributo);
    }
    expect(icono).toContain(`>${DIBUJOS.get('limites') ?? 'sin dibujo'}</svg>`);
  });

  it('da, para cada id del catálogo, un solo elemento <svg> bien cerrado y con su data-icono', () => {
    expect(IDS_DE_ICONOS.length).toBeGreaterThan(0);
    for (const id of IDS_DE_ICONOS) {
      const icono = iconoDeObjetivo(id);
      expect(icono.match(/<svg\b/gu)?.length, id).toBe(1);
      expect(icono.match(/<\/svg>/gu)?.length, id).toBe(1);
      expect(icono, id).toContain(`data-icono="${id}"`);
      expect(icono, id).toContain(DIBUJOS.get(id) ?? 'sin dibujo');
    }
  });

  it('el icono general existe en el catálogo', () => {
    expect(IDS_DE_ICONOS).toContain(ICONO_GENERAL);
    expect(ICONO_GENERAL).toBe('tema-general');
  });

  it('da el dibujo general, con su id, para un id desconocido', () => {
    const general = iconoDeObjetivo(ICONO_GENERAL);
    for (const id of ['no-existe', '', '__proto__']) {
      expect(iconoDeObjetivo(id), id).toBe(general);
    }
    expect(general).toContain('data-icono="tema-general"');
    expect(general).toContain(DIBUJOS.get('tema-general') ?? 'sin dibujo');
  });

  it('no copia el id del argumento: uno con comillas o signos de menor no aparece en el resultado', () => {
    for (const id of ['x" onload="alert(1)', '<script>', 'limites"><b>']) {
      const icono = iconoDeObjetivo(id);
      expect(icono, id).not.toContain(id);
      expect(icono, id).not.toContain('<script');
      expect(icono, id).not.toContain('<b>');
      expect(icono, id).not.toContain('onload');
    }
  });
});
