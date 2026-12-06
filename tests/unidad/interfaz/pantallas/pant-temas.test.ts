import { describe, expect, it } from 'vitest';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/pant-temas.ts';
import { hojaDeLaVistaPrevia } from '../../../../src/interfaz/render/hoja-de-tema.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { servidorPorTest } from '../servidor-de-prueba.ts';
import { enviarAccion, paginasDe, peticionEmparejada } from './peticion-de-prueba.ts';
import { temaPersonal } from '../render/tema-de-prueba.ts';

// El editor de un tema personal, de punta a punta con la aplicación de verdad: la página, la hoja de la vista previa y el
// guardado (@PANT-5.1 a @PANT-5.5, @PANT-5.8, @PANT-5.9, @PANT-6.1 a @PANT-6.4). Los cuerpos del HTML se prueban en
// `temas/editor.test.ts`: aquí, qué editor sale de cada petición.

const { pedir, cuerpoDe } = paginasDe(pantalla);
const MAR = borradorDeFabrica('Mar');
const MOTIVO_DE_LA_BASE = 'La base tiene que ser uno de los temas de fábrica: Base, Mar, Arcilla o Prado.';

/** El valor de un campo de color en el HTML del editor. */
function valorDelCampo(html: string, campo: string): string | undefined {
  return new RegExp(`name="${campo}" type="color" autocomplete="off" value="([^"]*)"`, 'u').exec(html)?.[1];
}

/** La consulta de una redirección al editor, sin el fragmento (`#error-nombre`): lo que el servidor recibe al seguirla. */
function consultaDe(destino: string): string {
  return (destino.split('?')[1] ?? '').split('#')[0] ?? '';
}

/** Guarda el formulario `formulario` con la acción de guardar y devuelve a donde redirige. */
async function guardar(peticion: PeticionDePantalla, formulario: string): Promise<string> {
  return await enviarAccion(pantalla, '/temas/guardar', { ...peticion, parametros: new URLSearchParams(formulario) });
}

/** La hoja de la vista previa de la petición con esta consulta. */
function pedirLaHoja(peticion: PeticionDePantalla, consulta: string) {
  const recurso = pantalla.recursos?.['/temas/vista-previa.css'];
  if (recurso === undefined) {
    throw new Error('El editor no tiene el recurso /temas/vista-previa.css');
  }
  return recurso({ ...peticion, parametros: new URLSearchParams(consulta) });
}

describe('la pantalla del editor', () => {
  it('está en /temas/editar, con la acción de guardar y el recurso de la vista previa, y nada más', () => {
    expect(pantalla.ruta).toBe('/temas/editar');
    expect(Object.keys(pantalla.acciones ?? {})).toEqual(['/temas/guardar']);
    expect(Object.keys(pantalla.recursos ?? {})).toEqual(['/temas/vista-previa.css']);
  });
});

describe('GET /temas/editar con una base (@PANT-5.1, @PANT-5.2)', () => {
  it('es la página «Tema personal» con la pestaña Ajustes y los colores de la base', () => {
    const pagina = pedir(peticionEmparejada(), 'base=Mar');
    expect(pagina).toMatchObject({ ok: true, valor: { titulo: 'Tema personal', pestana: 'ajustes' } });
    const html = cuerpoDe(peticionEmparejada(), 'base=Mar');
    expect(html).toContain('<h1>Tema personal nuevo</h1>');
    expect(html).toContain('<input type="hidden" name="base" value="Mar">');
    expect(valorDelCampo(html, 'fondo')).toBe(MAR.fondo);
    expect(valorDelCampo(html, 'acento')).toBe(MAR.acento);
    expect(valorDelCampo(html, 'bloque-cielo')).toBe(MAR.bloques.cielo);
    expect(html).toContain('<input id="nombre" name="nombre" type="text" autocomplete="off" value="">');
    expect(html).not.toContain('name="reemplaza"');
  });

  it('con colores válidos en la consulta, los pinta en vez de los de la base, y los mayúsculos, en minúsculas', () => {
    const html = cuerpoDe(
      peticionEmparejada(),
      'base=Mar&fondo=%23123456&bloque-menta=%23ABCDEF&acento=rojo&nombre=Mío',
    );
    expect(valorDelCampo(html, 'fondo')).toBe('#123456');
    expect(valorDelCampo(html, 'bloque-menta')).toBe('#abcdef');
    expect(valorDelCampo(html, 'acento')).toBe(MAR.acento);
    expect(html).toContain('autocomplete="off" value="Mío">');
  });

  it('el borrador de la consulta es el que pintan los enlaces y la hoja de la vista previa', () => {
    const html = cuerpoDe(peticionEmparejada(), 'base=Mar&fondo=%23123456');
    expect(html).toContain('href="/temas/vista-previa.css?base=Mar&amp;fondo=%23123456&amp;acento=');
  });

  it('sin JavaScript, el modo de la consulta sigue marcado al recargar, y por defecto es el claro (@PANT-5.3)', () => {
    const oscuro = cuerpoDe(peticionEmparejada(), 'base=Mar&modo-de-la-vista-previa=oscuro');
    expect(oscuro).toContain('value="oscuro" autocomplete="off" checked>');
    expect(oscuro).not.toContain('value="claro" autocomplete="off" checked>');
    expect(cuerpoDe(peticionEmparejada(), 'base=Mar')).toContain('value="claro" autocomplete="off" checked>');
    expect(cuerpoDe(peticionEmparejada(), 'base=Mar&modo-de-la-vista-previa=morado')).toContain(
      'value="claro" autocomplete="off" checked>',
    );
  });

  it('los enlaces «Usar #rrggbb» llevan el modo de la consulta (@PANT-6.3)', () => {
    const html = cuerpoDe(peticionEmparejada(), 'base=Base&bloque-cielo=%231f3a5f&modo-de-la-vista-previa=oscuro');
    const enlace = /<a class="enlace-de-propuesta" href="([^"]*)"/.exec(html)?.[1];
    expect(enlace).toContain('&amp;modo-de-la-vista-previa=oscuro');
  });

  it('con un bloque que no se lee, avisa y propone un color (@PANT-6.1, @PANT-6.3, @PANT-6.4)', () => {
    const html = cuerpoDe(peticionEmparejada(), 'base=Base&bloque-cielo=%231f3a5f');
    expect(html).toContain('<ul class="lista">');
    expect(html).toContain('>Usar&nbsp;#');
    expect(html).not.toContain('pasa la comprobación');
  });

  it('con un fondo cercano al de las tarjetas, avisa de los colores confundibles (@PANT-6.2)', () => {
    const html = cuerpoDe(peticionEmparejada(), 'base=Mar&fondo=%2389beeb');
    expect(html).toContain('se confunden');
  });

  it('un borrador que se lee bien dice que todos los textos se leen bien (@PANT-5.3, @PANT-5.5)', () => {
    const html = cuerpoDe(peticionEmparejada(), 'base=Mar&acento=%231d6a4f');
    expect(html).toContain('<p>El tema pasa la comprobación en claro y en oscuro:');
  });

  it.each(['', 'base=Inexistente', 'base=mar', 'fondo=%23123456'])(
    'con una base que no es de fábrica (%j) rechaza, con el motivo de la base',
    (consulta) => {
      expect(pedir(peticionEmparejada(), consulta)).toStrictEqual({
        ok: false,
        motivo: MOTIVO_DE_LA_BASE,
        campo: 'base',
      });
    },
  );
});

describe('GET /temas/editar con reemplaza (@PANT-5.5)', () => {
  /** Una petición con «Bosque», un tema personal de «Mar» con acento propio, ya guardado. */
  function conBosque(): PeticionDePantalla {
    const peticion = peticionEmparejada();
    peticion.aplicacion.guardarTemaPersonal({ nombre: 'Bosque', borrador: { ...MAR, acento: '#1d6a4f' } });
    return peticion;
  }

  it('edita el tema guardado: su título, su nombre, sus colores y el campo oculto reemplaza', () => {
    const html = cuerpoDe(conBosque(), 'reemplaza=Bosque');
    expect(html).toContain('<h1>Editar «Bosque»</h1>');
    expect(html).toContain(
      '<input type="hidden" name="base" value="Mar"><input type="hidden" name="reemplaza" value="Bosque">',
    );
    expect(html).toContain('autocomplete="off" value="Bosque">');
    expect(valorDelCampo(html, 'acento')).toBe('#1d6a4f');
    expect(valorDelCampo(html, 'fondo')).toBe(MAR.fondo);
  });

  it('la base de la consulta no cuenta: manda el tema guardado', () => {
    const html = cuerpoDe(conBosque(), 'reemplaza=Bosque&base=Prado');
    expect(html).toContain('<input type="hidden" name="base" value="Mar">');
  });

  it('el nombre y los colores de la consulta cambian los del tema guardado', () => {
    const html = cuerpoDe(conBosque(), 'reemplaza=Bosque&nombre=Selva&acento=%23123456');
    expect(html).toContain('autocomplete="off" value="Selva">');
    expect(valorDelCampo(html, 'acento')).toBe('#123456');
    expect(html).toContain('<h1>Editar «Bosque»</h1>');
  });

  it('un tema guardado que no existe se rechaza', () => {
    expect(pedir(peticionEmparejada(), 'reemplaza=Nada').ok).toBe(false);
  });

  it('un reemplaza vacío es un tema nuevo: manda la base', () => {
    const html = cuerpoDe(peticionEmparejada(), 'reemplaza=&base=Prado');
    expect(html).toContain('<h1>Tema personal nuevo</h1>');
    expect(html).not.toContain('name="reemplaza"');
  });
});

describe('GET /temas/vista-previa.css (@PANT-5.3)', () => {
  it('es text/css con la hoja de la vista previa del borrador, con el acento calculado', () => {
    const peticion = peticionEmparejada();
    const hoja = pedirLaHoja(peticion, 'base=Mar&acento=%231d6a4f');
    const esperada = hojaDeLaVistaPrevia(temaPersonal('Vista', 'Mar'));
    expect(hoja).toStrictEqual({ ok: true, valor: { tipo: 'text/css; charset=utf-8', cuerpo: esperada } });
    expect(esperada.startsWith('.vista-previa{--papel: light-dark(')).toBe(true);
  });

  it('con otro color, otra hoja', () => {
    const una = pedirLaHoja(peticionEmparejada(), 'base=Mar&acento=%231d6a4f');
    const otra = pedirLaHoja(peticionEmparejada(), 'base=Mar&acento=%23123456');
    expect(una).not.toStrictEqual(otra);
  });

  it('con una base que no existe rechaza, como la página', () => {
    expect(pedirLaHoja(peticionEmparejada(), 'base=Inexistente')).toStrictEqual({
      ok: false,
      motivo: MOTIVO_DE_LA_BASE,
      campo: 'base',
    });
  });
});

describe('POST /temas/guardar (@PANT-5.4, @PANT-5.5, @PANT-5.8, @PANT-5.9)', () => {
  it('guarda el tema, que ya se puede elegir, y redirige a /ajustes', async () => {
    const peticion = peticionEmparejada();
    expect(await guardar(peticion, 'base=Mar&nombre=Bosque&acento=%231d6a4f')).toBe('/ajustes');
    expect(peticion.aplicacion.elegirTema({ nombre: 'Bosque' }).ok).toBe(true);
    expect(peticion.aplicacion.consultarTemaElegido()).toMatchObject({ nombre: 'Bosque', base: 'Mar', personal: true });
  });

  it('con reemplaza guarda con el nombre nuevo, sin dejar el viejo', async () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.guardarTemaPersonal({ nombre: 'Bosque', borrador: { ...MAR, acento: '#1d6a4f' } });
    expect(await guardar(peticion, 'base=Mar&reemplaza=Bosque&nombre=Selva&acento=%231d6a4f')).toBe('/ajustes');
    expect(peticion.aplicacion.elegirTema({ nombre: 'Selva' }).ok).toBe(true);
    expect(peticion.aplicacion.elegirTema({ nombre: 'Bosque' }).ok).toBe(false);
  });

  it('con un nombre que la aplicación rechaza, redirige al editor con lo que había escrito y apunta el motivo', async () => {
    const peticion = peticionEmparejada();
    const destino = await guardar(peticion, 'base=Mar&nombre=&fondo=%23123456');
    expect(destino.startsWith('/temas/editar?base=Mar&fondo=%23123456&acento=')).toBe(true);
    expect(destino).not.toContain('nombre=');
    expect(destino.endsWith('#error-nombre')).toBe(true);
    expect(peticion.aplicacion.elegirTema({ nombre: 'Bosque' }).ok).toBe(false);
  });

  it('con el modo oscuro, el rechazo vuelve al editor con él y el radio oscuro marcado (@PANT-5.3, @PANT-5.8)', async () => {
    const peticion = peticionEmparejada();
    const destino = await guardar(peticion, 'base=Mar&nombre=&modo-de-la-vista-previa=oscuro');
    expect(consultaDe(destino).endsWith('&modo-de-la-vista-previa=oscuro')).toBe(true);
    expect(destino.endsWith('&modo-de-la-vista-previa=oscuro#error-nombre')).toBe(true);
    expect(cuerpoDe(peticion, consultaDe(destino))).toContain('value="oscuro" autocomplete="off" checked>');
  });

  it('sin modo en el cuerpo, el rechazo vuelve al editor con el claro', async () => {
    const destino = await guardar(peticionEmparejada(), 'base=Mar&nombre=');
    expect(destino.endsWith('&modo-de-la-vista-previa=claro#error-nombre')).toBe(true);
  });

  it('el editor al que vuelve lleva el motivo una sola vez, junto al campo del nombre', async () => {
    const peticion = peticionEmparejada();
    const destino = await guardar(peticion, 'base=Mar&nombre=&fondo=%23123456');
    const consulta = consultaDe(destino);
    const primera = cuerpoDe(peticion, consulta);
    expect(primera).toContain(
      '<p class="campo__error" id="error-nombre" role="alert" tabindex="-1">El tema necesita un nombre.</p>',
    );
    expect(valorDelCampo(primera, 'fondo')).toBe('#123456');
    expect(cuerpoDe(peticion, consulta)).not.toContain('campo--error');
  });

  it('el rechazo se conserva mientras el editor no se pinta: un GET rechazado no lo gasta', async () => {
    const peticion = peticionEmparejada();
    const destino = await guardar(peticion, 'base=Mar&nombre=');
    expect(pedir(peticion, 'base=Inexistente').ok).toBe(false);
    expect(cuerpoDe(peticion, consultaDe(destino))).toContain('El tema necesita un nombre.');
  });

  it('un tema que no se lee, como el de «Base» con ese bloque, vuelve al editor con su motivo (@PANT-6.4)', async () => {
    const peticion = peticionEmparejada();
    const destino = await guardar(peticion, 'base=Base&nombre=Malo&bloque-cielo=%231f3a5f');
    expect(destino.startsWith('/temas/editar?base=Base&nombre=Malo&')).toBe(true);
    expect(cuerpoDe(peticion, consultaDe(destino))).toContain('campo--error');
  });

  it('el reemplaza viaja de vuelta al editor en el rechazo, para seguir editando el mismo tema', async () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.guardarTemaPersonal({ nombre: 'Bosque', borrador: { ...MAR, acento: '#1d6a4f' } });
    const destino = await guardar(peticion, 'base=Mar&reemplaza=Bosque&nombre=&acento=%231d6a4f');
    expect(destino).toContain('&reemplaza=Bosque&');
  });

  it.each(['base=Inexistente&nombre=Bosque', 'reemplaza=Nada&nombre=Bosque', ''])(
    'sin una partida que exista (%j) no guarda nada y redirige a /ajustes',
    async (formulario) => {
      const peticion = peticionEmparejada();
      expect(await guardar(peticion, formulario)).toBe('/ajustes');
      expect(peticion.aplicacion.elegirTema({ nombre: 'Bosque' }).ok).toBe(false);
    },
  );
});

describe('por el servidor de verdad', () => {
  const arrancar = servidorPorTest();

  /** `GET` de la ruta con el móvil emparejado. */
  async function pedirAlServidor(ruta: string): Promise<Response> {
    const movil = await arrancar();
    return await fetch(`${movil.url}${ruta}`, { headers: { Cookie: `dispositivo=${movil.emparejarMovil()}` } });
  }

  it('la página del editor es un 200 de HTML con la pestaña Ajustes', async () => {
    const respuesta = await pedirAlServidor('/temas/editar?base=Prado');
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toContain('text/html');
    expect(await respuesta.text()).toContain('<h1>Tema personal nuevo</h1>');
  });

  it('una base que no existe es un 404', async () => {
    expect((await pedirAlServidor('/temas/editar?base=Inexistente')).status).toBe(404);
    expect((await pedirAlServidor('/temas/editar')).status).toBe(404);
  });

  it('la hoja de la vista previa se sirve como text/css, y con una base que no existe es un 404', async () => {
    const buena = await pedirAlServidor('/temas/vista-previa.css?base=Prado');
    expect(buena.status).toBe(200);
    expect(buena.headers.get('content-type')).toBe('text/css; charset=utf-8');
    expect(await buena.text()).toMatch(/^\.vista-previa\{--papel: light-dark\(/u);
    expect((await pedirAlServidor('/temas/vista-previa.css?base=Inexistente')).status).toBe(404);
  });

  it('guardar por POST con el Origin del servidor redirige con 303 a /ajustes', async () => {
    const movil = await arrancar();
    const respuesta = await fetch(`${movil.url}/temas/guardar`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Origin: movil.url,
        Cookie: `dispositivo=${movil.emparejarMovil()}`,
      },
      body: 'base=Mar&nombre=Bosque&acento=%231d6a4f',
    });
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('location')).toBe('/ajustes');
    expect(movil.aplicacion.elegirTema({ nombre: 'Bosque' }).ok).toBe(true);
  });
});
