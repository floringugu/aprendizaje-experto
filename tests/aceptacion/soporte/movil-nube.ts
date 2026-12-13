import {
  ESTADO_CON_ERROR,
  ESTADO_EN_CURSO,
  ESTADO_PENDIENTE,
  MOTIVO_LA_IA_NO_PUDO,
  UID_DEL_DUENO,
  coleccionDePeticiones,
  rutaDeLaCopia,
  rutaDelMaterial,
  rutaDeUnTrozoDeLaCopia,
} from '../../../src/aplicacion/movil/rutas.ts';
import type { PeticionDeLaNube } from '../../../src/aplicacion/movil/rutas.ts';
import { crearServicioDelPc } from '../../../src/aplicacion/movil/servicio.ts';
import type { ServicioDelPc } from '../../../src/aplicacion/movil/servicio.ts';
import type { DocumentoDeLaNube } from '../../../src/aplicacion/movil/nube.ts';
import type { Mundo } from './mundo.ts';

const CARACTERES_POR_TROZO = 500_000;
const VERSION_DE_LA_COPIA = 1;

/** El servicio del PC de este escenario: se crea la primera vez que un paso lo pide y sobre las dependencias del PC. */
export function servicioDe(actual: Mundo): ServicioDelPc {
  actual.movil.servicio ??= crearServicioDelPc(actual.dependenciasDe('pc'), actual.movil.clienteDelServicio);
  return actual.movil.servicio;
}

function comoPeticion(documento: DocumentoDeLaNube): PeticionDeLaNube {
  const { tipo, estado, creada, campos, resultado } = documento.campos as Omit<PeticionDeLaNube, 'id'>;
  return {
    id: documento.ruta.slice(documento.ruta.lastIndexOf('/') + 1),
    tipo,
    estado,
    creada,
    campos,
    ...(resultado === undefined ? {} : { resultado }),
  };
}

/** Las peticiones de la cola del dueño, de la más antigua a la más nueva. */
export async function peticionesDeLaNube(actual: Mundo): Promise<readonly PeticionDeLaNube[]> {
  const documentos = await actual.movil.vista.listar(coleccionDePeticiones(UID_DEL_DUENO));
  return documentos.map(comoPeticion).sort((una, otra) => una.creada - otra.creada);
}

async function peticionesDe(actual: Mundo, tipo: string): Promise<readonly PeticionDeLaNube[]> {
  return (await peticionesDeLaNube(actual)).filter((peticion) => peticion.tipo === tipo);
}

export async function peticionesDeCorregir(actual: Mundo, item: string): Promise<readonly PeticionDeLaNube[]> {
  return (await peticionesDe(actual, 'corregir')).filter((peticion) => peticion.campos['item'] === item);
}

export async function peticionesDeRedactar(actual: Mundo, documento: string): Promise<readonly PeticionDeLaNube[]> {
  return (await peticionesDe(actual, 'redactar')).filter((peticion) => peticion.campos['documento'] === documento);
}

export async function peticionesDeRevisar(
  actual: Mundo,
  item: string,
  decision?: string,
): Promise<readonly PeticionDeLaNube[]> {
  return (await peticionesDe(actual, 'revisar')).filter(
    (peticion) =>
      peticion.campos['item'] === item && (decision === undefined || peticion.campos['decision'] === decision),
  );
}

/** Espera en la cola: el servicio no la ha hecho (sin resultado) y no está ni hecha ni con error. */
export function esperaEnLaCola(peticion: PeticionDeLaNube): boolean {
  return (
    peticion.resultado === undefined && (peticion.estado === ESTADO_PENDIENTE || peticion.estado === ESTADO_EN_CURSO)
  );
}

/** El resultado dice que la IA no pudo hacerla, y la petición quedó con error. */
export function falloLaIa(peticion: PeticionDeLaNube): boolean {
  return peticion.estado === ESTADO_CON_ERROR && peticion.resultado?.['motivo'] === MOTIVO_LA_IA_NO_PUDO;
}

/** El PC publica en la nube el contenido aprobado de un dominio, como al arrancar el servicio. */
export async function publicarElMaterial(actual: Mundo, dominio: string): Promise<void> {
  const contenido = actual.contenido(dominio).toContenido();
  const huella = JSON.stringify(contenido).length;
  await actual.movil.vista.poner(rutaDelMaterial(UID_DEL_DUENO, dominio), { huella, contenido });
}

/** Deja en la nube la copia del progreso (el `progreso.json` entero), partida en trozos con su manifiesto. */
export async function dejarCopiaEnLaNube(actual: Mundo, texto: string): Promise<void> {
  const trozos: string[] = [];
  for (let desde = 0; desde < texto.length; desde += CARACTERES_POR_TROZO) {
    trozos.push(texto.slice(desde, desde + CARACTERES_POR_TROZO));
  }
  const vista = actual.movil.vista;
  for (const [n, trozo] of trozos.entries()) {
    await vista.poner(rutaDeUnTrozoDeLaCopia(UID_DEL_DUENO, n), { texto: trozo });
  }
  await vista.poner(rutaDeLaCopia(UID_DEL_DUENO), { version: VERSION_DE_LA_COPIA, trozos: trozos.length });
}

/** El `progreso.json` que hay en la nube, o `undefined` si nadie ha subido una copia. */
export async function leerCopiaDeLaNube(actual: Mundo): Promise<string | undefined> {
  const vista = actual.movil.vista;
  const manifiesto = await vista.leer(rutaDeLaCopia(UID_DEL_DUENO));
  if (manifiesto === undefined) {
    return undefined;
  }
  const cuantos = Number(manifiesto.campos['trozos']);
  let texto = '';
  for (let n = 0; n < cuantos; n += 1) {
    const trozo = await vista.leer(rutaDeUnTrozoDeLaCopia(UID_DEL_DUENO, n));
    texto += typeof trozo?.campos['texto'] === 'string' ? trozo.campos['texto'] : '';
  }
  return texto;
}
