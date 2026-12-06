import { describe, expect, it } from 'vitest';
import { calcularColores } from '../../../../src/dominio/pant/calculo-de-tema.ts';
import {
  borradorDeFabrica,
  coloresDeFabrica,
  NOMBRES_DE_COLOR,
  TEMAS_BASE,
} from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import type { BorradorDeTema, ColoresDelTema } from '../../../../src/dominio/pant/tipos-de-tema.ts';

// El cálculo del resto de los colores de un tema personal (PANT-5.2, PANT-5.3, PANT-6): cada color parte del tema base y sigue lo
// que la persona cambió.

/** Los colores que salen distintos de los del tema de fábrica, con el valor de fábrica y el nuevo. */
function cambiados(base: BorradorDeTema['base'], colores: ColoresDelTema): Record<string, string> {
  const deFabrica = coloresDeFabrica(base);
  return Object.fromEntries(
    NOMBRES_DE_COLOR.filter((nombre) => JSON.stringify(deFabrica[nombre]) !== JSON.stringify(colores[nombre])).map(
      (nombre) => [
        nombre,
        `${deFabrica[nombre].claro}/${deFabrica[nombre].oscuro} -> ${colores[nombre].claro}/${colores[nombre].oscuro}`,
      ],
    ),
  );
}

describe('calcularColores', () => {
  it.each(TEMAS_BASE)('sin cambiar nada sale exactamente el tema %s de fábrica', (base) => {
    expect(calcularColores(borradorDeFabrica(base))).toEqual(coloresDeFabrica(base));
  });

  it('cambiar el acento mueve el botón, su pulsado, el borde de la pista, la opción elegida, la pestaña y el foco', () => {
    const colores = calcularColores({ ...borradorDeFabrica('Mar'), acento: '#1d6a4f' });
    expect(cambiados('Mar', colores)).toEqual({
      elegida: '#89beeb/#2b568b -> #8ac2d5/#2a5a7c',
      boton: '#04596b/#5edada -> #1d6a4f/#61deb4',
      'boton-pulsado': '#034251/#3abdbf -> #185236/#3ec19b',
      'pestana-activa': '#8ae2e7/#02646d -> #8be5d0/#04665d',
      'pista-borde': '#04596b/#5edada -> #1d6a4f/#61deb4',
      foco: '#145ec1/#80c5ff -> #0d62b8/#80c7f6',
    });
  });

  it('cambiar el fondo mueve el papel, la superficie, los textos, las líneas, la pista, la opción elegida y el foco', () => {
    const colores = calcularColores({ ...borradorDeFabrica('Base'), fondo: '#e0f0ff' });
    expect(colores.papel.claro).toBe('#e0f0ff');
    expect(cambiados('Base', colores)).toEqual({
      papel: '#f6f1e7/#171512 -> #e0f0ff/#0c1621',
      superficie: '#fffdf8/#23201b -> #f5faff/#18212b',
      tinta: '#1c1a17/#f3eee4 -> #161b21/#ecefef',
      'tinta-suave': '#5a5348/#bdb5a6 -> #535454/#b6b6b1',
      linea: '#1c1a17/#847c6e -> #161b21/#7e7d78',
      'linea-suave': '#d8cfbe/#3a362f -> #c3ced6/#2f3840',
      elegida: '#cfe3f6/#1d3350 -> #cae4fd/#193354',
      pista: '#fffdf8/#23201b -> #f5faff/#18212b',
      foco: '#014ec4/#96befe -> #004dbf/#95beff',
    });
  });

  it('cambiar un bloque solo mueve ese bloque, y el claro es el elegido', () => {
    const base = borradorDeFabrica('Base');
    const colores = calcularColores({ ...base, bloques: { ...base.bloques, cielo: '#1f3a5f' } });
    expect(colores['bloque-cielo'].claro).toBe('#1f3a5f');
    expect(cambiados('Base', colores)).toEqual({ 'bloque-cielo': '#cfe3f6/#1c2f45 -> #1f3a5f/#122d55' });
  });

  it('cada bloque sigue a su propio color', () => {
    const base = borradorDeFabrica('Arcilla');
    const colores = calcularColores({
      ...base,
      bloques: { melocoton: '#ffc8c8', menta: '#c8ffc8', cielo: '#c8c8ff', limon: '#ffffc8' },
    });
    expect([
      colores['bloque-melocoton'].claro,
      colores['bloque-menta'].claro,
      colores['bloque-cielo'].claro,
      colores['bloque-limon'].claro,
    ]).toEqual(['#ffc8c8', '#c8ffc8', '#c8c8ff', '#ffffc8']);
  });

  it('el acierto, el fallo, el error y los textos sobre el botón no cambian con nada de lo que elige la persona', () => {
    const base = borradorDeFabrica('Prado');
    const colores = calcularColores({
      base: 'Prado',
      fondo: '#102030',
      acento: '#aa5500',
      bloques: { ...base.bloques, menta: '#335577' },
    });
    const deFabrica = coloresDeFabrica('Prado');
    for (const nombre of [
      'acierto',
      'acierto-tinta',
      'fallo',
      'fallo-tinta',
      'error',
      'boton-texto',
      'pestana-activa-tinta',
      'elegida-tinta',
    ] as const) {
      expect(colores[nombre]).toEqual(deFabrica[nombre]);
    }
  });

  it('un acento muy saturado da un foco que cabe en sRGB, con el matiz del acento', () => {
    const colores = calcularColores({ ...borradorDeFabrica('Base'), acento: '#00ff00' });
    expect(colores.boton.claro).toBe('#00ff00');
    expect(colores.foco).toEqual({ claro: '#00608d', oscuro: '#77cae9' });
  });
});
