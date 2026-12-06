import { describe, expect, it } from 'vitest';
import { servidorPorTest } from './servidor-de-prueba.ts';

// La Sesión de práctica por HTTP, con las pantallas de verdad (PANT, «Cómo se prueban las pantallas», 2): los
// formularios, las redirecciones 303, la cabecera de precarga y el `data-vibracion` del documento.

const arrancar = servidorPorTest();

const RUTA = '/practica?dominio=ficticio';
const RUTA_EN_CURSO = `${RUTA}&instruccion=vista`;

/**
 * Un móvil emparejado y lo que hace falta para hablar con el servidor como él: `pedir` es un `GET` y `enviar`, el
 * `POST` de un formulario con el `Origin` del servidor, sin seguir la redirección.
 */
async function movilEmparejado() {
  const movil = await arrancar();
  const cookie = { Cookie: `dispositivo=${movil.emparejarMovil()}` };
  return {
    movil,
    pedir: (ruta: string) => fetch(`${movil.url}${ruta}`, { headers: cookie }),
    enviar: (ruta: string, campos: string) =>
      fetch(`${movil.url}${ruta}`, {
        method: 'POST',
        redirect: 'manual',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: movil.url, ...cookie },
        body: campos,
      }),
  };
}

describe('GET /practica', () => {
  it('sin dominio da 404 sin datos', async () => {
    const { pedir } = await movilEmparejado();
    const respuesta = await pedir('/practica');
    expect(respuesta.status).toBe(404);
    expect(await respuesta.text()).toBe('No hay nada aquí.');
  });

  it('con un dominio que no se abre da 404', async () => {
    const { pedir } = await movilEmparejado();
    expect((await pedir('/practica?dominio=otro')).status).toBe(404);
  });

  it('con un dominio nuevo da el diagnóstico, sin barra de pestañas y sin la cabecera de precarga', async () => {
    const { pedir } = await movilEmparejado();
    const respuesta = await pedir(RUTA);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('speculation-rules')).toBeNull();
    const html = await respuesta.text();
    expect(html).toContain('<title>Diagnóstico</title>');
    expect(html).toContain('<form class="pregunta" method="post" action="/practica/responder">');
    expect(html).not.toContain('<nav');
  });
});

describe('el ciclo de una respuesta por HTTP', () => {
  it('responder y declarar la confianza redirigen con 303, y el feedback sale con la cabecera de precarga', async () => {
    const { pedir, enviar } = await movilEmparejado();
    const respondida = await enviar('/practica/responder', 'dominio=ficticio&item=I1&respuesta=a');
    expect(respondida.status).toBe(303);
    expect(respondida.headers.get('location')).toBe(RUTA_EN_CURSO);
    expect(await (await pedir(RUTA)).text()).toContain(
      '<form class="bloque" method="post" action="/practica/confianza"',
    );

    const declarada = await enviar('/practica/confianza', 'dominio=ficticio&item=I1&confianza=80');
    expect(declarada.status).toBe(303);
    expect(declarada.headers.get('location')).toBe(`${RUTA_EN_CURSO}&paso=feedback`);

    const feedback = await pedir(`${RUTA}&paso=feedback`);
    expect(feedback.status).toBe(200);
    expect(feedback.headers.get('speculation-rules')).toBe('"/reglas/precarga.json"');
    const html = await feedback.text();
    expect(html).toContain('class="banda banda--acierto"');
    expect(html).toContain(
      'href="/practica?dominio=ficticio&amp;instruccion=vista" data-precarga>Pasar al siguiente ítem</a>',
    );
  });

  it('el siguiente GET, sin paso=feedback, vuelve a la pregunta y no lleva la cabecera de precarga', async () => {
    const { pedir, enviar } = await movilEmparejado();
    await enviar('/practica/responder', 'dominio=ficticio&item=I1&respuesta=a');
    await enviar('/practica/confianza', 'dominio=ficticio&item=I1&confianza=80');
    const siguiente = await pedir(RUTA);
    expect(siguiente.headers.get('speculation-rules')).toBeNull();
    expect(await siguiente.text()).toContain('<input type="hidden" name="item" value="I2">');
  });

  it('Hoy y Ajustes no llevan la cabecera de precarga', async () => {
    const { pedir } = await movilEmparejado();
    for (const ruta of ['/', '/ajustes']) {
      expect((await pedir(ruta)).headers.get('speculation-rules')).toBeNull();
    }
  });
});

describe('Ajustes por HTTP: un formulario por bloque (@PANT-3.2)', () => {
  it('guardar el bloque de la vibración (vibracion=no) redirige a /ajustes y no toca el tema', async () => {
    const { pedir, enviar } = await movilEmparejado();
    await enviar('/ajustes', 'tema=oscuro');
    const guardada = await enviar('/ajustes', 'vibracion=no');
    expect(guardada.status).toBe(303);
    expect(guardada.headers.get('location')).toBe('/ajustes');
    expect(await (await pedir('/ajustes')).text()).toContain('<html lang="es" data-tema="oscuro" data-vibracion="no">');
  });

  it('guardar el bloque del tema no apaga la vibración, que el formulario del tema no trae', async () => {
    const { pedir, enviar } = await movilEmparejado();
    await enviar('/ajustes', 'tema=claro');
    expect(await (await pedir('/ajustes')).text()).toContain('<html lang="es" data-tema="claro" data-vibracion="si">');
  });

  it('con el interruptor encendido el formulario trae vibracion=no&vibracion=si y la vibración se enciende', async () => {
    const { movil, pedir, enviar } = await movilEmparejado();
    movil.aplicacion.cambiarPreferencias({ vibracion: false });
    await enviar('/ajustes', 'vibracion=no&vibracion=si');
    expect(await (await pedir('/')).text()).toContain('data-vibracion="si"');
  });
});

describe('la regla de precarga', () => {
  it('se sirve sin emparejar, con el tipo que Chrome pide, y prerenderiza los enlaces con data-precarga', async () => {
    const { url } = await arrancar();
    const respuesta = await fetch(`${url}/reglas/precarga.json`);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toBe('application/speculationrules+json');
    const regla: unknown = await respuesta.json();
    expect(regla).toMatchObject({ prerender: [{ where: { selector_matches: '[data-precarga]' } }] });
  });
});

describe('data-vibracion en el documento (@PANT-3.2)', () => {
  it('por defecto la vibración está encendida: data-vibracion="si"', async () => {
    const { pedir } = await movilEmparejado();
    expect(await (await pedir('/')).text()).toContain('data-vibracion="si"');
  });

  it('con la vibración apagada en Ajustes, todas las páginas de las pantallas dicen data-vibracion="no"', async () => {
    const { movil, pedir } = await movilEmparejado();
    movil.aplicacion.cambiarPreferencias({ vibracion: false });
    for (const ruta of ['/', '/ajustes', RUTA]) {
      expect(await (await pedir(ruta)).text()).toContain('data-vibracion="no"');
    }
  });

  it('la página del QR del PC nunca vibra', async () => {
    const { url } = await arrancar();
    expect(await (await fetch(`${url}/emparejar`)).text()).toContain('data-vibracion="no"');
  });
});
