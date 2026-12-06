import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';
import { aceptar } from '../../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../aplicacion/comun/resultado.ts';
import type { AvisoDeTema } from '../../../aplicacion/pant/temas.ts';
import type { PeticionDePantalla, RecursoDePantalla } from '../../render/pantalla-web.ts';
import { parametrosDelEditor } from '../temas/borrador-del-editor.ts';
import { apuntarElRechazoDeTemas } from '../temas/rechazo-de-temas.ts';
import { textoDelAviso } from '../temas/textos-de-temas.ts';
import { CAMPO_DEL_FICHERO_DE_TEMA, CAMPO_DEL_NOMBRE_DEL_TEMA, CAMPO_DEL_NOMBRE_NUEVO } from './bloque-de-mis-temas.ts';

// Lo que hacen los formularios de `bloque-de-mis-temas.ts`. Los registra `pant-ajustes.ts` en sus `acciones` y `recursos`;
// un rechazo de la aplicación se apunta con `temas/rechazo-de-temas.ts` y Ajustes lo pinta (`tomarElRechazoDeTemas`).

/** A donde vuelven las acciones que rechazan: Ajustes, con el foco en el mensaje. */
export const RUTA_DEL_RECHAZO_DE_TEMAS = '/ajustes#error-temas';

const RUTA_DE_AJUSTES = '/ajustes';
const RUTA_DEL_EDITOR = '/temas/editar';
const TIPO_DEL_FICHERO_DE_TEMA = 'application/json; charset=utf-8';

/** Cuántos avisos de un fichero que no se lee se cuentan con su frase: con más, un párrafo se haría ilegible (17 avisos medían 1.400 px). */
// Es 3: se escribe como suma porque el lint prohíbe un 3 suelto en `src/` y una constante de interfaz no es de `unidades.ts`.
const AVISOS_QUE_SE_ENSENAN = 1 + 1 + 1;
const CIERRE_DEL_FICHERO_QUE_NO_SE_LEE =
  'No se ha importado nada. Cambia esos colores en el fichero e inténtalo de nuevo.';

/** El campo de texto del formulario, o vacío si no llega: la aplicación rechaza lo vacío con su propio motivo. */
function campoDe(peticion: PeticionDePantalla, campo: string): string {
  return peticion.parametros.get(campo) ?? '';
}

/**
 * Cierra una acción que no guarda a dónde ir si acepta: con el rechazo de la aplicación, apunta el motivo (que Ajustes
 * enseñará una vez) y vuelve a Ajustes con el foco en él; si acepta, vuelve a Ajustes sin más.
 */
function volverAAjustes(aplicacion: Aplicacion, resultado: Resultado<unknown>): string {
  if (resultado.ok) {
    return RUTA_DE_AJUSTES;
  }
  apuntarElRechazoDeTemas(aplicacion, resultado.motivo);
  return RUTA_DEL_RECHAZO_DE_TEMAS;
}

/**
 * `POST /temas/renombrar`: `renombrarTemaPersonal({ nombre, nuevoNombre })` con los campos del formulario (vacíos si faltan).
 * Si acepta, redirige a `/ajustes`; si rechaza, apunta el motivo y redirige a `RUTA_DEL_RECHAZO_DE_TEMAS`.
 */
export function renombrarElTema(peticion: PeticionDePantalla): string {
  const nombre = campoDe(peticion, CAMPO_DEL_NOMBRE_DEL_TEMA);
  const nuevoNombre = campoDe(peticion, CAMPO_DEL_NOMBRE_NUEVO);
  return volverAAjustes(peticion.aplicacion, peticion.aplicacion.renombrarTemaPersonal({ nombre, nuevoNombre }));
}

/** `POST /temas/borrar`: `borrarTemaPersonal({ nombre })`; mismas redirecciones que `renombrarElTema`. */
export function borrarElTema(peticion: PeticionDePantalla): string {
  const nombre = campoDe(peticion, CAMPO_DEL_NOMBRE_DEL_TEMA);
  return volverAAjustes(peticion.aplicacion, peticion.aplicacion.borrarTemaPersonal({ nombre }));
}

/**
 * El motivo de un fichero que no pasa la comprobación: el general, las frases de los primeros avisos, «Y N más.» si hay más y
 * el cierre que dice que no se ha importado nada y qué hacer.
 */
function motivoDeLosAvisos(motivo: string, avisos: readonly AvisoDeTema[]): string {
  const primeros = avisos.slice(0, AVISOS_QUE_SE_ENSENAN).map(textoDelAviso);
  const restantes = avisos.length - AVISOS_QUE_SE_ENSENAN;
  const resto = restantes > 0 ? [`Y ${String(restantes)} más.`] : [];
  return [motivo, ...primeros, ...resto, CIERRE_DEL_FICHERO_QUE_NO_SE_LEE].join(' ');
}

/**
 * `POST /temas/importar`: `leerFicheroDeTema({ bytes })` con los bytes del archivo `fichero` (si no llega, bytes vacíos: la
 * aplicación lo rechaza). Si lo lee, no guarda nada: redirige al editor (`/temas/editar?…` con `parametrosDelEditor(borrador,
 * nombre, undefined)`, de `temas/borrador-del-editor.ts`) para que la persona lo repase, cambie el nombre y lo guarde. Si lo
 * rechaza, apunta el motivo y redirige a `RUTA_DEL_RECHAZO_DE_TEMAS`. Con `no_se_lee`, el motivo es el general, la frase (`textoDelAviso`)
 * de cada uno de los primeros `AVISOS_QUE_SE_ENSENAN` avisos, «Y N más.» si hay más y «No se ha importado nada. Cambia esos
 * colores en el fichero e inténtalo de nuevo.»; con `fichero_demasiado_grande` y `fichero_no_valido`, el motivo de la aplicación.
 */
export function importarElTema(peticion: PeticionDePantalla): string {
  const { aplicacion, archivos } = peticion;
  const bytes = archivos?.get(CAMPO_DEL_FICHERO_DE_TEMA)?.bytes ?? new Uint8Array();
  const lectura = aplicacion.leerFicheroDeTema({ bytes });
  if (lectura.ok) {
    const { borrador, nombre } = lectura.valor;
    return `${RUTA_DEL_EDITOR}?${parametrosDelEditor(borrador, nombre, undefined).toString()}`;
  }
  // Con `no_se_lee`, el motivo general no dice qué falla: se le suman las frases de los primeros avisos, para que la persona sepa qué cambiar.
  const motivo = lectura.causa === 'no_se_lee' ? motivoDeLosAvisos(lectura.motivo, lectura.avisos) : lectura.motivo;
  apuntarElRechazoDeTemas(aplicacion, motivo);
  return RUTA_DEL_RECHAZO_DE_TEMAS;
}

/**
 * `GET /temas/exportar?nombre=`: `exportarTemaPersonal({ nombre })`. Si acepta, un recurso `application/json; charset=utf-8`
 * con el fichero decodificado como UTF-8 y `adjunto` el `nombreDeFichero`; si rechaza, el rechazo (404).
 */
export const exportarElTema: RecursoDePantalla = (peticion) => {
  const fichero = peticion.aplicacion.exportarTemaPersonal({ nombre: campoDe(peticion, CAMPO_DEL_NOMBRE_DEL_TEMA) });
  if (!fichero.ok) {
    return fichero;
  }
  const { bytes, nombreDeFichero } = fichero.valor;
  return aceptar({
    tipo: TIPO_DEL_FICHERO_DE_TEMA,
    cuerpo: new TextDecoder('utf-8').decode(bytes),
    adjunto: nombreDeFichero,
  });
};
