import { describe, expect, it } from 'vitest';
import { BYTES_MAXIMOS_DESCARGA_WEB } from '../../../src/dominio/comun/unidades.ts';
import type { AccionDePantalla, PeticionDePantalla } from '../../../src/interfaz/render/pantalla-web.ts';
import { pantallaConAccion, servidorPorTest } from './servidor-de-prueba.ts';
import type { ServidorDePrueba } from './servidor-de-prueba.ts';

// Los `POST` con ficheros del servidor real (`multipart/form-data`) y las acciones asíncronas (ticket
// `pant-pantallas-material`, «Material y lo que tarda en el PC» de `docs/areas/PANT.md`).

const arrancar = servidorPorTest();

/** Arranca un servidor con una acción en `/subir` que guarda lo que recibe, y devuelve cómo hablarle. */
async function conAccionQueGuarda(respuesta: string | Promise<string> = '/hecho') {
  const recibidas: PeticionDePantalla[] = [];
  const movil = await arrancar({
    pantallas: [
      pantallaConAccion('/subir', (peticion) => {
        recibidas.push(peticion);
        return respuesta;
      }),
    ],
  });
  return { movil, recibidas };
}

function publicar(movil: ServidorDePrueba, cuerpo: string | FormData, cabeceras: Record<string, string> = {}) {
  return fetch(`${movil.url}/subir`, {
    method: 'POST',
    redirect: 'manual',
    headers: { Origin: movil.url, Cookie: `dispositivo=${movil.emparejarMovil()}`, ...cabeceras },
    body: cuerpo,
  });
}

const BASURA = { 'Content-Type': 'multipart/form-data; boundary=x' };

describe('POST multipart', () => {
  it('pasa a la acción los campos de texto y los ficheros con su nombre y sus bytes', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    formulario.append('titulo', 'Apuntes');
    formulario.append('fichero', new File([new Uint8Array([1, 2, 3])], 'tema.pdf'));
    const respuesta = await publicar(movil, formulario);
    expect(respuesta.status).toBe(303);
    expect(recibidas).toHaveLength(1);
    expect(recibidas[0]?.parametros.get('titulo')).toBe('Apuntes');
    expect([...(recibidas[0]?.archivos ?? [])]).toEqual([
      ['fichero', { nombre: 'tema.pdf', bytes: new Uint8Array([1, 2, 3]) }],
    ]);
  });

  it('un fichero vacío no aparece en archivos', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    formulario.append('fichero', new File([], 'vacio.txt'));
    expect((await publicar(movil, formulario)).status).toBe(303);
    expect(recibidas[0]?.archivos?.size).toBe(0);
  });

  it('un campo de fichero sin fichero elegido no aparece en archivos', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    // Lo que manda el navegador: un fichero sin nombre y sin bytes, con tipo `application/octet-stream`.
    const formulario = new FormData();
    formulario.append('fichero', new Blob([], { type: 'application/octet-stream' }), '');
    formulario.append('titulo', 'a');
    expect((await publicar(movil, formulario)).status).toBe(303);
    expect(recibidas[0]?.archivos?.has('fichero')).toBe(false);
    expect(recibidas[0]?.parametros.get('titulo')).toBe('a');
  });

  it('un multipart roto da 404 y no ejecuta la acción', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    expect((await publicar(movil, 'esto no es un multipart', BASURA)).status).toBe(404);
    expect(recibidas).toEqual([]);
  });

  it('un multipart sin boundary da 404 y no ejecuta la acción', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const respuesta = await publicar(movil, '--x\r\n\r\n--x--', { 'Content-Type': 'multipart/form-data' });
    expect(respuesta.status).toBe(404);
    expect(recibidas).toEqual([]);
  });

  it('un fichero del tamaño máximo de una descarga cabe: el margen cubre el envoltorio', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    formulario.append('fichero', new File([new Uint8Array(BYTES_MAXIMOS_DESCARGA_WEB)], 'grande.bin'));
    expect((await publicar(movil, formulario)).status).toBe(303);
    expect(recibidas[0]?.archivos?.get('fichero')?.bytes.length).toBe(BYTES_MAXIMOS_DESCARGA_WEB);
  });

  it('un multipart que pasa del tope y del margen da 404 y no ejecuta la acción', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    // 100 000 bytes de más: pasa de los 64 KiB de margen del envoltorio.
    formulario.append('fichero', new File([new Uint8Array(BYTES_MAXIMOS_DESCARGA_WEB + 100_000)], 'enorme.bin'));
    expect((await publicar(movil, formulario)).status).toBe(404);
    expect(recibidas).toEqual([]);
  });
});

describe('POST urlencoded', () => {
  it('no trae archivos', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const cabeceras = { 'Content-Type': 'application/x-www-form-urlencoded' };
    expect((await publicar(movil, 'a=1', cabeceras)).status).toBe(303);
    expect(recibidas[0]?.parametros.get('a')).toBe('1');
    expect(recibidas[0] !== undefined && 'archivos' in recibidas[0]).toBe(false);
  });

  it('un cuerpo de más de 64 KiB sigue dando 404', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const cabeceras = { 'Content-Type': 'application/x-www-form-urlencoded' };
    expect((await publicar(movil, `a=${'b'.repeat(70_000)}`, cabeceras)).status).toBe(404);
    expect(recibidas).toEqual([]);
  });
});

describe('acciones asíncronas', () => {
  it('el servidor espera la ruta de la acción y redirige a ella', async () => {
    const lenta = new Promise<string>((resolver) => {
      setTimeout(() => {
        resolver('/espera?ok=1');
      }, 30);
    });
    const { movil } = await conAccionQueGuarda(lenta);
    const respuesta = await publicar(movil, 'a=b');
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('location')).toBe('/espera?ok=1');
  });

  it('una acción que rechaza da el mismo 500 que una que lanza, y el servidor sigue', async () => {
    const lanzar: AccionDePantalla = () => {
      throw new Error('secreto interno');
    };
    const rechazar: AccionDePantalla = () => Promise.reject(new Error('secreto interno'));
    const resultados: { estado: number; cuerpo: string }[] = [];
    for (const accion of [lanzar, rechazar]) {
      const movil = await arrancar({ pantallas: [pantallaConAccion('/subir', accion)] });
      const respuesta = await publicar(movil, 'a=b');
      resultados.push({ estado: respuesta.status, cuerpo: await respuesta.text() });
      expect((await fetch(`${movil.url}/no-existe`)).status).toBe(404);
    }
    expect(resultados).toEqual([
      { estado: 500, cuerpo: 'Ha fallado el servidor.' },
      { estado: 500, cuerpo: 'Ha fallado el servidor.' },
    ]);
  });
});
