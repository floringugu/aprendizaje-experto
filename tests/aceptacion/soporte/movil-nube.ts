import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import {
  ESTADO_CON_ERROR,
  ESTADO_EN_CURSO,
  ESTADO_PENDIENTE,
  MOTIVO_LA_IA_NO_PUDO,
  TIPO_CORREGIR,
  TIPO_REDACTAR,
  TIPO_REVISAR,
  UID_DEL_DUENO,
  VERSION_DE_LA_COPIA,
  coleccionDePeticiones,
  rutaDelManifiestoDeLaCopia,
  rutaDelMaterial,
  rutaDeUnaPeticion,
  rutaDeUnTrozoDeLaCopia,
} from '../../../src/aplicacion/movil/rutas.ts';
import type { MaterialPublicado, PeticionDeLaNube } from '../../../src/aplicacion/movil/rutas.ts';
import { crearServicioDelPc } from '../../../src/aplicacion/movil/servicio.ts';
import type { ServicioDelPc } from '../../../src/aplicacion/movil/servicio.ts';
import type { DocumentoDeLaNube } from '../../../src/aplicacion/movil/nube.ts';
import type { Aplicacion } from '../../../src/aplicacion/comun/aplicacion.ts';
import { presente } from './comprobar.ts';
import { PERSONA_PREPARADORA } from './escenario-movil.ts';
import { practicarEnElMovil } from './movil-practica.ts';
import type { Mundo } from './mundo.ts';
import { soloFecha } from './reloj.ts';

const CARACTERES_POR_TROZO = 500_000;

/** El servicio del PC de este escenario: se crea la primera vez que un paso lo pide y sobre las dependencias del PC. */
export function servicioDe(actual: Mundo): ServicioDelPc {
  actual.movil.servicio ??= crearServicioDelPc(actual.dependenciasDe('pc'), actual.movil.clienteDelServicio);
  return actual.movil.servicio;
}

/** Arranca el servicio del PC y lo anota como en marcha. */
export async function arrancarElServicio(actual: Mundo): Promise<ServicioDelPc> {
  const servicio = servicioDe(actual);
  await servicio.arrancar();
  actual.movil.servicioEnMarcha = true;
  return servicio;
}

/** Apaga el servicio del PC: lo que llegue después espera en la cola. */
export async function apagarElServicio(actual: Mundo): Promise<void> {
  await servicioDe(actual).apagar();
  actual.movil.servicioEnMarcha = false;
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

export async function peticionesDe(actual: Mundo, tipo: string): Promise<readonly PeticionDeLaNube[]> {
  return (await peticionesDeLaNube(actual)).filter((peticion) => peticion.tipo === tipo);
}

export async function peticionesDeCorregir(actual: Mundo, item: string): Promise<readonly PeticionDeLaNube[]> {
  return (await peticionesDe(actual, TIPO_CORREGIR)).filter((peticion) => peticion.campos['item'] === item);
}

export async function peticionesDeRedactar(actual: Mundo, documento: string): Promise<readonly PeticionDeLaNube[]> {
  return (await peticionesDe(actual, TIPO_REDACTAR)).filter((peticion) => peticion.campos['documento'] === documento);
}

export async function peticionesDeRevisar(
  actual: Mundo,
  item: string,
  decision: string,
): Promise<readonly PeticionDeLaNube[]> {
  return (await peticionesDe(actual, TIPO_REVISAR)).filter(
    (peticion) => peticion.campos['item'] === item && peticion.campos['decision'] === decision,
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

/** El documento de material de la nube de este contenido: la única función que lo construye (la `huella` es el largo de su JSON). */
export function documentoDelMaterial(contenido: ContenidoDominio): MaterialPublicado {
  return { huella: JSON.stringify(contenido).length, contenido };
}

/** El PC publica en la nube el contenido aprobado de un dominio, como al arrancar el servicio. */
export async function publicarElMaterial(actual: Mundo, dominio: string): Promise<void> {
  const documento = documentoDelMaterial(actual.contenido(dominio).toContenido());
  await actual.movil.vista.poner(rutaDelMaterial(UID_DEL_DUENO, dominio), { ...documento });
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
  await vista.poner(rutaDelManifiestoDeLaCopia(UID_DEL_DUENO), { version: VERSION_DE_LA_COPIA, trozos: trozos.length });
}

/** El `progreso.json` que hay en la nube, o `undefined` si nadie ha subido una copia. */
export async function leerCopiaDeLaNube(actual: Mundo): Promise<string | undefined> {
  const vista = actual.movil.vista;
  const manifiesto = await vista.leer(rutaDelManifiestoDeLaCopia(UID_DEL_DUENO));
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

/** Deja en la nube una copia del progreso con `cantidad` intentos del objetivo, practicados en el móvil preparador. */
export function prepararCopiaEnLaNube(actual: Mundo, cantidad: number, objetivo: string): void {
  actual.contenido().asegurarItemsPorObjetivo(cantidad);
  actual.prepararAsincrono(async () => {
    actual.terminarDiagnosticoSinItems(PERSONA_PREPARADORA);
    practicarEnElMovil(actual, { cantidad, objetivo, persona: PERSONA_PREPARADORA });
    const bytes = presente(
      actual.movil.externosDelPreparador.ficheros.leer('progreso.json'),
      'el progreso.json del móvil preparador',
    );
    await dejarCopiaEnLaNube(actual, new TextDecoder().decode(bytes));
  });
}

/** El contenido del dominio que está publicado en la nube, o `undefined` si no se ha publicado. */
export async function materialDeLaNube(actual: Mundo, dominio = actual.dominio): Promise<ContenidoDominio | undefined> {
  const documento = await actual.movil.vista.leer(rutaDelMaterial(UID_DEL_DUENO, dominio));
  return (documento?.campos as MaterialPublicado | undefined)?.contenido;
}

/** Deja un documento de petición en la cola de la nube, tal como lo habría dejado la app o el servicio. */
export async function dejarPeticionEnLaNube(
  actual: Mundo,
  peticion: Omit<PeticionDeLaNube, 'creada'> & { readonly creada?: number },
): Promise<void> {
  const { id, tipo, estado, campos, resultado } = peticion;
  const creada = peticion.creada ?? actual.reloj.ahora().getTime();
  await actual.movil.vista.poner(rutaDeUnaPeticion(UID_DEL_DUENO, id), {
    tipo,
    estado,
    creada,
    campos,
    ...(resultado === undefined ? {} : { resultado }),
  });
}

/** Los contenidos aprobados del PC en este momento, para que el móvil los recoja como estaban. */
export function materialDelPc(actual: Mundo): ReadonlyMap<string, ContenidoDominio> {
  const { contenidoDelPc, dominiosDelPc } = actual.movil;
  return new Map(
    dominiosDelPc().flatMap((dominio): [string, ContenidoDominio][] => {
      const contenido = contenidoDelPc(dominio);
      return contenido === undefined ? [] : [[dominio, contenido]];
    }),
  );
}

/** Los `campos` de la petición de corregir `item` que deja la app: la respuesta de la persona, con su confianza y la fecha de hoy. */
export function camposDePeticionDeCorregir(actual: Mundo, item: string): PeticionDeLaNube['campos'] {
  return {
    dominio: actual.dominio,
    item,
    respuesta: 'Respuesta de la persona',
    confianza: actual.confianza,
    respondida: soloFecha(actual.reloj.ahora()),
  };
}

/** Cuántos servidores de red escuchan ahora en este proceso: lo único observable de que algo abrió un puerto. */
export function servidoresEscuchando(): number {
  return process.getActiveResourcesInfo().filter((recurso) => recurso === 'TCPServerWrap').length;
}

/** Vuelve la conexión del móvil: la app sube lo que esperaba y, si hay servicio, se espera a que quede en reposo. */
export async function volverLaConexion(actual: Mundo): Promise<void> {
  const app = await actual.listoAsincrono();
  actual.movil.clienteDelMovil.conectar();
  await app.alVolverLaConexion();
  await actual.movil.servicio?.esperarAReposo();
}

/** El servicio del PC arranca un momento, resuelve lo que hay en la cola hasta quedar en reposo y se apaga. */
export async function dejarQueElServicioResuelva(actual: Mundo): Promise<void> {
  const servicio = await arrancarElServicio(actual);
  await servicio.esperarAReposo();
  await apagarElServicio(actual);
}

/**
 * Espera a que el servicio del PC (si lo hay) quede en reposo y, con conexión, la app recoge lo que dejó en la cola.
 * Sin servicio, o con el móvil sin conexión, no recoge nada: lo que pide ese caso lo comprueba el paso que llama.
 */
export async function esperarAlServicioYRecoger(actual: Mundo, app: Aplicacion): Promise<void> {
  await actual.movil.servicio?.esperarAReposo();
  if (actual.movil.servicio !== undefined && actual.movil.clienteDelMovil.conectada()) {
    await app.recogerResultados();
  }
}
