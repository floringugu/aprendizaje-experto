import { describe, expect, it } from 'vitest';
import { BYTES_MAXIMOS_DESCARGA_WEB } from '../../../src/dominio/comun/unidades.ts';
import { BYTES_MAXIMOS_DE_UNA_SUBIDA } from '../../../src/interfaz/render/pantalla-web.ts';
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

/** Un mebibyte, como texto: ESLint no admite números sueltos. */
const UN_MEBIBYTE = Number('1048576');

/**
 * Publica un multipart de un solo fichero de `mebibytes` MiB sin armarlo entero en memoria: el cuerpo sale a trozos de
 * 1 MiB entre las cabeceras de la parte y el cierre del `boundary`.
 */
function publicarUnFicheroEnFlujo(movil: ServidorDePrueba, mebibytes: number) {
  const codificador = new TextEncoder();
  const cabecera = codificador.encode(
    '--limite\r\nContent-Disposition: form-data; name="fichero"; filename="enorme.bin"\r\n' +
      'Content-Type: application/octet-stream\r\n\r\n',
  );
  const cierre = codificador.encode('\r\n--limite--\r\n');
  let enviados = 0;
  const cuerpo = new ReadableStream<Uint8Array>({
    pull(controlador) {
      if (enviados === 0) {
        controlador.enqueue(cabecera);
      }
      if (enviados < mebibytes) {
        controlador.enqueue(new Uint8Array(UN_MEBIBYTE));
      } else {
        controlador.enqueue(cierre);
        controlador.close();
      }
      enviados += 1;
    },
  });
  return fetch(`${movil.url}/subir`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      Origin: movil.url,
      Cookie: `dispositivo=${movil.emparejarMovil()}`,
      'Content-Type': 'multipart/form-data; boundary=limite',
    },
    body: cuerpo,
    duplex: 'half',
  });
}

/** El fichero de `bytes` bytes que lleva el nombre `nombre`, de ceros. */
function ficheroDe(bytes: number, nombre: string): File {
  return new File([new Uint8Array(bytes)], nombre);
}

/** Cuántos mebibytes hacen falta para pasar del tope de una subida más el margen del envoltorio (de 64 KiB). */
const MEBIBYTES_QUE_SE_PASAN = BYTES_MAXIMOS_DE_UNA_SUBIDA / UN_MEBIBYTE + 1;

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
      ['fichero', [{ nombre: 'tema.pdf', bytes: new Uint8Array([1, 2, 3]) }]],
    ]);
  });

  it('varios ficheros del mismo campo llegan todos, en orden, con su nombre y sus bytes', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    formulario.append('fichero', new File([new Uint8Array([1])], 'uno.pdf'));
    formulario.append('fichero', new File([new Uint8Array([2, 2])], 'dos.docx'));
    formulario.append('fichero', new File([new Uint8Array([3, 3, 3])], 'tres.pptx'));
    expect((await publicar(movil, formulario)).status).toBe(303);
    expect([...(recibidas[0]?.archivos ?? [])]).toEqual([
      [
        'fichero',
        [
          { nombre: 'uno.pdf', bytes: new Uint8Array([1]) },
          { nombre: 'dos.docx', bytes: new Uint8Array([2, 2]) },
          { nombre: 'tres.pptx', bytes: new Uint8Array([3, 3, 3]) },
        ],
      ],
    ]);
    expect(recibidas[0]?.subidaDemasiadoGrande).toBeUndefined();
  });

  it('los ficheros de campos distintos van cada uno a su campo', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    formulario.append('fichero', new File([new Uint8Array([1])], 'a.pdf'));
    formulario.append('portada', new File([new Uint8Array([2])], 'p.png'));
    formulario.append('fichero', new File([new Uint8Array([3])], 'b.pdf'));
    expect((await publicar(movil, formulario)).status).toBe(303);
    const archivos = recibidas[0]?.archivos;
    expect(archivos?.get('fichero')?.map((archivo) => archivo.nombre)).toEqual(['a.pdf', 'b.pdf']);
    expect(archivos?.get('portada')?.map((archivo) => archivo.nombre)).toEqual(['p.png']);
  });

  it('un campo con un fichero elegido y otro vacío cuenta solo el que tiene contenido', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    formulario.append('fichero', new File([], 'vacio.pdf'));
    formulario.append('fichero', new File([new Uint8Array([7])], 'lleno.pdf'));
    expect((await publicar(movil, formulario)).status).toBe(303);
    expect(recibidas[0]?.archivos?.get('fichero')).toEqual([{ nombre: 'lleno.pdf', bytes: new Uint8Array([7]) }]);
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

  it('un fichero de una descarga más 100 000 bytes cabe: la subida entera admite mucho más', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    formulario.append('fichero', ficheroDe(BYTES_MAXIMOS_DESCARGA_WEB + 100_000, 'grande.bin'));
    expect((await publicar(movil, formulario)).status).toBe(303);
    expect(recibidas[0]?.archivos?.get('fichero')?.[0]?.bytes.length).toBe(BYTES_MAXIMOS_DESCARGA_WEB + 100_000);
  });

  it('dos ficheros de una descarga cada uno caben: el tope es el de la subida entera', async () => {
    const { movil, recibidas } = await conAccionQueGuarda();
    const formulario = new FormData();
    formulario.append('fichero', ficheroDe(BYTES_MAXIMOS_DESCARGA_WEB, 'a.bin'));
    formulario.append('fichero', ficheroDe(BYTES_MAXIMOS_DESCARGA_WEB, 'b.bin'));
    expect((await publicar(movil, formulario)).status).toBe(303);
    expect(recibidas[0]?.archivos?.get('fichero')?.map((archivo) => archivo.bytes.length)).toEqual([
      BYTES_MAXIMOS_DESCARGA_WEB,
      BYTES_MAXIMOS_DESCARGA_WEB,
    ]);
  });

  it('una subida que pasa del tope no da 404: la acción se ejecuta una vez, sin archivos, con la marca', async () => {
    const { movil, recibidas } = await conAccionQueGuarda('/material?subida=grande');
    const respuesta = await publicarUnFicheroEnFlujo(movil, MEBIBYTES_QUE_SE_PASAN);
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('location')).toBe('/material?subida=grande');
    expect(recibidas).toHaveLength(1);
    expect(recibidas[0]?.subidaDemasiadoGrande).toBe(true);
    expect([...(recibidas[0]?.parametros ?? [])]).toEqual([]);
    expect(recibidas[0] !== undefined && 'archivos' in recibidas[0]).toBe(false);
  }, 60_000);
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
