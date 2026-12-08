import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import type { Pendiente } from '../../aplicacion/mate/mesa.ts';
import type { RejillaDeIconos } from '../../aplicacion/mate/nombres-e-iconos-tipos.ts';
import { dominioValido } from '../../aplicacion/comun/dominio-valido.ts';
import { aceptar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { Pagina, PeticionDePantalla } from '../render/pantalla-web.ts';
import type { PantallaWeb } from '../render/pantalla-web.ts';
import { apuntarAviso, filtroDe, quitarAviso, revisionDe, textoDeLaAccion } from './material/avisos-de-revision.ts';
import { cuerpoDeCorregir, cuerpoDePiezaAusente } from './material/cuerpo-de-corregir.ts';
import { controlDelRechazo, piezaCorregida, valoresDeLaPieza } from './material/formulario-de-correccion.ts';
import { motivoParaLaPersona } from './material/motivo-de-correccion.ts';
import { apuntarRechazo, gastarElRechazo } from './material/rechazos-de-correccion.ts';
import { RUTA_DE_MATERIAL } from './material/vista.ts';
import { enlaceDeCorregir, RUTA_DE_CORREGIR } from './material/vista-corregir.ts';
import type { VistaDeCorregir } from './material/vista-corregir.ts';

// Corregir una pieza del borrador (decisión 10 de `pant-pantallas-material`), en `/material/corregir`: un formulario con
// un campo por parte de la pieza, al que se llega desde el botón «Corregir…» de la Revisión.

const TITULO = 'Corregir una pieza';

/**
 * La rejilla de un objetivo con icono; sin ella (otra pieza, un objetivo sin icono o un rechazo de la aplicación) el
 * formulario ofrece solo el icono que tiene.
 */
function rejillaDelObjetivo(
  aplicacion: Aplicacion,
  dominio: string,
  pendiente: Pendiente,
): RejillaDeIconos | undefined {
  if (pendiente.tipo !== 'objetivo' || pendiente.pieza.icono === undefined) {
    return undefined;
  }
  const rejilla = aplicacion.verRejillaDeIconos({ dominio, objetivo: pendiente.pieza.id });
  return rejilla.ok ? rejilla.valor : undefined;
}

/** Lo que dijo la aplicación al buscar la pieza, que es lo único que decide qué página es: la amable o un 404. */
function paginaDeCorregir(peticion: PeticionDePantalla): Resultado<Pagina> {
  const { aplicacion, parametros } = peticion;
  const dominio = parametros.get('dominio') ?? '';
  const pieza = parametros.get('pieza') ?? '';
  const filtro = filtroDe(parametros);
  const lectura = aplicacion.piezaDelBorrador({ dominio, pieza });
  if (!lectura.ok) {
    // Una pieza que ya no está (se aprobó en otra pestaña) tiene una página amable; cualquier otro rechazo, un 404.
    return lectura.causa === 'pieza_no_encontrada'
      ? aceptar({ titulo: TITULO, cuerpo: cuerpoDePiezaAusente(dominio, pieza, filtro), pestana: 'material' })
      : lectura;
  }
  const rechazada = gastarElRechazo(dominio, pieza);
  const rejilla = rejillaDelObjetivo(aplicacion, dominio, lectura.valor);
  const vista: VistaDeCorregir = {
    dominio,
    filtro,
    pendiente: lectura.valor,
    valores: rechazada?.valores ?? valoresDeLaPieza(lectura.valor),
    ...(rejilla === undefined ? {} : { rejilla }),
    ...(rechazada === undefined ? {} : { rechazo: rechazada.rechazo }),
  };
  return aceptar({ titulo: TITULO, cuerpo: cuerpoDeCorregir(vista), pestana: 'material' });
}

/** El cuerpo del `POST` como los valores del formulario: el primer valor de cada campo. */
const valoresDelCuerpo = (parametros: URLSearchParams): Record<string, string> =>
  Object.fromEntries([...parametros.keys()].map((nombre) => [nombre, parametros.get(nombre) ?? '']));

/**
 * Guardar la corrección: `corregirPieza` con la pieza que arman los campos. Si la acepta, el aviso «Ítem I7 corregido.»
 * con «Deshacer» y de vuelta a la Revisión; si la rechaza, se apunta lo escrito con el motivo y se vuelve al formulario,
 * al campo que dice el rechazo.
 */
function guardarLaCorreccion({ aplicacion, parametros }: PeticionDePantalla): string {
  const dominio = parametros.get('dominio') ?? '';
  if (!dominioValido(dominio).ok) {
    return RUTA_DE_MATERIAL;
  }
  const pieza = parametros.get('pieza') ?? '';
  const filtro = filtroDe(parametros);
  const lectura = aplicacion.piezaDelBorrador({ dominio, pieza });
  if (!lectura.ok) {
    // La página del formulario dice qué pasa con la pieza: no está, o no se puede leer.
    return enlaceDeCorregir(dominio, pieza, filtro);
  }
  // La ficha se toma antes de actuar: el aviso la nombra, y la corrección la cambia.
  const fichas = aplicacion.fichasDelBorrador({ dominio });
  const ficha = fichas.ok ? fichas.valor.find(({ id }) => id === pieza) : undefined;
  const valores = valoresDelCuerpo(parametros);
  const resultado = aplicacion.corregirPieza({ dominio, pieza, corregida: piezaCorregida(lectura.valor, valores) });
  if (!resultado.ok) {
    const control = controlDelRechazo(resultado.campo, lectura.valor);
    apuntarRechazo(dominio, pieza, {
      valores,
      rechazo: {
        ...(control === undefined ? {} : { control }),
        motivo: motivoParaLaPersona(resultado.campo, resultado.motivo),
      },
    });
    return `${enlaceDeCorregir(dominio, pieza, filtro)}#error-${control ?? 'general'}`;
  }
  if (ficha === undefined) {
    quitarAviso(dominio);
  } else {
    apuntarAviso(dominio, { texto: textoDeLaAccion('corregir', ficha), sePuedeDeshacer: true });
  }
  return revisionDe(dominio, filtro);
}

/**
 * Corregir: `GET /material/corregir?dominio=&pieza=&filtro=`, con la pestaña Material marcada y el título «Corregir una
 * pieza». Lee la pieza con `piezaDelBorrador` y pinta `cuerpoDeCorregir`: con los campos de la pieza o, si la última
 * corrección de esa pieza se rechazó, con lo que escribió la persona y el motivo (que se gasta al leerlo: no reaparece al
 * recargar). Un objetivo con icono lleva además `verRejillaDeIconos({ dominio, objetivo })` para su rejilla y «Ver todos»
 * (MATE-10.17); si la aplicación lo rechaza, el formulario ofrece solo el icono que tiene. Si la pieza ya no está en el borrador (`pieza_no_encontrada`), `cuerpoDePiezaAusente`; con cualquier otro
 * rechazo, un 404.
 *
 * El `POST` de la misma ruta guarda la corrección (`guardarLaCorreccion`) y redirige a la Revisión (aceptada) o al
 * formulario, con el ancla del campo (`#error-<campo>` o `#error-general`), si se rechaza. Un dominio que no vale redirige a
 * `/material`.
 */
export const pantalla: PantallaWeb = {
  ruta: RUTA_DE_CORREGIR,
  pagina: paginaDeCorregir,
  acciones: { [RUTA_DE_CORREGIR]: guardarLaCorreccion },
};
