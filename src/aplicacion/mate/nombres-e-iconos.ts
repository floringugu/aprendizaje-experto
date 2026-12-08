import type { Dependencias } from '../comun/dependencias.ts';
import { dominioValido } from '../comun/dominio-valido.ts';
import type { RedactorIa } from '../comun/puertos.ts';
import { aceptar, rechazar, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import { nombresDeLosIconos, type CatalogoDeIconos } from '../../dominio/mate/nombre-e-icono.ts';
import type { Mesa } from './mesa.ts';
import { bytesDeLaMesa, escribirBorrador, escribirPar, leerMesa } from './mesa-guardada.ts';
import type { CasosDeNombresEIconos, CatalogoParaElegir, RejillaDeIconos } from './nombres-e-iconos-tipos.ts';
import { catalogoDeIconos, reglasDeNombre } from './nombres-de-objetivos.ts';
import {
  aprobarLasPropuestas,
  apartadoDeLosNombres,
  MARCA_POR_REVISAR,
  TITULO_DE_LOS_NOMBRES,
  conPropuestas,
  corregirLaPropuesta,
  filasDeLaRevision,
  nombresDeLosObjetivos,
  objetivosSinNombre,
  propuestasDeLaIa,
  rejillaDelObjetivo,
  type IconosDelObjetivo,
  type ObjetivoSinNombre,
} from './propuestas-de-nombre.ts';

// Los casos de uso del nombre y el icono de los objetivos ya aprobados (MATE-10.7 a 10.14): pedirlos a la IA al abrir
// una pantalla del dominio, revisarlos, corregirlos y aprobarlos, y la respuesta única a «con qué nombre y con qué
// icono se enseña un objetivo». La lógica pura sobre la mesa está en `propuestas-de-nombre.ts`; aquí solo se lee y se
// escribe con los puertos y se habla con la IA.

type Externos = Pick<Dependencias, 'ficheros' | 'leerIa' | 'leerParametros'>;

/** Lo que devuelve `pedirNombresEIconos`: las propuestas de la IA que no valían, con el motivo (MATE-10.10). */
interface Apartadas {
  readonly apartadas: readonly { readonly objetivo: string; readonly motivo: string }[];
}

/** Lo que se pide a la IA en una llamada: el dominio y los objetivos sin nombre que no tienen petición en curso. */
interface Pedido {
  readonly dominio: string;
  readonly pedir: readonly ObjetivoSinNombre[];
}

// El apartado de «Material» de los nombres y los iconos y su marca (MATE-10.9) viven con su condición, en
// `propuestas-de-nombre.ts`; se reexportan aquí para quien ya los importaba de este módulo.
export { MARCA_POR_REVISAR, TITULO_DE_LOS_NOMBRES };

const MOTIVO_SIN_RESPUESTA_DE_LA_IA = 'No se pudieron pedir los nombres y los iconos a la IA.';

/**
 * Cada llamada a `crearCasosDeNombresEIconos` lleva sus propias peticiones en curso, en memoria: dos aplicaciones no
 * se ven las marcas.
 *
 * `pedirNombresEIconos({ dominio })`, en este orden y sin escribir nada antes de que la IA conteste:
 * 1. `dominioValido(dominio)`; si no vale, rechaza igual que él.
 * 2. Sin IA (`leerIa()` da `undefined`) acepta `{ apartadas: [] }` sin leer nada ni pedir (MATE-10.14).
 * 3. `leerMesa`; si rechaza, rechaza igual. Los objetivos a pedir son `objetivosSinNombre(mesa)` menos los que tienen
 *    una petición en curso (la clave de la marca es `<dominio>/<objetivo>`, MATE-10.8). Si no queda ninguno, acepta
 *    `{ apartadas: [] }` sin pedir.
 * 4. Marca los objetivos a pedir como en curso y llama a `ia.redactar({ nombresDe, catalogoDeIconos })` con
 *    `catalogoDeIconos(leerParametros())` (O3; sin documento). `nombresDe` va en el orden del aprobado.
 * 5. Pase lo que pase al volver, quita las marcas (`finally`). Si la IA rechaza la promesa, no lanza: rechaza con
 *    `rechazar` y un motivo que dice que no se pudieron pedir los nombres y los iconos, y no escribe nada.
 * 6. Vuelve a leer la mesa (la persona pudo aprobar o corregir durante la espera; si ahora rechaza, rechaza igual). De
 *    lo pedido solo cuentan los que siguen sin nombre y sin propuesta: `propuestasDeLaIa(respuesta, esos, reglas)` con
 *    `reglasDeNombre(leerParametros())`. Las válidas se guardan con `conPropuestas` y `escribirBorrador`, el
 *    aprobado no se toca; si no hay ninguna válida no se escribe nada. Acepta `{ apartadas }` con las de la IA que no
 *    valen (MATE-10.10), que no se guardan: el objetivo se vuelve a pedir en la próxima llamada.
 *
 * `abrirRevisionDeNombres`: `dominioValido`, `leerMesa`, y acepta `{ propuestas: filasDeLaRevision(mesa),
 * catalogoEntero, longitudMaximaDelNombre }` con `catalogoEntero` verdadero si alguna fila tiene la `rejilla` vacía
 * (MATE-10.14) y `longitudMaximaDelNombre` el máximo de `reglasDeNombre(leerParametros())` (el campo del nombre).
 *
 * `corregirNombreEIcono`: `dominioValido`, `leerMesa`, `corregirLaPropuesta(mesa, { objetivo,
 * nombre?, icono? }, reglas)` y `escribirBorrador` con el borrador resultante; el aprobado no se toca. Acepta `null`.
 *
 * `aprobarNombresEIconos`: `dominioValido`, `leerMesa`, `aprobarLasPropuestas(mesa)` y `escribirPar(ficheros, dominio,
 * bytesDeLaMesa(...))`. Acepta `null`, también si no hay ninguna propuesta (los dos ficheros quedan igual).
 *
 * `nombresDeLosObjetivos`: `dominioValido`, `leerMesa` y `nombresDeLosObjetivos(mesa, maximo)` con el máximo de
 * `reglasDeNombre(leerParametros())`.
 *
 * Las pantallas de la revisión (MATE-10.17 a 10.19, 10.9, 10.13), con `dominioValido` y `leerMesa` como los demás:
 * - `verRejillaDeIconos({ dominio, objetivo })`: `rejillaDelObjetivo(mesa, objetivo)` (propuestas-de-nombre.ts) da el
 *   icono elegido y los sugeridos de la propuesta del borrador de ese objetivo o, si no hay, de su pieza pendiente; si
 *   no es ninguna, rechaza con `causa` `objetivo_no_encontrado`. Acepta `{ iconos, elegido, verTodos: true,
 *   nombresDeLosIconos, longitudMaximaDelNombre }`: `iconos` es `[elegido, ...sugeridos]` (o `[]` sin sugeridos) y `nombresDeLosIconos`, de
 *   `nombresDeLosIconos(catalogo)` con el catálogo de `catalogoDeIconos(leerParametros())`.
 * - `verTodosLosIconos({ dominio, objetivo })`: igual de rechazo y de `elegido`; `ambitos` es el catálogo configurado,
 *   cada ámbito con los ids de sus iconos, en su orden, y `nombresDeLosIconos` como arriba.
 * - `apartadosDeMaterial({ dominio })`: `[apartadoDeLosNombres(mesa)]` si lo hay, y `[]` si no: con la marca «Por revisar»
 *   si el borrador tiene alguna propuesta, sin marca si no la hay, no hay IA configurada y algún objetivo aprobado no
 *   tiene nombre o icono (MATE-10.14), y `[]` en los demás casos (con IA y sin propuestas, o con todos con nombre e
 *   icono, también tras aprobar las propuestas).
 */
export function crearCasosDeNombresEIconos(externos: Externos): CasosDeNombresEIconos {
  // Las peticiones en curso de esta aplicación, con la clave `<dominio>/<objetivo>` (MATE-10.8): en memoria y por llamada.
  const enCurso = new Set<string>();
  return {
    pedirNombresEIconos: ({ dominio }) => pedirNombres(externos, enCurso, dominio),
    abrirRevisionDeNombres: ({ dominio }) =>
      conLaMesa(externos, dominio, (mesa) => abrirLaRevision(mesa, longitudMaximaDelNombre(externos))),
    corregirNombreEIcono: ({ dominio, ...cambio }) => corregir(externos, dominio, cambio),
    aprobarNombresEIconos: ({ dominio }) =>
      conLaMesa(externos, dominio, (mesa) => {
        escribirPar(externos.ficheros, dominio, bytesDeLaMesa(aprobarLasPropuestas(mesa)));
        return aceptar(null);
      }),
    nombresDeLosObjetivos: ({ dominio }) =>
      conLaMesa(externos, dominio, (mesa) =>
        aceptar(nombresDeLosObjetivos(mesa, reglasDeNombre(externos.leerParametros()).maximo)),
      ),
    verRejillaDeIconos: ({ dominio, objetivo }) =>
      conLosIconosDe(externos, { dominio, objetivo }, (iconos, catalogo) => ({
        // El elegido va primero; sin sugeridos la rejilla va vacía y la pantalla enseña el catálogo entero (MATE-10.14).
        iconos: iconos.sugeridos.length === 0 ? [] : [iconos.elegido, ...iconos.sugeridos],
        elegido: iconos.elegido,
        verTodos: true,
        nombresDeLosIconos: nombresDeLosIconos(catalogo),
        longitudMaximaDelNombre: longitudMaximaDelNombre(externos),
      })),
    verTodosLosIconos: ({ dominio, objetivo }) =>
      conLosIconosDe(externos, { dominio, objetivo }, (iconos, catalogo) => ({
        elegido: iconos.elegido,
        ambitos: catalogo.map(({ ambito, iconos: delAmbito }) => ({ ambito, iconos: delAmbito.map(({ id }) => id) })),
        nombresDeLosIconos: nombresDeLosIconos(catalogo),
      })),
    apartadosDeMaterial: ({ dominio }) =>
      conLaMesa(externos, dominio, (mesa) => {
        const apartado = apartadoDeLosNombres(mesa, externos.leerIa() !== undefined);
        return aceptar(apartado === undefined ? [] : [apartado]);
      }),
  };
}

/**
 * Lo que tienen en común las dos pantallas de iconos de un objetivo: el elegido y los sugeridos de `rejillaDelObjetivo`
 * y el catálogo configurado. Si el objetivo no está en el borrador, rechaza con `objetivo_no_encontrado` (MATE-10.17).
 */
function conLosIconosDe<T extends RejillaDeIconos | CatalogoParaElegir>(
  externos: Externos,
  { dominio, objetivo }: { readonly dominio: string; readonly objetivo: string },
  armar: (iconos: IconosDelObjetivo, catalogo: CatalogoDeIconos) => T,
): Resultado<T> {
  return conLaMesa(externos, dominio, (mesa) => {
    const iconos = rejillaDelObjetivo(mesa, objetivo);
    return iconos === undefined
      ? rechazarPorCausa('objetivo_no_encontrado', 'Ese objetivo no está en el borrador.')
      : aceptar(armar(iconos, catalogoDeIconos(externos.leerParametros())));
  });
}

/** Lo que tienen en común los casos que trabajan sobre la mesa: el dominio válido y la mesa leída, o su rechazo. */
function conLaMesa<T>(externos: Externos, dominio: string, hacer: (mesa: Mesa) => Resultado<T>): Resultado<T> {
  const valido = dominioValido(dominio);
  if (!valido.ok) {
    return valido;
  }
  const lectura = leerMesa(externos.ficheros, dominio);
  return lectura.ok ? hacer(lectura.valor.mesa) : lectura;
}

/** La revisión: una fila por objetivo; sin sugeridos en alguna, la pantalla enseña el catálogo entero (MATE-10.14). */
function abrirLaRevision(mesa: Mesa, maximo: number) {
  const propuestas = filasDeLaRevision(mesa);
  return aceptar({
    propuestas,
    catalogoEntero: propuestas.some(({ rejilla }) => rejilla.length === 0),
    longitudMaximaDelNombre: maximo,
  });
}

/** Los caracteres que admite el nombre de un objetivo, de `longitud_maxima_nombre_objetivo`. */
const longitudMaximaDelNombre = (externos: Externos): number => reglasDeNombre(externos.leerParametros()).maximo;

/** Guarda en el borrador el cambio de la persona; el aprobado no se toca (MATE-10.12). */
function corregir(
  externos: Externos,
  dominio: string,
  cambio: { readonly objetivo: string; readonly nombre?: string; readonly icono?: string },
): Resultado<null> {
  return conLaMesa(externos, dominio, (mesa) => {
    const corregida = corregirLaPropuesta(mesa, cambio, reglasDeNombre(externos.leerParametros()));
    if (!corregida.ok) {
      return corregida;
    }
    escribirBorrador(externos.ficheros, dominio, corregida.valor.borrador);
    return aceptar(null);
  });
}

/** Los pasos 1 a 6 de `pedirNombresEIconos`: pedir a la IA lo que falta y guardar lo que vale (MATE-10.7 a 10.10). */
async function pedirNombres(externos: Externos, enCurso: Set<string>, dominio: string): Promise<Resultado<Apartadas>> {
  const valido = dominioValido(dominio);
  if (!valido.ok) {
    return valido;
  }
  const ia = externos.leerIa();
  if (ia === undefined) {
    return aceptar({ apartadas: [] });
  }
  const lectura = leerMesa(externos.ficheros, dominio);
  if (!lectura.ok) {
    return lectura;
  }
  // Los que ya tienen una petición en curso no se vuelven a pedir (MATE-10.8).
  const pedir = objetivosSinNombre(lectura.valor.mesa).filter(({ objetivo }) => !enCurso.has(`${dominio}/${objetivo}`));
  if (pedir.length === 0) {
    return aceptar({ apartadas: [] });
  }
  // Se lee antes de pedir: un catálogo mal escrito es un error de configuración y no se disfraza de IA caída.
  const catalogo = catalogoDeIconos(externos.leerParametros());
  const respuesta = await preguntarALaIa(ia, enCurso, { dominio, pedir, catalogo });
  return respuesta.ok ? guardarLaRespuesta(externos, { dominio, pedir }, respuesta.valor) : respuesta;
}

/**
 * Pide a la IA los nombres y los iconos, sin documento, con los objetivos marcados como en curso mientras espera. Las
 * marcas se quitan pase lo que pase (`finally`). Si la IA no contesta, rechaza en vez de lanzar: no hay nada que
 * guardar y la persona puede seguir sin nombres.
 */
async function preguntarALaIa(
  ia: RedactorIa,
  enCurso: Set<string>,
  { dominio, pedir, catalogo }: Pedido & { readonly catalogo: CatalogoDeIconos },
): Promise<Resultado<unknown>> {
  const claves = pedir.map(({ objetivo }) => `${dominio}/${objetivo}`);
  claves.forEach((clave) => enCurso.add(clave));
  try {
    return aceptar(await ia.redactar({ nombresDe: pedir, catalogoDeIconos: catalogo }));
  } catch {
    return rechazar(MOTIVO_SIN_RESPUESTA_DE_LA_IA);
  } finally {
    claves.forEach((clave) => enCurso.delete(clave));
  }
}

/**
 * Incorpora al borrador las propuestas válidas de la respuesta. La mesa se vuelve a leer: durante la espera la
 * persona pudo aprobar o escribir un nombre, y eso manda sobre lo que diga la IA. El aprobado no se escribe.
 */
function guardarLaRespuesta(externos: Externos, { dominio, pedir }: Pedido, respuesta: unknown): Resultado<Apartadas> {
  const lectura = leerMesa(externos.ficheros, dominio);
  if (!lectura.ok) {
    return lectura;
  }
  const { mesa } = lectura.valor;
  const ids = new Set(pedir.map(({ objetivo }) => objetivo));
  const siguenSinNombre = objetivosSinNombre(mesa).filter(({ objetivo }) => ids.has(objetivo));
  const { propuestas, apartadas } = propuestasDeLaIa(
    respuesta,
    new Set(siguenSinNombre.map(({ objetivo }) => objetivo)),
    reglasDeNombre(externos.leerParametros()),
  );
  // Sin ninguna válida no se escribe nada: el borrador queda como estaba.
  if (propuestas.length > 0) {
    escribirBorrador(externos.ficheros, dominio, conPropuestas(mesa, propuestas).borrador);
  }
  return aceptar({ apartadas });
}
