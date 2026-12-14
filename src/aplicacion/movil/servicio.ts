import type { Dependencias } from '../comun/dependencias.ts';
import { crearRevisionDelMaterial } from '../mate/revision-del-material.ts';
import type { ContextoDelServicio, Desenlace, Hacedor } from './hacedores.ts';
import { hacerCorregir } from './hacer-corregir.ts';
import { estaListaParaRedactar, hacerRedactar } from './hacer-redactar.ts';
import { hacerRevisar } from './hacer-revisar.ts';
import type { DocumentoDeLaNube, Nube } from './nube.ts';
import { publicarElMaterial } from './publicar-material.ts';
import {
  ESTADO_CON_ERROR,
  ESTADO_EN_CURSO,
  ESTADO_PENDIENTE,
  MOTIVO_LA_IA_NO_PUDO,
  MOTIVO_TIPO_DESCONOCIDO,
  TIPO_CORREGIR,
  TIPO_REDACTAR,
  TIPO_REVISAR,
  UID_DEL_DUENO,
  coleccionDePeticiones,
  coleccionDeTrozos,
  compararPeticiones,
  rutaDeUnaPeticion,
} from './rutas.ts';
import type { PeticionDeLaNube } from './rutas.ts';

/** Lo que dice el resultado de una petición cuyo `tipo` el servicio no conoce (MOVI-2.8). */
const textoTipoDesconocido = (tipo: string): string => `El servicio no conoce el tipo de petición «${tipo}».`;

/** Lo que dice el resultado cuando un hacedor lanza una excepción inesperada: la petición acaba en `error` y el servicio sigue. */
const TEXTO_ERROR_INESPERADO = 'No se ha podido completar la petición. Vuelve a intentarlo más tarde.';

/** Los hacedores de la versión 1, por el `tipo` de la petición. */
const HACEDORES: Readonly<Record<string, Hacedor>> = {
  [TIPO_CORREGIR]: hacerCorregir,
  [TIPO_REDACTAR]: hacerRedactar,
  [TIPO_REVISAR]: hacerRevisar,
};

/**
 * El servicio del PC (MOVI-2): abre él la conexión con la nube con `firebase-admin`, sin escuchar en ningún puerto, y
 * hace cada petición con la IA del PC y los casos de MATE. Publica en la nube el material aprobado al arrancar y cuando cambia.
 */
export interface ServicioDelPc {
  /**
   * Publica el material (`publicarElMaterial`), hace las peticiones que esperaban y oye la cola (`Nube.oir`). Las peticiones las
   * ordena él con `compararPeticiones`: `Nube.listar` y `Nube.oir` no prometen ningún orden. El primer aviso de la cola rehace
   * también las `en_curso`, las que dejó a medias un servicio que se apagó (MOVI-2.5); los siguientes, solo las `pendiente`.
   * Rechaza, y el servicio queda parado, si falla esa primera publicación.
   */
  arrancar(): Promise<void>;
  /** Deja de oír la cola y los trozos: lo que llegue después espera en la cola. */
  apagar(): Promise<void>;
  /** Espera a que no quede ninguna petición en curso ni por hacer de las que ya oyó. */
  esperarAReposo(): Promise<void>;
  /** Lo que el PC cambia por su cuenta (aprobar en la web del PC) lo publica en la nube si el servicio está en marcha. */
  alCambiarElMaterial(): Promise<void>;
}

/** Estado mutable de una instancia del servicio: los oyentes activos, el último aviso de la cola y la cadena en serie. */
interface EstadoDelServicio {
  readonly contexto: ContextoDelServicio;
  readonly alError: (error: unknown) => void;
  readonly vigilantesDeTrozos: Map<string, () => void>;
  enMarcha: boolean;
  dejarDeOirCola: (() => void) | undefined;
  ultimosDocumentos: readonly DocumentoDeLaNube[];
  cadena: Promise<void>;
}

/** Convierte un documento de la colección de peticiones en una `PeticionDeLaNube`, o `undefined` si no tiene la forma esperada. */
function comoPeticion(documento: DocumentoDeLaNube): PeticionDeLaNube | undefined {
  const { tipo, estado, creada, campos } = documento.campos;
  if (
    typeof tipo !== 'string' ||
    typeof estado !== 'string' ||
    typeof creada !== 'number' ||
    typeof campos !== 'object' ||
    campos === null
  ) {
    return undefined;
  }
  const id = documento.ruta.slice(documento.ruta.lastIndexOf('/') + 1);
  return {
    id,
    tipo,
    estado: estado as PeticionDeLaNube['estado'],
    creada,
    campos: campos as Readonly<Record<string, unknown>>,
  };
}

/** Si la petición sigue esperando turno: `pendiente` siempre, y `en_curso` solo en el primer pase tras arrancar (MOVI-2.5). */
function esAtendible(peticion: PeticionDeLaNube, incluirEnCurso: boolean): boolean {
  return peticion.estado === ESTADO_PENDIENTE || (incluirEnCurso && peticion.estado === ESTADO_EN_CURSO);
}

/** Encadena una tarea al final de la cadena en serie del servicio: cada petición se hace una tras otra. */
function encolar(estado: EstadoDelServicio, tarea: () => Promise<void>): Promise<void> {
  // Nadie espera el rechazo de los `void encolar(...)` de los oyentes: sería un `unhandledRejection` que tira el proceso.
  const protegida = async (): Promise<void> => {
    try {
      await tarea();
    } catch (error) {
      estado.alError(error);
    }
  };
  const siguiente = estado.cadena.then(protegida);
  estado.cadena = siguiente;
  return siguiente;
}

/** Espera hasta que no quede ninguna tarea pendiente en la cadena, tampoco las que se encolen mientras espera. */
async function esperarAReposo(estado: EstadoDelServicio): Promise<void> {
  let pendiente: Promise<void>;
  do {
    pendiente = estado.cadena;
    await pendiente;
  } while (pendiente !== estado.cadena);
}

function dejarDeVigilarTrozos(estado: EstadoDelServicio, id: string): void {
  const cancelar = estado.vigilantesDeTrozos.get(id);
  if (cancelar !== undefined) {
    estado.vigilantesDeTrozos.delete(id);
    cancelar();
  }
}

function vigilarTrozos(estado: EstadoDelServicio, id: string): void {
  if (estado.vigilantesDeTrozos.has(id) || !estado.enMarcha) {
    return;
  }
  // `suscrito` ignora el disparo síncrono inicial de `oir` (en memoria) para no volver a encolar lo recién comprobado.
  let suscrito = false;
  const cancelar = estado.contexto.nube.oir(coleccionDeTrozos(UID_DEL_DUENO, id), () => {
    if (!suscrito || !estado.enMarcha) {
      return;
    }
    void encolar(estado, () => procesarCola(estado, false));
  });
  suscrito = true;
  estado.vigilantesDeTrozos.set(id, cancelar);
}

/** Ejecuta el hacedor y atrapa cualquier excepción inesperada para que el servicio no se caiga. */
async function ejecutarHacedor(
  hacedor: Hacedor,
  contexto: ContextoDelServicio,
  peticion: PeticionDeLaNube,
): Promise<Desenlace> {
  try {
    return await hacedor(contexto, peticion);
  } catch {
    return { estado: ESTADO_CON_ERROR, resultado: { motivo: MOTIVO_LA_IA_NO_PUDO, texto: TEXTO_ERROR_INESPERADO } };
  }
}

/** Escribe el resultado de una petición en su documento de la nube, conservando sus campos originales. */
async function guardarDesenlace(nube: Nube, peticion: PeticionDeLaNube, desenlace: Desenlace): Promise<void> {
  const ruta = rutaDeUnaPeticion(UID_DEL_DUENO, peticion.id);
  await nube.escribir([
    {
      ruta,
      campos: {
        tipo: peticion.tipo,
        estado: desenlace.estado,
        creada: peticion.creada,
        campos: peticion.campos,
        resultado: desenlace.resultado,
      },
    },
  ]);
}

async function reclamarSiPendiente(nube: Nube, peticion: PeticionDeLaNube): Promise<boolean> {
  if (peticion.estado === ESTADO_EN_CURSO) {
    return true;
  }
  const ruta = rutaDeUnaPeticion(UID_DEL_DUENO, peticion.id);
  return await nube.reclamar(ruta, { de: ESTADO_PENDIENTE, a: ESTADO_EN_CURSO });
}

async function atenderPeticion(estado: EstadoDelServicio, peticion: PeticionDeLaNube): Promise<void> {
  const { nube } = estado.contexto;
  const hacedor = HACEDORES[peticion.tipo];
  if (hacedor === undefined) {
    if (await reclamarSiPendiente(nube, peticion)) {
      await guardarDesenlace(nube, peticion, {
        estado: ESTADO_CON_ERROR,
        resultado: { motivo: MOTIVO_TIPO_DESCONOCIDO, texto: textoTipoDesconocido(peticion.tipo) },
      });
    }
    return;
  }
  // Una en_curso que dejó a medias el servicio ya borró sus trozos (MOVI-2.5): no hay nada que esperar, se rehace.
  if (peticion.tipo === TIPO_REDACTAR && peticion.estado === ESTADO_PENDIENTE) {
    if (!(await estaListaParaRedactar(nube, peticion))) {
      vigilarTrozos(estado, peticion.id);
      return;
    }
    dejarDeVigilarTrozos(estado, peticion.id);
  }
  if (!(await reclamarSiPendiente(nube, peticion))) {
    return;
  }
  const desenlace = await ejecutarHacedor(hacedor, estado.contexto, peticion);
  await guardarDesenlace(nube, peticion, desenlace);
}

/** Lee `enMarcha` por función para que TypeScript sepa que `apagar()` puede cambiarlo entre dos `await`. */
const sigueEnMarcha = (estado: EstadoDelServicio): boolean => estado.enMarcha;

async function procesarCola(estado: EstadoDelServicio, incluirEnCurso: boolean): Promise<void> {
  if (!sigueEnMarcha(estado)) {
    return;
  }
  const peticiones = estado.ultimosDocumentos
    .map(comoPeticion)
    .filter((peticion): peticion is PeticionDeLaNube => peticion !== undefined)
    .sort(compararPeticiones);
  const atendibles = peticiones.filter((peticion) => esAtendible(peticion, incluirEnCurso));
  const idsAtendibles = new Set(atendibles.map((peticion) => peticion.id));
  for (const id of [...estado.vigilantesDeTrozos.keys()]) {
    if (!idsAtendibles.has(id)) {
      dejarDeVigilarTrozos(estado, id);
    }
  }
  for (const peticion of atendibles) {
    if (!sigueEnMarcha(estado)) {
      return;
    }
    // Una petición que falla por la nube no deja sin atender a las demás del pase: Firestore no avisaría hasta el siguiente cambio.
    try {
      await atenderPeticion(estado, peticion);
    } catch (error) {
      estado.alError(error);
    }
  }
}

async function arrancarServicio(estado: EstadoDelServicio): Promise<void> {
  if (estado.enMarcha) {
    return;
  }
  estado.enMarcha = true;
  try {
    // Sin `encolar`: la cadena está vacía hasta oír la cola, y un fallo de publicar tiene que rechazar `arrancar`.
    await estado.contexto.publicarElMaterial();
  } catch (error) {
    estado.enMarcha = false;
    throw error;
  }
  let esPrimerPase = true;
  estado.dejarDeOirCola = estado.contexto.nube.oir(coleccionDePeticiones(UID_DEL_DUENO), (documentos) => {
    estado.ultimosDocumentos = documentos;
    const incluirEnCurso = esPrimerPase;
    esPrimerPase = false;
    if (!estado.enMarcha) {
      return;
    }
    void encolar(estado, () => procesarCola(estado, incluirEnCurso));
  });
  await esperarAReposo(estado);
}

async function apagarServicio(estado: EstadoDelServicio): Promise<void> {
  estado.enMarcha = false;
  estado.dejarDeOirCola?.();
  estado.dejarDeOirCola = undefined;
  for (const id of [...estado.vigilantesDeTrozos.keys()]) {
    dejarDeVigilarTrozos(estado, id);
  }
  await esperarAReposo(estado);
}

/**
 * El servicio sobre las mismas dependencias que el PC (`ficheros`, `leerIa`, `leerIaDeExamenes`…) y la nube del servicio, que
 * recibe por argumento: `Dependencias` no lleva nube, solo `DependenciasDelMovil`.
 *
 * **La cola, en serie.** Cada aviso de la nube se encadena a una sola cadena de trabajo, así que el servicio hace una petición cada
 * vez y `esperarAReposo` espera a esa cadena. En cada pase ordena las peticiones con `compararPeticiones` y, por cada una `pendiente`
 * (o `en_curso`, en el primer pase):
 * 1. Si su tipo no es corregir, redactar ni revisar: la reclama y escribe `error` con `motivo` `tipo_desconocido` y un `texto`, sin
 *    llamar a ningún hacedor ni a la IA (MOVI-2.8).
 * 2. Si es de redactar y no está lista (`estaListaParaRedactar`), la deja sin reclamar y vigila sus trozos con `Nube.oir` hasta que lo esté.
 * 3. La reclama con `Nube.reclamar(ruta, {de: pendiente, a: en_curso})`; si da `false`, otro la reclamó y la salta. Una `en_curso` del
 *    primer pase ya está reclamada.
 * 4. Llama a su hacedor (`hacerCorregir`, `hacerRedactar` o `hacerRevisar`) y escribe en un lote su documento con el `estado` y el
 *    `resultado` del desenlace. Una excepción del hacedor deja la petición en `error` con `motivo` `ia_no_pudo`, no tumba el servicio.
 * Una petición `hecha` o con `error` no se toca nunca.
 *
 * Un fallo de la nube al reclamar o escribir una petición no tumba el servicio: se entrega a `alError` y siguen las demás. Según
 * dónde falle, la petición queda `pendiente` (al reclamar) o `en_curso` (al escribir el resultado) y el siguiente arranque la rehace
 * (MOVI-2.5). Lo mismo vale para publicar después de arrancar; la primera publicación, en cambio, hace rechazar `arrancar`.
 *
 * El contexto de los hacedores lleva una sola `crearRevisionDelMaterial`, que guarda en memoria el hueco de deshacer.
 */
export function crearServicioDelPc(
  dependencias: Dependencias,
  nube: Nube,
  alError: (error: unknown) => void = () => undefined,
): ServicioDelPc {
  const estado: EstadoDelServicio = {
    alError,
    contexto: {
      dependencias,
      nube,
      revision: crearRevisionDelMaterial(dependencias),
      publicarElMaterial: () => publicarElMaterial({ dependencias, nube }),
      alError,
    },
    vigilantesDeTrozos: new Map(),
    enMarcha: false,
    dejarDeOirCola: undefined,
    ultimosDocumentos: [],
    cadena: Promise.resolve(),
  };

  return {
    arrancar: () => arrancarServicio(estado),
    apagar: () => apagarServicio(estado),
    esperarAReposo: () => esperarAReposo(estado),
    alCambiarElMaterial: async () => {
      if (estado.enMarcha) {
        await encolar(estado, () => estado.contexto.publicarElMaterial());
      }
    },
  };
}
