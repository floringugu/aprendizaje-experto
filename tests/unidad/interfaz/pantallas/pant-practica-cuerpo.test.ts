import { describe, expect, it } from 'vitest';
import type { Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { cuerpoDePractica } from '../../../../src/interfaz/pantallas/pant-practica.ts';
import { DOMINIO_DE_PRUEBA } from './peticion-de-prueba.ts';
import {
  cabecera,
  ITEM_CON_OPCIONES,
  ITEM_ESCRITO,
  ITEM_NUMERICO,
  ITEM_NUMERICO_CON_UNIDAD,
  modeloDePractica,
  RARO,
  RARO_ESCAPADO,
  TITULO_DE_LA_SESION,
} from './practica-de-prueba.ts';

// El cuerpo de la Sesión de práctica según el paso del modelo (PANT, `pant-pantallas`): el marcado de las maquetas
// `practica-pregunta.html` y `practica-confianza.html`. El feedback va en `pant-practica-feedback.test.ts`.

/** Un hueco de las opciones cerradas: la marca de la maqueta, el texto y, si lo hay, la nota. */
const MARCA = '<span class="opcion__marca" aria-hidden="true"></span>';

/** El enunciado con su etiqueta: lleva `id="enunciado"`, al que apuntan el `fieldset` y el campo de texto. */
const ENUNCIADO_DE_I1 =
  '<p class="etiqueta texto-suave">Pregunta</p><h2 class="enunciado" id="enunciado">Enunciado de I1</h2>';

/** Los atributos del campo de texto que no dependen de la ayuda, hasta `aria-describedby`. */
const CAMPO_DE_TEXTO =
  '<input id="respuesta" name="respuesta" type="text" required pattern=".*\\S.*" autocomplete="off" inputmode="text" ' +
  'spellcheck="false" autocapitalize="off" autocorrect="off" aria-describedby=';

const OCULTOS_DE_I1 = `<input type="hidden" name="dominio" value="${DOMINIO_DE_PRUEBA}"><input type="hidden" name="item" value="I1">`;

describe('cuerpoDePractica: la cabecera', () => {
  const html = cuerpoDePractica(modeloDePractica({ paso: 'sin_items' }));

  it('es el <main class="pantalla pantalla--sin-pestanas"> con la cabecera de las maquetas', () => {
    expect(html.startsWith(`<main class="pantalla pantalla--sin-pestanas">${cabecera('practica')}`)).toBe(true);
    expect(html.endsWith('</main>')).toBe(true);
  });

  it('lleva el enlace «Terminar la sesión» a /, con su icono escondido a los lectores de pantalla', () => {
    expect(html).toContain(
      '<a class="boton boton--secundario boton--icono" href="/" aria-label="Terminar la sesión">' +
        '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>',
    );
  });

  it.each<[Sesion['tipo'], string]>([
    ['diagnostico', 'Diagnóstico'],
    ['practica', 'Sesión de práctica'],
    ['repaso', 'Repaso'],
    ['retencion', 'Prueba de retención'],
  ])('el título de una sesión de %s es «%s»', (sesion, titulo) => {
    const delTipo = cuerpoDePractica(modeloDePractica({ paso: 'sin_items' }, sesion));
    expect(delTipo).toContain(`<h1 class="titulo-barra">${titulo}</h1>`);
    expect(TITULO_DE_LA_SESION[sesion]).toBe(titulo);
  });

  it('no lleva barra de pestañas', () => {
    expect(html).not.toContain('<nav');
  });
});

describe('cuerpoDePractica: el paso pregunta', () => {
  const pregunta = (item: typeof ITEM_CON_OPCIONES) =>
    cuerpoDePractica(modeloDePractica({ paso: 'pregunta', item, contexto: 'practica' }));

  it('con opciones es el formulario POST a /practica/responder con un radio obligatorio por opción', () => {
    expect(pregunta(ITEM_CON_OPCIONES)).toBe(
      `<main class="pantalla pantalla--sin-pestanas">${cabecera('practica')}` +
        `<form class="pregunta" method="post" action="/practica/responder">${OCULTOS_DE_I1}${ENUNCIADO_DE_I1}` +
        '<fieldset aria-describedby="enunciado"><legend class="etiqueta">Elige una respuesta</legend><ul class="opciones">' +
        `<li><label class="opcion"><input type="radio" name="respuesta" value="a" required>${MARCA}a</label></li>` +
        `<li><label class="opcion"><input type="radio" name="respuesta" value="b" required>${MARCA}b</label></li>` +
        '</ul></fieldset><button class="boton boton--ancho" type="submit">Enviar la respuesta</button></form></main>',
    );
  });

  it('no dice cuál es la correcta ni lleva ninguna marca de corrección (RECU-1.2)', () => {
    const html = pregunta(ITEM_CON_OPCIONES);
    expect(html).not.toMatch(/correcta|fallada|elegida|checked/i);
    expect(html).not.toContain('Tu respuesta');
  });

  it('con entrada numero_con_unidad lleva el campo de texto y la ayuda «Escribe el número y la unidad.»', () => {
    const html = pregunta(ITEM_NUMERICO_CON_UNIDAD);
    expect(html).toContain(
      '<div class="campo"><label for="respuesta">Tu respuesta</label>' +
        `${CAMPO_DE_TEXTO}"enunciado ayuda-respuesta">` +
        '<p class="texto-suave" id="ayuda-respuesta">Escribe el número y la unidad.</p></div>',
    );
    expect(html).toContain('<h2 class="enunciado" id="enunciado">¿Cuánto vale g?</h2>');
    expect(html).toContain('<input type="hidden" name="item" value="N1">');
    expect(html).not.toContain('<fieldset>');
  });

  it('con entrada numero la ayuda es «Escribe el número.»', () => {
    const html = pregunta(ITEM_NUMERICO);
    expect(html).toContain('<p class="texto-suave" id="ayuda-respuesta">Escribe el número.</p></div>');
    expect(html).not.toContain('Escribe el número y la unidad.');
  });

  it('un ítem de respuesta escrita lleva el campo de texto, enlazado solo al enunciado y sin ayuda', () => {
    const html = pregunta(ITEM_ESCRITO);
    expect(html).toContain(
      `<div class="campo"><label for="respuesta">Tu respuesta</label>${CAMPO_DE_TEXTO}"enunciado"></div>`,
    );
    expect(html.match(/aria-describedby/g)).toHaveLength(1);
    expect(html).not.toContain('ayuda-respuesta');
  });

  it('el campo de texto no admite solo espacios ni deja que el teclado corrija o ponga mayúsculas', () => {
    const html = pregunta(ITEM_ESCRITO);
    expect(html).toContain(' required pattern=".*\\S.*" ');
    expect(html).toContain(' spellcheck="false" autocapitalize="off" autocorrect="off" ');
  });

  it('el enunciado lleva id="enunciado" una sola vez, y el fieldset y el campo de texto no se mezclan', () => {
    for (const item of [ITEM_CON_OPCIONES, ITEM_ESCRITO, ITEM_NUMERICO_CON_UNIDAD]) {
      expect(pregunta(item).match(/id="enunciado"/g)).toHaveLength(1);
    }
    expect(pregunta(ITEM_CON_OPCIONES)).not.toContain('<input id="respuesta"');
    expect(pregunta(ITEM_ESCRITO)).not.toContain('<fieldset');
  });

  it('escapa el dominio, el ítem, el enunciado y las opciones', () => {
    const item = { ...ITEM_CON_OPCIONES, id: RARO, enunciado: RARO, opciones: [RARO, 'x'] };
    const html = cuerpoDePractica({
      ...modeloDePractica({ paso: 'pregunta', item, contexto: 'practica' }),
      dominio: RARO,
    });
    expect(html).not.toContain(RARO);
    // El dominio, el ítem y el enunciado una vez cada uno, y la opción dos: su `value` y su texto.
    expect(html.split(RARO_ESCAPADO)).toHaveLength(6);
    expect(html).toContain(`<input type="hidden" name="dominio" value="${RARO_ESCAPADO}">`);
    expect(html).toContain(`<input type="radio" name="respuesta" value="${RARO_ESCAPADO}" required>`);
  });
});

describe('cuerpoDePractica: el paso confianza (CALI-1.1)', () => {
  const confianza = (item: typeof ITEM_CON_OPCIONES, respuesta: string) =>
    cuerpoDePractica(modeloDePractica({ paso: 'confianza', item, respuesta }));

  it('enseña la pregunta con la elegida marcada y el formulario de la confianza, sin corrección', () => {
    expect(confianza(ITEM_CON_OPCIONES, 'b')).toBe(
      `<main class="pantalla pantalla--sin-pestanas">${cabecera('practica')}` +
        `<div class="pregunta">${ENUNCIADO_DE_I1}` +
        '<ul class="opciones opciones--cerradas" aria-label="Respuestas">' +
        `<li><div class="opcion">${MARCA}a</div></li>` +
        `<li><div class="opcion opcion--elegida">${MARCA}b<span class="opcion__nota">Tu respuesta</span></div></li>` +
        '</ul></div>' +
        '<form class="bloque" method="post" action="/practica/confianza" aria-labelledby="titulo-confianza">' +
        `${OCULTOS_DE_I1}<h2 id="titulo-confianza">Tu confianza en esta respuesta</h2>` +
        '<div class="confianza"><p class="confianza__valor" id="valor-confianza">Sin declarar</p>' +
        '<div class="confianza__pista"><input class="confianza__control" type="range" min="0" max="100" step="1" ' +
        'aria-labelledby="titulo-confianza" aria-valuetext="Sin declarar" aria-describedby="pista-confianza"></div>' +
        '<input type="hidden" name="confianza" value="">' +
        '<div class="confianza__escala" aria-hidden="true"><span>0&nbsp;%</span><span>100&nbsp;%</span></div>' +
        '<p class="texto-suave" id="pista-confianza">Toca la barra para declararla. La corrección sale después.</p></div>' +
        '<button class="boton boton--ancho" type="submit" aria-describedby="pista-confianza">Comprobar la respuesta</button></form></main>',
    );
  });

  it('el deslizador no lleva name, y el campo oculto de la confianza va vacío: lo llena el cliente (decisión 9)', () => {
    const html = confianza(ITEM_CON_OPCIONES, 'a');
    expect(html.match(/name="confianza"/g)).toHaveLength(1);
    expect(html).toContain('<input type="hidden" name="confianza" value="">');
    expect(html).not.toMatch(/type="range"[^>]*name=/);
  });

  it('el botón apunta con aria-describedby a la pista, y la escala usa espacios que no se parten', () => {
    const html = confianza(ITEM_CON_OPCIONES, 'a');
    expect(html).toContain('type="submit" aria-describedby="pista-confianza">Comprobar la respuesta</button>');
    expect(html).toContain('<span>0&nbsp;%</span><span>100&nbsp;%</span>');
    expect(html).not.toMatch(/\d %/);
  });

  it('el enunciado lleva el id una sola vez, también en la confianza', () => {
    expect(confianza(ITEM_CON_OPCIONES, 'a').match(/id="enunciado"/g)).toHaveLength(1);
    expect(confianza(ITEM_NUMERICO, '9').match(/id="enunciado"/g)).toHaveLength(1);
  });

  it('el botón no lleva aria-disabled: lo pone el cliente, no el HTML', () => {
    expect(confianza(ITEM_CON_OPCIONES, 'a')).not.toContain('aria-disabled');
  });

  it('marca como elegida solo la opción de la respuesta', () => {
    const html = confianza(ITEM_CON_OPCIONES, 'a');
    expect(html).toContain(
      `<div class="opcion opcion--elegida">${MARCA}a<span class="opcion__nota">Tu respuesta</span>`,
    );
    expect(html).toContain(`<li><div class="opcion">${MARCA}b</div></li>`);
    expect(html.match(/opcion--elegida/g)).toHaveLength(1);
  });

  it('en un numérico enseña «Tu respuesta: <respuesta>» en un <p>, sin opciones', () => {
    const html = confianza(ITEM_NUMERICO_CON_UNIDAD, '9,8 m/s²');
    expect(html).toContain(
      '<h2 class="enunciado" id="enunciado">¿Cuánto vale g?</h2><p>Tu respuesta: 9,8 m/s²</p></div>',
    );
    expect(html).not.toContain('<ul class="opciones');
    expect(html).toContain('<input type="hidden" name="item" value="N1">');
  });

  it('escapa la respuesta, el enunciado, las opciones, el ítem y el dominio', () => {
    const item = { ...ITEM_CON_OPCIONES, id: RARO, enunciado: RARO, opciones: [RARO, 'x'] };
    const delOtroDominio = { ...modeloDePractica({ paso: 'confianza', item, respuesta: RARO }), dominio: RARO };
    const html = cuerpoDePractica(delOtroDominio);
    expect(html).not.toContain(RARO);
    // El dominio y el ítem de los ocultos, el enunciado y la opción elegida.
    expect(html.split(RARO_ESCAPADO)).toHaveLength(5);
    expect(html).toContain(`<div class="opcion opcion--elegida">${MARCA}${RARO_ESCAPADO}<span`);
    const numerico = cuerpoDePractica(modeloDePractica({ paso: 'confianza', item: ITEM_NUMERICO, respuesta: RARO }));
    expect(numerico).toContain(`<p>Tu respuesta: ${RARO_ESCAPADO}</p>`);
  });
});

describe('cuerpoDePractica: el paso sin_items', () => {
  const AVISO = '<p>No hay preguntas pendientes ahora.</p>';

  it('en el diagnóstico lleva el formulario que lo termina, con el dominio oculto (DIAG-1.1)', () => {
    expect(cuerpoDePractica(modeloDePractica({ paso: 'sin_items' }, 'diagnostico'))).toBe(
      `<main class="pantalla pantalla--sin-pestanas">${cabecera('diagnostico')}${AVISO}` +
        '<form method="post" action="/practica/terminar-diagnostico">' +
        `<input type="hidden" name="dominio" value="${DOMINIO_DE_PRUEBA}">` +
        '<button class="boton boton--ancho" type="submit">Terminar el diagnóstico</button></form></main>',
    );
  });

  it.each<Sesion['tipo']>(['practica', 'repaso', 'retencion'])(
    'en una sesión de %s lleva el enlace «Volver a Hoy» y ningún formulario',
    (sesion) => {
      expect(cuerpoDePractica(modeloDePractica({ paso: 'sin_items' }, sesion))).toBe(
        `<main class="pantalla pantalla--sin-pestanas">${cabecera(sesion)}${AVISO}` +
          '<a class="boton boton--ancho" href="/">Volver a Hoy</a></main>',
      );
    },
  );

  it('escapa el dominio del formulario que termina el diagnóstico', () => {
    const html = cuerpoDePractica({ ...modeloDePractica({ paso: 'sin_items' }, 'diagnostico'), dominio: RARO });
    expect(html).toContain(`<input type="hidden" name="dominio" value="${RARO_ESCAPADO}">`);
    expect(html).not.toContain(RARO);
  });
});
