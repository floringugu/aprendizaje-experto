import { describe, expect, it } from 'vitest';
import { cuerpoDeLaInstruccion } from '../../../../../src/interfaz/pantallas/practica/instruccion.ts';
import {
  cuenta,
  esperaLoHostilEscapado,
  FUENTE,
  HOSTIL,
  HOSTIL_ESCAPADO,
  instruccion,
  instruccionHostil,
} from './ayudantes.ts';

// La instrucción en la Sesión de práctica (AYUD-4, AYUD-7.1): una ficha por frase, con su diagrama y su fuente.

describe('cuerpoDeLaInstruccion', () => {
  it('pone una ficha por frase, con rótulo «Idea» y el nombre «Instrucción» (AYUD-4)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion());

    expect(cuenta(html, '<article class="ficha"')).toBe(3);
    expect(html).toContain('<p class="etiqueta texto-suave">Idea 1 de 3</p><p class="ficha__texto">Primera idea.</p>');
    expect(html).toContain('<p class="ficha__texto">Tercera idea.</p>');
    expect(html).toContain('aria-label="Instrucción"');
  });

  it('@PANT-14.1 lleva arriba la etiqueta y el nombre del objetivo como enunciado (AYUD-4)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion());

    expect(html).toContain('<h2 class="enunciado">La fuerza</h2>');
  });

  it('@PANT-14.1 el id del objetivo no se enseña: solo va en el campo oculto «objetivo»', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion({ diagrama: '<svg></svg>', fuente: FUENTE }));

    expect(cuenta(html, 'obj-fuerza')).toBe(1);
    expect(html).toContain('<input type="hidden" name="objetivo" value="obj-fuerza">');
  });

  it('con diagrama, lo pone en cada ficha como imagen con su origen y su descripción (AYUD-7.1)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion({ diagrama: '<svg></svg>' }));

    expect(cuenta(html, '<div class="diagrama">')).toBe(3);
    expect(html).toContain('src="/practica/diagrama?dominio=mate&amp;pieza=instruccion"');
    expect(html).toContain('alt="Diagrama de la instrucción de La fuerza"');
    expect(html).not.toContain('<svg></svg>');
  });

  it('@PANT-14.1 la descripción del diagrama es la de la instrucción, no se arma con el id', () => {
    const html = cuerpoDeLaInstruccion(
      'mate',
      instruccion({ diagrama: '<svg></svg>', descripcionDelDiagrama: 'Dibujo de prueba' }),
    );

    expect(html).toContain('alt="Dibujo de prueba"');
    expect(html).not.toContain('Diagrama de la instrucción de');
  });

  it('sin diagrama, ninguna ficha lleva imagen (AYUD-7.1)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion());

    expect(html).not.toContain('class="diagrama"');
  });

  it('con fuente, cada ficha lleva «Ver en tu documento»; sin ella, ninguna', () => {
    const con = cuerpoDeLaInstruccion('mate', instruccion({ fuente: FUENTE }));
    const sin = cuerpoDeLaInstruccion('mate', instruccion());

    expect(cuenta(con, 'Ver en tu documento</summary>')).toBe(3);
    expect(con).toContain('Apuntes · página 12');
    expect(sin).not.toContain('Ver en tu documento');
  });

  it('un texto sin frases da una sola ficha con el texto tal cual', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion({ texto: '   ' }));

    expect(cuenta(html, '<article class="ficha"')).toBe(1);
    expect(html).toContain('Idea 1 de 1');
    expect(html).toContain('<p class="ficha__texto">   </p>');
  });

  it('escapa el objetivo, el texto, la descripción y la fuente hostiles', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccionHostil());

    esperaLoHostilEscapado(html);
  });

  it('cierra con el formulario de estudiada, con el dominio y el objetivo ocultos y escapados (AYUD-4)', () => {
    const html = cuerpoDeLaInstruccion('mi "dominio"&más', instruccion({ objetivo: HOSTIL }));

    expect(html).toContain('<form method="post" action="/practica/instruccion-estudiada">');
    expect(html).toContain('<input type="hidden" name="dominio" value="mi &quot;dominio&quot;&amp;más">');
    expect(html).toContain(`<input type="hidden" name="objetivo" value="${HOSTIL_ESCAPADO}">`);
    expect(html).toContain('<button class="boton boton--ancho" type="submit">Seguir con la práctica</button></form>');
  });

  it('ya no cierra con un enlace: no hay parámetro en la URL que dé la instrucción por vista', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion());

    expect(html).not.toMatch(/[?&]instruccion=/);
    expect(html).not.toContain('<a class="boton boton--ancho"');
  });

  it('no lleva elogios, plazos ni fechas de fin (§17.7)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion({ fuente: FUENTE, diagrama: '<svg></svg>' }));

    expect(html).not.toMatch(/bien hecho|enhorabuena|excelente|plazo|fecha|vence|caduca/i);
  });
});
