import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { aceptar, rechazarElCampo } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { EditorDeTema } from '../../aplicacion/pant/temas.ts';
import { esTemaBase } from '../../dominio/pant/temas-de-fabrica.ts';
import { hojaDeLaVistaPrevia } from '../render/hoja-de-tema.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla, Recurso } from '../render/pantalla-web.ts';
import {
  borradorDeLosParametros,
  CAMPO_DE_LA_BASE,
  CAMPO_DEL_NOMBRE,
  CAMPO_DEL_REEMPLAZO,
  conElModo,
  modoDeLosParametros,
  parametrosDelEditor,
} from './temas/borrador-del-editor.ts';
import { cuerpoDelEditor } from './temas/editor.ts';
import type { VistaDelEditor } from './temas/editor.ts';
import { apuntarElRechazoDeTemas, tomarElRechazoDeTemas } from './temas/rechazo-de-temas.ts';

// El editor de un tema personal, en `/temas/editar` (PANT-5, PANT-6). Su selector, y borrar, renombrar, exportar e importar,
// están en Ajustes (`ajustes/bloque-del-tema.ts`).

const RUTA_DEL_EDITOR = '/temas/editar';
const RUTA_DE_LA_VISTA_PREVIA = '/temas/vista-previa.css';
const RUTA_DE_GUARDAR = '/temas/guardar';
const RUTA_DE_AJUSTES = '/ajustes';
/** El mensaje del rechazo del guardado: el fragmento lleva allí el foco (el párrafo es enfocable, `tabindex="-1"`). */
const FRAGMENTO_DEL_RECHAZO = '#error-nombre';

/** El nombre del tema guardado que se edita; un `reemplaza` vacío es como no tenerlo: el editor es de un tema nuevo. */
function reemplazoDe(parametros: URLSearchParams): string | undefined {
  const reemplaza = parametros.get(CAMPO_DEL_REEMPLAZO);
  return reemplaza === null || reemplaza === '' ? undefined : reemplaza;
}

/**
 * El editor del que parte la petición: el del tema guardado `reemplaza` o el de un tema nuevo con la `base`. Los tipos piden
 * un `NombreDeTemaBase`, así que una base que no es de fábrica se rechaza aquí, con el mismo motivo que daría la aplicación.
 */
function editorDePartida(aplicacion: Aplicacion, parametros: URLSearchParams): Resultado<EditorDeTema> {
  const reemplaza = reemplazoDe(parametros);
  if (reemplaza !== undefined) {
    return aplicacion.editarTemaPersonal({ nombre: reemplaza });
  }
  const base = parametros.get(CAMPO_DE_LA_BASE) ?? '';
  return esTemaBase(base)
    ? aplicacion.empezarTemaPersonal({ base })
    : rechazarElCampo('base', 'La base tiene que ser uno de los temas de fábrica: Base, Mar, Arcilla o Prado.');
}

/**
 * El editor de la pantalla, con la partida que dicen los parámetros: con `reemplaza`, el tema guardado
 * (`editarTemaPersonal`; si no existe, el rechazo); si no, el tema nuevo de `base` (`empezarTemaPersonal`; sin `base` o con una
 * que no existe, el rechazo). Los colores de los parámetros, si traen alguno válido, cambian los de la partida
 * (`borradorDeLosParametros`); el nombre del campo, por defecto el de `reemplaza` o vacío. Después, `revisarTemaPersonal` del
 * borrador: lo que rechaza es el rechazo.
 */
function revisarElEditor(aplicacion: Aplicacion, parametros: URLSearchParams): Resultado<VistaDelEditor> {
  const partida = editorDePartida(aplicacion, parametros);
  if (!partida.ok) {
    return partida;
  }
  const borrador = borradorDeLosParametros(parametros, partida.valor.borrador);
  const revision = aplicacion.revisarTemaPersonal(borrador);
  if (!revision.ok) {
    return revision;
  }
  const reemplaza = reemplazoDe(parametros);
  return aceptar({
    // El editor lleva el borrador que se pinta, no el de la partida: los enlaces de «Usar #rrggbb» parten de él.
    editor: { ...partida.valor, borrador },
    revision: revision.valor,
    base: borrador.base,
    modo: modoDeLosParametros(parametros),
    nombre: parametros.get(CAMPO_DEL_NOMBRE) ?? reemplaza ?? '',
    reemplaza,
  });
}

/**
 * `GET /temas/editar`: la página del editor (`cuerpoDelEditor`), titulada «Tema personal» y con la pestaña Ajustes marcada. Lleva el
 * rechazo apuntado por el último guardado (`tomarElRechazoDeTemas`). Si el editor se rechaza, 404.
 */
function paginaDelEditor({ aplicacion, parametros }: PeticionDePantalla): Resultado<Pagina> {
  const vista = revisarElEditor(aplicacion, parametros);
  if (!vista.ok) {
    return vista;
  }
  // Solo se toma el rechazo si el editor se pinta: si no, se queda apuntado para la página siguiente.
  const rechazo = tomarElRechazoDeTemas(aplicacion);
  return aceptar({ titulo: 'Tema personal', cuerpo: cuerpoDelEditor({ ...vista.valor, rechazo }), pestana: 'ajustes' });
}

/**
 * `GET /temas/vista-previa.css`: `text/css; charset=utf-8` con `hojaDeLaVistaPrevia` de la vista previa del editor de esos
 * parámetros. Si el editor se rechaza, el rechazo.
 */
function hojaDeLaVistaPreviaDe({ aplicacion, parametros }: PeticionDePantalla): Resultado<Recurso> {
  const vista = revisarElEditor(aplicacion, parametros);
  if (!vista.ok) {
    return vista;
  }
  return aceptar({ tipo: 'text/css; charset=utf-8', cuerpo: hojaDeLaVistaPrevia(vista.valor.revision.vistaPrevia) });
}

/**
 * `POST /temas/guardar`: `guardarTemaPersonal` con `nombre`, el borrador del formulario (sobre la partida del editor, sin
 * tocar la base) y `reemplaza`. Si lo acepta, redirige a `/ajustes`. Si lo rechaza, apunta el motivo
 * (`apuntarElRechazoDeTemas`) y redirige al editor con los mismos campos (`parametrosDelEditor`), sin perder lo escrito ni el modo de
 * la vista previa (`conElModo`), y con el fragmento `#error-nombre` para que el foco vaya al mensaje.
 */
function guardarElTema({ aplicacion, parametros }: PeticionDePantalla): string {
  const partida = editorDePartida(aplicacion, parametros);
  if (!partida.ok) {
    // El tema que se editaba ya no existe, o la base no es de fábrica: no hay editor al que volver, y no se guarda nada.
    return RUTA_DE_AJUSTES;
  }
  const borrador = borradorDeLosParametros(parametros, partida.valor.borrador);
  const nombre = parametros.get(CAMPO_DEL_NOMBRE) ?? '';
  const reemplaza = reemplazoDe(parametros);
  const guardado = aplicacion.guardarTemaPersonal({ nombre, borrador, reemplaza });
  if (guardado.ok) {
    return RUTA_DE_AJUSTES;
  }
  apuntarElRechazoDeTemas(aplicacion, guardado.motivo);
  const modo = modoDeLosParametros(parametros);
  const consulta = conElModo(parametrosDelEditor(borrador, nombre, reemplaza), modo).toString();
  return `${RUTA_DEL_EDITOR}?${consulta}${FRAGMENTO_DEL_RECHAZO}`;
}

export const pantalla: PantallaWeb = {
  ruta: RUTA_DEL_EDITOR,
  pagina: paginaDelEditor,
  acciones: { [RUTA_DE_GUARDAR]: guardarElTema },
  recursos: { [RUTA_DE_LA_VISTA_PREVIA]: hojaDeLaVistaPreviaDe },
};
