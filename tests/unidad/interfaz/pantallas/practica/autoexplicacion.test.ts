import { describe, expect, it } from 'vitest';
import type { Fuente } from '../../../../../src/aplicacion/comun/contenido.ts';
import type { InstruccionPresentada } from '../../../../../src/aplicacion/comun/sesiones.ts';
import {
  AVISO_DE_TEXTO_EN_BLANCO,
  cuerpoDeLaAutoexplicacion,
} from '../../../../../src/interfaz/pantallas/practica/autoexplicacion.ts';

// La autoexplicación en la Sesión de práctica (AYUD-6.2, AYUD-6.8): una ficha con la instrucción entera y el formulario.

const FUENTE: Fuente = { documento: 'Apuntes', lugar: 'página 12', fragmento: 'La fuerza es masa por aceleración.' };
const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function instruccion(extra: Partial<InstruccionPresentada> = {}): InstruccionPresentada {
  return { objetivo: 'obj-fuerza', texto: 'Primera idea. Segunda idea. Tercera idea.', ...extra };
}

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

describe('cuerpoDeLaAutoexplicacion', () => {
  it('@AYUD-6.2 pone una sola ficha «Idea 1 de 1» con el texto entero, sin partirlo en frases', () => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion());

    expect(cuenta(html, '<article class="ficha"')).toBe(1);
    expect(html).toContain('Idea 1 de 1');
    expect(html).toContain('<p class="ficha__texto">Primera idea. Segunda idea. Tercera idea.</p>');
    expect(html).toContain('aria-label="Autoexplicación"');
  });

  it('@AYUD-6.2 lleva arriba la etiqueta y el objetivo como enunciado', () => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion());

    expect(html).toContain('<p class="etiqueta texto-suave">Autoexplicación</p><h2 class="enunciado">obj-fuerza</h2>');
  });

  it('@AYUD-6.2 con diagrama, lo pone como imagen con su origen y su descripción', () => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion({ diagrama: '<svg></svg>' }));

    expect(cuenta(html, '<div class="diagrama">')).toBe(1);
    expect(html).toContain('src="/practica/diagrama?dominio=mate&amp;pieza=instruccion"');
    expect(html).toContain('alt="Diagrama de la instrucción de obj-fuerza"');
    expect(html).not.toContain('<svg></svg>');
  });

  it('@AYUD-6.2 sin diagrama, no hay imagen', () => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion());

    expect(html).not.toContain('class="diagrama"');
  });

  it('@AYUD-6.2 con fuente, la ficha lleva «Ver en tu documento»; sin ella, no', () => {
    const con = cuerpoDeLaAutoexplicacion('mate', instruccion({ fuente: FUENTE }));
    const sin = cuerpoDeLaAutoexplicacion('mate', instruccion());

    expect(cuenta(con, 'Ver en tu documento</summary>')).toBe(1);
    expect(con).toContain('Apuntes · página 12');
    expect(sin).not.toContain('Ver en tu documento');
  });

  it('@AYUD-6.2 el formulario envía a /practica/autoexplicacion con el dominio y el objetivo ocultos', () => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion());

    expect(html).toContain('<form class="bloque" method="post" action="/practica/autoexplicacion">');
    expect(html).toContain('<input type="hidden" name="dominio" value="mate">');
    expect(html).toContain('<input type="hidden" name="objetivo" value="obj-fuerza">');
  });

  it('@AYUD-6.2 el campo tiene su etiqueta, su ayuda, el textarea obligatorio y el botón «Seguir»', () => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion());

    expect(html).toContain('<label for="texto">Explica con tus palabras por qué es así</label>');
    expect(html).toContain(
      '<p class="texto-suave" id="ayuda-autoexplicacion">No se corrige: es para que lo pienses.</p>',
    );
    expect(html).toMatch(
      /<textarea id="texto" name="texto"[^>]* required[^>]*aria-describedby="ayuda-autoexplicacion"/,
    );
    expect(html).toContain('<button class="boton boton--ancho" type="submit">Seguir</button>');
  });

  it('@AYUD-6.8 sin aviso, no hay alerta ni campo inválido ni marca de error', () => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion());

    expect(html).toContain('<div class="campo">');
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('aria-invalid');
    expect(html).not.toContain('campo--error');
    expect(html).not.toContain('error-autoexplicacion');
  });

  it('@AYUD-6.8 con el texto en blanco, el campo lleva el aviso como alerta y queda marcado inválido', () => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion(), true);

    expect(html).toContain('<div class="campo campo--error">');
    expect(html).toContain(
      `<p class="campo__error" id="error-autoexplicacion" role="alert" tabindex="-1">${AVISO_DE_TEXTO_EN_BLANCO}</p>`,
    );
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="ayuda-autoexplicacion error-autoexplicacion"');
  });

  it('@AYUD-6.8 el aviso de texto en blanco no corrige ni sugiere qué escribir', () => {
    expect(AVISO_DE_TEXTO_EN_BLANCO).toBe('Escribe algo con tus palabras para seguir.');
    expect(cuenta(cuerpoDeLaAutoexplicacion('mate', instruccion(), true), 'role="alert"')).toBe(1);
  });

  it('escapa el objetivo, el texto, la descripción, la fuente y el dominio hostiles', () => {
    const html = cuerpoDeLaAutoexplicacion(
      HOSTIL,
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
    expect(html).toContain(`<input type="hidden" name="dominio" value="${HOSTIL_ESCAPADO}">`);
    expect(html).toContain(`<input type="hidden" name="objetivo" value="${HOSTIL_ESCAPADO}">`);
    expect(html).not.toContain('<b a=');
  });

  it.each([false, true])('@AYUD-6.8 no lleva elogios ni plazos (§17.7), con enBlanco %s', (enBlanco) => {
    const html = cuerpoDeLaAutoexplicacion('mate', instruccion({ fuente: FUENTE, diagrama: '<svg></svg>' }), enBlanco);

    expect(html).not.toMatch(/¡muy bien|correcto|bien hecho|enhorabuena|excelente|plazo|fecha|vence|caduca/i);
  });
});
