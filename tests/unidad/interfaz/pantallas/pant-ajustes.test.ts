import { describe, expect, it } from 'vitest';
import { TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import type { Preferencias, Tema } from '../../../../src/aplicacion/pant/preferencias.ts';
import { cuerpoDelBloqueDeMisTemas } from '../../../../src/interfaz/pantallas/ajustes/bloque-de-mis-temas.ts';
import { cuerpoDelBloqueDelTema } from '../../../../src/interfaz/pantallas/ajustes/bloque-del-tema.ts';
import { cuerpoDelBloqueClaudeCode } from '../../../../src/interfaz/pantallas/ajustes/bloque-claude-code.ts';
import type { VistaDeClaudeCode } from '../../../../src/interfaz/pantallas/ajustes/bloque-claude-code.ts';
import type { VistaDeMisTemas } from '../../../../src/interfaz/pantallas/ajustes/bloque-de-mis-temas.ts';
import { cuerpoDelBloqueDelAviso } from '../../../../src/interfaz/render/bloque-del-aviso.ts';
import { cuerpoDeAjustes, pantalla } from '../../../../src/interfaz/pantallas/pant-ajustes.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { conModelo, peticionEmparejada, peticionSinEmparejar } from './peticion-de-prueba.ts';
import { SELECTOR_NUEVO, TEMA_BASE } from '../../aplicacion/pant/tema-de-prueba.ts';

// Ajustes (PANT-3, PANT-4): el tema, el modo y la vibración, y la acción que los guarda. Los escenarios (PANT-3.1, PANT-3.2) cubren
// lo que hace la aplicación con las preferencias; aquí, cómo se muestran y cómo llega el formulario. El bloque de Claude
// Code y sus acciones se prueban en `ajustes/`.

/** Lo que pinta el bloque de Claude Code con una aplicación sin sesión ni inicio en marcha: lo que lee la página de Ajustes. */
const SIN_SESION: VistaDeClaudeCode = { sesionIniciada: false, inicio: { enMarcha: false, pideCodigo: false } };

/** Lo que pinta el bloque «Mis temas» en una instalación nueva: el selector de fábrica y ningún rechazo. */
const SIN_TEMAS_PERSONALES: VistaDeMisTemas = { selector: SELECTOR_NUEVO };

const TEMAS: readonly Tema[] = ['automatico', 'claro', 'oscuro'];

/** Las opciones del control segmentado que llevan `checked`. */
function temasMarcados(html: string): string[] {
  return [...html.matchAll(/<input type="radio" name="tema" value="(\w+)" checked>/g)].map(([, tema]) => tema ?? '');
}

/** Las tres opciones del control segmentado, con `checked` solo en la elegida. */
function segmentos(elegido: Tema): string {
  const opcion = (tema: Tema, texto: string) =>
    `<label class="segmento"><input type="radio" name="tema" value="${tema}"${tema === elegido ? ' checked' : ''}>${texto}</label>`;
  return opcion('automatico', 'Automático') + opcion('claro', 'Claro') + opcion('oscuro', 'Oscuro');
}

/** El formulario del modo, entero: el antiguo bloque «Tema» de la maqueta, con su `aria-labelledby`, su ayuda enlazada y su botón. */
function formularioDelModo(elegido: Tema): string {
  return (
    '<form class="bloque" method="post" action="/ajustes" aria-labelledby="titulo-modo">' +
    '<fieldset aria-describedby="ayuda-modo"><legend><h2 id="titulo-modo">Modo</h2></legend>' +
    `<div class="segmentos">${segmentos(elegido)}</div></fieldset>` +
    '<p class="texto-suave" id="ayuda-modo">Automático sigue el modo del sistema.</p>' +
    '<noscript><button class="boton boton--ancho" type="submit">Guardar el modo</button></noscript></form>'
  );
}

/** El formulario de la vibración, entero: con el campo oculto `vibracion=no` delante del interruptor. */
function formularioDeLaVibracion(encendida: boolean): string {
  return (
    '<form class="bloque" method="post" action="/ajustes" aria-labelledby="titulo-vibracion">' +
    '<h2 id="titulo-vibracion">Vibración</h2>' +
    '<input type="hidden" name="vibracion" value="no">' +
    '<div class="fila"><label for="vibracion">Vibrar al comprobar una respuesta</label>' +
    '<input class="interruptor" id="vibracion" name="vibracion" type="checkbox" role="switch" value="si" ' +
    `aria-describedby="ayuda-vibracion"${encendida ? ' checked' : ''}></div>` +
    '<p class="texto-suave" id="ayuda-vibracion">Un toque corto, el mismo con una respuesta correcta que con una incorrecta.</p>' +
    '<noscript><button class="boton boton--ancho" type="submit">Guardar la vibración</button></noscript></form>'
  );
}

describe('cuerpoDeAjustes (@PANT-3.1)', () => {
  const html = cuerpoDeAjustes({ tema: 'automatico', vibracion: true }, SIN_TEMAS_PERSONALES, {
    claudeCode: SIN_SESION,
    queEsEstaAplicacion: TEXTO_DEL_AVISO,
  });

  it('es el <main class="pantalla"> con el <h1>Ajustes</h1>, los bloques del tema, «Mis temas», el modo, la vibración, el de Claude Code y el del aviso, en ese orden (@PANT-4.1)', () => {
    expect(html).toBe(
      '<main class="pantalla"><h1>Ajustes</h1>' +
        `${cuerpoDelBloqueDelTema(SELECTOR_NUEVO)}${cuerpoDelBloqueDeMisTemas(SIN_TEMAS_PERSONALES)}${formularioDelModo('automatico')}${formularioDeLaVibracion(true)}${cuerpoDelBloqueClaudeCode(SIN_SESION)}${cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO)}</main>`,
    );
  });

  it('lleva un formulario POST por bloque, cada uno con su aria-labelledby al <h2>; el del tema envía a /ajustes/elegir-tema', () => {
    expect(html.match(/<form class="bloque" method="post" action="\/ajustes"/g)).toHaveLength(2);
    expect(html).toContain(
      '<form class="bloque" method="post" action="/ajustes/elegir-tema" aria-labelledby="titulo-tema-elegido"><fieldset',
    );
    expect(html).toContain(
      '<form class="bloque" method="post" action="/ajustes" aria-labelledby="titulo-modo"><fieldset',
    );
    expect(html).toContain(
      '<form class="bloque" method="post" action="/ajustes" aria-labelledby="titulo-vibracion"><h2 id="titulo-vibracion">',
    );
  });

  it('el bloque «Tema» va primero, detrás del título, y el «Modo» detrás de él', () => {
    expect(html.startsWith(`<main class="pantalla"><h1>Ajustes</h1>${cuerpoDelBloqueDelTema(SELECTOR_NUEVO)}`)).toBe(
      true,
    );
    expect(html.indexOf('id="titulo-tema-elegido"')).toBeLessThan(html.indexOf('id="titulo-modo"'));
  });

  it('pasa al bloque del tema el selector que recibe', () => {
    const selector = { ...SELECTOR_NUEVO, elegido: 'Prado' };
    expect(
      cuerpoDeAjustes(
        { tema: 'claro', vibracion: false },
        { selector },
        { claudeCode: SIN_SESION, queEsEstaAplicacion: TEXTO_DEL_AVISO },
      ),
    ).toContain(cuerpoDelBloqueDelTema(selector));
  });

  it('en el formulario del modo, el fieldset «Modo» lleva los tres modos en orden y su ayuda enlazada', () => {
    expect(html).toContain(
      '<fieldset aria-describedby="ayuda-modo"><legend><h2 id="titulo-modo">Modo</h2></legend><div class="segmentos">' +
        segmentos('automatico') +
        '</div></fieldset><p class="texto-suave" id="ayuda-modo">Automático sigue el modo del sistema.</p>',
    );
  });

  it('en el formulario de la vibración, el campo oculto vibracion=no va delante del interruptor', () => {
    const oculto = '<input type="hidden" name="vibracion" value="no">';
    const interruptor = '<input class="interruptor" id="vibracion" name="vibracion" type="checkbox"';
    expect(html).toContain(
      `${oculto}<div class="fila"><label for="vibracion">Vibrar al comprobar una respuesta</label>${interruptor}`,
    );
    expect(html.indexOf(oculto)).toBeLessThan(html.indexOf(interruptor));
    expect(html.match(/name="vibracion"/g)).toHaveLength(2);
  });

  it('el interruptor lleva value="si", role="switch" y su ayuda enlazada con aria-describedby', () => {
    expect(html).toContain(
      'type="checkbox" role="switch" value="si" aria-describedby="ayuda-vibracion" checked></div>' +
        '<p class="texto-suave" id="ayuda-vibracion">Un toque corto, el mismo con una respuesta correcta que con una incorrecta.</p>',
    );
  });

  it('el modo y la vibración acaban con su botón dentro de <noscript>: con JavaScript, el cliente guarda al cambiar; el del tema no', () => {
    expect(html).toContain(
      '<noscript><button class="boton boton--ancho" type="submit">Guardar el modo</button></noscript></form>',
    );
    expect(html).toContain(
      '<noscript><button class="boton boton--ancho" type="submit">Guardar la vibración</button></noscript></form><section',
    );
    expect(html.match(/<noscript>/g)).toHaveLength(2);
    expect(html).not.toContain('Guardar los ajustes');
    expect(html).not.toContain('Guardar el tema');
  });

  it('el bloque de Claude Code va detrás de los formularios del tema, el modo y la vibración, el último hijo del <main>', () => {
    expect(html.indexOf('<section class="bloque" id="claude-code"')).toBeGreaterThan(
      html.indexOf('id="titulo-vibracion"'),
    );
    expect(html).toContain(
      `${cuerpoDelBloqueClaudeCode(SIN_SESION)}${cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO)}</main>`,
    );
  });

  it('pasa al bloque la vista que recibe: con sesión iniciada y un inicio en marcha, es el bloque de esa vista', () => {
    const vista: VistaDeClaudeCode = {
      sesionIniciada: true,
      inicio: { enMarcha: true, enlace: 'https://claude.ai/x', pideCodigo: true },
      rechazoDelCodigo: 'motivo',
    };
    expect(
      cuerpoDeAjustes({ tema: 'claro', vibracion: false }, SIN_TEMAS_PERSONALES, {
        claudeCode: vista,
        queEsEstaAplicacion: TEXTO_DEL_AVISO,
      }),
    ).toContain(cuerpoDelBloqueClaudeCode(vista));
  });

  it.each(TEMAS)('con el modo %s marca solo ese', (tema) => {
    const delTema = cuerpoDeAjustes({ tema, vibracion: true }, SIN_TEMAS_PERSONALES, {
      claudeCode: SIN_SESION,
      queEsEstaAplicacion: TEXTO_DEL_AVISO,
    });
    expect(temasMarcados(delTema)).toEqual([tema]);
    expect(delTema).toContain(formularioDelModo(tema));
  });

  it('con la vibración apagada el interruptor no lleva checked, pero el campo oculto sigue', () => {
    const apagada = cuerpoDeAjustes({ tema: 'claro', vibracion: false }, SIN_TEMAS_PERSONALES, {
      claudeCode: SIN_SESION,
      queEsEstaAplicacion: TEXTO_DEL_AVISO,
    });
    expect(apagada).toContain(formularioDeLaVibracion(false));
    expect(apagada).toContain('role="switch" value="si" aria-describedby="ayuda-vibracion"></div>');
    expect(apagada).not.toContain('checked></div>');
    expect(apagada).toContain('<input type="hidden" name="vibracion" value="no">');
  });
});

describe('la pantalla Ajustes', () => {
  it('va en la ruta /ajustes', () => {
    expect(pantalla.ruta).toBe('/ajustes');
  });

  it('da la página con las preferencias de la aplicación y la pestaña Ajustes marcada (@PANT-3.1)', async () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.cambiarPreferencias({ tema: 'oscuro', vibracion: false });
    const resultado = await pantalla.pagina(peticion);
    expect(resultado).toStrictEqual({
      ok: true,
      valor: {
        titulo: 'Ajustes',
        cuerpo: cuerpoDeAjustes({ tema: 'oscuro', vibracion: false }, SIN_TEMAS_PERSONALES, {
          claudeCode: SIN_SESION,
          queEsEstaAplicacion: TEXTO_DEL_AVISO,
        }),
        pestana: 'ajustes',
      },
    });
  });

  it('sin preferencias guardadas muestra las de por defecto: tema automático y vibración encendida', async () => {
    const resultado = await pantalla.pagina(peticionEmparejada());
    expect(resultado.ok ? resultado.valor.cuerpo : '').toBe(
      cuerpoDeAjustes({ tema: 'automatico', vibracion: true }, SIN_TEMAS_PERSONALES, {
        claudeCode: SIN_SESION,
        queEsEstaAplicacion: TEXTO_DEL_AVISO,
      }),
    );
  });

  it('si la aplicación rechaza (dispositivo sin emparejar), devuelve el rechazo tal cual', async () => {
    expect(await pantalla.pagina(peticionSinEmparejar())).toMatchObject({ ok: false, causa: 'sin_emparejar' });
  });

  it('si la aplicación devuelve el modelo de otra pantalla, rechaza en vez de pintar Ajustes con él', async () => {
    const practica = {
      pantalla: 'practica',
      tema: TEMA_BASE,
      dominio: 'e',
      sesion: 'repaso',
      paso: { paso: 'sin_items' },
    } as const;
    expect(await pantalla.pagina(conModelo(peticionEmparejada(), practica))).toStrictEqual({
      ok: false,
      motivo: 'La aplicación no devolvió el modelo de Ajustes.',
    });
  });
});

describe('la acción POST /ajustes (@PANT-3.2)', () => {
  /** Envía el formulario a la acción de `/ajustes` y devuelve la ruta a la que redirige. */
  function enviar(peticion: PeticionDePantalla, formulario: string): string {
    const accion = pantalla.acciones?.['/ajustes'];
    if (accion === undefined) {
      throw new Error('Ajustes no tiene la acción /ajustes');
    }
    const ruta = accion({ ...peticion, parametros: new URLSearchParams(formulario) });
    if (typeof ruta !== 'string') {
      throw new Error('La acción de Ajustes es síncrona');
    }
    return ruta;
  }

  /** Parte de unas preferencias guardadas, envía el formulario y devuelve las preferencias que quedan. */
  function preferenciasTras(inicial: Preferencias, formulario: string): Preferencias {
    const peticion = peticionEmparejada();
    peticion.aplicacion.cambiarPreferencias(inicial);
    expect(enviar(peticion, formulario)).toBe('/ajustes');
    return peticion.aplicacion.consultarPreferencias();
  }

  it('esta es la acción de las preferencias; luego la del tema, las tres de «Mis temas» y las tres del inicio de sesión de Claude Code', () => {
    expect(Object.keys(pantalla.acciones ?? {})).toEqual([
      '/ajustes',
      '/ajustes/elegir-tema',
      '/temas/renombrar',
      '/temas/borrar',
      '/temas/importar',
      '/ajustes/iniciar-sesion',
      '/ajustes/enviar-codigo',
      '/ajustes/cancelar-sesion',
    ]);
  });

  describe('el formulario del tema: solo trae tema', () => {
    it.each(TEMAS)('guarda el tema %s y redirige a /ajustes', (tema) => {
      expect(preferenciasTras({ tema: 'automatico', vibracion: true }, `tema=${tema}`).tema).toBe(tema);
    });

    it.each([true, false])('no toca la vibración, que estaba en %s', (vibracion) => {
      expect(preferenciasTras({ tema: 'oscuro', vibracion }, 'tema=claro')).toEqual({ tema: 'claro', vibracion });
    });

    it.each(['rojo', '', 'OSCURO', 'oscuro '])('un tema inválido (%j) no cambia nada', (tema) => {
      const inicial: Preferencias = { tema: 'claro', vibracion: false };
      expect(preferenciasTras(inicial, new URLSearchParams({ tema }).toString())).toEqual(inicial);
    });
  });

  describe('el formulario de la vibración: solo trae vibracion', () => {
    it('con solo el campo oculto (vibracion=no, el interruptor apagado) la vibración queda apagada', () => {
      expect(preferenciasTras({ tema: 'oscuro', vibracion: true }, 'vibracion=no')).toEqual({
        tema: 'oscuro',
        vibracion: false,
      });
    });

    it('con el campo oculto y el interruptor (vibracion=no&vibracion=si) la vibración queda encendida', () => {
      expect(preferenciasTras({ tema: 'oscuro', vibracion: false }, 'vibracion=no&vibracion=si')).toEqual({
        tema: 'oscuro',
        vibracion: true,
      });
    });

    it.each(['vibracion=si', 'vibracion=si&vibracion=no'])(
      'con algún vibracion=si (%s) la vibración queda encendida, en el orden que lleguen',
      (formulario) => {
        expect(preferenciasTras({ tema: 'claro', vibracion: false }, formulario).vibracion).toBe(true);
      },
    );

    it.each(['vibracion=', 'vibracion=SI', 'vibracion=true', 'vibracion=no&vibracion='])(
      'sin ningún vibracion=si (%s) la vibración queda apagada',
      (formulario) => {
        expect(preferenciasTras({ tema: 'claro', vibracion: true }, formulario).vibracion).toBe(false);
      },
    );
  });

  describe('cada campo se guarda por su cuenta', () => {
    it('un tema inválido no impide guardar la vibración que traiga el mismo formulario', () => {
      expect(preferenciasTras({ tema: 'claro', vibracion: true }, 'tema=rojo&vibracion=no')).toEqual({
        tema: 'claro',
        vibracion: false,
      });
    });

    it('un formulario con los dos campos válidos guarda los dos', () => {
      expect(preferenciasTras({ tema: 'automatico', vibracion: true }, 'tema=oscuro&vibracion=no')).toEqual({
        tema: 'oscuro',
        vibracion: false,
      });
    });

    it.each([
      ['sin nada', ''],
      ['con un campo que no es de Ajustes', 'otro=si'],
      ['con un tema inválido y nada más', 'tema=rojo'],
    ])('un formulario %s deja las preferencias como estaban y redirige a /ajustes', (_caso, formulario) => {
      const inicial: Preferencias = { tema: 'oscuro', vibracion: false };
      expect(preferenciasTras(inicial, formulario)).toEqual(inicial);
    });

    it('sin preferencias guardadas, un formulario sin nada deja las de por defecto', () => {
      const peticion = peticionEmparejada();
      expect(enviar(peticion, '')).toBe('/ajustes');
      expect(peticion.aplicacion.consultarPreferencias()).toEqual({ tema: 'automatico', vibracion: true });
    });
  });
});
