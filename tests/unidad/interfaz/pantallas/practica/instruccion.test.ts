import { describe, expect, it } from 'vitest';
import type { Fuente } from '../../../../../src/aplicacion/comun/contenido.ts';
import type { InstruccionPresentada } from '../../../../../src/aplicacion/comun/sesiones.ts';
import { cuerpoDeLaInstruccion } from '../../../../../src/interfaz/pantallas/practica/instruccion.ts';

// La instrucción en la Sesión de práctica (AYUD-4, AYUD-7.1): una ficha por frase, con su diagrama y su fuente.

const FUENTE: Fuente = { documento: 'Apuntes', lugar: 'página 12', fragmento: 'La fuerza es masa por aceleración.' };
const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function instruccion(extra: Partial<InstruccionPresentada> = {}): InstruccionPresentada {
  return { objetivo: 'obj-fuerza', texto: 'Primera idea. Segunda idea. Tercera idea.', ...extra };
}

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

describe('cuerpoDeLaInstruccion', () => {
  it('pone una ficha por frase, con rótulo «Idea» y el nombre «Instrucción» (AYUD-4)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion());

    expect(cuenta(html, '<article class="ficha"')).toBe(3);
    expect(html).toContain('<p class="etiqueta texto-suave">Idea 1 de 3</p><p class="ficha__texto">Primera idea.</p>');
    expect(html).toContain('<p class="ficha__texto">Tercera idea.</p>');
    expect(html).toContain('aria-label="Instrucción"');
  });

  it('lleva arriba la etiqueta y el objetivo como enunciado (AYUD-4)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion());

    expect(html).toContain('<p class="etiqueta texto-suave">Instrucción</p><h2 class="enunciado">obj-fuerza</h2>');
  });

  it('con diagrama, lo pone en cada ficha como imagen con su origen y su descripción (AYUD-7.1)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion({ diagrama: '<svg></svg>' }));

    expect(cuenta(html, '<div class="diagrama">')).toBe(3);
    expect(html).toContain('src="/practica/diagrama?dominio=mate&amp;pieza=instruccion"');
    expect(html).toContain('alt="Diagrama de la instrucción de obj-fuerza"');
    expect(html).not.toContain('<svg></svg>');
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
    const html = cuerpoDeLaInstruccion(
      'mate',
      instruccion({
        objetivo: HOSTIL,
        texto: HOSTIL,
        diagrama: '<svg></svg>',
        fuente: { documento: HOSTIL, lugar: HOSTIL, fragmento: HOSTIL },
      }),
    );

    expect(html).toContain(`<h2 class="enunciado">${HOSTIL_ESCAPADO}</h2>`);
    expect(html).toContain(`<p class="ficha__texto">${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain(`alt="Diagrama de la instrucción de ${HOSTIL_ESCAPADO}"`);
    expect(html).toContain(`<p>«${HOSTIL_ESCAPADO}»</p>`);
    expect(html).not.toContain('<b a=');
  });

  it('cierra con el enlace a seguir, con el dominio codificado y el href escapado', () => {
    const html = cuerpoDeLaInstruccion('mi dominio&más', instruccion());

    expect(html).toContain(
      '<a class="boton boton--ancho" href="/practica?dominio=mi%20dominio%26m%C3%A1s&amp;instruccion=vista">Seguir con la práctica</a>',
    );
  });

  it('no lleva elogios, plazos ni fechas de fin (§17.7)', () => {
    const html = cuerpoDeLaInstruccion('mate', instruccion({ fuente: FUENTE, diagrama: '<svg></svg>' }));

    expect(html).not.toMatch(/bien hecho|enhorabuena|excelente|plazo|fecha|vence|caduca/i);
  });
});
