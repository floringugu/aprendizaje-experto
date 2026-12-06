import { describe, expect, it } from 'vitest';
import { CAMPOS_DE_COLOR } from '../../../../../src/interfaz/pantallas/temas/borrador-del-editor.ts';
import {
  cuerpoDelEditor,
  ID_DE_LA_HOJA_DE_LA_VISTA_PREVIA,
  ID_DE_LOS_AVISOS,
} from '../../../../../src/interfaz/pantallas/temas/editor.ts';
import {
  AVISOS_SIN_NADA,
  BASE_HOSTIL,
  BORRADOR,
  conAvisos,
  HOSTIL,
  HOSTIL_ESCAPADO,
  vista,
} from './vista-de-prueba.ts';

// El editor de un tema personal (@PANT-5.1 a @PANT-5.4, @PANT-5.8, @PANT-5.9). Los avisos, en `editor-avisos.test.ts`.

const CONSULTA_DE_BORRADOR =
  'fondo=%23111111&amp;acento=%23222222&amp;bloque-melocoton=%23333333&amp;bloque-menta=%23444444&amp;bloque-cielo=%23555555&amp;bloque-limon=%23666666';

const CAMPO_DE_COLOR = (campo: string, etiqueta: string, valor: string): string =>
  `<div class="campo-de-color"><label for="${campo}">${etiqueta}</label><input id="${campo}" name="${campo}" type="color" autocomplete="off" value="${valor}"></div>`;

/** El campo del acento: lleva su ayuda bajo la etiqueta, enlazada con `aria-describedby`. */
const CAMPO_DEL_ACENTO = (valor: string): string =>
  '<div class="campo-de-color"><div class="campo-de-color__texto"><label for="acento">Acento</label>' +
  '<p class="texto-suave" id="ayuda-acento">Es el color del botón principal y de la opción elegida.</p></div>' +
  `<input id="acento" name="acento" type="color" autocomplete="off" value="${valor}" aria-describedby="ayuda-acento"></div>`;

/** La maqueta de la vista previa: solo con clases del CSS común, nada que se pulse. */
const MAQUETA =
  '<p class="vista-previa__titulo">Título de la pantalla</p>' +
  '<p>Un texto de la pantalla.</p>' +
  '<p class="texto-suave">Un texto suave, de apoyo.</p>' +
  '<div class="vista-previa__bloques">' +
  '<div class="bloque bloque--melocoton">Melocotón</div>' +
  '<div class="bloque bloque--menta">Menta</div>' +
  '<div class="bloque bloque--cielo">Cielo</div>' +
  '<div class="bloque bloque--limon">Limón</div>' +
  '</div>' +
  '<span class="boton">Botón principal</span>' +
  '<ul class="opciones">' +
  '<li class="opcion opcion--elegida"><span class="opcion__marca" aria-hidden="true"></span>Opción elegida</li>' +
  '<li class="opcion"><span class="opcion__marca" aria-hidden="true"></span>Opción sin elegir</li>' +
  '<li class="opcion opcion--correcta"><span class="opcion__marca" aria-hidden="true"></span>Acierto</li>' +
  '<li class="opcion opcion--fallada"><span class="opcion__marca" aria-hidden="true"></span>Fallo</li>' +
  '</ul>';

const BOTONES =
  '<div class="botones">' +
  '<button class="boton boton--secundario" type="submit">Revisar los colores</button>' +
  '<button class="boton" type="submit" formaction="/temas/guardar" formmethod="post">Guardar el tema</button>' +
  '<a class="boton boton--secundario" href="/ajustes">Salir sin guardar</a>' +
  '</div>';

describe('las constantes del editor', () => {
  it('los dos hijos que el cliente vuelve a pedir son la hoja de la vista previa y los avisos', () => {
    expect(ID_DE_LA_HOJA_DE_LA_VISTA_PREVIA).toBe('hoja-de-la-vista-previa');
    expect(ID_DE_LOS_AVISOS).toBe('avisos');
  });
});

describe('cuerpoDelEditor', () => {
  it('es el editor entero de un tema nuevo de «Mar», con el claro marcado y sin avisos (@PANT-5.1, @PANT-5.3)', () => {
    expect(cuerpoDelEditor(vista())).toBe(
      '<main class="pantalla"><h1>Tema personal nuevo</h1>' +
        '<form class="editor" method="get" action="/temas/editar" data-editor-de-tema>' +
        '<input type="hidden" name="base" value="Mar">' +
        '<section class="bloque"><h2>Nombre</h2><div class="campo"><label for="nombre">Nombre del tema</label>' +
        '<input id="nombre" name="nombre" type="text" autocomplete="off" value=""></div></section>' +
        '<section class="bloque"><h2>Colores</h2>' +
        CAMPO_DE_COLOR('fondo', 'Fondo', '#111111') +
        CAMPO_DEL_ACENTO('#222222') +
        CAMPO_DE_COLOR('bloque-melocoton', 'Bloque melocotón', '#333333') +
        CAMPO_DE_COLOR('bloque-menta', 'Bloque menta', '#444444') +
        CAMPO_DE_COLOR('bloque-cielo', 'Bloque cielo', '#555555') +
        CAMPO_DE_COLOR('bloque-limon', 'Bloque limón', '#666666') +
        '<p class="texto-suave">El acierto y el fallo son los de «Mar»; el modo oscuro lo calcula la aplicación a partir de estos colores.</p></section>' +
        '<section class="bloque"><h2>Vista previa</h2>' +
        '<fieldset><legend>Modo de la vista previa</legend><div class="segmentos">' +
        '<label class="segmento"><input type="radio" name="modo-de-la-vista-previa" value="claro" autocomplete="off" checked>Claro</label>' +
        '<label class="segmento"><input type="radio" name="modo-de-la-vista-previa" value="oscuro" autocomplete="off">Oscuro</label>' +
        '</div></fieldset>' +
        `<div class="vista-previa" role="group" aria-label="Vista previa del tema" aria-hidden="true">${MAQUETA}</div>` +
        `<link rel="stylesheet" id="hoja-de-la-vista-previa" href="/temas/vista-previa.css?base=Mar&amp;${CONSULTA_DE_BORRADOR}">` +
        '</section>' +
        AVISOS_SIN_NADA +
        BOTONES +
        '</form></main>',
    );
  });

  it('con un tema que se edita, el título lo dice, escapado, y lleva el campo oculto reemplaza detrás de base (@PANT-5.5)', () => {
    const html = cuerpoDelEditor(vista({ reemplaza: HOSTIL, nombre: 'Bosque' }));
    expect(html).toContain(`<h1>Editar «${HOSTIL_ESCAPADO}»</h1>`);
    expect(html).not.toContain('Tema personal nuevo');
    expect(html).toContain(
      `<input type="hidden" name="base" value="Mar"><input type="hidden" name="reemplaza" value="${HOSTIL_ESCAPADO}">`,
    );
    expect(html).toContain(`href="/temas/vista-previa.css?base=Mar&amp;nombre=Bosque&amp;reemplaza=%3C%22%26%27&amp;`);
  });

  it('sin reemplaza no hay campo reemplaza, y con él sí', () => {
    expect(cuerpoDelEditor(vista())).not.toContain('name="reemplaza"');
    expect(cuerpoDelEditor(vista({ reemplaza: 'Bosque' }))).toContain(
      '<input type="hidden" name="reemplaza" value="Bosque">',
    );
  });

  it('un reemplaza vacío, que es un tema que se edita con ese nombre, lleva el título de edición', () => {
    expect(cuerpoDelEditor(vista({ reemplaza: '' }))).toContain('<h1>Editar «»</h1>');
  });

  it('el campo del nombre lleva el nombre, escapado', () => {
    expect(cuerpoDelEditor(vista({ nombre: HOSTIL }))).toContain(
      `<input id="nombre" name="nombre" type="text" autocomplete="off" value="${HOSTIL_ESCAPADO}">`,
    );
  });

  it('la base va escapada en el campo oculto, en la frase y en la hoja de la vista previa', () => {
    const html = cuerpoDelEditor(vista({ base: BASE_HOSTIL }));
    expect(html).toContain(`<input type="hidden" name="base" value="${HOSTIL_ESCAPADO}">`);
    expect(html).toContain(`El acierto y el fallo son los de «${HOSTIL_ESCAPADO}»;`);
    expect(html).toContain('href="/temas/vista-previa.css?base=%3C%22%26%27&amp;fondo=%23111111');
    expect(html).not.toContain(HOSTIL);
  });

  it('con un rechazo, el campo del nombre se señala y el motivo va detrás, escapado (@PANT-5.8, @PANT-5.9)', () => {
    const html = cuerpoDelEditor(vista({ rechazo: `Ya hay ${HOSTIL}` }));
    expect(html).toContain(
      '<div class="campo campo--error"><label for="nombre">Nombre del tema</label>' +
        '<input id="nombre" name="nombre" type="text" autocomplete="off" value="" aria-invalid="true" aria-describedby="error-nombre">' +
        `<p class="campo__error" id="error-nombre" role="alert" tabindex="-1">Ya hay ${HOSTIL_ESCAPADO}</p></div>`,
    );
  });

  it('sin rechazo el campo no se señala', () => {
    const html = cuerpoDelEditor(vista());
    expect(html).not.toContain('campo--error');
    expect(html).not.toContain('aria-invalid');
    expect(html).not.toContain('error-nombre');
  });

  it('un rechazo vacío también señala el campo: está o no está, no cuenta su texto', () => {
    expect(cuerpoDelEditor(vista({ rechazo: '' }))).toContain('campo campo--error');
  });

  it('un campo de color por cada campo editable, en su orden y con el color del borrador (@PANT-5.2)', () => {
    const html = cuerpoDelEditor(
      vista({
        editor: {
          borrador: BORRADOR,
          camposEditables: ['bloque-limon', 'fondo'],
          modosDeLaVistaPrevia: ['claro', 'oscuro'],
          pideConfirmarAlSalir: false,
        },
      }),
    );
    expect(html).toContain(
      '<h2>Colores</h2>' +
        CAMPO_DE_COLOR('bloque-limon', 'Bloque limón', '#666666') +
        CAMPO_DE_COLOR('fondo', 'Fondo', '#111111') +
        '<p class="texto-suave">',
    );
    expect(html).not.toContain('name="acento"');
  });

  it('todos los selectores de color y los radios del modo llevan autocomplete="off"', () => {
    const html = cuerpoDelEditor(vista());
    const campos = [...html.matchAll(/<input [^>]*type="(?:color|radio)"[^>]*>/g)].map(([campo]) => campo);
    expect(campos).toHaveLength(8);
    for (const campo of campos) {
      expect(campo).toContain(' autocomplete="off"');
    }
  });

  it('solo el acento lleva una ayuda bajo su etiqueta, enlazada con aria-describedby (@PANT-5.2)', () => {
    const html = cuerpoDelEditor(vista());
    expect([...html.matchAll(/aria-describedby="ayuda-/g)]).toHaveLength(1);
    expect(html).toContain(
      '<p class="texto-suave" id="ayuda-acento">Es el color del botón principal y de la opción elegida.</p>',
    );
    expect(html).toContain(
      'id="acento" name="acento" type="color" autocomplete="off" value="#222222" aria-describedby="ayuda-acento"',
    );
  });

  it('la vista previa es una maqueta: está oculta a los lectores de pantalla', () => {
    expect(cuerpoDelEditor(vista())).toContain(
      '<div class="vista-previa" role="group" aria-label="Vista previa del tema" aria-hidden="true">',
    );
  });

  it('el editor no deja cambiar el acierto, el fallo ni nada más que los seis colores (@PANT-5.2)', () => {
    const html = cuerpoDelEditor(vista());
    expect([...html.matchAll(/type="color"/g)]).toHaveLength(6);
    expect(html).not.toContain('name="acierto"');
    expect(html).not.toContain('name="fallo"');
  });

  it('el interruptor sale de los modos del editor, en su orden, y con el modo claro de la vista, solo el claro lleva checked (@PANT-5.3)', () => {
    const html = cuerpoDelEditor(
      vista({
        editor: {
          borrador: BORRADOR,
          camposEditables: CAMPOS_DE_COLOR,
          modosDeLaVistaPrevia: ['oscuro', 'claro'],
          pideConfirmarAlSalir: false,
        },
      }),
    );
    expect(html).toContain(
      '<div class="segmentos">' +
        '<label class="segmento"><input type="radio" name="modo-de-la-vista-previa" value="oscuro" autocomplete="off">Oscuro</label>' +
        '<label class="segmento"><input type="radio" name="modo-de-la-vista-previa" value="claro" autocomplete="off" checked>Claro</label>' +
        '</div>',
    );
  });

  it('con el modo oscuro, marca el radio oscuro y no el claro (@PANT-5.3)', () => {
    const html = cuerpoDelEditor(vista({ modo: 'oscuro' }));
    expect(html).toContain(
      '<div class="segmentos">' +
        '<label class="segmento"><input type="radio" name="modo-de-la-vista-previa" value="claro" autocomplete="off">Claro</label>' +
        '<label class="segmento"><input type="radio" name="modo-de-la-vista-previa" value="oscuro" autocomplete="off" checked>Oscuro</label>' +
        '</div>',
    );
    expect([...html.matchAll(/ checked>/g)]).toHaveLength(1);
  });

  it('la hoja de la vista previa no lleva el modo: no depende de él', () => {
    const html = cuerpoDelEditor(vista({ modo: 'oscuro' }));
    expect(html).toMatch(/<link [^>]*href="[^"]*"/);
    expect(/<link [^>]*href="([^"]*)"/.exec(html)?.[1]).not.toContain('modo-de-la-vista-previa');
  });

  it('la hoja de la vista previa lleva el borrador, el nombre y el reemplaza en la consulta, con la `&` escapada', () => {
    const html = cuerpoDelEditor(vista({ nombre: 'Bosque', reemplaza: 'Antiguo' }));
    expect(html).toContain(
      '<link rel="stylesheet" id="hoja-de-la-vista-previa" href="/temas/vista-previa.css?base=Mar&amp;nombre=Bosque&amp;reemplaza=Antiguo&amp;' +
        `${CONSULTA_DE_BORRADOR}">`,
    );
    expect(html).not.toMatch(/href="[^"]*&(?!amp;)/);
  });

  it('los botones son revisar (sin JavaScript), guardar por POST a /temas/guardar y salir sin preguntar (@PANT-5.4)', () => {
    const html = cuerpoDelEditor(vista());
    expect(html).toContain(BOTONES + '</form></main>');
    expect(html).not.toContain('confirm');
  });

  it('lleva un solo formulario, y los avisos están dentro (el cliente los sustituye)', () => {
    const html = cuerpoDelEditor(
      conAvisos([
        {
          tipo: 'colores_confundibles',
          uno: 'elegida',
          otro: 'superficie',
          modo: 'claro',
          vision: 'normal',
          distancia: 1,
          minimo: 8,
        },
      ]),
    );
    expect([...html.matchAll(/<form /g)]).toHaveLength(1);
    expect(html.indexOf('<form')).toBeLessThan(html.indexOf('id="avisos"'));
    expect(html.indexOf('id="avisos"')).toBeLessThan(html.indexOf('class="botones"'));
    expect(html).toContain('<ul class="lista">');
  });
});
