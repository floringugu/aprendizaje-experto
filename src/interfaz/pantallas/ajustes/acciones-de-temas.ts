import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';
import { aceptar } from '../../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../aplicacion/comun/resultado.ts';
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
 * `POST /temas/importar`: `leerFicheroDeTema({ bytes })` con los bytes del archivo `fichero` (si no llega, bytes vacíos: la
 * aplicación lo rechaza). Si lo lee, no guarda nada: redirige al editor (`/temas/editar?…` con `parametrosDelEditor(borrador,
 * nombre, undefined)`, de `temas/borrador-del-editor.ts`) para que la persona lo repase, cambie el nombre y lo guarde. Si lo
 * rechaza, apunta el motivo —con `no_se_lee`, seguido de la frase de cada aviso (`textoDelAviso`)— y redirige a `RUTA_DEL_RECHAZO_DE_TEMAS`.
 */
export function importarElTema(peticion: PeticionDePantalla): string {
  const { aplicacion, archivos } = peticion;
  const bytes = archivos?.get(CAMPO_DEL_FICHERO_DE_TEMA)?.bytes ?? new Uint8Array();
  const lectura = aplicacion.leerFicheroDeTema({ bytes });
  if (lectura.ok) {
    const { borrador, nombre } = lectura.valor;
    return `${RUTA_DEL_EDITOR}?${parametrosDelEditor(borrador, nombre, undefined).toString()}`;
  }
  // Con `no_se_lee`, el motivo general no dice qué falla: se le suman las frases de los avisos, para que la persona sepa qué cambiar.
  const motivo = [lectura.motivo, ...lectura.avisos.map(textoDelAviso)].join(' ');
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
