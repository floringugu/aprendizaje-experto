import { dominioValido } from '../comun/dominio-valido.ts';
import { esAbierto, type ItemAbierto } from '../comun/contenido.ts';
import { leerAprobado } from '../mate/mesa-guardada.ts';
import { estaEnBlanco } from '../../dominio/recu/abiertas.ts';
import {
  abiertaACorregir,
  correccionDeLaAbierta,
  EN_BLANCO,
  NO_SE_HA_PODIDO_CORREGIR,
} from '../recu/preguntas-abiertas.ts';
import { cifrasDeLaCorreccion, corregirPregunta } from '../tare/corregir-examen.ts';
import { desenlaceDeUnRechazo, type ContextoDelServicio, type Desenlace } from './hacedores.ts';
import type { ResultadoDeCorregirEnLaNube } from './resultados.ts';
import {
  MOTIVO_LA_IA_NO_PUDO,
  MOTIVO_PIEZA_YA_NO_ESTA,
  MOTIVO_RESPUESTA_EN_BLANCO,
  type PeticionDeLaNube,
} from './rutas.ts';

const NO_ES_UNA_ABIERTA = (item: string): string => `El ítem ${item} no existe o no es una pregunta abierta.`;

const errorDe = (motivo: string, texto: string): Desenlace => ({ estado: 'error', resultado: { motivo, texto } });

/** Un campo de texto de la petición; la app siempre lo manda, pero la nube no lo garantiza, así que un campo que no es texto se lee como vacío. */
const textoDe = (campo: unknown): string => (typeof campo === 'string' ? campo : '');

/**
 * Corrige una pregunta abierta con la IA del PC (MOVI-3, RECU-7). Lee `campos.dominio`, `campos.item` y `campos.respuesta`; el ítem es
 * un `ItemAbierto` del aprobado (`leerAprobado`). Corrige con `corregirPregunta(leerIaDeExamenes(), abiertaACorregir(item, respuesta), cifras)`
 * y las cifras de `cifrasDeLaCorreccion`, que se leen en cada petición.
 *
 * - `error` con `motivo` `respuesta_en_blanco` (`MOTIVO_RESPUESTA_EN_BLANCO`) y el texto de `EN_BLANCO` (RECU-7.2) si la respuesta está en blanco: no se
 *   llama a la IA.
 * - `hecha` con un `ResultadoDeCorregirEnLaNube`: la `CorreccionDeAbierta` de RECU (`correccionDeLaAbierta`), no el intento.
 * - `error` con `motivo` `ia_no_pudo` y el texto de RECU-7.8 («La IA no ha podido corregir el ítem X.») si no hay IA configurada o
 *   no se leyó ninguna pasada.
 * - `error` con el rechazo de `leerAprobado` si el aprobado no se puede leer, y `pieza_no_encontrada` si el ítem no existe o no es
 *   una pregunta abierta.
 */
export async function hacerCorregir(contexto: ContextoDelServicio, peticion: PeticionDeLaNube): Promise<Desenlace> {
  const { dependencias } = contexto;
  const idDelItem = textoDe(peticion.campos['item']);
  const buscada = laAbierta(contexto, textoDe(peticion.campos['dominio']), idDelItem);
  // Solo un `Desenlace` tiene `estado`: el ítem abierto no lo tiene.
  if ('estado' in buscada) {
    return buscada;
  }
  const respuesta = textoDe(peticion.campos['respuesta']);
  // Una respuesta en blanco se rechaza sin llamar a la IA (RECU-7.2).
  if (estaEnBlanco(respuesta)) {
    return errorDe(MOTIVO_RESPUESTA_EN_BLANCO, EN_BLANCO(idDelItem));
  }
  const ia = dependencias.leerIaDeExamenes();
  // Sin IA no hay corrección (RECU-7.8): las cifras ni se leen, como en la práctica.
  if (ia === undefined) {
    return errorDe(MOTIVO_LA_IA_NO_PUDO, NO_SE_HA_PODIDO_CORREGIR(idDelItem));
  }
  // Las cifras se leen en cada petición: un cambio en la configuración cuenta enseguida (RECU-7.11).
  const corregida = await corregirPregunta(
    ia,
    abiertaACorregir(buscada, respuesta),
    cifrasDeLaCorreccion(dependencias),
  );
  if (corregida === undefined) {
    return errorDe(MOTIVO_LA_IA_NO_PUDO, NO_SE_HA_PODIDO_CORREGIR(idDelItem));
  }
  // `satisfies` comprueba la forma sin convertir la interfaz en un tipo sin índice, que `Desenlace.resultado` no admite.
  const resultado = { correccion: correccionDeLaAbierta(buscada, corregida) } satisfies ResultadoDeCorregirEnLaNube;
  return { estado: 'hecha', resultado };
}

/**
 * La pregunta abierta `item` del aprobado de `dominio`, o el desenlace de error que lo explica. El dominio se valida antes de leer
 * nada, porque va dentro de la ruta del fichero y viene de la nube.
 */
function laAbierta(contexto: ContextoDelServicio, dominio: string, item: string): ItemAbierto | Desenlace {
  const valido = dominioValido(dominio);
  if (!valido.ok) {
    return desenlaceDeUnRechazo(valido);
  }
  const aprobado = leerAprobado(contexto.dependencias.ficheros, dominio);
  if (!aprobado.ok) {
    return desenlaceDeUnRechazo(aprobado);
  }
  const encontrado = aprobado.valor.items.find((candidato) => candidato.id === item);
  return encontrado !== undefined && esAbierto(encontrado)
    ? encontrado
    : errorDe(MOTIVO_PIEZA_YA_NO_ESTA, NO_ES_UNA_ABIERTA(item));
}
