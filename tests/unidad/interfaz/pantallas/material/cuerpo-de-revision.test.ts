import { describe, expect, it } from 'vitest';
import type { FiltroRevision } from '../../../../../src/aplicacion/mate/revision.ts';
import type { FichaDePieza } from '../../../../../src/aplicacion/pant/fichas-del-borrador.ts';
import { cuerpoDeRevision, textoDelAviso } from '../../../../../src/interfaz/pantallas/material/cuerpo-de-revision.ts';
import type {
  GrupoDeRevision,
  PiezaDeRevision,
  VistaDeRevision,
} from '../../../../../src/interfaz/pantallas/material/vista-revision.ts';

// El cuerpo de la Revisión del material (@MATE-4.1, @MATE-4.2, @MATE-3.6, @MATE-3.7, PANT `pant-pantallas-material`):
// la cabecera, los filtros, los avisos de reservados, un grupo por objetivo y el aviso de la última acción.

/** Una pieza sencilla: un ítem sin marcas ni fuente. */
function itemDe(id: string): PiezaDeRevision {
  const ficha: FichaDePieza = {
    id,
    tipo: 'item',
    texto: `Enunciado de ${id}`,
    respuesta: 'a',
    feedback: 'f',
    tieneDiagrama: false,
    tieneFuente: false,
  };
  return { ficha, marcas: [], reservado: false };
}

const GRUPO_O1: GrupoDeRevision = { objetivo: 'O1', piezas: [itemDe('I1'), itemDe('I2')] };

/** Una vista con un grupo y los campos que el test quiera cambiar. */
function vista(cambios: Partial<VistaDeRevision> = {}): VistaDeRevision {
  return { dominio: 'dom', filtro: 'pendientes', grupos: [GRUPO_O1], avisos: [], ...cambios };
}

describe('textoDelAviso', () => {
  // @MATE-3.6
  it('categoria_sin_reservado nombra la categoría, no el objetivo (sale en su apartado)', () => {
    expect(textoDelAviso({ tipo: 'categoria_sin_reservado', objetivo: 'O1', categoria: 'C2' })).toBe(
      'C2 no tiene ningún problema reservado.',
    );
  });

  // @MATE-3.7
  it('pocos_reservados dice cuántos hay y cuántos hacen falta', () => {
    expect(textoDelAviso({ tipo: 'pocos_reservados', hay: 3, hacen_falta: 5 })).toBe(
      'Hay 3 problemas reservados en categorías con grupo; hacen falta 5.',
    );
  });

  // @MATE-3.7
  it('pocos_reservados con hay 1 lo dice en singular, y con 0 en plural', () => {
    expect(textoDelAviso({ tipo: 'pocos_reservados', hay: 1, hacen_falta: 5 })).toBe(
      'Hay 1 problema reservado en categorías con grupo; hacen falta 5.',
    );
    expect(textoDelAviso({ tipo: 'pocos_reservados', hay: 0, hacen_falta: 2 })).toBe(
      'Hay 0 problemas reservados en categorías con grupo; hacen falta 2.',
    );
  });

  // @MATE-3.7
  it('pocos_reservados con hacen_falta 1 dice «hace falta 1»', () => {
    expect(textoDelAviso({ tipo: 'pocos_reservados', hay: 0, hacen_falta: 1 })).toBe(
      'Hay 0 problemas reservados en categorías con grupo; hace falta 1.',
    );
  });
});

describe('cuerpoDeRevision: cabecera', () => {
  it('es un <main class="pantalla"> con el enlace de volver, el título y el dominio', () => {
    const cuerpo = cuerpoDeRevision(vista({ dominio: 'mi-dom' }));
    expect(cuerpo.startsWith('<main class="pantalla"><a class="boton boton--secundario boton--volver"')).toBe(true);
    expect(cuerpo).toContain(
      'href="/material?dominio=mi-dom"><svg class="icono" viewBox="0 0 24 24" aria-hidden="true">',
    );
    expect(cuerpo).toContain('<path d="M15 5l-7 7 7 7"/></svg>Volver a Material</a>');
    expect(cuerpo).toContain('<h1>Revisión del material</h1>');
    expect(cuerpo).toContain('<p class="texto-suave">Borrador de mi-dom. Cada pieza se aprueba una a una.</p>');
  });

  it('escapa el dominio en el enlace, en el texto y en el campo del filtro', () => {
    const cuerpo = cuerpoDeRevision(vista({ dominio: '<b>"' }));
    expect(cuerpo).toContain('href="/material?dominio=&lt;b&gt;&quot;"');
    expect(cuerpo).toContain('Borrador de &lt;b&gt;&quot;.');
    expect(cuerpo).toContain('<input type="hidden" name="dominio" value="&lt;b&gt;&quot;">');
    expect(cuerpo).not.toContain('<b>');
  });
});

describe('cuerpoDeRevision: filtros', () => {
  /** Los valores de los radios que llevan `checked`. */
  const marcados = (cuerpo: string): string[] =>
    [...cuerpo.matchAll(/<input type="radio" name="filtro" value="(\w+)" checked>/g)].map((m) => m[1] ?? '');

  // @MATE-4.2
  it.each<[FiltroRevision, string]>([
    ['pendientes', 'Pendientes'],
    ['sin_fuente', 'No está en tu material'],
    ['cita_no_encontrada', 'Cita no encontrada'],
  ])('con el filtro %s marca solo esa casilla y la lleva con su texto', (filtro, texto) => {
    const cuerpo = cuerpoDeRevision(vista({ filtro }));
    expect(marcados(cuerpo)).toStrictEqual([filtro]);
    expect(cuerpo).toContain(
      `<label class="filtro"><input type="radio" name="filtro" value="${filtro}" checked>${texto}</label>`,
    );
    expect(cuerpo.match(/type="radio"/g)).toHaveLength(3);
  });

  it('con un_solo_paso no hay casilla para él y no se marca ninguna', () => {
    const cuerpo = cuerpoDeRevision(vista({ filtro: 'un_solo_paso' }));
    expect(marcados(cuerpo)).toStrictEqual([]);
    expect(cuerpo).not.toContain('<input type="radio" name="filtro" value="un_solo_paso"');
    // El filtro sí viaja oculto en los formularios de cada pieza, para volver a él tras la acción.
    expect(cuerpo).toContain('<input type="hidden" name="filtro" value="un_solo_paso">');
  });

  it('es un formulario GET con data-filtros, el dominio oculto y un <noscript> con «Mostrar»', () => {
    const cuerpo = cuerpoDeRevision(vista());
    expect(cuerpo).toContain(
      '<form method="get" action="/material/revision" data-filtros><input type="hidden" name="dominio" value="dom">',
    );
    expect(cuerpo).toContain('<fieldset><legend class="etiqueta">Mostrar</legend><div class="filtros">');
    expect(cuerpo).toContain(
      '</div></fieldset><noscript><button class="boton" type="submit">Mostrar</button></noscript></form>',
    );
  });
});

describe('cuerpoDeRevision: secciones', () => {
  // @MATE-4.1
  it('una sección por grupo: objetivo-<id> con su título y sus piezas, y «tareas» sin objetivo', () => {
    const tareas: GrupoDeRevision = { piezas: [itemDe('T1')] };
    const cuerpo = cuerpoDeRevision(vista({ grupos: [GRUPO_O1, { objetivo: 'O2', piezas: [itemDe('I3')] }, tareas] }));
    expect(cuerpo).toContain(
      '<section class="seccion" aria-labelledby="objetivo-O1"><h2 id="objetivo-O1">Objetivo O1</h2><article',
    );
    expect(cuerpo).toContain('<h2 id="objetivo-O2">Objetivo O2</h2>');
    expect(cuerpo).toContain('<section class="seccion" aria-labelledby="tareas"><h2 id="tareas">Tareas</h2><article');
    expect(cuerpo.match(/<article /g)).toHaveLength(4);
    expect(cuerpo.indexOf('objetivo-O1')).toBeLessThan(cuerpo.indexOf('id="tareas"'));
  });

  it('cada pieza se pinta con el dominio y el filtro de la vista', () => {
    const cuerpo = cuerpoDeRevision(vista({ filtro: 'sin_fuente' }));
    expect(cuerpo).toContain('<input type="hidden" name="filtro" value="sin_fuente"></form>');
    expect(cuerpo).toContain('<h3 id="pieza-I1">Ítem I1</h3>');
    expect(cuerpo).toContain('<h3 id="pieza-I2">Ítem I2</h3>');
  });

  it('escapa el objetivo del grupo', () => {
    const cuerpo = cuerpoDeRevision(vista({ grupos: [{ objetivo: '<O>', piezas: [itemDe('I1')] }] }));
    expect(cuerpo).toContain('id="objetivo-&lt;O&gt;">Objetivo &lt;O&gt;</h2>');
    expect(cuerpo).not.toContain('<O>');
  });

  // @MATE-4.2
  it('sin grupos, o con grupos sin piezas, dice «No hay piezas que mostrar.» y no pinta secciones', () => {
    for (const grupos of [[], [{ objetivo: 'O1', piezas: [] }]]) {
      const cuerpo = cuerpoDeRevision(vista({ grupos }));
      expect(cuerpo).toContain('<p>No hay piezas que mostrar.</p>');
      expect(cuerpo).not.toContain('Objetivo O1');
    }
  });

  it('con piezas no dice «No hay piezas que mostrar.»', () => {
    expect(cuerpoDeRevision(vista())).not.toContain('No hay piezas');
  });

  it('un grupo sin piezas no sale aunque haya otros con piezas', () => {
    const cuerpo = cuerpoDeRevision(vista({ grupos: [{ objetivo: 'O9', piezas: [] }, GRUPO_O1] }));
    expect(cuerpo).not.toContain('O9');
    expect(cuerpo).toContain('Objetivo O1');
  });
});

describe('cuerpoDeRevision: avisos de reservados', () => {
  const SIN_RESERVADO_O1 = { tipo: 'categoria_sin_reservado', objetivo: 'O1', categoria: '<C>' } as const;
  const POCOS = { tipo: 'pocos_reservados', hay: 1, hacen_falta: 5 } as const;

  it('sin avisos no hay sección de avisos ni párrafos en los apartados', () => {
    const cuerpo = cuerpoDeRevision(vista());
    expect(cuerpo).not.toContain('avisos-reservados');
    expect(cuerpo).not.toContain('<h2 id="objetivo-O1">Objetivo O1</h2><p>');
  });

  // @MATE-3.6
  it('el aviso de una categoría va dentro del apartado de su objetivo, antes de sus piezas, escapado', () => {
    const cuerpo = cuerpoDeRevision(vista({ avisos: [SIN_RESERVADO_O1] }));
    expect(cuerpo).toContain(
      '<h2 id="objetivo-O1">Objetivo O1</h2><p>&lt;C&gt; no tiene ningún problema reservado.</p><article',
    );
    expect(cuerpo).not.toContain('avisos-reservados');
  });

  // @MATE-3.6
  it('un objetivo con aviso y sin piezas pendientes sale igualmente, solo con el aviso', () => {
    const cuerpo = cuerpoDeRevision(vista({ grupos: [], avisos: [SIN_RESERVADO_O1] }));
    expect(cuerpo).toContain(
      '<section class="seccion" aria-labelledby="objetivo-O1"><h2 id="objetivo-O1">Objetivo O1</h2>' +
        '<p>&lt;C&gt; no tiene ningún problema reservado.</p></section>',
    );
    expect(cuerpo).not.toContain('No hay piezas que mostrar.');
  });

  // @MATE-3.6
  it('un grupo vacío por el filtro, con aviso, sale con el aviso; sin aviso, no sale', () => {
    const vacio: GrupoDeRevision = { objetivo: 'O1', piezas: [] };
    expect(cuerpoDeRevision(vista({ grupos: [vacio], avisos: [SIN_RESERVADO_O1] }))).toContain('id="objetivo-O1"');
    expect(cuerpoDeRevision(vista({ grupos: [vacio] }))).toContain('No hay piezas que mostrar.');
  });

  // @MATE-3.6
  it('los avisos de un objetivo van en su apartado: varios en el mismo y el resto en el suyo', () => {
    const cuerpo = cuerpoDeRevision(
      vista({
        avisos: [
          SIN_RESERVADO_O1,
          { tipo: 'categoria_sin_reservado', objetivo: 'O1', categoria: 'C7' },
          { tipo: 'categoria_sin_reservado', objetivo: 'O2', categoria: 'C3' },
        ],
      }),
    );
    expect(cuerpo).toContain(
      '<p>&lt;C&gt; no tiene ningún problema reservado.</p><p>C7 no tiene ningún problema reservado.</p>',
    );
    expect(cuerpo.indexOf('objetivo-O1')).toBeLessThan(cuerpo.indexOf('C3 no tiene'));
    expect(cuerpo.indexOf('id="objetivo-O2"')).toBeGreaterThan(cuerpo.indexOf('C7 no tiene'));
  });

  // @MATE-3.6
  it('los objetivos solo con aviso van detrás de los de los grupos y antes de las tareas', () => {
    const tareas: GrupoDeRevision = { piezas: [itemDe('T1')] };
    const cuerpo = cuerpoDeRevision(
      vista({
        grupos: [GRUPO_O1, tareas],
        avisos: [{ tipo: 'categoria_sin_reservado', objetivo: 'O2', categoria: 'C3' }],
      }),
    );
    const orden = ['id="objetivo-O1"', 'id="objetivo-O2"', 'id="tareas"'].map((trozo) => cuerpo.indexOf(trozo));
    expect(orden.every((posicion) => posicion >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });

  // @MATE-3.7
  it('pocos_reservados lleva la sección «Problemas reservados», escapada, y no sale en ningún objetivo', () => {
    const cuerpo = cuerpoDeRevision(vista({ avisos: [POCOS] }));
    expect(cuerpo).toContain(
      '<section class="seccion" aria-labelledby="avisos-reservados"><h2 id="avisos-reservados">Problemas reservados</h2>' +
        '<p>Hay 1 problema reservado en categorías con grupo; hacen falta 5.</p></section>',
    );
    expect(cuerpo.match(/categorías con grupo/g)).toHaveLength(1);
    expect(cuerpo).not.toContain('<h2 id="objetivo-O1">Objetivo O1</h2><p>');
  });

  it('con los dos avisos, el de categoría va en el objetivo y el global en su sección, antes de los grupos', () => {
    const cuerpo = cuerpoDeRevision(vista({ avisos: [SIN_RESERVADO_O1, POCOS] }));
    expect(cuerpo.indexOf('</form><section')).toBeLessThan(cuerpo.indexOf('id="avisos-reservados"'));
    expect(cuerpo.indexOf('id="avisos-reservados"')).toBeLessThan(cuerpo.indexOf('id="objetivo-O1"'));
    expect(cuerpo.indexOf('id="objetivo-O1"')).toBeLessThan(cuerpo.indexOf('no tiene ningún problema reservado'));
  });
});

describe('cuerpoDeRevision: aviso de la acción', () => {
  // @MATE-4.9
  it('sin acción no hay aviso y el main es pantalla a secas', () => {
    const cuerpo = cuerpoDeRevision(vista());
    expect(cuerpo).not.toContain('role="status"');
    expect(cuerpo).not.toContain('pantalla--con-aviso');
    expect(cuerpo.endsWith('</main>')).toBe(true);
  });

  // @MATE-4.9
  it('con acción reversible pone pantalla--con-aviso, el texto y el formulario de «Deshacer» tras el main', () => {
    const accion = { texto: 'Ítem I7 aprobado.', sePuedeDeshacer: true };
    const cuerpo = cuerpoDeRevision(vista({ filtro: 'sin_fuente', accion }));
    expect(cuerpo.startsWith('<main class="pantalla pantalla--con-aviso">')).toBe(true);
    expect(
      cuerpo.endsWith(
        '</main><div class="aviso" role="status"><span>Ítem I7 aprobado.</span>' +
          '<form method="post" action="/material/revision/deshacer">' +
          '<input type="hidden" name="dominio" value="dom"><input type="hidden" name="filtro" value="sin_fuente">' +
          '<button class="boton" type="submit">Deshacer</button></form></div>',
      ),
    ).toBe(true);
  });

  it('con un rechazo (sin «Deshacer») lleva el motivo escapado y ningún formulario', () => {
    const accion = { texto: 'No se pudo <aprobar>.', sePuedeDeshacer: false };
    const cuerpo = cuerpoDeRevision(vista({ accion }));
    expect(
      cuerpo.endsWith('</main><div class="aviso" role="status"><span>No se pudo &lt;aprobar&gt;.</span></div>'),
    ).toBe(true);
    expect(cuerpo).not.toContain('Deshacer');
    expect(cuerpo).toContain('pantalla--con-aviso');
  });
});
