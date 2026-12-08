import { describe, expect, it } from 'vitest';
import { comprobarColoresDeRango } from '../../../../src/dominio/pant/comprobacion-de-tema.ts';
import { COLORES_DE_RANGO } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import type { ColoresDeRango, NombreDeColorDeRango } from '../../../../src/dominio/pant/tipos-de-tema.ts';

// Los colores de los rangos y de las fases en su comprobación (PANT-13.1): cada tinta sobre su color, y los colores de un grupo
// que se distinguen entre sí. Son los mismos en los cuatro temas base, así que se comprueban una sola vez.

const UMBRALES = { texto: 4.5, control: 3, distancia: 8 };
const NINGUNO = { texto: 0, control: 0, distancia: 0 };

/** Los colores de los rangos con uno cambiado, en los dos modos. */
function conColor(nombre: NombreDeColorDeRango, valor: string): ColoresDeRango {
  return { ...COLORES_DE_RANGO, [nombre]: { claro: valor, oscuro: valor } };
}

describe('comprobarColoresDeRango: los pares que se miden', () => {
  it('cada tinta se mide sobre su color, en claro y en oscuro', () => {
    const avisos = comprobarColoresDeRango(COLORES_DE_RANGO, { ...NINGUNO, texto: 22 });
    expect(avisos.every((aviso) => aviso.tipo === 'contraste_de_texto' && aviso.minimo === 22)).toBe(true);
    expect(avisos).toHaveLength(18);
    expect(
      avisos.flatMap((aviso) =>
        aviso.tipo === 'contraste_de_texto' && aviso.modo === 'claro' ? [`${aviso.texto}/${aviso.fondo}`] : [],
      ),
    ).toEqual([
      'rango-bronce-tinta/rango-bronce',
      'rango-plata-tinta/rango-plata',
      'rango-oro-tinta/rango-oro',
      'rango-diamante-tinta/rango-diamante',
      'sin-rango-tinta/sin-rango',
      'fase-novato-tinta/fase-novato',
      'fase-intermedio-tinta/fase-intermedio',
      'fase-avanzado-tinta/fase-avanzado',
      'fase-experto-tinta/fase-experto',
    ]);
  });

  it('los cuatro rangos con el gris, y las cuatro fases, se comparan entre sí con las tres visiones', () => {
    const avisos = comprobarColoresDeRango(COLORES_DE_RANGO, { ...NINGUNO, distancia: 1000 });
    expect(avisos.every((aviso) => aviso.tipo === 'colores_confundibles' && aviso.minimo === 1000)).toBe(true);
    // 10 pares de rangos y 6 de fases, por 3 visiones y 2 modos.
    expect(avisos).toHaveLength(96);
    const pares = new Set(
      avisos.flatMap((aviso) =>
        aviso.tipo === 'colores_confundibles' && aviso.modo === 'claro' && aviso.vision === 'normal'
          ? [`${aviso.uno}/${aviso.otro}`]
          : [],
      ),
    );
    expect([...pares]).toEqual([
      'rango-bronce/rango-plata',
      'rango-bronce/rango-oro',
      'rango-bronce/rango-diamante',
      'rango-bronce/sin-rango',
      'rango-plata/rango-oro',
      'rango-plata/rango-diamante',
      'rango-plata/sin-rango',
      'rango-oro/rango-diamante',
      'rango-oro/sin-rango',
      'rango-diamante/sin-rango',
      'fase-novato/fase-intermedio',
      'fase-novato/fase-avanzado',
      'fase-novato/fase-experto',
      'fase-intermedio/fase-avanzado',
      'fase-intermedio/fase-experto',
      'fase-avanzado/fase-experto',
    ]);
  });

  it('con los mínimos a cero no hay avisos', () => {
    expect(comprobarColoresDeRango(COLORES_DE_RANGO, NINGUNO)).toEqual([]);
  });
});

describe('comprobarColoresDeRango: los colores de fábrica y los cambiados', () => {
  it('PANT-13.1: los colores de los rangos y las fases pasan con los mínimos de config/parametros/', () => {
    expect(comprobarColoresDeRango(COLORES_DE_RANGO, UMBRALES)).toEqual([]);
  });

  it('PANT-13.1: Plata cambiado a otro igual que Oro avisa de colores confundibles, con cada visión y en cada modo', () => {
    const avisos = comprobarColoresDeRango(conColor('rango-plata', COLORES_DE_RANGO['rango-oro'].claro), UMBRALES);
    const confundibles = avisos.filter((aviso) => aviso.tipo === 'colores_confundibles');
    expect(confundibles.map((aviso) => `${aviso.uno}/${aviso.otro}/${aviso.modo}/${aviso.vision}`)).toEqual([
      'rango-plata/rango-oro/claro/normal',
      'rango-plata/rango-oro/claro/deuteranopia',
      'rango-plata/rango-oro/claro/protanopia',
      'rango-plata/rango-oro/oscuro/normal',
      'rango-plata/rango-oro/oscuro/deuteranopia',
      'rango-plata/rango-oro/oscuro/protanopia',
    ]);
    expect(confundibles.every((aviso) => aviso.distancia < aviso.minimo)).toBe(true);
  });

  it('PANT-13.1: dos fases iguales avisan de colores confundibles', () => {
    const avisos = comprobarColoresDeRango(conColor('fase-avanzado', COLORES_DE_RANGO['fase-experto'].claro), UMBRALES);
    expect(
      avisos.some(
        (aviso) =>
          aviso.tipo === 'colores_confundibles' && aviso.uno === 'fase-avanzado' && aviso.otro === 'fase-experto',
      ),
    ).toBe(true);
  });

  it('PANT-13.1: el gris de «sin rango» igual que Bronce avisa de colores confundibles', () => {
    const avisos = comprobarColoresDeRango(conColor('sin-rango', COLORES_DE_RANGO['rango-bronce'].claro), UMBRALES);
    expect(
      avisos.some(
        (aviso) => aviso.tipo === 'colores_confundibles' && aviso.uno === 'rango-bronce' && aviso.otro === 'sin-rango',
      ),
    ).toBe(true);
  });

  it('PANT-13.1: una tinta sin contraste sobre su color avisa de contraste de texto, en el modo que falla', () => {
    const sinContraste: ColoresDeRango = {
      ...COLORES_DE_RANGO,
      'rango-oro-tinta': { claro: COLORES_DE_RANGO['rango-oro'].claro, oscuro: '#1c1a17' },
    };
    expect(comprobarColoresDeRango(sinContraste, UMBRALES)).toEqual([
      {
        tipo: 'contraste_de_texto',
        texto: 'rango-oro-tinta',
        fondo: 'rango-oro',
        modo: 'claro',
        contraste: 1,
        minimo: 4.5,
      },
    ]);
  });
});
