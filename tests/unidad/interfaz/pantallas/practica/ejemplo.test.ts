import { describe, expect, it } from 'vitest';
import type { Fuente } from '../../../../../src/aplicacion/comun/contenido.ts';
import type { EjemploPresentado } from '../../../../../src/aplicacion/comun/sesiones.ts';
import { cuerpoDelEjemplo } from '../../../../../src/interfaz/pantallas/practica/ejemplo.ts';

// El ejemplo resuelto en la Sesión de práctica (AYUD-1, AYUD-7.2): su diagrama arriba y un paso por ficha.

const FUENTE: Fuente = { documento: 'Apuntes', lugar: 'página 12', fragmento: 'La fuerza es masa por aceleración.' };
const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

function ejemplo(extra: Partial<EjemploPresentado> = {}): EjemploPresentado {
  return {
    id: 'ej-1',
    objetivo: 'obj-fuerza',
    nombre: 'La fuerza',
    icono: 'i1',
    pasos: ['Primer paso', 'Segundo paso'],
    instruccionesAutoexplicacion: [],
    ...extra,
  };
}

function cuenta(html: string, trozo: string): number {
  return html.split(trozo).length - 1;
}

describe('cuerpoDelEjemplo', () => {
  it('pone una ficha por paso, con rótulo «Paso» y el nombre «Ejemplo resuelto» (AYUD-1)', () => {
    const html = cuerpoDelEjemplo('mate', ejemplo());

    expect(cuenta(html, '<article class="ficha"')).toBe(2);
    expect(html).toContain('<p class="etiqueta texto-suave">Paso 1 de 2</p><p class="ficha__texto">Primer paso</p>');
    expect(html).toContain('<p class="ficha__texto">Segundo paso</p>');
    expect(html).toContain('aria-label="Ejemplo resuelto"');
  });

  it('@PANT-14.1 lleva arriba la etiqueta y el nombre del objetivo como enunciado (AYUD-1)', () => {
    const html = cuerpoDelEjemplo('mate', ejemplo());

    expect(html).toContain('<h2 class="enunciado">La fuerza</h2>');
  });

  it('@PANT-14.1 el id del objetivo no se enseña en ninguna parte: el formulario no lo lleva', () => {
    const html = cuerpoDelEjemplo('mate', ejemplo({ diagrama: '<svg></svg>', fuente: FUENTE }));

    expect(html).not.toContain('obj-fuerza');
  });

  it('con diagrama, lo pone una sola vez, arriba, y no en las fichas (AYUD-7.2)', () => {
    const html = cuerpoDelEjemplo('mate', ejemplo({ diagrama: '<svg></svg>' }));
    const arriba = html.slice(0, html.indexOf('<ol class="fichas__progreso"'));

    expect(cuenta(html, '<div class="diagrama">')).toBe(1);
    expect(arriba).toContain('src="/practica/diagrama?dominio=mate&amp;pieza=ejemplo"');
    expect(arriba).toContain('alt="Diagrama del ejemplo resuelto de La fuerza"');
    expect(html).not.toContain('<svg></svg>');
  });

  it('sin diagrama (también con pasos retirados), no sale imagen (AYUD-7.3)', () => {
    const html = cuerpoDelEjemplo('mate', ejemplo());

    expect(html).not.toContain('class="diagrama"');
  });

  it('con fuente, cada paso lleva «Ver en tu documento»; sin ella, ninguno', () => {
    const con = cuerpoDelEjemplo('mate', ejemplo({ fuente: FUENTE }));
    const sin = cuerpoDelEjemplo('mate', ejemplo());

    expect(cuenta(con, 'Ver en tu documento</summary>')).toBe(2);
    expect(con).toContain('Apuntes · página 12');
    expect(sin).not.toContain('Ver en tu documento');
  });

  it('escapa el nombre, los pasos, la descripción y la fuente hostiles', () => {
    const html = cuerpoDelEjemplo(
      'mate',
      ejemplo({
        nombre: HOSTIL,
        pasos: [HOSTIL],
        diagrama: '<svg></svg>',
        fuente: { documento: HOSTIL, lugar: HOSTIL, fragmento: HOSTIL },
      }),
    );

    const escapados = [
      `<h2 class="enunciado">${HOSTIL_ESCAPADO}</h2>`,
      `<p class="ficha__texto">${HOSTIL_ESCAPADO}</p>`,
      `alt="Diagrama del ejemplo resuelto de ${HOSTIL_ESCAPADO}"`,
      `<p>«${HOSTIL_ESCAPADO}»</p>`,
    ];
    for (const trozo of escapados) {
      expect(html).toContain(trozo);
    }
    expect(html).not.toContain('<b a=');
  });

  it('cierra con el formulario, con el dominio y el id del ejemplo en campos ocultos escapados', () => {
    const html = cuerpoDelEjemplo(HOSTIL, ejemplo({ id: HOSTIL }));

    expect(html).toContain('<form method="post" action="/practica/ejemplo-estudiado">');
    expect(html).toContain(`<input type="hidden" name="dominio" value="${HOSTIL_ESCAPADO}">`);
    expect(html).toContain(`<input type="hidden" name="ejemplo" value="${HOSTIL_ESCAPADO}">`);
    expect(html).toContain('<button class="boton boton--ancho" type="submit">Seguir con la práctica</button></form>');
  });

  it('no lleva elogios, plazos ni fechas de fin (§17.7)', () => {
    const html = cuerpoDelEjemplo('mate', ejemplo({ fuente: FUENTE, diagrama: '<svg></svg>' }));

    expect(html).not.toMatch(/bien hecho|enhorabuena|excelente|plazo|fecha|vence|caduca/i);
  });
});
