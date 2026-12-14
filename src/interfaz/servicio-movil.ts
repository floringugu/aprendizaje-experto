import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Dependencias } from '../aplicacion/comun/dependencias.ts';
import type { Nube } from '../aplicacion/movil/nube.ts';
import { crearServicioDelPc, type ServicioDelPc } from '../aplicacion/movil/servicio.ts';
import { abrirNubeDeFirestore, rutaClaveDeServicio } from '../infraestructura/movil/nube-firestore.ts';
import { carpetaDeDatos, componerDependenciasEnPc } from './dependencias-en-pc.ts';

// Punto de entrada del servicio del PC para la app del móvil (MOVI-2): abre él la conexión saliente con Firestore usando la
// cuenta de servicio, sin escuchar en ningún puerto, y atiende la cola con `claude -p`. Corre independiente de la web del PC.

export interface ArranqueDelServicio {
  readonly entorno: NodeJS.ProcessEnv;
  readonly existeFichero?: (ruta: string) => boolean;
  readonly abrirNube?: (rutaClave: string, alError: (error: Error) => void) => Nube;
  readonly crearDependencias?: (entorno: NodeJS.ProcessEnv) => Promise<Dependencias>;
  readonly escribirSalida?: (linea: string) => void;
  readonly escribirError?: (linea: string) => void;
  /** Se llama tras un error de cualquier suscripción (la cola o los trozos): Firestore la cancela y el servicio ya no oiría nada. */
  readonly alPerderLaCola?: () => void;
}

/**
 * Arranca el servicio del PC: comprueba que existe la clave de la cuenta de servicio, abre Firestore y empieza a oír la cola.
 * Devuelve el servicio en marcha, o `undefined` si falta la clave (dejando el aviso en `escribirError`).
 */
export async function iniciarServicioMovil(opciones: ArranqueDelServicio): Promise<ServicioDelPc | undefined> {
  const rutaClave = rutaClaveDeServicio(opciones.entorno);
  const existe = opciones.existeFichero ?? existsSync;
  const escribirError = opciones.escribirError ?? ((linea) => process.stderr.write(`${linea}\n`));
  if (!existe(rutaClave)) {
    escribirError(`No arranco: falta la clave de la cuenta de servicio en ${rutaClave}.`);
    return undefined;
  }
  const abrir = opciones.abrirNube ?? abrirNubeDeFirestore;
  const nube = abrir(rutaClave, (error) => {
    escribirError(`Error oyendo Firestore: ${error.message}`);
    opciones.alPerderLaCola?.();
  });
  const crearDependencias =
    opciones.crearDependencias ??
    ((entorno) => componerDependenciasEnPc({ carpeta: carpetaDeDatos(entorno), direccion: '' }));
  const dependencias = await crearDependencias(opciones.entorno);
  const servicio = crearServicioDelPc(dependencias, nube, (error) => {
    escribirError(`Error atendiendo la cola: ${error instanceof Error ? error.message : String(error)}`);
  });
  await servicio.arrancar();
  const escribirSalida = opciones.escribirSalida ?? ((linea) => process.stdout.write(`${linea}\n`));
  escribirSalida(`Servicio del móvil en marcha (clave: ${rutaClave}).`);
  return servicio;
}

const ejecutadoDirectamente = process.argv[1] !== undefined && path.resolve(process.argv[1]) === import.meta.filename;

if (ejecutadoDirectamente) {
  const marcha: { servicio?: ServicioDelPc | undefined } = {};
  const parar = (codigo: number): void => {
    void (marcha.servicio?.apagar() ?? Promise.resolve()).finally(() => {
      process.exit(codigo);
    });
  };
  // Sin la suscripción el servicio sigue vivo pero sordo: mejor que se pare con un código de error y lo reinicie quien lo lanzó.
  marcha.servicio = await iniciarServicioMovil({
    entorno: process.env,
    alPerderLaCola: () => {
      parar(1);
    },
  });
  if (marcha.servicio === undefined) {
    process.exitCode = 1;
  } else {
    process.once('SIGINT', () => {
      parar(0);
    });
    process.once('SIGTERM', () => {
      parar(0);
    });
  }
}
