// Un servidor real de `node:http` en un puerto libre, con la aplicación de verdad y ficheros en memoria. No es
// un fichero de tests: vitest solo recoge los *.test.ts.
import { request } from 'node:http';
import type { IncomingMessage } from 'node:http';
import path from 'node:path';
import { afterEach } from 'vitest';
import { crearAplicacion } from '../../../src/aplicacion/comun/aplicacion.ts';
import { paginaDeEmparejamiento } from '../../../src/interfaz/paginas.ts';
import { cargarPantallas } from '../../../src/interfaz/registro-de-pantallas.ts';
import type { AccionDePantalla, PantallaWeb } from '../../../src/interfaz/render/pantalla-web.ts';
import { rechazar } from '../../../src/aplicacion/comun/resultado.ts';
import { iniciarServidor } from '../../../src/interfaz/servidor-http.ts';
import type { OpcionesServidor, ServidorEnMarcha } from '../../../src/interfaz/servidor-http.ts';
import { dependenciasDePrueba } from '../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../aplicacion/comun/ficheros-en-memoria.ts';
import { emparejarOtroMovil, escribirDominioDePrueba, PARAMETROS_DE_PRUEBA } from './pantallas/peticion-de-prueba.ts';

const RAIZ = path.resolve(import.meta.dirname, '..', '..', '..', 'src', 'interfaz');

export const NOMBRE_PROPIO = '192.168.1.20';

export interface ServidorDePrueba extends ServidorEnMarcha {
  /** `http://localhost:<puerto>` */
  readonly url: string;
  /** Empareja un móvil como lo haría el QR y devuelve su token. */
  emparejarMovil(): string;
  readonly aplicacion: ReturnType<typeof crearAplicacion>;
}

export interface AjustesDelServidor {
  /** Pantallas de prueba, en lugar de las de verdad (`src/interfaz/pantallas/`), que son las de por defecto. */
  readonly pantallas?: readonly PantallaWeb[];
  readonly direccionRemota?: (peticion: IncomingMessage) => string | undefined;
  readonly carpetas?: OpcionesServidor['carpetas'];
  /** El puerto en el que escuchar; por defecto, uno libre. */
  readonly puerto?: number;
  /** Los nombres (`Host`) propios del PC, además de los de loopback; por defecto, solo `NOMBRE_PROPIO`. */
  readonly nombresPropios?: readonly string[];
  /** El origen HTTPS (`ORIGEN`), ya normalizado; por defecto, no hay y el servidor se comporta como sin él. */
  readonly origen?: string;
}

async function arrancarServidor(ajustes: AjustesDelServidor = {}): Promise<ServidorDePrueba> {
  const { ficheros } = ficherosEnMemoria();
  // La aplicación de verdad lleva el dominio de las pruebas: la Sesión de práctica necesita uno que abrir.
  escribirDominioDePrueba(ficheros);
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => PARAMETROS_DE_PRUEBA));
  const enMarcha = await iniciarServidor({
    aplicacion,
    ficheros,
    puerto: ajustes.puerto ?? 0,
    nombresPropios: ajustes.nombresPropios ?? [NOMBRE_PROPIO],
    carpetas: ajustes.carpetas ?? { publica: path.join(RAIZ, 'publico'), cliente: path.join(RAIZ, 'cliente') },
    dibujarQr: (texto) => `<svg data-texto="${texto}"></svg>`,
    pantallas: ajustes.pantallas ?? (await cargarPantallas(path.join(RAIZ, 'pantallas'))),
    paginaDeEmparejamiento,
    ...(ajustes.direccionRemota === undefined ? {} : { direccionRemota: ajustes.direccionRemota }),
    ...(ajustes.origen === undefined ? {} : { origen: ajustes.origen }),
  });
  return {
    ...enMarcha,
    url: `http://localhost:${String(enMarcha.puerto)}`,
    aplicacion,
    emparejarMovil: () => emparejarOtroMovil(aplicacion),
  };
}

/** Una pantalla de prueba con una sola acción `POST` en `ruta`; su página siempre rechaza. */
export function pantallaConAccion(ruta: string, accion: AccionDePantalla): PantallaWeb {
  return { ruta, pagina: () => rechazar('Sin página'), acciones: { [ruta]: accion } };
}

export interface Contestacion {
  readonly estado: number;
  readonly cabeceras: Readonly<Record<string, string | string[] | undefined>>;
  readonly cuerpo: string;
}

/** Una petición con un `Host` cualquiera (y el método que se pida, `GET` por defecto): `fetch` no deja cambiarlo. */
export function pedirConHost(
  url: string,
  host: string,
  { metodo = 'GET', cabeceras = {} }: { metodo?: string; cabeceras?: Readonly<Record<string, string>> } = {},
): Promise<Contestacion> {
  return new Promise((resolver, rechazar) => {
    const peticion = request(url, { method: metodo, headers: { ...cabeceras, Host: host } }, (respuesta) => {
      const trozos: Buffer[] = [];
      respuesta.on('data', (trozo: Buffer) => trozos.push(trozo));
      respuesta.on('end', () => {
        resolver({
          estado: respuesta.statusCode ?? 0,
          cabeceras: respuesta.headers,
          cuerpo: Buffer.concat(trozos).toString('utf8'),
        });
      });
    });
    peticion.on('error', rechazar);
    peticion.end();
  });
}

/** Registra el cierre tras cada prueba y devuelve la función que arranca el servidor de esa prueba. */
export function servidorPorTest(): (ajustes?: AjustesDelServidor) => Promise<ServidorDePrueba> {
  let servidores: ServidorDePrueba[] = [];
  afterEach(async () => {
    await Promise.all(servidores.map((servidor) => servidor.cerrar()));
    servidores = [];
  });
  return async (ajustes) => {
    const servidor = await arrancarServidor(ajustes);
    servidores.push(servidor);
    return servidor;
  };
}

/** Un mebibyte, como texto: ESLint no admite números sueltos. */
export const UN_MEBIBYTE = Number('1048576');

/**
 * Publica en `ruta` un multipart de un solo fichero (campo `fichero`) de `mebibytes` MiB sin armarlo entero en memoria: el
 * cuerpo sale a trozos de 1 MiB entre las cabeceras de la parte y el cierre del `boundary`. Sirve para probar el tope de la
 * subida entera, que ningún `FormData` razonable alcanzaría sin gastar la memoria de la prueba.
 */
export function publicarUnFicheroEnFlujo(movil: ServidorDePrueba, ruta: string, mebibytes: number): Promise<Response> {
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
  return fetch(`${movil.url}${ruta}`, {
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
