import { describe, expect, it } from 'vitest';
import { NOMBRES_DE_PALETA, PALETAS, type ModoDeColor } from '../src/tema/paletas.ts';
import { crearTema, resolverModo } from '../src/tema/resolver.ts';
import { tamanoDelTitulo } from '../src/tema/escala-de-texto.ts';
import { margen } from '../src/tema/medidas.ts';

const MODOS: readonly ModoDeColor[] = ['claro', 'oscuro'];

/** La luminancia relativa de WCAG 2.2 de un color `#rrggbb`. */
function luminancia(color: string): number {
  const [rojo = 0, verde = 0, azul = 0] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(color.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rojo + 0.7152 * verde + 0.0722 * azul;
}

function contraste(a: string, b: string): number {
  const [claro = 0, oscuro = 0] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

describe('las paletas', () => {
  it('hay cuatro temas, cada uno con todos los colores en claro y en oscuro', () => {
    expect(NOMBRES_DE_PALETA).toEqual(['base', 'mar', 'arcilla', 'prado']);
    for (const paleta of NOMBRES_DE_PALETA) {
      for (const modo of MODOS) {
        expect(Object.keys(PALETAS[paleta][modo]).sort()).toEqual(Object.keys(PALETAS.base.claro).sort());
      }
    }
  });

  it('cada color es un valor que React Native entiende: #rrggbb o rgba()', () => {
    for (const paleta of NOMBRES_DE_PALETA) {
      for (const modo of MODOS) {
        for (const color of Object.values(PALETAS[paleta][modo])) {
          expect(color).toMatch(/^(#[\da-f]{6}|rgba\(\d+, \d+, \d+, [\d.]+\))$/u);
        }
      }
    }
  });

  it('el texto llega a 4,5:1 sobre sus fondos en los cuatro temas y los dos modos (WCAG 1.4.3)', () => {
    for (const paleta of NOMBRES_DE_PALETA) {
      for (const modo of MODOS) {
        const c = PALETAS[paleta][modo];
        for (const [texto, fondo] of [
          [c.tinta, c.papel],
          [c.tinta, c.superficie],
          [c.tintaSuave, c.papel],
          [c.botonTexto, c.boton],
          [c.pestanaActivaTinta, c.pestanaActiva],
          [c.aciertoTinta, c.acierto],
          [c.falloTinta, c.fallo],
        ] as const) {
          expect(contraste(texto, fondo), `${paleta} ${modo}: ${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});

describe('el tema que se ve', () => {
  it('en automático sigue al sistema, y en claro si el sistema no lo dice', () => {
    expect(resolverModo('automatico', 'dark')).toBe('oscuro');
    expect(resolverModo('automatico', 'light')).toBe('claro');
    expect(resolverModo('automatico', null)).toBe('claro');
    expect(resolverModo('automatico', undefined)).toBe('claro');
  });

  it('un modo fijado manda sobre el sistema', () => {
    expect(resolverModo('claro', 'dark')).toBe('claro');
    expect(resolverModo('oscuro', 'light')).toBe('oscuro');
  });

  it('crea el tema con los colores de su paleta y su modo', () => {
    const tema = crearTema('mar', 'oscuro');
    expect(tema).toEqual({ paleta: 'mar', modo: 'oscuro', colores: PALETAS.mar.oscuro });
  });
});

describe('las medidas fluidas, como el clamp() de medidas.css', () => {
  it('el margen es clamp(14, 3vw + 8, 20): 17,6 a 320, 20 desde 412', () => {
    expect(margen(320)).toBeCloseTo(17.6);
    expect(margen(412)).toBe(20);
    expect(margen(1200)).toBe(20);
    expect(margen(100)).toBe(14);
  });

  it('el título es clamp(26, 16 + 3,9vw, 32): 28,5 a 320, 32 desde 412', () => {
    expect(tamanoDelTitulo(320)).toBeCloseTo(28.48);
    expect(tamanoDelTitulo(412)).toBe(32);
    expect(tamanoDelTitulo(1200)).toBe(32);
    expect(tamanoDelTitulo(100)).toBe(26);
  });
});
