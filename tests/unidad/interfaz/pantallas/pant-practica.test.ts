import { describe, expect, it, vi } from 'vitest';
import type { ItemContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { cuerpoDePractica, pantalla } from '../../../../src/interfaz/pantallas/pant-practica.ts';
import { item } from '../../aplicacion/comun/revision-fabricas.ts';
import {
  conModelo,
  DOMINIO_DE_PRUEBA,
  emparejarOtroMovil,
  ITEMS_DE_PRUEBA,
  peticionEmparejada,
  peticionSinEmparejar,
} from './peticion-de-prueba.ts';
import {
  cerrarElDiagnostico,
  cuerpoDe,
  enviar,
  itemActual,
  pedir,
  responderYDeclarar,
  RUTA_DE_LA_PRACTICA,
  RUTA_DEL_FEEDBACK,
} from './practica-de-prueba.ts';
import { TEMA_BASE } from '../../aplicacion/pant/tema-de-prueba.ts';

// La pantalla Sesión de práctica (PANT, `pant-pantallas`): su página con la aplicación de verdad, la puerta del
// dispositivo (PANT-1.2) y dónde vive el feedback entre el POST y el GET que lo enseña. Los cuerpos están en
// `pant-practica-cuerpo.test.ts` y `pant-practica-feedback.test.ts`; las acciones, en `pant-practica-acciones.test.ts`.

const CONSULTA = `dominio=${DOMINIO_DE_PRUEBA}`;
const CONSULTA_DEL_FEEDBACK = `${CONSULTA}&paso=feedback`;

/** Un ítem numérico del diagnóstico: 9,81 m/s², con el margen por defecto del 1 % de `PARAMETROS_DE_PRUEBA`. */
const ITEM_G: ItemContenido = {
  ...item('N1'),
  diagnostico: true,
  enunciado: '¿Cuánto vale g?',
  respuesta: { valor: 9.81, unidades: ['m/s²'] },
};

describe('la pantalla Sesión de práctica', () => {
  it('va en la ruta /practica y tiene las acciones de sus formularios y el recurso del diagrama', () => {
    expect(pantalla.ruta).toBe('/practica');
    expect(Object.keys(pantalla.acciones ?? {})).toStrictEqual([
      '/practica/empezar',
      '/practica/responder',
      '/practica/confianza',
      '/practica/autoexplicacion',
      '/practica/instruccion-estudiada',
      '/practica/ejemplo-estudiado',
      '/practica/terminar-diagnostico',
    ]);
    expect(Object.keys(pantalla.recursos ?? {})).toStrictEqual(['/practica/diagrama']);
  });
});

describe('la página', () => {
  it('con un dominio nuevo es el diagnóstico: su título, sin pestaña ni precarga, y el cuerpo del modelo (@PANT-1.2)', () => {
    const base = peticionEmparejada();
    const modelo = base.aplicacion.abrirPantalla({
      dispositivo: base.dispositivo,
      pantalla: 'practica',
      dominio: DOMINIO_DE_PRUEBA,
    });
    if (!modelo.ok || modelo.valor.pantalla !== 'practica') {
      throw new Error('La aplicación no dio el modelo de la práctica');
    }
    expect(pedir(base, CONSULTA)).toStrictEqual({
      ok: true,
      valor: { titulo: 'Diagnóstico', cuerpo: cuerpoDePractica(modelo.valor) },
    });
    expect(itemActual(base)).toBe('I1');
  });

  it('con el diagnóstico cerrado y la práctica empezada, el título es «Sesión de práctica»', () => {
    const base = peticionEmparejada();
    cerrarElDiagnostico(base, 'b');
    enviar(base, '/practica/empezar', { dominio: DOMINIO_DE_PRUEBA });
    const pagina = pedir(base, CONSULTA);
    expect(pagina.ok && pagina.valor.titulo).toBe('Sesión de práctica');
  });

  it('con un dispositivo sin emparejar devuelve el rechazo de la aplicación, sin página (@PANT-1.2)', () => {
    expect(pedir(peticionSinEmparejar(), CONSULTA)).toMatchObject({ ok: false, causa: 'sin_emparejar' });
  });

  it('sin dominio en la consulta rechaza, y el servidor da 404', () => {
    expect(pedir(peticionEmparejada(), '')).toStrictEqual({ ok: false, motivo: 'Falta el dominio de la práctica.' });
    expect(pedir(peticionEmparejada(), 'paso=feedback').ok).toBe(false);
  });

  it('con un dominio que la aplicación no abre rechaza', () => {
    expect(pedir(peticionEmparejada(), 'dominio=otro').ok).toBe(false);
  });

  it('si la aplicación no devuelve el modelo de la práctica, rechaza', () => {
    const base = conModelo(peticionEmparejada(), { pantalla: 'hoy', tema: TEMA_BASE, dominios: [] });
    expect(pedir(base, CONSULTA)).toStrictEqual({
      ok: false,
      motivo: 'La aplicación no devolvió el modelo de la práctica.',
    });
  });

  it('si la aplicación no devuelve el modelo de la práctica, las acciones no hacen nada más que redirigir', () => {
    const responderItem = vi.fn();
    const sinModelo = conModelo(peticionEmparejada(), { pantalla: 'hoy', tema: TEMA_BASE, dominios: [] });
    const base = { ...sinModelo, aplicacion: { ...sinModelo.aplicacion, responderItem } };
    const campos = { dominio: DOMINIO_DE_PRUEBA, item: 'I1', respuesta: 'a' };
    expect(enviar(base, '/practica/responder', campos)).toBe(RUTA_DE_LA_PRACTICA);
    expect(responderItem).not.toHaveBeenCalled();
  });
});

describe('MATE-10.7: al abrir la sesión de práctica', () => {
  it('pide los nombres y los iconos del dominio, sin esperarlos, aunque la IA falle (@MATE-10.7)', () => {
    const pedirIA = vi.fn(() => Promise.reject(new Error('IA caída')));
    const base = peticionEmparejada();
    const peticion = { ...base, aplicacion: { ...base.aplicacion, pedirNombresEIconos: pedirIA } };
    pedir(peticion, CONSULTA);
    expect(pedirIA).toHaveBeenCalledExactlyOnceWith({ dominio: DOMINIO_DE_PRUEBA });
  });

  it('sin dominio no pide nada (@MATE-10.7)', () => {
    const pedirIA = vi.fn(() => Promise.resolve(aceptar({ apartadas: [] })));
    const base = peticionEmparejada();
    pedir({ ...base, aplicacion: { ...base.aplicacion, pedirNombresEIconos: pedirIA } }, '');
    expect(pedirIA).not.toHaveBeenCalled();
  });
});

describe('el feedback entre el POST y el GET', () => {
  it('con paso=feedback enseña el feedback guardado, con precarga y el título de su sesión', () => {
    const base = peticionEmparejada();
    responderYDeclarar(base, 'I1', 'b');
    const pagina = pedir(base, CONSULTA_DEL_FEEDBACK);
    if (!pagina.ok) {
      throw new Error(pagina.motivo);
    }
    expect(pagina.valor).toMatchObject({ titulo: 'Diagnóstico', precarga: true });
    expect(pagina.valor.cuerpo).toContain('class="banda banda--fallo"');
    expect(pagina.valor.cuerpo).toContain('<h2 class="enunciado" id="enunciado">Enunciado de I1</h2>');
    expect(pagina.valor.pestana).toBeUndefined();
  });

  it('el GET no lo borra: recargar enseña lo mismo, y sin paso se ve la pregunta siguiente', () => {
    const base = peticionEmparejada();
    responderYDeclarar(base, 'I1', 'b');
    const primero = cuerpoDe(base, CONSULTA_DEL_FEEDBACK);
    expect(cuerpoDe(base, CONSULTA_DEL_FEEDBACK)).toBe(primero);
    expect(itemActual(base)).toBe('I2');
  });

  it('sin feedback guardado, paso=feedback enseña la pregunta, sin precarga', () => {
    const base = peticionEmparejada();
    const pagina = pedir(base, CONSULTA_DEL_FEEDBACK);
    expect(pagina).toStrictEqual(pedir(base, CONSULTA));
    expect(pagina.ok && pagina.valor.precarga).toBeUndefined();
  });

  it('el siguiente feedback del mismo dispositivo y dominio sustituye al anterior', () => {
    const base = peticionEmparejada();
    responderYDeclarar(base, 'I1', 'b');
    responderYDeclarar(base, 'I2', 'a');
    const html = cuerpoDe(base, CONSULTA_DEL_FEEDBACK);
    expect(html).toContain('<h2 class="enunciado" id="enunciado">Enunciado de I2</h2>');
    expect(html).toContain('class="banda banda--acierto"');
    expect(html).not.toContain('Enunciado de I1');
  });

  it('es de cada dispositivo: otro móvil emparejado no ve el feedback del primero', () => {
    const base = peticionEmparejada();
    responderYDeclarar(base, 'I1', 'b');
    const otro = { ...base, dispositivo: emparejarOtroMovil(base.aplicacion) };
    expect(cuerpoDe(otro, CONSULTA_DEL_FEEDBACK)).toBe(cuerpoDe(otro, CONSULTA));
    expect(cuerpoDe(base, CONSULTA_DEL_FEEDBACK)).toContain('banda--fallo');
  });

  it('es de cada dominio: el feedback de uno no sale en la práctica de otro', () => {
    const base = peticionEmparejada('', ITEMS_DE_PRUEBA, ['otro']);
    responderYDeclarar(base, 'I1', 'b');
    const delOtro = 'dominio=otro&paso=feedback';
    expect(cuerpoDe(base, delOtro)).toBe(cuerpoDe(base, 'dominio=otro'));
    expect(cuerpoDe(base, CONSULTA_DEL_FEEDBACK)).toContain('banda--fallo');
  });

  it('el feedback del diagnóstico sigue con la cabecera del diagnóstico aunque la sesión ya sea otra', () => {
    const base = peticionEmparejada();
    cerrarElDiagnostico(base, 'b');
    enviar(base, '/practica/empezar', { dominio: DOMINIO_DE_PRUEBA });
    const delFeedback = pedir(base, CONSULTA_DEL_FEEDBACK);
    expect(delFeedback.ok && delFeedback.valor.titulo).toBe('Diagnóstico');
    expect(cuerpoDe(base)).toContain('<h1 class="titulo-barra">Sesión de práctica</h1>');
  });
});

describe('un ítem numérico de punta a punta', () => {
  const numerica = () => peticionEmparejada('', [ITEM_G]);
  const CAMPOS = { dominio: DOMINIO_DE_PRUEBA, item: 'N1' };

  it('pide el número y la unidad, recorta la respuesta y la enseña tal cual en la confianza', () => {
    const base = numerica();
    expect(cuerpoDe(base)).toContain('<p class="texto-suave" id="ayuda-respuesta">Escribe el número y la unidad.</p>');
    expect(enviar(base, '/practica/responder', { ...CAMPOS, respuesta: '  9,7 m/s²  ' })).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('<p>Tu respuesta: 9,7 m/s²</p>');
  });

  it.each<[string, readonly string[]]>([
    ['9,7 m/s²', ['El valor no es el esperado.', 'Se acepta un margen del 1 % sobre «9,81 m/s²».']],
    ['9,81', ['Falta la unidad.']],
    ['9,81 kg', ['La unidad no es la esperada.']],
    ['abc', ['No se entiende como un número.']],
  ])('al responder «%s» el feedback dice qué falla', (respuesta, frases) => {
    const base = numerica();
    expect(responderYDeclarar(base, 'N1', respuesta)).toBe(RUTA_DEL_FEEDBACK);
    const html = cuerpoDe(base, CONSULTA_DEL_FEEDBACK);
    expect(html).toContain('class="banda banda--fallo"');
    expect(html).toContain('<p>La respuesta correcta es «9,81 m/s²».</p>');
    for (const frase of frases) {
      expect(html).toContain(`<p>${frase}</p>`);
    }
  });

  it('al acertar, el feedback es el de acierto y no explica ningún fallo', () => {
    const base = numerica();
    responderYDeclarar(base, 'N1', '9,81 m/s²');
    const html = cuerpoDe(base, CONSULTA_DEL_FEEDBACK);
    expect(html).toContain('class="banda banda--acierto"');
    expect(html).not.toContain('no es el esperado');
    expect(html).not.toContain('margen');
  });
});
