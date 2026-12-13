import type { DocumentoDeLaNube } from '../../../src/aplicacion/movil/nube.ts';
import { COLECCION_DE_USUARIOS, SUBCOLECCION_DE_TROZOS } from '../../../src/aplicacion/movil/rutas.ts';
import type { NubeEnMemoria } from './nube-en-memoria.ts';

/**
 * Cómo miran y preparan la nube los pasos de MOVI. Es asíncrona porque la del emulador de Firestore (MOVI-1) lo es: las
 * ayudas leen la nube solo por esta vista, y el escenario de las reglas de seguridad cambia la de memoria por la del emulador.
 */
export interface VistaDeLaNube {
  leer(ruta: string): Promise<DocumentoDeLaNube | undefined>;
  /** Los documentos que están directamente en la colección. */
  listar(coleccion: string): Promise<readonly DocumentoDeLaNube[]>;
  /** Los trozos de PDF que hay en la nube, de todas las peticiones (documentos de una subcolección `SUBCOLECCION_DE_TROZOS`). */
  trozos(): Promise<readonly DocumentoDeLaNube[]>;
  /** Deja un documento tal cual, como si lo hubiera dejado quien puede escribirlo. */
  poner(ruta: string, campos: Readonly<Record<string, unknown>>): Promise<void>;
}

export function vistaEnMemoria(nube: NubeEnMemoria): VistaDeLaNube {
  return {
    leer: (ruta) => Promise.resolve(nube.documento(ruta)),
    listar: (coleccion) => Promise.resolve(nube.coleccion(coleccion)),
    trozos: () =>
      Promise.resolve(
        nube
          .bajo(`${COLECCION_DE_USUARIOS}/`)
          .filter((documento) => documento.ruta.includes(`/${SUBCOLECCION_DE_TROZOS}/`)),
      ),
    poner: (ruta, campos) => {
      nube.poner(ruta, campos);
      return Promise.resolve();
    },
  };
}
