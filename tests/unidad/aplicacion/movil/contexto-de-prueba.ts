// El contexto de los hacedores del servicio del PC (MOVI-2) para los tests: ficheros en memoria, la revisión de MATE de verdad y
// la nube sin uso. No es un fichero de tests: vitest solo recoge los *.test.ts, así que aquí no se ejecuta nada.
import type { IaDeExamenes, ParametrosJson, RedactorIa } from '../../../../src/aplicacion/comun/puertos.ts';
import { crearRevisionDelMaterial } from '../../../../src/aplicacion/mate/revision-del-material.ts';
import type { ContextoDelServicio } from '../../../../src/aplicacion/movil/hacedores.ts';
import type { DocumentoDeLaNube, Nube } from '../../../../src/aplicacion/movil/nube.ts';
import type { PeticionDeLaNube } from '../../../../src/aplicacion/movil/rutas.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { externosDe } from '../comun/revision-fabricas.ts';

const sinUso = (): never => {
  throw new Error('Este test no usa la nube');
};

/** Una nube que falla si alguien la usa: los hacedores devuelven un desenlace, y escribirlo en la nube es cosa del servicio. */
const NUBE_SIN_USO: Nube = {
  conectada: sinUso,
  leer: sinUso,
  listar: sinUso,
  escribir: sinUso,
  reclamar: sinUso,
  oir: sinUso,
};

/** Una nube en memoria: los documentos por su ruta, y cada lote que se escribió. Un lote sin campos borra el documento. */
export function nubeEnMemoria(inicial: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {}) {
  const documentos = new Map<string, Readonly<Record<string, unknown>>>(Object.entries(inicial));
  const lotes: (readonly { readonly ruta: string }[])[] = [];
  const nube: Nube = {
    conectada: () => true,
    leer: (ruta) => {
      const campos = documentos.get(ruta);
      return Promise.resolve(campos === undefined ? undefined : { ruta, campos });
    },
    // Los documentos directos de la colección: la ruta empieza por `coleccion/` y no tiene más barras.
    listar: (coleccion) =>
      Promise.resolve(
        [...documentos]
          .filter(([ruta]) => ruta.startsWith(`${coleccion}/`) && !ruta.slice(coleccion.length + 1).includes('/'))
          .map(([ruta, campos]): DocumentoDeLaNube => ({ ruta, campos })),
      ),
    escribir: (cambios) => {
      lotes.push(cambios.map(({ ruta }) => ({ ruta })));
      for (const { ruta, campos } of cambios) {
        if (campos === undefined) {
          documentos.delete(ruta);
        } else {
          documentos.set(ruta, { ...campos });
        }
      }
      return Promise.resolve('confirmado');
    },
    reclamar: () => Promise.resolve(false),
    oir: () => () => undefined,
  };
  return { nube, documentos, lotes };
}

export interface ContextoDePrueba {
  readonly contexto: ContextoDelServicio;
  readonly contenidos: ReadonlyMap<string, Uint8Array>;
  /** Cuántas veces pidió el hacedor publicar el material. */
  publicaciones(): number;
}

/**
 * Un contexto sobre ficheros en memoria. `ficheros` puede venir de otro contexto: así se prueba un servicio que se apaga y arranca de
 * nuevo (los ficheros se quedan; la revisión, con su hueco de deshacer en memoria, es nueva). `ia` es la IA de los exámenes y
 * `parametros`, una función que se lee en cada petición.
 */
export function contextoDePrueba(
  opciones: {
    readonly ficheros?: ReturnType<typeof ficherosEnMemoria>;
    readonly ia?: IaDeExamenes;
    /** La nube del contexto; sin ella, una que falla si alguien la usa. */
    readonly nube?: Nube;
    /** La IA que redacta borradores (`leerIa`); sin ella, no hay IA configurada. */
    readonly redactor?: RedactorIa;
    readonly parametros?: () => ParametrosJson;
  } = {},
): ContextoDePrueba {
  const { ficheros, contenidos } = opciones.ficheros ?? ficherosEnMemoria();
  const base = dependenciasDePrueba(ficheros, opciones.parametros ?? (() => ({})));
  let publicadas = 0;
  const contexto: ContextoDelServicio = {
    dependencias: { ...base, leerIaDeExamenes: () => opciones.ia, leerIa: () => opciones.redactor },
    nube: opciones.nube ?? NUBE_SIN_USO,
    revision: crearRevisionDelMaterial(externosDe(ficheros)),
    publicarElMaterial: () => {
      publicadas += 1;
      return Promise.resolve();
    },
  };
  return { contexto, contenidos, publicaciones: () => publicadas };
}

/** Una petición de la cola, ya reclamada, con esos campos. */
export function peticionDe(id: string, tipo: string, campos: Readonly<Record<string, unknown>>): PeticionDeLaNube {
  return { id, tipo, estado: 'en_curso', creada: 0, campos };
}
