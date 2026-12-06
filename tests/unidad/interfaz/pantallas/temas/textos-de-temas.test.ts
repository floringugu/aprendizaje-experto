import { describe, expect, it } from 'vitest';
import type { AvisoDeTema, NombreDeColor } from '../../../../../src/aplicacion/pant/temas.ts';
import { etiquetaDelColor, textoDelAviso } from '../../../../../src/interfaz/pantallas/temas/textos-de-temas.ts';

// Las frases de la comprobación de un tema que ve la persona en el editor (@PANT-6.1, @PANT-6.2).

const ETIQUETAS: readonly (readonly [NombreDeColor, string])[] = [
  ['papel', 'el fondo'],
  ['superficie', 'las tarjetas'],
  ['tinta', 'el texto'],
  ['tinta-suave', 'el texto suave'],
  ['linea', 'el borde'],
  ['linea-suave', 'el borde suave'],
  ['bloque-melocoton', 'el bloque melocotón'],
  ['bloque-menta', 'el bloque menta'],
  ['bloque-cielo', 'el bloque cielo'],
  ['bloque-limon', 'el bloque limón'],
  ['elegida', 'la opción elegida'],
  ['elegida-tinta', 'el texto de la opción elegida'],
  ['boton', 'el botón principal'],
  ['boton-texto', 'el texto del botón principal'],
  ['boton-pulsado', 'el botón principal pulsado'],
  ['pestana-activa', 'la pestaña activa'],
  ['pestana-activa-tinta', 'el texto de la pestaña activa'],
  ['pista', 'la pista de la confianza'],
  ['pista-borde', 'el borde de la pista de la confianza'],
  ['acierto', 'el acierto'],
  ['acierto-tinta', 'el texto del acierto'],
  ['fallo', 'el fallo'],
  ['fallo-tinta', 'el texto del fallo'],
  ['error', 'el mensaje de error'],
  ['foco', 'el foco'],
];

describe('etiquetaDelColor', () => {
  it('tiene una etiqueta para cada uno de los 25 colores', () => {
    expect(ETIQUETAS).toHaveLength(25);
    expect(new Set(ETIQUETAS.map(([color]) => color)).size).toBe(ETIQUETAS.length);
  });

  it.each(ETIQUETAS)('%s se llama «%s»', (color, etiqueta) => {
    expect(etiquetaDelColor(color)).toBe(etiqueta);
  });
});

describe('textoDelAviso: contraste de un texto (@PANT-6.1)', () => {
  const aviso = (
    modo: 'claro' | 'oscuro',
    contraste: number,
    minimo: number,
  ): Extract<AvisoDeTema, { tipo: 'contraste_de_texto' }> => ({
    tipo: 'contraste_de_texto',
    texto: 'tinta',
    fondo: 'bloque-cielo',
    modo,
    contraste,
    minimo,
  });

  it('dice qué texto, sobre qué fondo, en qué modo y con qué cifras, con la primera letra en mayúscula', () => {
    expect(textoDelAviso(aviso('oscuro', 3.2, 4.5))).toBe(
      'El texto sobre el bloque cielo se lee mal en el modo oscuro: el contraste es 3,20 y el mínimo, 4,50.',
    );
  });

  it('en el modo claro dice «el modo claro»', () => {
    expect(textoDelAviso(aviso('claro', 3.2, 4.5))).toBe(
      'El texto sobre el bloque cielo se lee mal en el modo claro: el contraste es 3,20 y el mínimo, 4,50.',
    );
  });

  it('redondea a dos decimales y rellena con ceros, con coma decimal', () => {
    expect(textoDelAviso(aviso('claro', 3.456, 12))).toBe(
      'El texto sobre el bloque cielo se lee mal en el modo claro: el contraste es 3,46 y el mínimo, 12,00.',
    );
    expect(textoDelAviso(aviso('claro', 0, 4.5))).toContain('el contraste es 0,00 y');
  });

  it('pone en mayúscula la primera letra aunque el artículo sea otro («las tarjetas»)', () => {
    const otro: AvisoDeTema = { ...aviso('claro', 1, 4.5), texto: 'tinta-suave', fondo: 'superficie' };
    expect(textoDelAviso(otro)).toBe(
      'El texto suave sobre las tarjetas se lee mal en el modo claro: el contraste es 1,00 y el mínimo, 4,50.',
    );
  });
});

describe('textoDelAviso: contraste de un control (@PANT-6.1)', () => {
  const aviso = (modo: 'claro' | 'oscuro'): AvisoDeTema => ({
    tipo: 'contraste_de_control',
    elemento: 'pista-borde',
    fondo: 'papel',
    modo,
    contraste: 2.1,
    minimo: 3,
  });

  it('dice qué elemento casi no se ve, sobre qué fondo y en qué modo', () => {
    expect(textoDelAviso(aviso('claro'))).toBe(
      'El borde de la pista de la confianza sobre el fondo casi no se ve en el modo claro: el contraste es 2,10 y el mínimo, 3,00.',
    );
    expect(textoDelAviso(aviso('oscuro'))).toBe(
      'El borde de la pista de la confianza sobre el fondo casi no se ve en el modo oscuro: el contraste es 2,10 y el mínimo, 3,00.',
    );
  });
});

describe('textoDelAviso: colores que se confunden (@PANT-6.2)', () => {
  const aviso = (modo: 'claro' | 'oscuro', vision: 'normal' | 'deuteranopia' | 'protanopia'): AvisoDeTema => ({
    tipo: 'colores_confundibles',
    uno: 'elegida',
    otro: 'superficie',
    modo,
    vision,
    distancia: 5,
    minimo: 8,
  });

  it.each([
    ['normal', 'visión normal'],
    ['deuteranopia', 'deuteranopia'],
    ['protanopia', 'protanopia'],
  ] as const)('con la visión %s dice «%s» y habla de distancia', (vision, frase) => {
    expect(textoDelAviso(aviso('claro', vision))).toBe(
      `La opción elegida y las tarjetas se confunden en el modo claro con ${frase}: la distancia es 5,00 y el mínimo, 8,00.`,
    );
  });

  it('en el modo oscuro dice «el modo oscuro»', () => {
    expect(textoDelAviso(aviso('oscuro', 'normal'))).toBe(
      'La opción elegida y las tarjetas se confunden en el modo oscuro con visión normal: la distancia es 5,00 y el mínimo, 8,00.',
    );
  });
});
