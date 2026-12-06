import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../../src/aplicacion/comun/aplicacion.ts';
import type { ClaudeCode, EventoInicioSesion } from '../../../../../src/aplicacion/comun/puertos.ts';
import { rechazar, rechazarElCampo } from '../../../../../src/aplicacion/comun/resultado.ts';
import { rechazoDelCodigoDe } from '../../../../../src/interfaz/pantallas/ajustes/rechazo-del-codigo.ts';
import { pantalla } from '../../../../../src/interfaz/pantallas/pant-ajustes.ts';
import type { PeticionDePantalla } from '../../../../../src/interfaz/render/pantalla-web.ts';
import { dependenciasDePrueba } from '../../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../../aplicacion/comun/ficheros-en-memoria.ts';
import {
  PARAMETROS_DE_PRUEBA,
  conCasos,
  conFormulario,
  emparejarOtroMovil,
  enviarAccion,
} from '../peticion-de-prueba.ts';

// El bloque «Claude Code» dentro de la pantalla Ajustes, con la aplicación de verdad y un Claude Code de mentira
// (MATE-8.1 a MATE-8.7): lo que lee la página y adónde redirigen las tres acciones.

const INICIAR = '/ajustes/iniciar-sesion';
const ENVIAR = '/ajustes/enviar-codigo';
const CANCELAR = '/ajustes/cancelar-sesion';
const ENLACE = 'https://claude.ai/oauth/authorize?code=true';
const VACIO = 'Escribe el código para continuar.';

/** El Claude Code de mentira: anota lo que recibe y deja emitir eventos del proceso. */
interface Falso {
  readonly claudeCode: ClaudeCode;
  readonly codigos: string[];
  cortes: number;
  lanzados: number;
  emitir(evento: EventoInicioSesion): void;
}

function claudeCodeFalso(estado: { readonly iniciada: boolean; readonly cuenta?: string }): Falso {
  let alRecibir: (evento: EventoInicioSesion) => void = () => undefined;
  const falso: Falso = {
    codigos: [],
    cortes: 0,
    lanzados: 0,
    emitir: (evento) => {
      alRecibir(evento);
    },
    claudeCode: {
      estado: () => Promise.resolve(estado),
      iniciarSesion: (receptor) => {
        alRecibir = receptor;
        falso.lanzados += 1;
        return {
          enviar: (codigo) => falso.codigos.push(codigo),
          cortar: () => (falso.cortes += 1),
        };
      },
    },
  };
  return falso;
}

/** Una petición de Ajustes con la aplicación de verdad y este Claude Code, en un móvil emparejado. */
function peticionCon(falso: Falso): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  const aplicacion = crearAplicacion({
    ...dependenciasDePrueba(ficheros, () => PARAMETROS_DE_PRUEBA),
    claudeCode: falso.claudeCode,
  });
  return { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams() };
}

/** El cuerpo de la página de Ajustes; falla si la pantalla rechaza. */
async function cuerpoDe(peticion: PeticionDePantalla): Promise<string> {
  const pagina = await pantalla.pagina(peticion);
  if (!pagina.ok) {
    throw new Error(pagina.motivo);
  }
  return pagina.valor.cuerpo;
}

/** Envía un código por la acción de enviar y devuelve adónde redirige. */
async function enviarCodigo(peticion: PeticionDePantalla, campos: Record<string, string>): Promise<string> {
  return await enviarAccion(pantalla, ENVIAR, conFormulario(peticion, campos));
}

/** Inicia sesión y deja el inicio pidiendo el código, con el enlace ya recibido. */
async function iniciarPidiendoCodigo(falso: Falso, peticion: PeticionDePantalla): Promise<void> {
  await enviarAccion(pantalla, INICIAR, peticion);
  falso.emitir({ tipo: 'salida', texto: `Abre ${ENLACE} para continuar` });
  falso.emitir({ tipo: 'pide_codigo' });
}

describe('la página de Ajustes lee el estado de Claude Code (@MATE-8.1)', () => {
  it('sin sesión y sin inicio: «Sin sesión iniciada», el botón de iniciar y sin sondear', async () => {
    const cuerpo = await cuerpoDe(peticionCon(claudeCodeFalso({ iniciada: false })));
    expect(cuerpo).toContain('<span class="marca">Sin sesión iniciada</span>');
    expect(cuerpo).toContain('action="/ajustes/iniciar-sesion"');
    expect(cuerpo).toContain('Iniciar sesión en Claude Code</button>');
    expect(cuerpo).not.toContain('data-sondear');
  });

  it('con sesión iniciada: «Sesión iniciada» y sin botón de iniciar', async () => {
    const cuerpo = await cuerpoDe(peticionCon(claudeCodeFalso({ iniciada: true })));
    expect(cuerpo).toContain('<span class="marca">Sesión iniciada</span>');
    expect(cuerpo).not.toContain('Iniciar sesión en Claude Code');
    expect(cuerpo).not.toContain('Sin sesión iniciada');
  });

  it('con el inicio en marcha: sondea, enseña «Esperando el enlace del PC…» y «Cancelar», sin botón de iniciar', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await enviarAccion(pantalla, INICIAR, peticion);
    const cuerpo = await cuerpoDe(peticion);
    expect(cuerpo).toContain('id="claude-code" role="status" aria-labelledby="titulo-claude" data-sondear>');
    expect(cuerpo).toContain('<p>Esperando el enlace del PC…</p>');
    expect(cuerpo).toContain('action="/ajustes/cancelar-sesion"');
    expect(cuerpo).not.toContain('Iniciar sesión en Claude Code');
    expect(cuerpo).not.toContain('name="codigo"');
  });

  it('con el enlace y el código pedido: el enlace como enlace y la casilla «Código»', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await iniciarPidiendoCodigo(falso, peticion);
    const cuerpo = await cuerpoDe(peticion);
    expect(cuerpo).toContain(`<a href="${ENLACE}" rel="noopener" target="_blank">${ENLACE}</a>`);
    expect(cuerpo).toContain('<label for="codigo">Código</label>');
    expect(cuerpo).toContain('action="/ajustes/enviar-codigo"');
    expect(cuerpo).not.toContain('aria-invalid');
  });

  it('si Claude Code termina, el inicio se para: el bloque vuelve al botón y deja de sondear', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await iniciarPidiendoCodigo(falso, peticion);
    falso.emitir({ tipo: 'terminado', exito: false });
    const cuerpo = await cuerpoDe(peticion);
    expect(cuerpo).not.toContain('data-sondear');
    expect(cuerpo).toContain('Iniciar sesión en Claude Code</button>');
  });

  it('si consultarAjustes rechaza, la página es ese rechazo', async () => {
    const peticion = conCasos(peticionCon(claudeCodeFalso({ iniciada: false })), {
      consultarAjustes: () => Promise.resolve(rechazar('sin ajustes')),
    });
    expect(await pantalla.pagina(peticion)).toStrictEqual({ ok: false, motivo: 'sin ajustes' });
  });

  it('si consultarInicioSesion rechaza, la página es ese rechazo', async () => {
    const peticion = conCasos(peticionCon(claudeCodeFalso({ iniciada: false })), {
      consultarInicioSesion: () => Promise.resolve(rechazar('sin inicio')),
    });
    expect(await pantalla.pagina(peticion)).toStrictEqual({ ok: false, motivo: 'sin inicio' });
  });
});

describe('el bloque no enseña ninguna cuenta ni token (@MATE-8.5, @MATE-8.7)', () => {
  it('ni la cuenta de la sesión ni el resto de lo que escribe el proceso llegan a la página', async () => {
    const falso = claudeCodeFalso({ iniciada: true, cuenta: 'ana@ejemplo.es' });
    const peticion = peticionCon(falso);
    await enviarAccion(pantalla, INICIAR, peticion);
    falso.emitir({ tipo: 'salida', texto: 'Sesión de ana@ejemplo.es con sk-prueba-0000, sigue aquí' });
    falso.emitir({ tipo: 'salida', texto: `Abre ${ENLACE}.` });
    const cuerpo = await cuerpoDe(peticion);
    expect(cuerpo).toContain(`href="${ENLACE}"`);
    expect(cuerpo).not.toContain('sk-prueba-0000');
    expect(cuerpo).not.toContain('ana@ejemplo.es');
  });
});

describe('las acciones del inicio de sesión (@MATE-8.1)', () => {
  it('iniciar lanza el inicio una vez y redirige a /ajustes', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    expect(await enviarAccion(pantalla, INICIAR, peticionCon(falso))).toBe('/ajustes');
    expect(falso.lanzados).toBe(1);
  });

  it('cancelar corta el proceso, redirige a /ajustes y el bloque vuelve a ofrecer el inicio (@MATE-8.4)', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await enviarAccion(pantalla, INICIAR, peticion);
    expect(await enviarAccion(pantalla, CANCELAR, peticion)).toBe('/ajustes');
    expect(falso.cortes).toBe(1);
    expect(await cuerpoDe(peticion)).toContain('Iniciar sesión en Claude Code</button>');
  });
});

describe('enviar el código (@MATE-8.2, @MATE-8.6)', () => {
  it('pasa el código tal cual al proceso y redirige a /ajustes sin guardarlo ni pintarlo', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await iniciarPidiendoCodigo(falso, peticion);
    expect(await enviarCodigo(peticion, { codigo: ' ABC-123 ' })).toBe('/ajustes');
    expect(falso.codigos).toEqual([' ABC-123 ']);
    expect(rechazoDelCodigoDe(peticion.aplicacion)).toBeUndefined();
    const cuerpo = await cuerpoDe(peticion);
    expect(cuerpo).not.toContain('ABC-123');
    // Otros controles de la página llevan `value`; el del código, no.
    expect(cuerpo).not.toMatch(/id="codigo"[^>]*value=/u);
  });

  it.each([
    ['sin el campo', {}],
    ['vacío', { codigo: '' }],
    ['solo espacios', { codigo: '   ' }],
  ])(
    'un código %s lo rechaza la aplicación: redirige a #error-codigo y el motivo sale en la página',
    async (_c, campos) => {
      const falso = claudeCodeFalso({ iniciada: false });
      const peticion = peticionCon(falso);
      await iniciarPidiendoCodigo(falso, peticion);
      expect(await enviarCodigo(peticion, campos)).toBe('/ajustes#error-codigo');
      expect(falso.codigos).toEqual([]);
      expect(rechazoDelCodigoDe(peticion.aplicacion)).toBe(VACIO);
      const cuerpo = await cuerpoDe(peticion);
      expect(cuerpo).toContain(`<p class="campo__error" id="error-codigo" role="alert" tabindex="-1">${VACIO}</p>`);
      expect(cuerpo).toContain('aria-invalid="true" aria-describedby="error-codigo"');
      expect(cuerpo).toContain('<div class="campo campo--error">');
    },
  );

  it('el motivo no se gasta al leer la página: el cliente la pide una y otra vez mientras sondea', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await iniciarPidiendoCodigo(falso, peticion);
    await enviarCodigo(peticion, { codigo: '' });
    expect(await cuerpoDe(peticion)).toContain(VACIO);
    expect(await cuerpoDe(peticion)).toContain(VACIO);
  });

  it('otro código aceptado quita el motivo de la página siguiente', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await iniciarPidiendoCodigo(falso, peticion);
    await enviarCodigo(peticion, { codigo: '' });
    expect(await enviarCodigo(peticion, { codigo: 'bueno' })).toBe('/ajustes');
    expect(rechazoDelCodigoDe(peticion.aplicacion)).toBeUndefined();
    const cuerpo = await cuerpoDe(peticion);
    expect(cuerpo).not.toContain(VACIO);
    expect(cuerpo).not.toContain('aria-invalid');
  });

  it('el motivo apuntado es el que da la aplicación, y no el texto de la pantalla', async () => {
    const peticion = conCasos(peticionCon(claudeCodeFalso({ iniciada: false })), {
      enviarCodigo: () => Promise.resolve(rechazarElCampo('codigo', 'Otro motivo')),
    });
    expect(await enviarCodigo(peticion, { codigo: 'x' })).toBe('/ajustes#error-codigo');
    expect(rechazoDelCodigoDe(peticion.aplicacion)).toBe('Otro motivo');
  });

  it.each([
    ['sin campo', rechazar('No hay un inicio de sesión en marcha.')],
    ['con otro campo', rechazarElCampo('otro', 'Motivo de otro campo')],
  ])('un rechazo %s no apunta nada y redirige a /ajustes', async (_c, rechazo) => {
    const peticion = conCasos(peticionCon(claudeCodeFalso({ iniciada: false })), {
      enviarCodigo: () => Promise.resolve(rechazo),
    });
    expect(await enviarCodigo(peticion, { codigo: 'x' })).toBe('/ajustes');
    expect(rechazoDelCodigoDe(peticion.aplicacion)).toBeUndefined();
  });

  it('un rechazo que no es del código no quita el motivo que ya había', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const base = peticionCon(falso);
    // Con la misma aplicación para las dos acciones: el motivo se apunta por aplicación. El código `x` lo rechaza de otra manera.
    const peticion = conCasos(base, {
      enviarCodigo: (envio) =>
        envio.codigo === 'x' ? Promise.resolve(rechazar('otra cosa')) : base.aplicacion.enviarCodigo(envio),
    });
    await iniciarPidiendoCodigo(falso, peticion);
    await enviarCodigo(peticion, { codigo: '' });
    await enviarCodigo(peticion, { codigo: 'x' });
    expect(rechazoDelCodigoDe(peticion.aplicacion)).toBe(VACIO);
  });
});

describe('iniciar y cancelar quitan el motivo apuntado (@MATE-8.6)', () => {
  it.each([
    ['iniciar', INICIAR],
    ['cancelar', CANCELAR],
  ])('%s deja la aplicación sin motivo', async (_c, ruta) => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await iniciarPidiendoCodigo(falso, peticion);
    await enviarCodigo(peticion, { codigo: '' });
    expect(rechazoDelCodigoDe(peticion.aplicacion)).toBe(VACIO);
    expect(await enviarAccion(pantalla, ruta, peticion)).toBe('/ajustes');
    expect(rechazoDelCodigoDe(peticion.aplicacion)).toBeUndefined();
  });

  it('un inicio nuevo pide el código otra vez sin el motivo del anterior', async () => {
    const falso = claudeCodeFalso({ iniciada: false });
    const peticion = peticionCon(falso);
    await iniciarPidiendoCodigo(falso, peticion);
    await enviarCodigo(peticion, { codigo: '' });
    await iniciarPidiendoCodigo(falso, peticion);
    const cuerpo = await cuerpoDe(peticion);
    expect(cuerpo).toContain('name="codigo"');
    expect(cuerpo).not.toContain(VACIO);
  });
});
