import { describe, expect, it } from 'vitest';
import type { InicioSesionEnCurso } from '../../../../../src/aplicacion/mate/claude-code.ts';
import {
  RUTA_DE_CANCELAR_SESION,
  RUTA_DE_ENVIAR_CODIGO,
  RUTA_DE_INICIAR_SESION,
  cuerpoDelBloqueClaudeCode,
} from '../../../../../src/interfaz/pantallas/ajustes/bloque-claude-code.ts';

// El bloque «Claude Code» de Ajustes (MATE-8.1, MATE-8.2, MATE-8.6): solo dice si hay sesión y lo que pide el inicio en
// marcha. Los fragmentos esperados se escriben aquí a mano, con la maqueta delante, y no con las funciones de `src/`.

const SIN_INICIO: InicioSesionEnCurso = { enMarcha: false, pideCodigo: false };
const ENLACE = 'https://claude.ai/oauth/authorize?code=true&client_id=abc';
const ENLACE_ESCAPADO = 'https://claude.ai/oauth/authorize?code=true&amp;client_id=abc';

const TEXTO = '<p class="texto-suave">Redacta los borradores a partir de tu material.</p>';
const BOTON_INICIAR =
  `<form method="post" action="${RUTA_DE_INICIAR_SESION}">` +
  '<button class="boton boton--ancho" type="submit">Iniciar sesión en Claude Code</button></form>';
const BOTON_CANCELAR =
  `<form method="post" action="${RUTA_DE_CANCELAR_SESION}">` +
  '<button class="boton boton--secundario boton--ancho" type="submit">Cancelar</button></form>';
const ESPERANDO = '<p>Esperando el enlace del PC…</p>';
const BOTON_ENVIAR = '<button class="boton boton--ancho" type="submit">Enviar el código</button></form>';
const INPUT_DEL_CODIGO =
  '<input id="codigo" name="codigo" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required';

function cabecera(marca: string): string {
  return `<div class="fila"><h2 id="titulo-claude">Claude Code</h2><span class="marca">${marca}</span></div>`;
}

function enlaceEn(href: string, texto = href): string {
  return (
    '<p id="enlace-claude-code">Abre este enlace para iniciar sesión: ' +
    `<a href="${href}" rel="noopener" target="_blank">${texto}</a></p>`
  );
}

/** El bloque entero, con el `div#claude-code` abierto con o sin `data-sondear`. */
function bloque(sondear: boolean, marca: string, resto: string): string {
  return (
    '<section class="bloque" aria-labelledby="titulo-claude">' +
    `<div id="claude-code" role="status"${sondear ? ' data-sondear' : ''}>${cabecera(marca)}${TEXTO}${resto}</div></section>`
  );
}

function enMarcha(enlace?: string, pideCodigo = false): InicioSesionEnCurso {
  return { enMarcha: true, pideCodigo, ...(enlace === undefined ? {} : { enlace }) };
}

describe('las rutas del bloque', () => {
  it('son las tres de Ajustes, y ninguna es /ajustes: el cliente guarda al cambiar cualquier control de ese', () => {
    expect([RUTA_DE_INICIAR_SESION, RUTA_DE_ENVIAR_CODIGO, RUTA_DE_CANCELAR_SESION]).toEqual([
      '/ajustes/iniciar-sesion',
      '/ajustes/enviar-codigo',
      '/ajustes/cancelar-sesion',
    ]);
  });
});

describe('cuerpoDelBloqueClaudeCode: sin inicio en marcha (@MATE-8.1)', () => {
  it('sin sesión: «Sin sesión iniciada» y el botón de iniciar, sin sondear', () => {
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: false, inicio: SIN_INICIO });
    expect(html).toBe(bloque(false, 'Sin sesión iniciada', BOTON_INICIAR));
  });

  it('con sesión: «Sesión iniciada» y nada más, ni botón ni formularios', () => {
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: true, inicio: SIN_INICIO });
    expect(html).toBe(bloque(false, 'Sesión iniciada', ''));
    expect(html).not.toContain('<form');
    expect(html).not.toContain('Sin sesión iniciada');
  });
});

describe('cuerpoDelBloqueClaudeCode: con el inicio en marcha (@MATE-8.1)', () => {
  it('con el enlace: lo pinta como enlace, sondea y ofrece «Cancelar»; sin casilla ni botón de iniciar', () => {
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: false, inicio: enMarcha(ENLACE) });
    expect(html).toBe(bloque(true, 'Sin sesión iniciada', enlaceEn(ENLACE_ESCAPADO) + BOTON_CANCELAR));
    expect(html).not.toContain('Iniciar sesión en Claude Code');
    expect(html).not.toContain('name="codigo"');
  });

  it('sin enlace todavía: «Esperando el enlace del PC…», sin enlace', () => {
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: false, inicio: enMarcha() });
    expect(html).toBe(bloque(true, 'Sin sesión iniciada', ESPERANDO + BOTON_CANCELAR));
    expect(html).not.toContain('<a ');
  });

  it('con la sesión ya iniciada, un inicio en marcha también se enseña (volver a iniciar sesión)', () => {
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: true, inicio: enMarcha(ENLACE) });
    expect(html).toBe(bloque(true, 'Sesión iniciada', enlaceEn(ENLACE_ESCAPADO) + BOTON_CANCELAR));
  });

  it.each([
    ['http, sin la s', 'http://claude.ai/login'],
    ['otro esquema', 'javascript:alert(1)'],
    ['solo https:/', 'https:/claude.ai'],
    ['https detrás de otra cosa', 'ir a https://claude.ai'],
    ['mayúsculas', 'HTTPS://claude.ai'],
    ['vacío', ''],
  ])('un enlace que no empieza por https:// (%s) no se pinta como enlace', (_caso, enlace) => {
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: false, inicio: enMarcha(enlace) });
    expect(html).toBe(bloque(true, 'Sin sesión iniciada', ESPERANDO + BOTON_CANCELAR));
    expect(html).not.toContain('href');
  });

  it('escapa el enlace, en el href y en el texto: un " o un < no se salen del atributo ni abren una etiqueta', () => {
    const hostil = 'https://a.es/"onmouseover="x()"><script>alert(1)</script>&';
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: false, inicio: enMarcha(hostil) });
    const escapado = 'https://a.es/&quot;onmouseover=&quot;x()&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;&amp;';
    expect(html).toContain(enlaceEn(escapado));
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('onmouseover="');
  });
});

describe('cuerpoDelBloqueClaudeCode: la casilla del código (@MATE-8.2)', () => {
  const sinRechazo =
    `<form method="post" action="${RUTA_DE_ENVIAR_CODIGO}">` +
    '<div class="campo"><label for="codigo">Código</label>' +
    `${INPUT_DEL_CODIGO}></div>${BOTON_ENVIAR}`;

  it('con pideCodigo: la casilla entre el enlace y «Cancelar», sin rechazo ni aria-invalid', () => {
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: false, inicio: enMarcha(ENLACE, true) });
    expect(html).toBe(bloque(true, 'Sin sesión iniciada', enlaceEn(ENLACE_ESCAPADO) + sinRechazo + BOTON_CANCELAR));
    expect(html).not.toContain('aria-invalid');
    expect(html).not.toContain('error-codigo');
  });

  it('con pideCodigo y sin enlace, la casilla va detrás de «Esperando el enlace del PC…»', () => {
    const html = cuerpoDelBloqueClaudeCode({ sesionIniciada: false, inicio: enMarcha(undefined, true) });
    expect(html).toBe(bloque(true, 'Sin sesión iniciada', ESPERANDO + sinRechazo + BOTON_CANCELAR));
  });

  it('sin pideCodigo no hay casilla, ni siquiera con un rechazo apuntado', () => {
    const html = cuerpoDelBloqueClaudeCode({
      sesionIniciada: false,
      inicio: enMarcha(ENLACE),
      rechazoDelCodigo: 'Escribe el código para continuar.',
    });
    expect(html).toBe(bloque(true, 'Sin sesión iniciada', enlaceEn(ENLACE_ESCAPADO) + BOTON_CANCELAR));
    expect(html).not.toContain('Escribe el código');
  });

  it('con rechazo: campo--error, el input señalado con aria-invalid y aria-describedby y el motivo detrás', () => {
    const html = cuerpoDelBloqueClaudeCode({
      sesionIniciada: false,
      inicio: enMarcha(ENLACE, true),
      rechazoDelCodigo: 'Escribe el código para continuar.',
    });
    const conRechazo =
      `<form method="post" action="${RUTA_DE_ENVIAR_CODIGO}">` +
      '<div class="campo campo--error"><label for="codigo">Código</label>' +
      `${INPUT_DEL_CODIGO} aria-invalid="true" aria-describedby="error-codigo">` +
      '<p class="campo__error" id="error-codigo" role="alert" tabindex="-1">Escribe el código para continuar.</p>' +
      `</div>${BOTON_ENVIAR}`;
    expect(html).toBe(bloque(true, 'Sin sesión iniciada', enlaceEn(ENLACE_ESCAPADO) + conRechazo + BOTON_CANCELAR));
  });

  it('escapa el motivo del rechazo', () => {
    const html = cuerpoDelBloqueClaudeCode({
      sesionIniciada: false,
      inicio: enMarcha(ENLACE, true),
      rechazoDelCodigo: '<b>"mal"</b>',
    });
    expect(html).toContain('tabindex="-1">&lt;b&gt;&quot;mal&quot;&lt;/b&gt;</p>');
    expect(html).not.toContain('<b>');
  });

  it('el input del código nunca lleva value: el código no se vuelve a pintar (@MATE-8.6)', () => {
    for (const rechazoDelCodigo of [undefined, 'Escribe el código para continuar.']) {
      const html = cuerpoDelBloqueClaudeCode({
        sesionIniciada: false,
        inicio: enMarcha(ENLACE, true),
        ...(rechazoDelCodigo === undefined ? {} : { rechazoDelCodigo }),
      });
      expect(html).not.toContain('value=');
    }
  });
});
