import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { contextoDeLaCita, type TextosDelMaterial } from '../../dominio/mate/citas.ts';
import type { Resultado } from '../comun/resultado.ts';
import { rechazarPorCausa } from '../comun/resultado.ts';
import { textosDelMaterial } from '../mate/material-guardado.ts';
import { paginasSinTexto } from '../mate/texto-pdf.ts';
import {
  anadirMaterial,
  CAUSA_DOCUMENTO_SIN_TEXTO,
  CAUSA_SIN_IA,
  listarMaterial,
  redactarBorrador,
  type BorradorRedactado,
} from '../mate/material.ts';
import { leerMesa } from '../mate/mesa-guardada.ts';
import { pendientesDelBorrador, type BorradorDominio } from '../mate/mesa.ts';
import { estadoDeLaRevision } from './estado-de-la-revision.ts';
import { desenlaceDeUnRechazo, type ContextoDelServicio, type Desenlace } from './hacedores.ts';
import type { DocumentoDeLaNube, Nube } from './nube.ts';
import type { PaginaCitada, ResultadoDeRedactarEnLaNube } from './resultados.ts';
import type { ObjetivoConItems } from './movil.ts';
import {
  coleccionDeTrozos,
  huellaDelPdf,
  MOTIVO_LA_IA_NO_PUDO,
  MOTIVO_SIN_DOCUMENTO,
  MOTIVO_SIN_TEXTO,
  rutaDeUnTrozoDeUnaPeticion,
  UID_DEL_DUENO,
  type PeticionDeLaNube,
} from './rutas.ts';

/** Lo que dice la persona cuando la IA falló al redactar sin decir por qué (rechazó la promesa: sin sesión, sin red). */
const TEXTO_LA_IA_FALLO =
  'No se ha podido redactar el borrador. Tu material sigue guardado. Vuelve a intentarlo más tarde.';
const textoSinDocumento = (documento: string): string =>
  `El PC no tiene «${documento}» y la petición no trae su PDF: vuelve a pedir el borrador.`;

/** Lo que el resultado de un error dice del documento: la app lo lee para no volver a subir el PDF (MOVI-9.8). */
const EN_EL_PC = { documentoEnElPc: true } as const;
const FUERA_DEL_PC = { documentoEnElPc: false } as const;

/** Un campo de texto de la petición; la nube no garantiza el tipo, así que lo que no es texto se lee como vacío. */
const textoDe = (campo: unknown): string => (typeof campo === 'string' ? campo : '');

/** Un campo numérico opcional de la petición: `undefined` si falta o no es un número. */
const numeroDe = (campo: unknown): number | undefined => (typeof campo === 'number' ? campo : undefined);

/** Cuántos trozos subió la app: `0` si el campo falta o no es un número positivo (el PC ya tiene el documento, MOVI-9.6). */
function cuantosTrozos(campos: PeticionDeLaNube['campos']): number {
  const cuantos = numeroDe(campos['trozos']);
  return cuantos !== undefined && cuantos > 0 ? cuantos : 0;
}

/** Une los trozos en un solo `Uint8Array`, en el orden que traen. */
function concatenar(partes: readonly Uint8Array[]): Uint8Array {
  const todo = new Uint8Array(partes.reduce((suma, parte) => suma + parte.length, 0));
  let desplazamiento = 0;
  for (const parte of partes) {
    todo.set(parte, desplazamiento);
    desplazamiento += parte.length;
  }
  return todo;
}

/**
 * Los bytes del PDF: el campo `bytes` de los trozos `0` a `cuantos - 1`, en ese orden, o `undefined` si falta alguno o no trae bytes.
 * Se busca cada uno por su ruta, no por el orden de `listar`, que la nube no promete.
 */
function juntarLosTrozos(
  documentos: readonly DocumentoDeLaNube[],
  id: string,
  cuantos: number,
): Uint8Array | undefined {
  const bytesPorRuta = new Map(documentos.map(({ ruta, campos }) => [ruta, campos['bytes']]));
  const partes: Uint8Array[] = [];
  for (let n = 0; n < cuantos; n += 1) {
    const bytes = bytesPorRuta.get(rutaDeUnTrozoDeUnaPeticion(UID_DEL_DUENO, id, n));
    // Firestore entrega los bytes como `Uint8Array` (o `Buffer`, que lo es): cualquier otra cosa no es un trozo.
    if (!(bytes instanceof Uint8Array)) {
      return undefined;
    }
    partes.push(bytes);
  }
  return concatenar(partes);
}

/** Los trozos de la petición que hay en la nube; sin trozos que esperar (`cuantos` 0), ni siquiera pregunta. */
async function trozosEnLaNube(nube: Nube, id: string, cuantos: number): Promise<readonly DocumentoDeLaNube[]> {
  return cuantos === 0 ? [] : await nube.listar(coleccionDeTrozos(UID_DEL_DUENO, id));
}

/**
 * Si la petición de redactar ya tiene todo lo que necesita para hacerse: todos los trozos (`campos.trozos`, de `0` a `trozos - 1`) y
 * que `huellaDelPdf` de su concatenación sea `campos.huella`. Sin trozos (`campos.trozos` ausente o `0`: el PC ya tiene el
 * documento, MOVI-9.6) está lista. El servicio la espera, sin reclamarla, hasta que lo sea (MOVI-9.4); no escribe nada.
 */
export async function estaListaParaRedactar(nube: Nube, peticion: PeticionDeLaNube): Promise<boolean> {
  const cuantos = cuantosTrozos(peticion.campos);
  if (cuantos === 0) {
    return true;
  }
  const bytes = juntarLosTrozos(await trozosEnLaNube(nube, peticion.id, cuantos), peticion.id, cuantos);
  // @MOVI-9.4: un PDF a medio subir (falta un trozo) no se redacta todavía.
  if (bytes === undefined) {
    return false;
  }
  const huella = peticion.campos['huella'];
  // Sin huella no hay con qué comparar: basta con que estén todos los trozos.
  return typeof huella !== 'string' || (await huellaDelPdf(bytes)) === huella;
}

/** Lo que pide la petición de redactar, ya leído de sus campos. */
interface Pedido {
  readonly id: string;
  readonly dominio: string;
  readonly documento: string;
  readonly trozos: number;
  readonly desde: number | undefined;
  readonly hasta: number | undefined;
}

function pedidoDe(peticion: PeticionDeLaNube): Pedido {
  const { campos } = peticion;
  return {
    id: peticion.id,
    dominio: textoDe(campos['dominio']),
    documento: textoDe(campos['documento']),
    trozos: cuantosTrozos(campos),
    desde: numeroDe(campos['desde']),
    hasta: numeroDe(campos['hasta']),
  };
}

/**
 * Redacta material de un PDF que subió el móvil (MOVI-9). Lee `campos.dominio`, `campos.documento`, `campos.desde` y `campos.hasta`.
 *
 * 1. Si `listarMaterial` dice que el PC ya tiene el documento, no lo añade (MOVI-9.6) y avisa de las páginas sin texto del tramo pedido,
 *    leídas de su texto guardado. Si no lo tiene y la petición no lleva trozos,
 *    `error` con `motivo` `sin_documento` (`MOTIVO_SIN_DOCUMENTO`). Si lo tiene que añadir, junta los `bytes` de los trozos en orden
 *    y llama a `anadirMaterial({dominio, nombre: documento, bytes})`.
 * 2. Un rechazo de `anadirMaterial` es un `error`: `documento_sin_texto` con `motivo` `sin_texto` (`MOTIVO_SIN_TEXTO`) y el texto de
 *    MATE-1.6; otro rechazo, `desenlaceDeUnRechazo`. El resultado de un error lleva `documentoEnElPc` (verdadero si el documento ya
 *    estaba o se añadió, aunque la IA fallara después: MOVI-9.8).
 * 3. Borra los trozos de la nube en un lote, también si algo falló.
 * 4. Redacta con `redactarBorrador({dominio, documento, desde, hasta})`: sus rechazos (MATE-2.21 por `hasta` o `desde`, la IA que no
 *    pudo, `sin_ia`) son un `error`; el de la IA, con `motivo` `ia_no_pudo`.
 * 5. `hecha` con un `ResultadoDeRedactarEnLaNube`: la revisión del borrador pendiente del dominio (`abrirRevision`, con marcas y
 *    avisos), una ficha por ítem, los objetivos con los ids de sus ítems y las páginas que citan sus piezas, cada una con
 *    `contextoDeLaCita` sobre `textosDelMaterial`, una sola vez por documento y lugar.
 */
export async function hacerRedactar(contexto: ContextoDelServicio, peticion: PeticionDeLaNube): Promise<Desenlace> {
  const pedido = pedidoDe(peticion);
  const trozos = await trozosEnLaNube(contexto.nube, pedido.id, pedido.trozos);
  let preparado: Desenlace | readonly number[];
  try {
    preparado = await prepararElDocumento(contexto, pedido, trozos);
  } finally {
    // Pase lo que pase con el documento, los trozos se van de la nube: antes de redactar y también si algo falló (@MOVI-9.2, @MOVI-9.5).
    await borrarLosTrozos(contexto.nube, trozos);
  }
  // Solo un `Desenlace` tiene `estado`: las páginas sin texto, que son una lista, no.
  return 'estado' in preparado ? preparado : await redactarEnElPc(contexto, pedido, preparado);
}

/** Borra de la nube, en un solo lote, los trozos que había: un lote sin campos borra cada documento. */
async function borrarLosTrozos(nube: Nube, trozos: readonly DocumentoDeLaNube[]): Promise<void> {
  if (trozos.length > 0) {
    await nube.escribir(trozos.map(({ ruta }) => ({ ruta })));
  }
}

/** El error de la petición, con lo que dice del documento (`documentoEnElPc`). */
const errorDeRedactar = (motivo: string, texto: string, documentoEnElPc: boolean): Desenlace => ({
  estado: 'error',
  resultado: { motivo, texto, documentoEnElPc },
});

/** Las páginas `sinTexto` de un documento que caen en el tramo pedido (`desde` y `hasta`, contados desde 1; `undefined` es sin límite). */
function paginasSinTextoDelTramo(sinTexto: readonly number[], { desde, hasta }: Pedido): readonly number[] {
  return sinTexto.filter((numero) => numero >= (desde ?? 1) && numero <= (hasta ?? Infinity));
}

/**
 * Los pasos 1 y 2: deja el documento en el material del PC. Devuelve las páginas sin texto del tramo pedido (si el documento ya estaba, las de su texto
 * guardado: así el reintento sigue avisando de ellas), o el desenlace de error que lo explica.
 */
async function prepararElDocumento(
  contexto: ContextoDelServicio,
  pedido: Pedido,
  trozos: readonly DocumentoDeLaNube[],
): Promise<Desenlace | readonly number[]> {
  const { dominio, documento } = pedido;
  const { dependencias } = contexto;
  const material = listarMaterial(dependencias.ficheros, { dominio });
  if (!material.ok) {
    return desenlaceDeUnRechazo(material, FUERA_DEL_PC);
  }
  // @MOVI-9.6: si el PC ya tiene el documento, no se vuelve a añadir (volver a añadirlo vacía lo redactado, MATE-2.29).
  if (material.valor.includes(documento)) {
    const textos = textosDelMaterial(dependencias.ficheros, dominio).get(documento) ?? [];
    return paginasSinTextoDelTramo(paginasSinTexto(textos), pedido);
  }
  // Sin trozos no hay PDF que añadir (`juntarLosTrozos` de cero trozos daría un PDF vacío, no su ausencia).
  const bytes = pedido.trozos === 0 ? undefined : juntarLosTrozos(trozos, pedido.id, pedido.trozos);
  if (bytes === undefined) {
    return errorDeRedactar(MOTIVO_SIN_DOCUMENTO, textoSinDocumento(documento), false);
  }
  const anadido = await anadirMaterial(dependencias, { dominio, nombre: documento, bytes });
  if (anadido.ok) {
    return paginasSinTextoDelTramo(anadido.valor.paginasSinTexto, pedido);
  }
  // @MOVI-9.5: ninguna página con texto es un motivo propio de la nube (`sin_texto`), con el texto de MATE-1.6.
  return anadido.causa === CAUSA_DOCUMENTO_SIN_TEXTO
    ? errorDeRedactar(MOTIVO_SIN_TEXTO, anadido.motivo, false)
    : desenlaceDeUnRechazo(anadido, FUERA_DEL_PC);
}

type Rechazo = Extract<Resultado<unknown>, { readonly ok: false }>;

/**
 * Los pasos 4 y 5, con el documento ya en el PC: redacta y devuelve el borrador pendiente del dominio con la revisión, las fichas, los
 * objetivos y las páginas que citan sus piezas.
 */
async function redactarEnElPc(
  contexto: ContextoDelServicio,
  pedido: Pedido,
  paginasSinTexto: readonly number[],
): Promise<Desenlace> {
  const { dominio, documento } = pedido;
  const redactado = await pedirLaRedaccion(contexto, pedido);
  if (!redactado.ok) {
    return desenlaceDeLaRedaccion(redactado);
  }
  // Ofrecer «Deshacer» tras redactar no tiene sentido: no hay nada decidido que deshacer (MATE-4.9).
  const estado = estadoDeLaRevision(contexto, dominio, false);
  if (!estado.ok) {
    return desenlaceDeUnRechazo(estado, EN_EL_PC);
  }
  const { ficheros } = contexto.dependencias;
  const lectura = leerMesa(ficheros, dominio);
  if (!lectura.ok) {
    return desenlaceDeUnRechazo(lectura, EN_EL_PC);
  }
  const { borrador } = lectura.valor.mesa;
  // `satisfies` comprueba la forma sin convertir la interfaz en un tipo sin índice, que `Desenlace.resultado` no admite.
  const resultado = {
    documento,
    documentoEnElPc: true,
    paginasSinTexto,
    apartadas: redactado.valor.apartadas,
    borrador: objetivosConItems(borrador),
    paginas: paginasCitadas(borrador, textosDelMaterial(ficheros, dominio)),
    ...estado.valor,
  } satisfies ResultadoDeRedactarEnLaNube;
  return { estado: 'hecha', resultado };
}

/**
 * Redacta con la IA del PC. MATE deja pasar sin capturar el rechazo de la IA (sin sesión, sin red), así que aquí se vuelve un rechazo
 * `sin_ia`: ninguna excepción sale del hacedor por culpa de la IA.
 */
async function pedirLaRedaccion(contexto: ContextoDelServicio, pedido: Pedido): Promise<Resultado<BorradorRedactado>> {
  const { dominio, documento, desde, hasta } = pedido;
  try {
    return await redactarBorrador(contexto.dependencias, sinIndefinidos({ dominio, documento, desde, hasta }));
  } catch {
    return rechazarPorCausa(CAUSA_SIN_IA, TEXTO_LA_IA_FALLO);
  }
}

/** El error de un rechazo de `redactarBorrador`: el de la IA con `ia_no_pudo`; el resto (MATE-2.21 por `desde` o `hasta`…), tal cual. */
function desenlaceDeLaRedaccion(rechazo: Rechazo): Desenlace {
  return rechazo.causa === CAUSA_SIN_IA
    ? errorDeRedactar(MOTIVO_LA_IA_NO_PUDO, rechazo.motivo, true)
    : desenlaceDeUnRechazo(rechazo, EN_EL_PC);
}

/**
 * Los objetivos del borrador con los ids de sus ítems: los objetivos pendientes y también los de los ítems que cuelgan de un objetivo
 * ya aprobado (como «I50 de O1»), para que el móvil encuentre cada ítem bajo su objetivo (MOVI-9.3).
 */
function objetivosConItems(borrador: BorradorDominio): readonly ObjetivoConItems[] {
  const ids = new Set([...borrador.objetivos.map(({ id }) => id), ...borrador.items.map(({ objetivo }) => objetivo)]);
  return [...ids].map((id) => ({
    id,
    items: borrador.items.filter(({ objetivo }) => objetivo === id).map((item) => item.id),
  }));
}

/**
 * Cada página que cita una pieza del borrador, con su texto, una sola vez por documento y lugar. Las citas sin texto en el material
 * (documento que no está, o fragmento que no aparece sin una página en el `lugar`) se omiten.
 */
function paginasCitadas(borrador: BorradorDominio, textos: TextosDelMaterial): readonly PaginaCitada[] {
  const vistas = new Set<string>();
  const paginas: PaginaCitada[] = [];
  for (const { pieza } of pendientesDelBorrador(borrador)) {
    const { fuente } = pieza;
    if (fuente === undefined) {
      continue;
    }
    // El JSON de la pareja no se confunde con otra («a/b» + «c» frente a «a» + «b/c»).
    const clave = JSON.stringify([fuente.documento, fuente.lugar]);
    if (vistas.has(clave)) {
      continue;
    }
    const texto = contextoDeLaCita(fuente, textos);
    if (texto !== undefined) {
      vistas.add(clave);
      paginas.push({ documento: fuente.documento, lugar: fuente.lugar, texto });
    }
  }
  return paginas;
}
