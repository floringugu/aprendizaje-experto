import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../src/aplicacion/comun/resultado.ts';
import type { PantallaWeb, PeticionDePantalla } from '../../../src/interfaz/render/pantalla-web.ts';
import { servidorPorTest } from './servidor-de-prueba.ts';
import type { ServidorDePrueba } from './servidor-de-prueba.ts';

// Los recursos `GET` de una pantalla (el SVG de un diagrama, decisión 8 de `pant-pantallas-material`): la misma puerta
// del dispositivo que la página, y cabeceras que dejan al SVG sin poder hacer nada.

const arrancar = servidorPorTest();

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';

/** Una pantalla con un recurso en `/figura` que da el SVG si la consulta trae `ok`, y un rechazo si no. */
function pantallaConRecurso(recibidas: PeticionDePantalla[] = []): PantallaWeb {
  return {
    ruta: '/pagina',
    pagina: () => rechazar('Sin página'),
    recursos: {
      '/figura': (peticion) => {
        recibidas.push(peticion);
        return peticion.parametros.has('ok')
          ? aceptar({
              tipo: 'image/svg+xml',
              cuerpo: SVG,
              ...(peticion.parametros.has('adjunto') && { adjunto: 'dibujo.svg' }),
            })
          : rechazar('No hay figura.');
      },
    },
  };
}

async function pedir(movil: ServidorDePrueba, consulta: string, conDispositivo = true): Promise<Response> {
  const cookie = conDispositivo ? { Cookie: `dispositivo=${movil.emparejarMovil()}` } : undefined;
  return fetch(`${movil.url}/figura${consulta}`, { headers: { ...cookie } });
}

describe('recursos de pantalla', () => {
  it('sirve el cuerpo y el tipo tal cual, con una política que no deja ejecutar ni cargar nada', async () => {
    const movil = await arrancar({ pantallas: [pantallaConRecurso()] });
    const respuesta = await pedir(movil, '?ok');
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toBe('image/svg+xml');
    expect(respuesta.headers.get('content-security-policy')).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    );
    expect(respuesta.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await respuesta.text()).toBe(SVG);
  });

  it('sin adjunto no dice nada del nombre de fichero, y con él el navegador lo guarda en vez de abrirlo', async () => {
    const movil = await arrancar({ pantallas: [pantallaConRecurso()] });
    const abierto = await pedir(movil, '?ok');
    expect(abierto.headers.get('content-disposition')).toBeNull();
    const guardado = await pedir(movil, '?ok&adjunto');
    expect(guardado.headers.get('content-disposition')).toBe('attachment; filename="dibujo.svg"');
    expect(guardado.headers.get('content-security-policy')).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    );
    expect(await guardado.text()).toBe(SVG);
  });

  it('pasa a la pantalla el dispositivo y la consulta', async () => {
    const recibidas: PeticionDePantalla[] = [];
    const movil = await arrancar({ pantallas: [pantallaConRecurso(recibidas)] });
    await pedir(movil, '?ok&pieza=O1');
    expect(recibidas).toHaveLength(1);
    expect(recibidas[0]?.parametros.get('pieza')).toBe('O1');
    expect(recibidas[0]?.dispositivo).toBeTruthy();
  });

  it('sin móvil emparejado contesta 403 y no llama al recurso', async () => {
    const recibidas: PeticionDePantalla[] = [];
    const movil = await arrancar({ pantallas: [pantallaConRecurso(recibidas)] });
    const respuesta = await pedir(movil, '?ok', false);
    expect(respuesta.status).toBe(403);
    expect(recibidas).toHaveLength(0);
    expect(await respuesta.text()).not.toContain('svg');
  });

  it('si el recurso rechaza, 404 sin datos y con la política de siempre', async () => {
    const movil = await arrancar({ pantallas: [pantallaConRecurso()] });
    const respuesta = await pedir(movil, '');
    expect(respuesta.status).toBe(404);
    expect(respuesta.headers.get('content-security-policy')).toBe("default-src 'self'");
    expect(await respuesta.text()).not.toContain('No hay figura');
  });
});
