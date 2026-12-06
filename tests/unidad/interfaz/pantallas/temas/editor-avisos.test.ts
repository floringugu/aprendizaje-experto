import { describe, expect, it } from 'vitest';
import type { AvisoDeTema } from '../../../../../src/aplicacion/pant/temas.ts';
import { cuerpoDeLosAvisos } from '../../../../../src/interfaz/pantallas/temas/editor.ts';
import { AVISOS_SIN_NADA, conAvisos, vista } from './vista-de-prueba.ts';

// Los avisos del editor y los enlaces «Usar #rrggbb» (@PANT-6.1 a @PANT-6.4, @PANT-7.5).

describe('cuerpoDeLosAvisos', () => {
  const TEXTO_DE_CIELO: AvisoDeTema = {
    tipo: 'contraste_de_texto',
    texto: 'tinta',
    fondo: 'bloque-cielo',
    modo: 'claro',
    contraste: 3.2,
    minimo: 4.5,
  };
  const FRASE_DE_CIELO =
    'El texto sobre el bloque cielo se lee mal en el modo claro: el contraste es 3,20 y el mínimo, 4,50.';
  const ENLACE_A_CIELO =
    '<a class="enlace-de-propuesta" href="/temas/editar?base=Mar&amp;fondo=%23111111&amp;acento=%23222222&amp;bloque-melocoton=%23333333&amp;bloque-menta=%23444444&amp;bloque-cielo=%23a1b2c3&amp;bloque-limon=%23666666&amp;modo-de-la-vista-previa=claro" aria-label="Usar #a1b2c3 en el bloque cielo">Usar&nbsp;#a1b2c3</a>';

  it('sin avisos dice que el tema pasa la comprobación, con qué se comprueba, y nada más (@PANT-6.4)', () => {
    expect(cuerpoDeLosAvisos(vista())).toBe(AVISOS_SIN_NADA);
  });

  it('con avisos hay una lista con un elemento por aviso, en su orden, con su frase (@PANT-6.1, @PANT-6.2)', () => {
    const html = cuerpoDeLosAvisos(
      conAvisos([
        {
          tipo: 'contraste_de_control',
          elemento: 'pista-borde',
          fondo: 'papel',
          modo: 'oscuro',
          contraste: 2.1,
          minimo: 3,
        },
        {
          tipo: 'colores_confundibles',
          uno: 'elegida',
          otro: 'superficie',
          modo: 'claro',
          vision: 'protanopia',
          distancia: 5,
          minimo: 8,
        },
      ]),
    );
    expect(html).toBe(
      '<section class="bloque" id="avisos" role="status"><h2>Comprobación</h2><p>Mientras haya avisos, el tema no se guarda.</p><ul class="lista">' +
        '<li>El borde de la pista de la confianza sobre el fondo casi no se ve en el modo oscuro: el contraste es 2,10 y el mínimo, 3,00.</li>' +
        '<li>La opción elegida y las tarjetas se confunden en el modo claro con protanopia: la distancia es 5,00 y el mínimo, 8,00.</li>' +
        '</ul></section>',
    );
    expect(html).not.toContain('pasa la comprobación');
  });

  it('un texto que falla sobre un bloque con propuesta lleva el enlace «Usar #rrggbb» con ese campo cambiado (@PANT-6.3, @PANT-6.4)', () => {
    expect(cuerpoDeLosAvisos(conAvisos([TEXTO_DE_CIELO], [{ campo: 'bloque-cielo', color: '#a1b2c3' }]))).toBe(
      '<section class="bloque" id="avisos" role="status"><h2>Comprobación</h2><p>Mientras haya avisos, el tema no se guarda.</p><ul class="lista">' +
        `<li>${FRASE_DE_CIELO}${ENLACE_A_CIELO}</li></ul></section>`,
    );
  });

  it('el enlace lleva también el nombre y el tema que se reemplaza', () => {
    const html = cuerpoDeLosAvisos({
      ...conAvisos([TEXTO_DE_CIELO], [{ campo: 'bloque-cielo', color: '#a1b2c3' }]),
      nombre: 'Noche',
      reemplaza: 'Antiguo',
    });
    expect(html).toContain(
      '<a class="enlace-de-propuesta" href="/temas/editar?base=Mar&amp;nombre=Noche&amp;reemplaza=Antiguo&amp;fondo=%23111111&amp;',
    );
    expect(html).toContain(
      'bloque-cielo=%23a1b2c3&amp;bloque-limon=%23666666&amp;modo-de-la-vista-previa=claro" aria-label="Usar #a1b2c3 en el bloque cielo">Usar&nbsp;#a1b2c3</a>',
    );
  });

  it('con varias propuestas, cada aviso lleva la de su bloque', () => {
    const html = cuerpoDeLosAvisos(
      conAvisos(
        [TEXTO_DE_CIELO, { ...TEXTO_DE_CIELO, texto: 'tinta-suave', fondo: 'bloque-menta' }],
        [
          { campo: 'bloque-menta', color: '#0a0b0c' },
          { campo: 'bloque-cielo', color: '#a1b2c3' },
        ],
      ),
    );
    expect(html).toContain(`${FRASE_DE_CIELO}${ENLACE_A_CIELO}</li>`);
    expect(html).toContain('El texto suave sobre el bloque menta se lee mal');
    expect(html).toContain(
      'bloque-menta=%230a0b0c&amp;bloque-cielo=%23555555&amp;bloque-limon=%23666666&amp;modo-de-la-vista-previa=claro" aria-label="Usar #0a0b0c en el bloque menta">Usar&nbsp;#0a0b0c</a></li>',
    );
  });

  it('el enlace conserva el modo oscuro de la vista previa, para que recargar el editor no vuelva a claro (@PANT-6.3)', () => {
    const html = cuerpoDeLosAvisos({
      ...conAvisos([TEXTO_DE_CIELO], [{ campo: 'bloque-cielo', color: '#a1b2c3' }]),
      modo: 'oscuro',
    });
    expect(html).toContain('bloque-limon=%23666666&amp;modo-de-la-vista-previa=oscuro" aria-label="Usar #a1b2c3');
    expect(html).not.toContain('modo-de-la-vista-previa=claro');
  });

  it('un texto sin propuesta para su bloque no lleva enlace (@PANT-7.5)', () => {
    const html = cuerpoDeLosAvisos(conAvisos([TEXTO_DE_CIELO], [{ campo: 'bloque-menta', color: '#0a0b0c' }]));
    expect(html).toContain(`<li>${FRASE_DE_CIELO}</li>`);
    expect(html).not.toContain('<a ');
  });

  it('un texto que falla sobre algo que no es un bloque no lleva enlace', () => {
    const html = cuerpoDeLosAvisos(
      conAvisos([{ ...TEXTO_DE_CIELO, fondo: 'papel' }], [{ campo: 'bloque-cielo', color: '#a1b2c3' }]),
    );
    expect(html).not.toContain('<a ');
  });

  it('un aviso que no es de un texto no lleva enlace aunque haya propuesta para su fondo', () => {
    const html = cuerpoDeLosAvisos(
      conAvisos(
        [
          {
            tipo: 'contraste_de_control',
            elemento: 'linea',
            fondo: 'bloque-cielo',
            modo: 'claro',
            contraste: 2,
            minimo: 3,
          },
        ],
        [{ campo: 'bloque-cielo', color: '#a1b2c3' }],
      ),
    );
    expect(html).not.toContain('<a ');
  });
});
