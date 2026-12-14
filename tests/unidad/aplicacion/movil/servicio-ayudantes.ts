// Lo que comparten los tests del servicio del PC (`servicio.test.ts` y `servicio-cola.test.ts`): un dominio con preguntas abiertas, una
// IA de corrección que anota lo que corrige y el entorno que los junta. No es un fichero de tests: vitest solo recoge los *.test.ts.
import type { ContenidoDominio } from '../../../../src/aplicacion/comun/contenido.ts';
import type { IaDeExamenes, ParametrosJson, PeticionDeCorreccion } from '../../../../src/aplicacion/comun/puertos.ts';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { rutaDeUnaPeticion, UID_DEL_DUENO } from '../../../../src/aplicacion/movil/rutas.ts';
import { crearServicioDelPc } from '../../../../src/aplicacion/movil/servicio.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { codificar, objetivo, problema } from '../comun/revision-fabricas.ts';
import { RESPUESTA_DE_LA_ABIERTA } from '../recu/preguntas-abiertas-ayudantes.ts';
import { contextoDePrueba, type nubeEnMemoria } from './contexto-de-prueba.ts';

export const DOMINIO = 'ficticio';
export const PARAMETROS: ParametrosJson = {
  correcciones_por_pregunta_abierta: { valor: 1 },
  diferencia_maxima_nota_dudosa: { valor: 1 },
};

/** Guarda las preguntas abiertas como aprobado y devuelve el contenido tal como se publica: sin los `ejemplos` de cada abierta. */
export function guardarAbiertas(
  memoria: ReturnType<typeof ficherosEnMemoria>,
  ids: readonly string[],
): ContenidoDominio {
  const contenido = {
    dominio: DOMINIO,
    objetivos: [objetivo('O1')],
    categorias: [],
    items: ids.map((id) => ({ ...problema(id), enunciado: `Pregunta ${id}`, respuesta: RESPUESTA_DE_LA_ABIERTA })),
    tareas: [],
  };
  apuntarDominio(memoria.ficheros, DOMINIO);
  memoria.ficheros.escribir(`contenido/${DOMINIO}.json`, codificar(contenido));
  const { rubrica, referencia } = RESPUESTA_DE_LA_ABIERTA;
  const publicado = {
    ...contenido,
    items: contenido.items.map((item) => ({ ...item, respuesta: { rubrica, referencia } })),
  };
  return JSON.parse(JSON.stringify(publicado)) as ContenidoDominio;
}

/** Una IA que corrige y anota la pregunta en `registro`; `alCorregir` deja hacer algo mientras corrige. */
export function iaDeCorreccion(registro: string[], alCorregir?: () => void): IaDeExamenes {
  const sinUso = (): never => {
    throw new Error('Este test no usa este método');
  };
  return {
    reconocerExamenes: sinUso,
    escribirExamen: sinUso,
    corregirRespuesta: (entrada: PeticionDeCorreccion) => {
      registro.push(entrada.pregunta);
      alCorregir?.();
      return Promise.resolve({ criterios: [{ criterio: 'Argumento', nivel: 2, justificacion: 'Correcto' }] });
    },
  };
}

/** Un contexto con esas preguntas abiertas guardadas y la IA de corrección; `orden` recoge lo que la IA corrige. */
export function entornoConAbiertas(ids: readonly string[], alCorregir?: () => void) {
  const memoria = ficherosEnMemoria();
  const contenido = guardarAbiertas(memoria, ids);
  const orden: string[] = [];
  const { contexto } = contextoDePrueba({
    ficheros: memoria,
    ia: iaDeCorreccion(orden, alCorregir),
    parametros: () => PARAMETROS,
  });
  return { memoria, contenido, orden, contexto };
}

/** Arranca el servicio sobre la nube y devuelve el documento de la petición `p-rara` tal como queda. */
export async function arrancarYLeerLaRara(
  dependencias: ReturnType<typeof contextoDePrueba>['contexto']['dependencias'],
  reactiva: ReturnType<typeof nubeEnMemoria>,
) {
  const servicio = crearServicioDelPc(dependencias, reactiva.nube);
  await servicio.arrancar();
  const doc = reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rara'));
  await servicio.apagar();
  return doc;
}
