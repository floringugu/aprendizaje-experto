import { describe, expect, it } from 'vitest';
import { matrizDelQr, qrEnSvg } from '../../../src/interfaz/qr.ts';

// El QR del emparejamiento (PANT-1.1). No hay un decodificador en el repositorio: se comprueba la forma del
// código, que es lo que fija la norma (patrones de posición, zona silenciosa, tamaño por versión).

const ZONA = 4;
const LADO_VERSION_1 = 21;

/** Cuántos módulos oscuros hay en los cuatro módulos de borde de la matriz. */
function oscurosEnLaZona(matriz: readonly (readonly boolean[])[]): number {
  const ultimo = matriz.length - ZONA;
  let oscuros = 0;
  for (const [y, fila] of matriz.entries()) {
    for (const [x, oscuro] of fila.entries()) {
      const enZona = y < ZONA || x < ZONA || y >= ultimo || x >= ultimo;
      oscuros += oscuro && enZona ? 1 : 0;
    }
  }
  return oscuros;
}

describe('matrizDelQr', () => {
  it('un texto corto cabe en la versión 1: 21 módulos más la zona silenciosa a cada lado', () => {
    const matriz = matrizDelQr('hola');
    expect(matriz).toHaveLength(LADO_VERSION_1 + 2 * ZONA);
    expect(matriz.every((fila) => fila.length === matriz.length)).toBe(true);
  });

  it('la zona silenciosa está toda en blanco', () => {
    expect(oscurosEnLaZona(matrizDelQr('hola'))).toBe(0);
  });

  it('lleva el patrón de posición de 7×7 en las tres esquinas', () => {
    const matriz = matrizDelQr('hola');
    const ultimo = matriz.length - ZONA - 7;
    for (const [fila, columna] of [
      [ZONA, ZONA],
      [ZONA, ultimo],
      [ultimo, ZONA],
    ] as const) {
      // Anillo exterior oscuro, anillo intermedio claro y centro de 3×3 oscuro.
      expect(matriz[fila]?.slice(columna, columna + 7)).toEqual(Array<boolean>(7).fill(true));
      expect(matriz[fila + 1]?.slice(columna, columna + 7)).toEqual([true, false, false, false, false, false, true]);
      expect(matriz[fila + 3]?.slice(columna, columna + 7)).toEqual([true, false, true, true, true, false, true]);
    }
  });

  it('el mismo texto da la misma matriz y otro texto da otra', () => {
    expect(matrizDelQr('hola')).toEqual(matrizDelQr('hola'));
    expect(matrizDelQr('hola')).not.toEqual(matrizDelQr('adiós'));
  });

  it('un enlace de emparejamiento (unos 70 caracteres) cabe en la versión 4 con nivel M', () => {
    const enlace = 'http://192.168.1.20:3000/entrar?clave=AAAAAAAAAAAAAAAAAAAAAA';
    expect(matrizDelQr(enlace)).toHaveLength(33 + 2 * ZONA);
  });
});

describe('qrEnSvg', () => {
  it('es un `<svg>` con el lado de la matriz, fondo blanco, su descripción y un cuadrado por módulo oscuro', () => {
    const svg = qrEnSvg('hola', 'Código de prueba');
    const lado = matrizDelQr('hola').length;
    const oscuros = matrizDelQr('hola').flat().filter(Boolean).length;
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /);
    expect(svg).toContain(`viewBox="0 0 ${String(lado)} ${String(lado)}"`);
    expect(svg).toContain('role="img" aria-label="Código de prueba"');
    expect(svg).toContain(`<rect width="${String(lado)}" height="${String(lado)}" fill="#fff"/>`);
    expect(svg.match(/M\d+ \d+h1v1h-1z/g)).toHaveLength(oscuros);
    expect(svg.endsWith('"/></svg>')).toBe(true);
  });

  it('el trazo es solo cuadrados pegados, uno por módulo oscuro, sin nada entre ellos', () => {
    const trazo = /<path fill="#000" d="([^"]*)"\/>/.exec(qrEnSvg('hola', 'x'))?.[1] ?? '';
    expect(trazo).toMatch(/^(M\d+ \d+h1v1h-1z)+$/);
  });

  it('dibuja el primer módulo del patrón de posición donde la matriz lo pone', () => {
    expect(qrEnSvg('hola', 'x')).toContain(`M${String(ZONA)} ${String(ZONA)}h1v1h-1z`);
  });
});
