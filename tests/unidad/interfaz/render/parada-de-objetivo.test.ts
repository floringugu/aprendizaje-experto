import { describe, expect, it } from 'vitest';
import type { ColorDeRango } from '../../../../src/aplicacion/pant/pantallas.ts';
import { ICONO_GENERAL, iconoDeObjetivo } from '../../../../src/interfaz/iconos/icono.ts';
import {
  CANDADO_DE_LA_PARADA,
  claseDeColor,
  insigniaDeRango,
  paradaDeObjetivo,
} from '../../../../src/interfaz/render/parada-de-objetivo.ts';

// La parada de un objetivo (@PANT-11.2, @PANT-14.1): el círculo con su icono, el color de su rango y su insignia o su candado.

const MEDALLA = '<path d="M9.5 19l-2.5 7 5-2M18.5 19l2.5 7-5-2"/><circle cx="14" cy="12" r="10"/>';

describe('claseDeColor', () => {
  it.each([
    ['rango-bronce', 'rango--bronce'],
    ['rango-plata', 'rango--plata'],
    ['rango-oro', 'rango--oro'],
    ['rango-diamante', 'rango--diamante'],
    ['fase-novato', 'fase--novato'],
    ['fase-intermedio', 'fase--intermedio'],
    ['fase-avanzado', 'fase--avanzado'],
    ['fase-experto', 'fase--experto'],
    ['sin-rango', ''],
  ] as const satisfies readonly (readonly [ColorDeRango, string])[])('%s da «%s»', (color, clase) => {
    expect(claseDeColor(color)).toBe(clase);
  });
});

describe('insigniaDeRango', () => {
  function insignia(dibujo: string): string {
    return `<span class="insignia" aria-hidden="true"><svg viewBox="0 0 28 28">${dibujo}</svg></span>`;
  }

  it('la medalla de Bronce lleva su nivel escrito (@PANT-14.1)', () => {
    expect(insigniaDeRango({ forma: 'medalla', rango: 'Bronce', nivel: 'II' })).toBe(
      insignia(`${MEDALLA}<text x="14" y="15.5">II</text>`),
    );
  });

  it('el nivel va escapado', () => {
    expect(insigniaDeRango({ forma: 'medalla', rango: 'Bronce', nivel: '<b>' })).toContain('>&lt;b&gt;</text>');
  });

  it('la medalla de Plata lleva un círculo dentro', () => {
    expect(insigniaDeRango({ forma: 'medalla', rango: 'Plata' })).toBe(
      insignia(`${MEDALLA}<circle cx="14" cy="12" r="5"/>`),
    );
  });

  it('la medalla de Oro lleva una estrella dentro', () => {
    expect(insigniaDeRango({ forma: 'medalla', rango: 'Oro' })).toBe(
      insignia(
        `${MEDALLA}<path d="M14.0 6.3L15.6 10.3L19.9 10.6L16.6 13.3L17.6 17.5L14.0 15.2L10.4 17.5L11.4 13.3L8.1 10.6L12.4 10.3z"/>`,
      ),
    );
  });

  it('Diamante es una gema, sin medalla', () => {
    expect(insigniaDeRango({ forma: 'gema', rango: 'Diamante' })).toBe(
      insignia('<path d="M8 4h12l5 6-11 15L3 10z"/><path d="M3 10h22M11 4l-3 6 6 15 6-15-3-6"/>'),
    );
  });
});

describe('CANDADO_DE_LA_PARADA', () => {
  it('es el candado de la maqueta, decorativo', () => {
    expect(CANDADO_DE_LA_PARADA).toContain('<span class="tema__candado" aria-hidden="true">');
    expect(CANDADO_DE_LA_PARADA).toContain('<rect x="5" y="11" width="14" height="9" rx="2"/>');
  });
});

describe('paradaDeObjetivo', () => {
  it('una parada con rango lleva su clase de color, su icono y su insignia, por este orden (@PANT-11.2)', () => {
    const insignia = { forma: 'gema', rango: 'Diamante' } as const;
    expect(paradaDeObjetivo({ icono: 'tema-general', color: 'rango-diamante', insignia, candado: false })).toBe(
      `<span class="tema rango--diamante">${iconoDeObjetivo('tema-general')}${insigniaDeRango(insignia)}</span>`,
    );
  });

  it('sin color de rango es solo `class="tema"`, sin insignia (sin practicar)', () => {
    expect(paradaDeObjetivo({ icono: 'tema-general', color: 'sin-rango', candado: false })).toBe(
      `<span class="tema">${iconoDeObjetivo('tema-general')}</span>`,
    );
  });

  it('un objetivo cerrado lleva el candado en el lugar de la insignia (@PANT-11.2)', () => {
    const html = paradaDeObjetivo({
      icono: 'tema-general',
      color: 'sin-rango',
      insignia: { forma: 'gema', rango: 'Diamante' },
      candado: true,
    });
    expect(html).toBe(`<span class="tema">${iconoDeObjetivo('tema-general')}${CANDADO_DE_LA_PARADA}</span>`);
    expect(html).not.toContain('class="insignia"');
  });

  it('sin icono, usa el icono general', () => {
    expect(paradaDeObjetivo({ color: 'sin-rango', candado: false })).toContain(iconoDeObjetivo(ICONO_GENERAL));
  });
});
