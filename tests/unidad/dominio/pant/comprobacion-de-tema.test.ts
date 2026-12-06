import { describe, expect, it } from 'vitest';
import { calcularColores } from '../../../../src/dominio/pant/calculo-de-tema.ts';
import { comprobarTema } from '../../../../src/dominio/pant/comprobacion-de-tema.ts';
import { borradorDeFabrica, coloresDeFabrica, TEMAS_BASE } from '../../../../src/dominio/pant/temas-de-fabrica.ts';

// Cuándo un tema se lee bien (PANT-6.1, PANT-6.2): los pares que se miden, con qué mínimo y qué dice cada aviso.

const UMBRALES = { texto: 4.5, control: 3, distancia: 8 };
const NINGUNO = { texto: 0, control: 0, distancia: 0 };

describe('comprobarTema: los pares que se miden', () => {
  const BASE = coloresDeFabrica('Base');

  it('cada texto se mide sobre sus fondos, en claro y en oscuro', () => {
    const avisos = comprobarTema(BASE, { ...NINGUNO, texto: 22 });
    expect(avisos.every((aviso) => aviso.tipo === 'contraste_de_texto' && aviso.minimo === 22)).toBe(true);
    expect(avisos).toHaveLength(42);
    expect(
      avisos.flatMap((aviso) =>
        aviso.tipo === 'contraste_de_texto' && aviso.modo === 'claro' ? [`${aviso.texto}/${aviso.fondo}`] : [],
      ),
    ).toEqual([
      'tinta/papel',
      'tinta/superficie',
      'tinta/bloque-melocoton',
      'tinta/bloque-menta',
      'tinta/bloque-cielo',
      'tinta/bloque-limon',
      'tinta/pista',
      'tinta-suave/papel',
      'tinta-suave/superficie',
      'tinta-suave/bloque-melocoton',
      'tinta-suave/bloque-menta',
      'tinta-suave/bloque-cielo',
      'tinta-suave/bloque-limon',
      'boton-texto/boton',
      'boton-texto/boton-pulsado',
      'pestana-activa-tinta/pestana-activa',
      'elegida-tinta/elegida',
      'acierto-tinta/acierto',
      'fallo-tinta/fallo',
      'error/papel',
      'error/superficie',
    ]);
  });

  it('el foco y los bordes de los controles se miden sobre sus fondos, en claro y en oscuro', () => {
    const avisos = comprobarTema(BASE, { ...NINGUNO, control: 22 });
    expect(avisos.every((aviso) => aviso.tipo === 'contraste_de_control' && aviso.minimo === 22)).toBe(true);
    expect(avisos).toHaveLength(58);
    expect(
      avisos.flatMap((aviso) =>
        aviso.tipo === 'contraste_de_control' && aviso.modo === 'claro' ? [`${aviso.elemento}/${aviso.fondo}`] : [],
      ),
    ).toEqual([
      'foco/papel',
      'foco/superficie',
      'foco/bloque-melocoton',
      'foco/bloque-menta',
      'foco/bloque-cielo',
      'foco/bloque-limon',
      'foco/acierto',
      'foco/fallo',
      'linea/papel',
      'linea/superficie',
      'linea/bloque-melocoton',
      'linea/bloque-menta',
      'linea/bloque-cielo',
      'linea/bloque-limon',
      'boton/papel',
      'boton/superficie',
      'boton/bloque-melocoton',
      'boton/bloque-menta',
      'boton/bloque-cielo',
      'boton/bloque-limon',
      'boton/acierto',
      'boton/fallo',
      'pista-borde/papel',
      'pista-borde/superficie',
      'pista-borde/bloque-melocoton',
      'pista-borde/bloque-menta',
      'pista-borde/bloque-cielo',
      'pista-borde/bloque-limon',
      'elegida-tinta/elegida',
    ]);
  });

  it('el acierto, el fallo y la opción elegida se comparan con las tres visiones, en claro y en oscuro', () => {
    const avisos = comprobarTema(BASE, { ...NINGUNO, distancia: 1000 });
    expect(avisos.every((aviso) => aviso.tipo === 'colores_confundibles' && aviso.minimo === 1000)).toBe(true);
    expect(avisos).toHaveLength(24);
    expect(
      avisos.flatMap((aviso) =>
        aviso.tipo === 'colores_confundibles' && aviso.modo === 'claro'
          ? [`${aviso.uno}/${aviso.otro}/${aviso.vision}`]
          : [],
      ),
    ).toEqual([
      'acierto/fallo/normal',
      'acierto/fallo/deuteranopia',
      'acierto/fallo/protanopia',
      'elegida/acierto/normal',
      'elegida/acierto/deuteranopia',
      'elegida/acierto/protanopia',
      'elegida/fallo/normal',
      'elegida/fallo/deuteranopia',
      'elegida/fallo/protanopia',
      'elegida/superficie/normal',
      'elegida/superficie/deuteranopia',
      'elegida/superficie/protanopia',
    ]);
  });

  it('un tema que llega a los tres mínimos no tiene avisos', () => {
    expect(comprobarTema(BASE, NINGUNO)).toEqual([]);
  });

  it('los mínimos se aplican con «menos que»: justo en el mínimo, pasa', () => {
    const [aviso] = comprobarTema(BASE, { ...NINGUNO, texto: 22 });
    expect(aviso?.tipo).toBe('contraste_de_texto');
    const medido = aviso?.tipo === 'contraste_de_texto' ? aviso.contraste : 0;
    expect(
      comprobarTema(BASE, { ...NINGUNO, texto: medido }).some(
        (otro) =>
          otro.tipo === 'contraste_de_texto' &&
          otro.texto === 'tinta' &&
          otro.fondo === 'papel' &&
          otro.modo === 'claro',
      ),
    ).toBe(false);
  });
});

describe('comprobarTema: los temas de fábrica y los de la persona', () => {
  it.each(TEMAS_BASE)('el tema %s de fábrica pasa con los mínimos de config/parametros/', (base) => {
    expect(comprobarTema(coloresDeFabrica(base), UMBRALES)).toEqual([]);
  });

  it('PANT-6.1: Base con el bloque «cielo» a #1f3a5f no deja leer el texto ni ver los controles sobre el bloque', () => {
    const base = borradorDeFabrica('Base');
    const avisos = comprobarTema(
      calcularColores({ ...base, bloques: { ...base.bloques, cielo: '#1f3a5f' } }),
      UMBRALES,
    );
    expect(avisos).toEqual([
      {
        tipo: 'contraste_de_texto',
        texto: 'tinta',
        fondo: 'bloque-cielo',
        modo: 'claro',
        contraste: expect.closeTo(1.511_96, 4) as number,
        minimo: 4.5,
      },
      {
        tipo: 'contraste_de_texto',
        texto: 'tinta-suave',
        fondo: 'bloque-cielo',
        modo: 'claro',
        contraste: expect.closeTo(1.512_31, 4) as number,
        minimo: 4.5,
      },
      {
        tipo: 'contraste_de_control',
        elemento: 'foco',
        fondo: 'bloque-cielo',
        modo: 'claro',
        contraste: expect.closeTo(1.579_32, 4) as number,
        minimo: 3,
      },
      {
        tipo: 'contraste_de_control',
        elemento: 'linea',
        fondo: 'bloque-cielo',
        modo: 'claro',
        contraste: expect.closeTo(1.511_96, 4) as number,
        minimo: 3,
      },
      {
        tipo: 'contraste_de_control',
        elemento: 'boton',
        fondo: 'bloque-cielo',
        modo: 'claro',
        contraste: expect.closeTo(1.511_96, 4) as number,
        minimo: 3,
      },
      {
        tipo: 'contraste_de_control',
        elemento: 'pista-borde',
        fondo: 'bloque-cielo',
        modo: 'claro',
        contraste: expect.closeTo(1.511_96, 4) as number,
        minimo: 3,
      },
    ]);
  });

  it('PANT-6.1: Base con el acento #e8e0a0 avisa del borde de la pista y del texto del botón', () => {
    const avisos = comprobarTema(calcularColores({ ...borradorDeFabrica('Base'), acento: '#e8e0a0' }), UMBRALES);
    expect(avisos).toHaveLength(18);
    expect(avisos).toContainEqual({
      tipo: 'contraste_de_control',
      elemento: 'pista-borde',
      fondo: 'papel',
      modo: 'claro',
      contraste: expect.closeTo(1.195_73, 4) as number,
      minimo: 3,
    });
    expect(avisos).toContainEqual({
      tipo: 'contraste_de_texto',
      texto: 'boton-texto',
      fondo: 'boton',
      modo: 'claro',
      contraste: expect.closeTo(1.324_12, 4) as number,
      minimo: 4.5,
    });
  });

  it('PANT-6.2: Mar con el fondo #89beeb deja la opción elegida y la superficie casi iguales con cualquier visión', () => {
    const avisos = comprobarTema(calcularColores({ ...borradorDeFabrica('Mar'), fondo: '#89beeb' }), UMBRALES);
    expect(avisos.filter((aviso) => aviso.tipo === 'colores_confundibles')).toEqual([
      {
        tipo: 'colores_confundibles',
        uno: 'elegida',
        otro: 'superficie',
        modo: 'claro',
        vision: 'normal',
        distancia: expect.closeTo(4.431_46, 4) as number,
        minimo: 8,
      },
      {
        tipo: 'colores_confundibles',
        uno: 'elegida',
        otro: 'superficie',
        modo: 'claro',
        vision: 'deuteranopia',
        distancia: expect.closeTo(4.564_21, 4) as number,
        minimo: 8,
      },
      {
        tipo: 'colores_confundibles',
        uno: 'elegida',
        otro: 'superficie',
        modo: 'claro',
        vision: 'protanopia',
        distancia: expect.closeTo(3.555_83, 4) as number,
        minimo: 8,
      },
    ]);
  });
});
