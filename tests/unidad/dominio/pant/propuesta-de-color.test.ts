import { describe, expect, it } from 'vitest';
import { calcularColores } from '../../../../src/dominio/pant/calculo-de-tema.ts';
import { comprobarTema } from '../../../../src/dominio/pant/comprobacion-de-tema.ts';
import { proponerColores } from '../../../../src/dominio/pant/propuesta-de-color.ts';
import { borradorDeFabrica, TEMAS_BASE } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import type { BorradorDeTema } from '../../../../src/dominio/pant/tipos-de-tema.ts';

// La propuesta del color válido más cercano para el texto de un bloque (PANT-6.3, PANT-6.4, PANT-7.5).

const UMBRALES = { texto: 4.5, control: 3, distancia: 8 };

function conBloques(cambios: Partial<BorradorDeTema['bloques']>): BorradorDeTema {
  const base = borradorDeFabrica('Base');
  return { ...base, bloques: { ...base.bloques, ...cambios } };
}

// Cada búsqueda recorre los 16 millones de colores: tarda alrededor de un segundo.
describe('proponerColores', { timeout: 30_000 }, () => {
  it.each(TEMAS_BASE)('un tema de fábrica, %s, no necesita ninguna propuesta', (base) => {
    const borrador = borradorDeFabrica(base);
    expect(proponerColores(borrador, calcularColores(borrador), UMBRALES.texto)).toEqual([]);
  });

  it('PANT-6.3: propone el color más cercano para un bloque cuyo texto no se lee', () => {
    const borrador = conBloques({ cielo: '#1f3a5f' });
    expect(proponerColores(borrador, calcularColores(borrador), UMBRALES.texto)).toEqual([
      { campo: 'bloque-cielo', color: '#76d4f0' },
    ]);
  });

  it('PANT-6.4: con la propuesta aceptada, el tema pasa la comprobación en claro y en oscuro', () => {
    const borrador = conBloques({ cielo: '#1f3a5f' });
    const [propuesta] = proponerColores(borrador, calcularColores(borrador), UMBRALES.texto);
    const aceptado = conBloques({ cielo: propuesta?.color ?? '' });
    expect(comprobarTema(calcularColores(aceptado), UMBRALES)).toEqual([]);
  });

  it('da una propuesta por bloque, en el orden de los bloques, y ninguna para los que se leen', () => {
    const borrador = conBloques({ limon: '#3a3a10', menta: '#cdebd8', cielo: '#1f3a5f' });
    const propuestas = proponerColores(borrador, calcularColores(borrador), UMBRALES.texto);
    expect(propuestas.map(({ campo }) => campo)).toEqual(['bloque-cielo', 'bloque-limon']);
  });

  it('con otro mínimo propone para otros bloques', () => {
    const borrador = conBloques({ menta: '#c0e4cc' });
    expect(proponerColores(borrador, calcularColores(borrador), UMBRALES.texto)).toEqual([]);
    expect(proponerColores(borrador, calcularColores(borrador), 7).map(({ campo }) => campo)).toContain('bloque-menta');
  });

  it('si ningún color llega al mínimo, no propone nada', () => {
    const borrador = conBloques({ cielo: '#1f3a5f' });
    expect(proponerColores(borrador, calcularColores(borrador), 22)).toEqual([]);
  });
});
