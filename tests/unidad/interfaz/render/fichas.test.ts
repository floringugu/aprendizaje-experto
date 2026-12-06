import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Fuente } from '../../../../src/aplicacion/comun/contenido.ts';
import {
  RUTA_DEL_DIAGRAMA,
  diagramaEnImagen,
  fichas,
  origenDelDiagrama,
  partirEnFrases,
  verEnTuDocumento,
} from '../../../../src/interfaz/render/fichas.ts';
import type { FichaDeEstudio } from '../../../../src/interfaz/render/fichas.ts';

// Las fichas de estudio de la Sesión de práctica (AYUD, ticket ayud-pantallas): la instrucción y el ejemplo resuelto.

const FUENTE: Fuente = { documento: 'Apuntes', lugar: 'página 12', fragmento: 'La fuerza es masa por aceleración.' };
const HOSTIL = `<b a="1" c='2'>&`;
const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

describe('partirEnFrases', () => {
  it('parte un texto en frases, recortadas y en su orden', () => {
    expect(partirEnFrases('Primera frase. Segunda frase.   Tercera frase.')).toEqual([
      'Primera frase.',
      'Segunda frase.',
      'Tercera frase.',
    ]);
  });

  it('no parte un decimal con punto ni con coma', () => {
    expect(partirEnFrases('El valor es 9.81 m/s². Luego sube a 3,5 N.')).toEqual([
      'El valor es 9.81 m/s².',
      'Luego sube a 3,5 N.',
    ]);
  });

  it('respeta las frases con «¿…?» y «¡…!»', () => {
    expect(partirEnFrases('¿Qué es la fuerza? ¡Es un empujón! Se mide en newtons.')).toEqual([
      '¿Qué es la fuerza?',
      '¡Es un empujón!',
      'Se mide en newtons.',
    ]);
  });

  it('un texto de una sola frase, sin punto final, es una frase', () => {
    expect(partirEnFrases('  Solo una frase sin punto  ')).toEqual(['Solo una frase sin punto']);
  });

  it('un texto vacío o de solo espacios no tiene ninguna frase', () => {
    expect(partirEnFrases('')).toEqual([]);
    expect(partirEnFrases('   \n\t ')).toEqual([]);
  });

  it('no deja frases vacías ni espacios sueltos entre frases, aunque haya saltos de línea', () => {
    expect(partirEnFrases('Una.\n\nDos.\n')).toEqual(['Una.', 'Dos.']);
  });
});

describe('diagramaEnImagen', () => {
  it('es una imagen dentro de un div, con la URL y la descripción', () => {
    expect(diagramaEnImagen({ origen: '/diagrama/3.svg', descripcion: 'Un plano inclinado' })).toBe(
      '<div class="diagrama"><img src="/diagrama/3.svg" alt="Un plano inclinado"></div>',
    );
  });

  it('escapa el origen y la descripción', () => {
    expect(diagramaEnImagen({ origen: HOSTIL, descripcion: HOSTIL })).toBe(
      `<div class="diagrama"><img src="${HOSTIL_ESCAPADO}" alt="${HOSTIL_ESCAPADO}"></div>`,
    );
  });
});

describe('verEnTuDocumento', () => {
  it('es un desplegable con la flecha, el título y la cita con su documento y su lugar', () => {
    expect(verEnTuDocumento(FUENTE)).toBe(
      '<details class="desplegable"><summary class="desplegable__titulo">' +
        '<svg class="desplegable__flecha" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>' +
        'Ver en tu documento</summary>' +
        '<blockquote class="cita"><p>«La fuerza es masa por aceleración.»</p>' +
        '<p class="texto-suave">Apuntes · página 12</p></blockquote></details>',
    );
  });

  it('escapa el fragmento, el documento y el lugar', () => {
    const html = verEnTuDocumento({ documento: `D${HOSTIL}`, lugar: `L${HOSTIL}`, fragmento: `F${HOSTIL}` });
    expect(html).toContain(`<p>«F${HOSTIL_ESCAPADO}»</p>`);
    expect(html).toContain(`<p class="texto-suave">D${HOSTIL_ESCAPADO} · L${HOSTIL_ESCAPADO}</p>`);
    expect(html).not.toContain('<b ');
  });
});

describe('fichas', () => {
  const ficha = (texto: string, resto: Partial<FichaDeEstudio> = {}): FichaDeEstudio => ({ texto, ...resto });
  const BASE = { nombre: 'Instrucción', rotulo: 'Idea', final: '<a class="boton" href="/x">Seguir</a>' } as const;
  const PIE =
    '<div class="fichas__pie">' +
    '<button class="boton boton--secundario" type="button" data-fichas-anterior hidden>Anterior</button>' +
    '<button class="boton" type="button" data-fichas-siguiente hidden>Siguiente</button>' +
    '<div class="fichas__final" data-fichas-final><a class="boton" href="/x">Seguir</a></div>' +
    '</div>';

  it('con una sola ficha, sin arriba, diagrama ni fuente: la sección completa, con «Idea 1 de 1»', () => {
    expect(fichas({ ...BASE, fichas: [ficha('Una idea.')] })).toBe(
      '<section class="fichas" data-fichas aria-label="Instrucción">' +
        '<ol class="fichas__progreso" aria-hidden="true"><li class="fichas__segmento"></li></ol>' +
        '<div class="fichas__pila" aria-live="polite">' +
        '<article class="ficha" aria-label="Idea 1 de 1"><p class="etiqueta texto-suave">Idea 1 de 1</p>' +
        '<p class="ficha__texto">Una idea.</p></article>' +
        '</div>' +
        PIE +
        '</section>',
    );
  });

  it('lleva un segmento de progreso y una ficha por cada una, numeradas «Idea i de n»', () => {
    const html = fichas({ ...BASE, fichas: [ficha('Uno.'), ficha('Dos.'), ficha('Tres.')] });
    expect(html.split('<li class="fichas__segmento"></li>')).toHaveLength(4);
    expect(html.split('<article class="ficha"')).toHaveLength(4);
    for (const i of ['1', '2', '3']) {
      expect(html).toContain(
        `<article class="ficha" aria-label="Idea ${i} de 3"><p class="etiqueta texto-suave">Idea ${i} de 3</p>`,
      );
    }
    expect(html.indexOf('Idea 1 de 3')).toBeLessThan(html.indexOf('Idea 2 de 3'));
    expect(html.indexOf('Idea 2 de 3')).toBeLessThan(html.indexOf('Idea 3 de 3'));
    expect(html.indexOf('>Uno.<')).toBeLessThan(html.indexOf('>Dos.<'));
    expect(html.indexOf('>Dos.<')).toBeLessThan(html.indexOf('>Tres.<'));
  });

  it('con el rótulo «Paso» las etiquetas son «Paso i de n»', () => {
    const html = fichas({ ...BASE, nombre: 'Ejemplo resuelto', rotulo: 'Paso', fichas: [ficha('a'), ficha('b')] });
    expect(html).toContain('aria-label="Ejemplo resuelto"');
    expect(html).toContain(
      '<article class="ficha" aria-label="Paso 1 de 2"><p class="etiqueta texto-suave">Paso 1 de 2</p>',
    );
    expect(html).toContain(
      '<article class="ficha" aria-label="Paso 2 de 2"><p class="etiqueta texto-suave">Paso 2 de 2</p>',
    );
    expect(html).not.toContain('Idea');
  });

  it('pone el diagrama y la fuente solo en la ficha que los lleva, tras el texto y por ese orden', () => {
    const diagrama = { origen: '/d.svg', descripcion: 'Un dibujo' };
    const html = fichas({
      ...BASE,
      fichas: [
        ficha('Sola.'),
        ficha('Con todo.', { diagrama, fuente: FUENTE }),
        ficha('Con fuente.', { fuente: FUENTE }),
      ],
    });
    const [, sinNada = '', conTodo = '', conFuente = ''] = html.split('<article class="ficha"');
    expect(sinNada).not.toContain('class="diagrama"');
    expect(sinNada).not.toContain('Ver en tu documento');
    expect(conTodo).toContain(
      '<p class="ficha__texto">Con todo.</p>' + diagramaEnImagen(diagrama) + verEnTuDocumento(FUENTE) + '</article>',
    );
    expect(conFuente).toContain('<p class="ficha__texto">Con fuente.</p>' + verEnTuDocumento(FUENTE) + '</article>');
    expect(conFuente).not.toContain('class="diagrama"');
  });

  it('una ficha con diagrama y sin fuente no lleva «Ver en tu documento»', () => {
    const html = fichas({
      ...BASE,
      fichas: [ficha('Solo dibujo.', { diagrama: { origen: '/d.svg', descripcion: 'x' } })],
    });
    expect(html).toContain('<p class="ficha__texto">Solo dibujo.</p><div class="diagrama">');
    expect(html).not.toContain('Ver en tu documento');
  });

  it('pone `arriba` tal cual al principio de la sección, antes del progreso', () => {
    const arriba = '<h2 class="titulo">Ya <em>escapado</em> &amp; listo</h2>';
    const html = fichas({ ...BASE, arriba, fichas: [ficha('Una.')] });
    expect(
      html.startsWith(
        `<section class="fichas" data-fichas aria-label="Instrucción">${arriba}<ol class="fichas__progreso"`,
      ),
    ).toBe(true);
  });

  it('sin `arriba` no pone nada entre la apertura y el progreso, ni «undefined»', () => {
    const html = fichas({ ...BASE, fichas: [ficha('Una.')] });
    expect(html).toContain('aria-label="Instrucción"><ol class="fichas__progreso"');
    expect(html).not.toContain('undefined');
  });

  it('escapa el nombre y el texto de la ficha, pero no `arriba` ni `final`', () => {
    const html = fichas({
      ...BASE,
      nombre: HOSTIL,
      arriba: '<h2>Título</h2>',
      final: '<form><button>Ir</button></form>',
      fichas: [ficha(HOSTIL)],
    });
    expect(html).toContain(`aria-label="${HOSTIL_ESCAPADO}"`);
    expect(html).toContain(`<p class="ficha__texto">${HOSTIL_ESCAPADO}</p>`);
    expect(html).toContain('<h2>Título</h2>');
    expect(html).toContain('<div class="fichas__final" data-fichas-final><form><button>Ir</button></form></div>');
    expect(html).not.toContain('<b ');
  });

  it('escapa el origen y la descripción del diagrama y la fuente dentro de la ficha', () => {
    const html = fichas({
      ...BASE,
      fichas: [
        ficha('t', {
          diagrama: { origen: HOSTIL, descripcion: HOSTIL },
          fuente: { documento: HOSTIL, lugar: HOSTIL, fragmento: HOSTIL },
        }),
      ],
    });
    expect(html).not.toContain('<b ');
    expect(html).toContain(`src="${HOSTIL_ESCAPADO}" alt="${HOSTIL_ESCAPADO}"`);
  });

  it('el pie lleva los dos botones ocultos y, después, el final, y cierra la sección', () => {
    const html = fichas({ ...BASE, fichas: [ficha('Una.'), ficha('Dos.')] });
    expect(html.endsWith(PIE + '</section>')).toBe(true);
    expect(html.indexOf('data-fichas-anterior')).toBeLessThan(html.indexOf('data-fichas-siguiente'));
    expect(html.indexOf('data-fichas-siguiente')).toBeLessThan(html.indexOf('data-fichas-final'));
  });

  it('pone las partes por este orden: arriba, progreso, pila y pie', () => {
    const html = fichas({ ...BASE, arriba: '<h2>ARRIBA</h2>', fichas: [ficha('Una.')] });
    const posiciones = ['ARRIBA', 'fichas__progreso', 'fichas__pila', 'fichas__pie'].map((marca) =>
      html.indexOf(marca),
    );
    expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
    expect(posiciones.every((posicion) => posicion >= 0)).toBe(true);
  });
});

describe('origenDelDiagrama', () => {
  it('apunta al recurso del diagrama con el dominio y la pieza', () => {
    expect(origenDelDiagrama('fisica', 'ejemplo')).toBe(`${RUTA_DEL_DIAGRAMA}?dominio=fisica&pieza=ejemplo`);
  });

  it('codifica el dominio', () => {
    expect(origenDelDiagrama('a b&c', 'instruccion')).toBe(`${RUTA_DEL_DIAGRAMA}?dominio=a+b%26c&pieza=instruccion`);
  });
});

// La hoja de las fichas, en lo que se puede medir sin navegador del §17.1 (el contraste de los tokens lo mide
// `maquetas.test.ts`, y `estilo.test.ts` que esta hoja es la de las maquetas).
describe('la hoja de las fichas', () => {
  const css = readFileSync(
    path.join(
      import.meta.dirname,
      '..',
      '..',
      '..',
      '..',
      'src',
      'interfaz',
      'publico',
      'estilo',
      'componentes',
      'fichas.css',
    ),
    'utf8',
  );

  it('solo se anima cuando no se pide reducir el movimiento', () => {
    const fuera = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n {2}\}\n/gu, '');
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(fuera).not.toMatch(/animation|transition/u);
  });

  it('no pone colores sueltos: todos salen de los tokens', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/iu);
  });

  it('ningún control baja de la zona táctil de 44 px', () => {
    const alturas = [...css.matchAll(/min-height:\s*(\d+)px/gu)].map(([, alto = '0']) => Number(alto));
    expect(alturas.every((alto) => alto >= 44)).toBe(true);
    expect(css).toContain('min-height: var(--tactil)');
  });
});
