import { describe, expect, it } from 'vitest';
import { abrirAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso, guardarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import type { Ficheros } from '../../../../src/aplicacion/comun/puertos.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/pant-practica.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import { AHORA, dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, mesaDe, objetivo, problema } from '../../aplicacion/comun/revision-fabricas.ts';
import { DOMINIO_DE_PRUEBA, PARAMETROS_DE_PRUEBA, emparejarOtroMovil } from './peticion-de-prueba.ts';
import { cuerpoDe, enviar, responderYDeclarar, RUTA_DE_LA_PRACTICA } from './practica-de-prueba.ts';

// La autoexplicación de la instrucción en la Sesión de práctica (AYUD-6.2, AYUD-6.8), con la aplicación de verdad: la
// página del paso, la acción que recoge lo escrito, el aviso del texto en blanco y el diagrama de la instrucción.

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';
const AUTOEXPLICACION = '/practica/autoexplicacion';
const DIAGRAMA = '/practica/diagrama';
const AVISO_EN_BLANCO = `${RUTA_DE_LA_PRACTICA}&aviso=en-blanco`;
const TEXTO_DEL_AVISO = 'Escribe algo con tus palabras para seguir.';
const CAMPOS = { dominio: DOMINIO_DE_PRUEBA, objetivo: 'O1', texto: '  Porque la energía se conserva.\n' };
const PARAMETROS = { ...PARAMETROS_DE_PRUEBA, numero_prepreguntas: { valor: 0 } };

interface Entorno {
  readonly base: PeticionDePantalla;
  readonly ficheros: Ficheros;
}

/**
 * La persona en la `fase` dada, ya con su práctica empezada: la sesión de O1 pone la instrucción, la autoexplicación (si
 * la fase la pide) y el ejemplo. Se escribe el progreso a mano y se abre la aplicación sobre él, porque el diagnóstico
 * de las pruebas solo deja a la persona en novato o con todo dominado. En las fases con exploración, el primer problema
 * sale antes de la instrucción (AYUD-8): se responde aquí para que la sesión quede donde empieza lo que se prueba. Con
 * `instruccionEstudiada` (lo habitual) la persona ya ha estudiado la instrucción, así que lo siguiente es lo que se prueba.
 */
function entornoEn(fase: Fase, instruccionConDiagrama = false, instruccionEstudiada = true): Entorno {
  const { ficheros } = ficherosEnMemoria();
  const delObjetivo = { ...objetivo('O1', [ejemplo('E1')]), ...(instruccionConDiagrama ? { diagrama: SVG } : {}) };
  const items = [problema('P1'), problema('P2')];
  escribirMesa(ficheros, mesaDe({}, { objetivos: [delObjetivo], items }), DOMINIO_DE_PRUEBA);
  const persona = new EstadoPersona();
  persona.estadoDe(DOMINIO_DE_PRUEBA).avance.cambiarFase(AHORA, fase);
  guardarProgreso(ficheros, persona);
  const abierta = abrirAplicacion(dependenciasDePrueba(ficheros, () => PARAMETROS));
  if (!abierta.ok) throw new Error(`No se abrió la aplicación de prueba: ${abierta.motivo}`);
  const aplicacion = abierta.valor;
  const base = { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams() };
  enviar(base, '/practica/empezar', { dominio: DOMINIO_DE_PRUEBA });
  if (fase !== 'novato') responderYDeclarar(base, 'P1', 'a');
  if (instruccionEstudiada)
    enviar(base, '/practica/instruccion-estudiada', { dominio: DOMINIO_DE_PRUEBA, objetivo: 'O1' });
  return { base, ficheros };
}

/** Lo que hay guardado en el progreso de `ficheros`: se vuelve a leer del disco, como lo haría un reinicio. */
function autoexplicacionesGuardadas({ ficheros }: Entorno): readonly { objetivo: string; texto: string }[] {
  const persona = cargarProgreso(ficheros);
  if (!persona.ok) throw new Error(`No se pudo leer el progreso: ${persona.motivo}`);
  return persona.valor
    .estadoDe(DOMINIO_DE_PRUEBA)
    .autoexplicaciones.todas.map(({ objetivo: delObjetivo, texto }) => ({ objetivo: delObjetivo, texto }));
}

/** Los campos del formulario sin uno de ellos, como lo envía un formulario roto o viejo. */
function sin(campo: keyof typeof CAMPOS): Record<string, string> {
  return Object.fromEntries(Object.entries(CAMPOS).filter(([nombre]) => nombre !== campo));
}

const FASES_QUE_LA_PIDEN: readonly Fase[] = ['intermedio', 'avanzado_experto'];

describe('la página del paso autoexplicación', () => {
  it.each(FASES_QUE_LA_PIDEN)(
    '@AYUD-6.2 en la fase %s, con la instrucción estudiada, es el formulario con la instrucción entera',
    (fase) => {
      const html = cuerpoDe(entornoEn(fase).base);
      expect(html).toContain('action="/practica/autoexplicacion"');
      expect(html).toContain('Instrucción de O1');
      expect(html).toContain('name="texto"');
      expect(html).toContain('<input type="hidden" name="objetivo" value="O1">');
      expect(html).not.toContain('role="alert"');
    },
  );

  it('sin estudiar la instrucción, la primera pantalla sigue siendo la instrucción', () => {
    const html = cuerpoDe(entornoEn('intermedio', false, false).base);
    expect(html).toContain('action="/practica/instruccion-estudiada"');
    expect(html).not.toContain('action="/practica/autoexplicacion"');
  });

  it('en la fase novato no hay autoexplicación: tras la instrucción viene el ejemplo', () => {
    const html = cuerpoDe(entornoEn('novato').base);
    expect(html).not.toContain('action="/practica/autoexplicacion"');
    expect(html).toContain('action="/practica/ejemplo-estudiado"');
  });
});

describe('el aviso del texto en blanco', () => {
  const consulta = (aviso: string): string => `dominio=${DOMINIO_DE_PRUEBA}${aviso}`;

  it('@AYUD-6.8 con `aviso=en-blanco` la página lleva el aviso con `role="alert"`', () => {
    const html = cuerpoDe(entornoEn('intermedio').base, consulta('&aviso=en-blanco'));
    expect(html).toContain('role="alert"');
    expect(html).toContain(TEXTO_DEL_AVISO);
  });

  it.each(['', '&aviso=otro', '&aviso='])('con «%s» en la consulta no lleva aviso', (aviso) => {
    const html = cuerpoDe(entornoEn('intermedio').base, consulta(aviso));
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain(TEXTO_DEL_AVISO);
  });
});

describe('POST /practica/autoexplicacion con un texto válido', () => {
  it('@AYUD-6.8 redirige a la práctica y la página siguiente ya no la pide', () => {
    const { base } = entornoEn('intermedio');
    expect(enviar(base, AUTOEXPLICACION, CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    const html = cuerpoDe(base);
    expect(html).not.toContain('action="/practica/autoexplicacion"');
    expect(html).toContain('action="/practica/ejemplo-estudiado"');
  });

  it('@AYUD-6.3 guarda el objetivo y el texto tal cual, sin recortar', () => {
    const entorno = entornoEn('avanzado_experto');
    enviar(entorno.base, AUTOEXPLICACION, CAMPOS);
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([{ objetivo: 'O1', texto: CAMPOS.texto }]);
  });
});

describe('POST /practica/autoexplicacion con un texto en blanco', () => {
  it.each([
    ['vacío', ''],
    ['de solo espacios', ' \t\n  '],
  ])('@AYUD-6.8 un texto %s redirige con `&aviso=en-blanco` y no guarda nada', (_cual, texto) => {
    const entorno = entornoEn('intermedio');
    expect(enviar(entorno.base, AUTOEXPLICACION, { ...CAMPOS, texto })).toBe(AVISO_EN_BLANCO);
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([]);
    expect(cuerpoDe(entorno.base)).toContain('action="/practica/autoexplicacion"');
  });

  it('sin el campo `texto` también es un texto en blanco', () => {
    const sinTexto = sin('texto');
    const entorno = entornoEn('intermedio');
    expect(enviar(entorno.base, AUTOEXPLICACION, sinTexto)).toBe(AVISO_EN_BLANCO);
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([]);
  });
});

describe('POST /practica/autoexplicacion que no corresponde al paso', () => {
  it.each<[string, Record<string, string>]>([
    ['de otro objetivo', { objetivo: 'O9' }],
    ['sin objetivo', { objetivo: '' }],
  ])('un formulario %s redirige sin aviso y no guarda nada', (_cual, campos) => {
    const entorno = entornoEn('intermedio');
    expect(enviar(entorno.base, AUTOEXPLICACION, { ...CAMPOS, ...campos })).toBe(RUTA_DE_LA_PRACTICA);
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([]);
    expect(cuerpoDe(entorno.base)).toContain('action="/practica/autoexplicacion"');
  });

  it('un formulario sin el campo `objetivo` redirige sin aviso y no guarda nada', () => {
    const sinObjetivo = sin('objetivo');
    const entorno = entornoEn('intermedio');
    expect(enviar(entorno.base, AUTOEXPLICACION, sinObjetivo)).toBe(RUTA_DE_LA_PRACTICA);
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([]);
  });

  it('con la autoexplicación ya escrita, enviarla otra vez redirige sin aviso y no guarda una segunda', () => {
    const entorno = entornoEn('intermedio');
    enviar(entorno.base, AUTOEXPLICACION, CAMPOS);
    expect(enviar(entorno.base, AUTOEXPLICACION, { ...CAMPOS, texto: 'Otra vez' })).toBe(RUTA_DE_LA_PRACTICA);
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([{ objetivo: 'O1', texto: CAMPOS.texto }]);
  });

  it('@AYUD-6.1 en la fase novato, que no la pide, redirige sin aviso y no guarda nada', () => {
    const entorno = entornoEn('novato');
    expect(enviar(entorno.base, AUTOEXPLICACION, CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([]);
  });

  it('un dominio que la aplicación no abre redirige a su ruta sin aviso y no guarda nada', () => {
    const entorno = entornoEn('intermedio');
    expect(enviar(entorno.base, AUTOEXPLICACION, { ...CAMPOS, dominio: 'no_existe' })).toBe(
      '/practica?dominio=no_existe',
    );
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([]);
  });

  it('sin `dominio` en el formulario, redirige a Hoy y no guarda nada', () => {
    const sinDominio = sin('dominio');
    const entorno = entornoEn('intermedio');
    expect(enviar(entorno.base, AUTOEXPLICACION, sinDominio)).toBe('/');
    expect(autoexplicacionesGuardadas(entorno)).toStrictEqual([]);
  });
});

describe('el diagrama de la instrucción durante la autoexplicación', () => {
  it('la página del paso lleva la imagen y `GET /practica/diagrama?pieza=instruccion` da el SVG', () => {
    const { base } = entornoEn('intermedio', true);
    expect(cuerpoDe(base)).toContain(`src="${DIAGRAMA}?dominio=${DOMINIO_DE_PRUEBA}&amp;pieza=instruccion"`);
    const parametros = new URLSearchParams({ dominio: DOMINIO_DE_PRUEBA, pieza: 'instruccion' });
    const respuesta = pantalla.recursos?.[DIAGRAMA]?.({ ...base, parametros });
    expect(respuesta?.ok && respuesta.valor).toStrictEqual({ tipo: 'image/svg+xml', cuerpo: SVG });
  });

  it('con la autoexplicación ya escrita, la página del ejemplo no lleva el diagrama de la instrucción', () => {
    const { base } = entornoEn('intermedio', true);
    enviar(base, AUTOEXPLICACION, CAMPOS);
    expect(cuerpoDe(base)).not.toContain('pieza=instruccion');
  });
});
