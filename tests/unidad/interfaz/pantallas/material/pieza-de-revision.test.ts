import { describe, expect, it } from 'vitest';
import type { FichaDePieza } from '../../../../../src/aplicacion/pant/fichas-del-borrador.ts';
import { iconoDeObjetivo } from '../../../../../src/interfaz/iconos/icono.ts';
import { articuloDePieza } from '../../../../../src/interfaz/pantallas/material/pieza-de-revision.ts';
import type { PiezaDeRevision } from '../../../../../src/interfaz/pantallas/material/vista-revision.ts';

// Una pieza pendiente de la Revisión como `<article class="bloque">` (@MATE-4.1, @MATE-4.2, @MATE-4.3, PANT
// `pant-pantallas-material`): título, marcas, contenido, diagrama, botones, formularios y hoja de la fuente.

const SIN_EXTRAS = { tieneDiagrama: false, tieneFuente: false } as const;

/** Una pieza con la ficha dada; sin marcas, sin reservar y sin fuente, salvo que el test diga otra cosa. */
function pieza(ficha: FichaDePieza, resto: Partial<PiezaDeRevision> = {}): PiezaDeRevision {
  return { ficha, marcas: [], reservado: false, ...resto };
}

const ITEM: FichaDePieza = {
  ...SIN_EXTRAS,
  id: 'I7',
  tipo: 'item',
  texto: 'Enunciado de I7',
  respuesta: 'a',
  feedback: 'Porque sí',
};
const OBJETIVO: FichaDePieza = { ...SIN_EXTRAS, id: 'O2', tipo: 'objetivo', texto: 'Instrucción de O2' };
const EJEMPLO: FichaDePieza = { ...SIN_EXTRAS, id: 'E1', tipo: 'ejemplo', pasos: ['Primero', 'Segundo'] };
const CATEGORIA: FichaDePieza = { ...SIN_EXTRAS, id: 'C1', tipo: 'categoria', texto: 'Descripción de C1' };
const TAREA: FichaDePieza = { ...SIN_EXTRAS, id: 'T3', tipo: 'tarea', texto: 'Enunciado de T3' };

/** El artículo de la pieza para el dominio `dom` y el filtro `pendientes`. */
const articulo = (laPieza: PiezaDeRevision, dominio = 'dom'): string => articuloDePieza(laPieza, dominio, 'pendientes');

describe('articuloDePieza: título', () => {
  // @MATE-4.1
  it.each([
    [ITEM, 'Ítem I7'],
    [OBJETIVO, 'Objetivo O2'],
    [EJEMPLO, 'Ejemplo E1'],
    [CATEGORIA, 'Categoría C1'],
    [TAREA, 'Tarea T3'],
  ])('el título de %j es «%s»', (ficha, titulo) => {
    const cuerpo = articulo(pieza(ficha));
    const id = ficha.id;
    expect(
      cuerpo.startsWith(`<article class="bloque" aria-labelledby="pieza-${id}"><h3 id="pieza-${id}">${titulo}</h3>`),
    ).toBe(true);
    expect(cuerpo.endsWith('</article>')).toBe(true);
  });
});

describe('articuloDePieza: marcas', () => {
  // @MATE-4.2
  it('sin marcas, sin reservar y sin «Va antes de» no hay bloque de marcas', () => {
    expect(articulo(pieza(ITEM))).not.toContain('marcas');
  });

  // @MATE-4.2
  it('las dos marcas de cita llevan marca--aviso y «Un solo paso» no', () => {
    const cuerpo = articulo(pieza(ITEM, { marcas: ['sin_fuente', 'cita_no_encontrada', 'un_solo_paso'] }));
    expect(cuerpo).toContain(
      '<div class="marcas"><span class="marca marca--aviso">No está en tu material</span>' +
        '<span class="marca marca--aviso">Cita no encontrada</span><span class="marca">Un solo paso</span></div>',
    );
  });

  // @MATE-4.12
  it('«Reservado» va después de las marcas de la aplicación y sin marca--aviso', () => {
    const cuerpo = articulo(pieza(ITEM, { marcas: ['un_solo_paso'], reservado: true }));
    expect(cuerpo).toContain('<span class="marca">Un solo paso</span><span class="marca">Reservado</span></div>');
  });

  // @MATE-4.11
  it('«Va antes de …» va el último y solo en una tarea que lo trae', () => {
    const conAntes: FichaDePieza = { ...TAREA, antesDe: 'T4' };
    const cuerpo = articulo(pieza(conAntes, { marcas: ['sin_fuente'], reservado: true }));
    expect(cuerpo).toContain(
      '<span class="marca marca--aviso">No está en tu material</span><span class="marca">Reservado</span>' +
        '<span class="marca">Va antes de T4</span></div>',
    );
    expect(articulo(pieza(TAREA))).not.toContain('Va antes de');
  });

  it('un ítem con reservado y sin marcas lleva solo «Reservado»', () => {
    expect(articulo(pieza(ITEM, { reservado: true }))).toContain(
      '<div class="marcas"><span class="marca">Reservado</span></div>',
    );
  });
});

describe('articuloDePieza: contenido', () => {
  it('un ítem lleva el texto, la respuesta entre «» y el feedback', () => {
    const cuerpo = articulo(pieza(ITEM));
    expect(cuerpo).toContain(
      '<p>Enunciado de I7</p><p><span class="etiqueta">Respuesta:</span> «a»</p>' +
        '<p><span class="etiqueta">Feedback:</span> Porque sí</p>',
    );
  });

  it('un ejemplo lleva un <ol> con un <li> por paso y ningún <p>', () => {
    const cuerpo = articulo(pieza(EJEMPLO));
    expect(cuerpo).toContain('<ol><li>Primero</li><li>Segundo</li></ol>');
    expect(cuerpo).not.toContain('<p>');
  });

  it.each([OBJETIVO, CATEGORIA, TAREA])('el contenido de %j es un solo <p> con el texto', (ficha) => {
    const cuerpo = articulo(pieza(ficha));
    expect(cuerpo).toContain(`</h3><p>${'texto' in ficha ? ficha.texto : ''}</p><div class="botones`);
    expect(cuerpo).not.toContain('Respuesta:');
  });
});

describe('articuloDePieza: diagrama', () => {
  it('sin diagrama no hay <img>', () => {
    expect(articulo(pieza(OBJETIVO))).not.toContain('<img');
  });

  // PANT: el diagrama se pinta como imagen (decisión 8 de pant-pantallas-material)
  it('con diagrama es un <div class="diagrama"> con la imagen, la URL codificada y & escapado', () => {
    const conDiagrama: FichaDePieza = { ...OBJETIVO, tieneDiagrama: true };
    expect(articulo(pieza(conDiagrama), 'mi-dominio')).toContain(
      '<div class="diagrama"><img src="/material/diagrama?dominio=mi-dominio&amp;pieza=O2" ' +
        'alt="Diagrama de O2: Instrucción de O2"></div>',
    );
  });

  it('un ejemplo con diagrama no tiene texto: el alt solo lleva el id', () => {
    const conDiagrama: FichaDePieza = { ...EJEMPLO, tieneDiagrama: true };
    expect(articulo(pieza(conDiagrama))).toContain('alt="Diagrama de E1"></div>');
  });

  it('codifica el id y el dominio en la URL y escapa luego el atributo', () => {
    const conDiagrama: FichaDePieza = { ...OBJETIVO, id: 'O&2 "x"', tieneDiagrama: true };
    const cuerpo = articulo(pieza(conDiagrama), 'a b');
    expect(cuerpo).toContain('src="/material/diagrama?dominio=a%20b&amp;pieza=O%262%20%22x%22"');
    expect(cuerpo).toContain('alt="Diagrama de O&amp;2 &quot;x&quot;: Instrucción de O2"');
  });
});

describe('articuloDePieza: botones y formularios', () => {
  // @MATE-4.4 @MATE-4.5
  it('los botones son hijos directos de .botones--pieza, con form y aria-label que empieza por el texto visible', () => {
    const cuerpo = articulo(pieza(ITEM));
    expect(cuerpo).toContain(
      '<div class="botones botones--pieza">' +
        '<a class="boton boton--secundario" href="/material/corregir?dominio=dom&amp;pieza=I7" aria-label="Corregir el ítem I7">Corregir el ítem…</a>' +
        '<button class="boton boton--secundario" type="submit" form="descartar-I7" aria-label="Descartar el ítem I7">Descartar el ítem</button>' +
        '<button class="boton" type="submit" form="aprobar-I7" aria-label="Aprobar el ítem I7">Aprobar el ítem</button></div>',
    );
  });

  it.each([
    [OBJETIVO, 'el objetivo'],
    [EJEMPLO, 'el ejemplo'],
    [CATEGORIA, 'la categoría'],
    [TAREA, 'la tarea'],
  ])('el botón de %j lleva «%s»', (ficha, articuloDelTipo) => {
    const cuerpo = articulo(pieza(ficha));
    expect(cuerpo).toContain(`>Aprobar ${articuloDelTipo}</button>`);
    expect(cuerpo).toContain(`>Descartar ${articuloDelTipo}</button>`);
    expect(cuerpo).toContain(`>Corregir ${articuloDelTipo}…</a>`);
  });

  // @MATE-4.3
  it('«Ver fuente» solo aparece con tieneFuente, delante de los otros botones', () => {
    const conFuente: FichaDePieza = { ...ITEM, tieneFuente: true };
    expect(articulo(pieza(ITEM))).not.toContain('Ver fuente');
    expect(articulo(pieza(conFuente))).toContain(
      '<div class="botones botones--pieza"><button class="boton boton--secundario" type="button" command="show-modal" ' +
        'commandfor="fuente-I7" aria-label="Ver fuente de I7">Ver fuente</button><a class="boton boton--secundario" href="',
    );
  });

  it('«Corregir» es un enlace a la pantalla de Corregir con el dominio, la pieza y el filtro, codificados y escapados', () => {
    const cuerpo = articuloDePieza(pieza({ ...ITEM, id: 'I&7' }), 'a b', 'sin_fuente');
    expect(cuerpo).toContain(
      'href="/material/corregir?dominio=a%20b&amp;pieza=I%267&amp;filtro=sin_fuente" aria-label="Corregir el ítem I&amp;7"',
    );
  });

  // @MATE-4.4 @MATE-4.5
  it('los formularios van detrás del div de botones, con dominio, pieza y filtro ocultos', () => {
    const cuerpo = articuloDePieza(pieza(ITEM), 'dom', 'sin_fuente');
    const ocultos = (accion: string): string =>
      `<form id="${accion}-I7" method="post" action="/material/revision/${accion}">` +
      '<input type="hidden" name="dominio" value="dom"><input type="hidden" name="pieza" value="I7">' +
      '<input type="hidden" name="filtro" value="sin_fuente"></form>';
    expect(cuerpo).toContain(`</button></div>${ocultos('aprobar')}${ocultos('descartar')}</article>`);
  });
});

describe('articuloDePieza: la hoja de la fuente', () => {
  // @MATE-4.3
  it('con tieneFuente y fuente lleva la hoja de esa fuente al final', () => {
    const conFuente: FichaDePieza = { ...ITEM, tieneFuente: true };
    const fuente = { ok: true, documento: 'apuntes.pdf', lugar: 'página 1', fragmento: 'R1', texto: 'La R1.' } as const;
    const cuerpo = articulo(pieza(conFuente, { fuente }));
    expect(cuerpo).toContain('<dialog class="hoja" id="fuente-I7"');
    expect(cuerpo).toContain('«apuntes.pdf», página 1');
    expect(cuerpo.endsWith('</dialog></article>')).toBe(true);
  });

  it('con tieneFuente y sin fuente dice que no se ha podido abrir', () => {
    const conFuente: FichaDePieza = { ...ITEM, tieneFuente: true };
    expect(articulo(pieza(conFuente))).toContain('<p>No se ha podido abrir la fuente.</p>');
  });

  it('sin tieneFuente no hay hoja, aunque la pieza traiga fuente', () => {
    const fuente = { ok: false, motivo: 'x' } as const;
    expect(articulo(pieza(ITEM, { fuente }))).not.toContain('<dialog');
  });
});

describe('articuloDePieza: escapado', () => {
  const MALO = '<script>"x"</script>';
  const ESCAPADO = '&lt;script&gt;&quot;x&quot;&lt;/script&gt;';

  it('escapa el id, el texto, la respuesta y el feedback de un ítem', () => {
    const ficha: FichaDePieza = { ...ITEM, id: `I${MALO}`, texto: MALO, respuesta: MALO, feedback: MALO };
    const cuerpo = articulo(pieza(ficha));
    expect(cuerpo).not.toContain('<script>');
    expect(cuerpo).toContain(`id="pieza-I${ESCAPADO}">Ítem I${ESCAPADO}</h3>`);
    expect(cuerpo).toContain(`<p>${ESCAPADO}</p><p><span class="etiqueta">Respuesta:</span> «${ESCAPADO}»</p>`);
    expect(cuerpo).toContain(`Feedback:</span> ${ESCAPADO}</p>`);
    expect(cuerpo).toContain(`form="aprobar-I${ESCAPADO}"`);
    expect(cuerpo).toContain(`name="pieza" value="I${ESCAPADO}"`);
  });

  it('escapa los pasos de un ejemplo', () => {
    const ficha: FichaDePieza = { ...EJEMPLO, pasos: [MALO] };
    const cuerpo = articulo(pieza(ficha));
    expect(cuerpo).toContain(`<ol><li>${ESCAPADO}</li></ol>`);
    expect(cuerpo).not.toContain('<script>');
  });

  it('escapa el dominio de los formularios y el «Va antes de»', () => {
    const ficha: FichaDePieza = { ...TAREA, antesDe: MALO };
    const cuerpo = articulo(pieza(ficha), MALO);
    expect(cuerpo).toContain(`name="dominio" value="${ESCAPADO}"`);
    expect(cuerpo).toContain(`Va antes de ${ESCAPADO}</span>`);
    expect(cuerpo).not.toContain('<script>');
  });

  it('escapa el texto del diagrama en el alt y el dominio en la URL', () => {
    const ficha: FichaDePieza = { ...OBJETIVO, texto: MALO, tieneDiagrama: true };
    const cuerpo = articulo(pieza(ficha), MALO);
    expect(cuerpo).toContain(`alt="Diagrama de O2: ${ESCAPADO}"`);
    expect(cuerpo).toContain('dominio=%3Cscript%3E%22x%22%3C%2Fscript%3E&amp;pieza=O2');
    expect(cuerpo).not.toContain('<script>');
  });
});

describe('articuloDePieza: el nombre y el icono de un objetivo', () => {
  // @MATE-10.4
  it('un objetivo con nombre e icono los enseña tras el título y antes de las marcas', () => {
    const cuerpo = articulo(pieza(OBJETIVO, { nombre: 'Derivadas', icono: 'derivadas', marcas: ['un_solo_paso'] }));
    expect(cuerpo).toContain(
      '<h3 id="pieza-O2">Objetivo O2</h3>' +
        `<div class="objetivo">${iconoDeObjetivo('derivadas')}<span class="objetivo__nombre">Derivadas</span></div>` +
        '<div class="marcas">',
    );
  });

  // @MATE-10.4
  it('escapa el nombre', () => {
    const cuerpo = articulo(pieza(OBJETIVO, { nombre: '<b>Hola</b>', icono: 'derivadas' }));
    expect(cuerpo).toContain('<span class="objetivo__nombre">&lt;b&gt;Hola&lt;/b&gt;</span>');
  });

  // @MATE-10.4
  it('con solo el nombre, el icono es el general; con solo el icono, no hay nombre', () => {
    expect(articulo(pieza(OBJETIVO, { nombre: 'Derivadas' }))).toContain(
      `<div class="objetivo">${iconoDeObjetivo('tema-general')}<span class="objetivo__nombre">Derivadas</span></div>`,
    );
    expect(articulo(pieza(OBJETIVO, { icono: 'derivadas' }))).toContain(
      `<div class="objetivo">${iconoDeObjetivo('derivadas')}</div>`,
    );
  });

  // @MATE-10.4
  it('un objetivo viejo, sin nombre ni icono, sigue como estaba', () => {
    expect(articulo(pieza(OBJETIVO))).not.toContain('class="objetivo"');
  });
});
