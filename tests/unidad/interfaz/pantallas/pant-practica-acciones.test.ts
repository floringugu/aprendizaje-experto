import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { conCasos, DOMINIO_DE_PRUEBA, peticionEmparejada } from './peticion-de-prueba.ts';
import {
  cerrarElDiagnostico,
  cuerpoDe,
  enviar,
  estudiarLaInstruccion,
  itemActual,
  pedir,
  responderYDeclarar,
  RUTA_DE_LA_PRACTICA,
  RUTA_DEL_FEEDBACK,
} from './practica-de-prueba.ts';

// Las acciones POST de la Sesión de práctica (PANT, `pant-pantallas`), con la aplicación de verdad: qué hace cada
// una con el formulario que recibe y adónde redirige. Un dominio nuevo empieza en el diagnóstico (DIAG-1.1): sus
// ítems son I1 e I2, y la práctica, ya cerrado el diagnóstico, presenta I1, I2 y los reintentos de los que fallen.

const CAMPOS = { dominio: DOMINIO_DE_PRUEBA };
const RESPONDER = '/practica/responder';
const CONFIANZA = '/practica/confianza';
const MARCA = '<span class="opcion__marca" aria-hidden="true"></span>';

/** La pregunta ya respondida con `opcion` como elegida, que es como la pinta el paso de la confianza. */
const elegida = (opcion: string): string => `<div class="opcion opcion--elegida">${MARCA}${opcion}<span`;

describe('las acciones sin dominio', () => {
  it.each(['/practica/empezar', RESPONDER, CONFIANZA, '/practica/terminar-diagnostico'])(
    '%s redirige a Hoy y no cambia nada',
    (ruta) => {
      const base = peticionEmparejada();
      const antes = cuerpoDe(base);
      expect(enviar(base, ruta, { item: 'I1', respuesta: 'a', confianza: '50' })).toBe('/');
      expect(cuerpoDe(base)).toBe(antes);
    },
  );
});

describe('/practica/empezar y el bucle semanal (BUCL-1)', () => {
  const abriendo = (bucleEnCurso: boolean) =>
    conCasos(peticionEmparejada(), {
      abrirSesion: () => aceptar({ bucles: 0, proximoBucle: new Date(0), bucleEnCurso }),
    });

  it('con un bucle en curso redirige a su entrada, con el dominio codificado, y no empieza la sesión', () => {
    const base = abriendo(true);
    cerrarElDiagnostico(base, 'b');
    expect(enviar(base, '/practica/empezar', { dominio: 'a b&c' })).toBe('/bucle?dominio=a%20b%26c&entrada=1');
    expect(enviar(base, '/practica/empezar', CAMPOS)).toBe(`/bucle?dominio=${DOMINIO_DE_PRUEBA}&entrada=1`);
    expect(cuerpoDe(base)).toContain('<a class="boton boton--ancho" href="/">Volver a Hoy</a>');
  });

  it('sin bucle en curso empieza la práctica como siempre', () => {
    const base = abriendo(false);
    cerrarElDiagnostico(base, 'b');
    expect(enviar(base, '/practica/empezar', CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('<h1 class="titulo-barra">Sesión de práctica</h1>');
  });

  it('si abrir la sesión rechaza, sigue con la práctica', () => {
    const base = conCasos(peticionEmparejada(), { abrirSesion: () => rechazar('No se pudo abrir.') });
    cerrarElDiagnostico(base, 'b');
    expect(enviar(base, '/practica/empezar', CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('<h1 class="titulo-barra">Sesión de práctica</h1>');
  });
});

describe('/practica/empezar', () => {
  it('con el diagnóstico pendiente no empieza ninguna sesión: la página sigue siendo la del diagnóstico', () => {
    const base = peticionEmparejada();
    expect(enviar(base, '/practica/empezar', CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('<h1 class="titulo-barra">Diagnóstico</h1>');
    expect(itemActual(base)).toBe('I1');
  });

  it('con el diagnóstico cerrado y un objetivo por trabajar, empieza una sesión de práctica de él', () => {
    const base = peticionEmparejada();
    cerrarElDiagnostico(base, 'b');
    expect(cuerpoDe(base)).toContain('<a class="boton boton--ancho" href="/">Volver a Hoy</a>');
    expect(enviar(base, '/practica/empezar', CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('<h1 class="titulo-barra">Sesión de práctica</h1>');
    // Un objetivo sin practicar empieza por su instrucción, y hasta estudiarla no hay ítem (AYUD-4).
    expect(itemActual(base)).toBeUndefined();
    expect(cuerpoDe(base)).toContain('action="/practica/instruccion-estudiada"');
    estudiarLaInstruccion(base);
    expect(itemActual(base)).toBe('I1');
  });

  it('con todos los objetivos dominados no hay objetivo que trabajar: no empieza nada y la práctica no tiene ítems', () => {
    const base = peticionEmparejada();
    cerrarElDiagnostico(base, 'a');
    expect(enviar(base, '/practica/empezar', CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    expect(itemActual(base)).toBeUndefined();
    expect(cuerpoDe(base)).toContain('<p>No hay preguntas pendientes ahora.</p>');
  });

  it('codifica el dominio en la ruta y, si la aplicación no lo conoce, no hace nada más', () => {
    const base = peticionEmparejada();
    expect(enviar(base, '/practica/empezar', { dominio: 'a b&c' })).toBe('/practica?dominio=a%20b%26c');
    expect(pedir(base, 'dominio=a b&c').ok).toBe(false);
  });
});

describe('/practica/terminar-diagnostico', () => {
  it('cierra el diagnóstico, y con él la fase pasa de «diagnostico» a la siguiente, y redirige a Hoy', () => {
    const base = peticionEmparejada();
    const faseDelDominio = () => {
      const progreso = base.aplicacion.consultarProgreso(CAMPOS);
      return progreso.ok ? progreso.valor.fase : undefined;
    };
    responderYDeclarar(base, 'I1', 'a');
    responderYDeclarar(base, 'I2', 'a');
    expect(faseDelDominio()).toBe('diagnostico');
    expect(enviar(base, '/practica/terminar-diagnostico', CAMPOS)).toBe('/');
    expect(faseDelDominio()).toBe('intermedio');
  });
});

describe('/practica/responder', () => {
  it('recoge la respuesta del ítem que toca y vuelve a la práctica, que ya espera la confianza', () => {
    const base = peticionEmparejada();
    expect(enviar(base, RESPONDER, { ...CAMPOS, item: 'I1', respuesta: 'b' })).toBe(RUTA_DE_LA_PRACTICA);
    const html = cuerpoDe(base);
    expect(html).toContain('action="/practica/confianza"');
    expect(html).toContain(elegida('b'));
  });

  it.each<[string, Record<string, string>]>([
    ['vacía', { respuesta: '' }],
    ['de solo espacios', { respuesta: '  \t ' }],
    ['ausente', {}],
  ])('una respuesta %s no se envía: la pregunta sigue como estaba', (_cual, campos) => {
    const base = peticionEmparejada();
    expect(enviar(base, RESPONDER, { ...CAMPOS, item: 'I1', ...campos })).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('action="/practica/responder"');
  });

  it.each<[string, Record<string, string>]>([
    ['de otro ítem', { item: 'I2' }],
    ['de un ítem que no existe', { item: 'X' }],
    ['sin ítem', {}],
  ])('un formulario %s no responde al ítem que toca', (_cual, campos) => {
    const base = peticionEmparejada();
    expect(enviar(base, RESPONDER, { ...CAMPOS, ...campos, respuesta: 'a' })).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('action="/practica/responder"');
    expect(itemActual(base)).toBe('I1');
  });

  it('con la respuesta ya dada no vuelve a responder: sigue esperando la confianza con la primera', () => {
    const base = peticionEmparejada();
    enviar(base, RESPONDER, { ...CAMPOS, item: 'I1', respuesta: 'a' });
    expect(enviar(base, RESPONDER, { ...CAMPOS, item: 'I1', respuesta: 'b' })).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain(elegida('a'));
  });

  it('sin ítems por presentar solo redirige', () => {
    const base = peticionEmparejada();
    cerrarElDiagnostico(base, 'a');
    expect(enviar(base, RESPONDER, { ...CAMPOS, item: 'I1', respuesta: 'a' })).toBe(RUTA_DE_LA_PRACTICA);
    expect(itemActual(base)).toBeUndefined();
  });

  it('un reintento devuelve ya el feedback: lo guarda y redirige con paso=feedback (RECU-6.3)', () => {
    const base = peticionEmparejada();
    cerrarElDiagnostico(base, 'b');
    enviar(base, '/practica/empezar', CAMPOS);
    estudiarLaInstruccion(base);
    // I1 y I2 fallados: entre el intento y el reintento va un ítem, así que I1 vuelve tras I2.
    responderYDeclarar(base, 'I1', 'b');
    responderYDeclarar(base, 'I2', 'b');
    expect(itemActual(base)).toBe('I1');
    expect(enviar(base, RESPONDER, { ...CAMPOS, item: 'I1', respuesta: 'a' })).toBe(RUTA_DEL_FEEDBACK);
    const html = cuerpoDe(base, `dominio=${DOMINIO_DE_PRUEBA}&paso=feedback`);
    expect(html).toContain('class="banda banda--acierto"');
    expect(html).toContain('<h2 class="enunciado" id="enunciado">Enunciado de I1</h2>');
  });
});

describe('/practica/confianza', () => {
  /** Responde I1 con «b», la equivocada, y deja la práctica esperando la confianza. */
  const esperandoLaConfianza = () => {
    const base = peticionEmparejada();
    enviar(base, RESPONDER, { ...CAMPOS, item: 'I1', respuesta: 'b' });
    return base;
  };

  it.each(['0', '1', '50', '100'])('con %s declara la confianza y redirige al feedback del ítem', (confianza) => {
    const base = esperandoLaConfianza();
    expect(enviar(base, CONFIANZA, { ...CAMPOS, item: 'I1', confianza })).toBe(RUTA_DEL_FEEDBACK);
    const html = cuerpoDe(base, `dominio=${DOMINIO_DE_PRUEBA}&paso=feedback`);
    expect(html).toContain('class="banda banda--fallo"');
    expect(html).toContain(`<div class="opcion opcion--fallada opcion--elegida">${MARCA}b<span`);
    expect(itemActual(base)).toBe('I2');
  });

  it.each(['', ' 50', '50 ', '-1', '101', '1000', '5.5', '5,5', 'abc', '+5', '1e1'])(
    'con «%s» no vale: vuelve al paso de la confianza, que es donde sigue (decisión 9)',
    (confianza) => {
      const base = esperandoLaConfianza();
      expect(enviar(base, CONFIANZA, { ...CAMPOS, item: 'I1', confianza })).toBe(RUTA_DE_LA_PRACTICA);
      expect(cuerpoDe(base)).toContain('action="/practica/confianza"');
      expect(itemActual(base)).toBe('I1');
    },
  );

  it('sin el campo confianza tampoco vale', () => {
    const base = esperandoLaConfianza();
    expect(enviar(base, CONFIANZA, { ...CAMPOS, item: 'I1' })).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('action="/practica/confianza"');
  });

  it('sin respuesta dada (paso pregunta) no declara nada', () => {
    const base = peticionEmparejada();
    expect(enviar(base, CONFIANZA, { ...CAMPOS, item: 'I1', confianza: '50' })).toBe(RUTA_DE_LA_PRACTICA);
    expect(itemActual(base)).toBe('I1');
    expect(cuerpoDe(base)).toContain('action="/practica/responder"');
  });

  it.each<[string, Record<string, string>]>([
    ['de otro ítem', { item: 'I2' }],
    ['sin ítem', {}],
  ])('un formulario %s no declara la confianza del ítem que toca', (_cual, campos) => {
    const base = esperandoLaConfianza();
    expect(enviar(base, CONFIANZA, { ...CAMPOS, ...campos, confianza: '50' })).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('action="/practica/confianza"');
  });

  it('el ítem y la respuesta del feedback salen del modelo, no del formulario', () => {
    const base = esperandoLaConfianza();
    enviar(base, CONFIANZA, { ...CAMPOS, item: 'I1', confianza: '50', respuesta: 'a' });
    const html = cuerpoDe(base, `dominio=${DOMINIO_DE_PRUEBA}&paso=feedback`);
    expect(html).toContain('class="banda banda--fallo"');
    expect(html).toContain(`opcion--fallada opcion--elegida">${MARCA}b<span`);
  });

  it('sin ítems por presentar solo redirige', () => {
    const base = peticionEmparejada();
    cerrarElDiagnostico(base, 'a');
    expect(enviar(base, CONFIANZA, { ...CAMPOS, item: 'I1', confianza: '50' })).toBe(RUTA_DE_LA_PRACTICA);
  });
});

describe('las acciones con un dominio que la aplicación no abre', () => {
  it.each([RESPONDER, CONFIANZA])('%s solo redirige a la práctica de ese dominio', (ruta) => {
    const base = peticionEmparejada();
    const campos = { dominio: 'otro', item: 'I1', respuesta: 'a', confianza: '50' };
    expect(enviar(base, ruta, campos)).toBe('/practica?dominio=otro');
    expect(itemActual(base)).toBe('I1');
  });
});
