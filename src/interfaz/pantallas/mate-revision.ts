import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { dominioValido } from '../../aplicacion/comun/dominio-valido.ts';
import { aceptar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import type { FiltroRevision, Revision } from '../../aplicacion/mate/revision.ts';
import type { FichaDePieza } from '../../aplicacion/pant/fichas-del-borrador.ts';
import type { PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDeRevision } from './material/cuerpo-de-revision.ts';
import { NOMBRE_DEL_TIPO } from './material/pieza-de-revision.ts';
import { RUTA_DE_MATERIAL } from './material/vista.ts';
import {
  RUTA_DE_APROBAR,
  RUTA_DE_DESCARTAR,
  RUTA_DE_DESHACER,
  RUTA_DE_REVISION,
  RUTA_DEL_DIAGRAMA,
} from './material/vista-revision.ts';
import type {
  AvisoDeAccion,
  FuenteDeLaPieza,
  GrupoDeRevision,
  PiezaDeRevision,
  VistaDeRevision,
} from './material/vista-revision.ts';

// La Revisión del material (§17.6, MATE-4), en `/material/revision`: las piezas pendientes del borrador, una a una, para
// aprobarlas o descartarlas, con su fuente y su diagrama. Maquetas: `docs/areas/PANT/maquetas/revision.html` y
// `revision-fuente.html`. Corregir una pieza (decisión 10 de `pant-pantallas-material`) es la parte siguiente del ticket.

/**
 * Lo que dice el aviso tras una acción: «<Tipo> <id> aprobado.» o «… descartado.» (con el participio en femenino para una
 * categoría o una tarea): «Ítem I7 aprobado.», «Tarea T3 descartada.», «Categoría C1 aprobada.».
 */
export function textoDeLaAccion(tipo: 'aprobar' | 'descartar', ficha: FichaDePieza): string {
  const femenino = ficha.tipo === 'categoria' || ficha.tipo === 'tarea';
  const raiz = tipo === 'aprobar' ? 'aprobad' : 'descartad';
  return `${NOMBRE_DEL_TIPO[ficha.tipo]} ${ficha.id} ${raiz}${femenino ? 'a' : 'o'}.`;
}

/** Los filtros que acepta la consulta; cualquier otro valor (o ninguno) es `pendientes`. */
const FILTROS_ADMITIDOS: readonly FiltroRevision[] = ['pendientes', 'sin_fuente', 'cita_no_encontrada', 'un_solo_paso'];

function filtroDe(parametros: URLSearchParams): FiltroRevision {
  const pedido = parametros.get('filtro');
  return FILTROS_ADMITIDOS.find((filtro) => filtro === pedido) ?? 'pendientes';
}

/** Lo que dijo la última acción de cada dominio. No se consume al leer: dura hasta la siguiente acción o `deshacer`. */
const ultimosAvisos = new Map<string, AvisoDeAccion>();

/** `{ ok: true, …fuente }` o `{ ok: false, motivo }`: lo que la hoja de «Ver fuente» sabe pintar. */
function fuenteDe(aplicacion: Aplicacion, dominio: string, pieza: string): FuenteDeLaPieza {
  const abierta = aplicacion.verFuente({ dominio, pieza });
  return abierta.ok ? { ok: true, ...abierta.valor } : { ok: false, motivo: abierta.motivo };
}

/** Las piezas del grupo que tienen ficha, cada una con su fuente si la tiene. Sin ficha no hay nada que pintar. */
function piezasDelGrupo(
  piezas: Revision['grupos'][number]['piezas'],
  fichas: ReadonlyMap<string, FichaDePieza>,
  fuentePara: (id: string) => FuenteDeLaPieza,
): readonly PiezaDeRevision[] {
  return piezas.flatMap(({ id, marcas, reservado }) => {
    const ficha = fichas.get(id);
    if (ficha === undefined) {
      return [];
    }
    const fuente = ficha.tieneFuente ? { fuente: fuentePara(id) } : {};
    return [{ ficha, marcas, reservado, ...fuente }];
  });
}

/** Reúne la vista de `GET /material/revision`; un rechazo de la aplicación se devuelve tal cual. */
function reunirLaVista({ aplicacion, parametros }: PeticionDePantalla): Resultado<VistaDeRevision> {
  const dominio = parametros.get('dominio') ?? '';
  const filtro = filtroDe(parametros);
  const revision = aplicacion.abrirRevision({ dominio, filtro });
  if (!revision.ok) {
    return revision;
  }
  const lectura = aplicacion.fichasDelBorrador({ dominio });
  if (!lectura.ok) {
    return lectura;
  }
  const fichas = new Map(lectura.valor.map((ficha) => [ficha.id, ficha]));
  const grupos: readonly GrupoDeRevision[] = revision.valor.grupos.map((grupo) => ({
    ...(grupo.objetivo === undefined ? {} : { objetivo: grupo.objetivo }),
    piezas: piezasDelGrupo(grupo.piezas, fichas, (id) => fuenteDe(aplicacion, dominio, id)),
  }));
  const accion = ultimosAvisos.get(dominio);
  return aceptar({
    dominio,
    filtro,
    grupos,
    avisos: revision.valor.avisos,
    ...(accion === undefined ? {} : { accion }),
  });
}

/** Adonde redirige una acción: la Revisión del dominio, con el filtro si no es el de por defecto. */
function revisionDe(dominio: string, filtro: FiltroRevision): string {
  const aparte = filtro === 'pendientes' ? '' : `&filtro=${filtro}`;
  return `${RUTA_DE_REVISION}?dominio=${encodeURIComponent(dominio)}${aparte}`;
}

/**
 * Una acción de la Revisión sobre el dominio del formulario: la hace `hacer` y redirige a la Revisión. Con un dominio
 * que no vale no hace nada y redirige a la página de Material.
 */
function accionDeRevision(hacer: (peticion: PeticionDePantalla, dominio: string) => void) {
  return (peticion: PeticionDePantalla): string => {
    const dominio = peticion.parametros.get('dominio') ?? '';
    if (!dominioValido(dominio).ok) {
      return RUTA_DE_MATERIAL;
    }
    hacer(peticion, dominio);
    return revisionDe(dominio, filtroDe(peticion.parametros));
  };
}

/**
 * Aprobar o descartar la pieza del formulario. La ficha se toma antes de actuar: después, la pieza ya no está en el
 * borrador y el aviso no sabría decir qué era.
 */
function actuarSobreLaPieza(tipo: 'aprobar' | 'descartar') {
  return ({ aplicacion, parametros }: PeticionDePantalla, dominio: string): void => {
    const pieza = parametros.get('pieza') ?? '';
    const fichas = aplicacion.fichasDelBorrador({ dominio });
    const ficha = fichas.ok ? fichas.valor.find(({ id }) => id === pieza) : undefined;
    const peticion = { dominio, pieza };
    const resultado = tipo === 'aprobar' ? aplicacion.aprobarPieza(peticion) : aplicacion.descartarPieza(peticion);
    if (!resultado.ok) {
      ultimosAvisos.set(dominio, { texto: resultado.motivo, sePuedeDeshacer: false });
    } else if (ficha === undefined) {
      // La aplicación aceptó una pieza que no estaba en el borrador: no hay nada que decir de ella.
      ultimosAvisos.delete(dominio);
    } else {
      ultimosAvisos.set(dominio, { texto: textoDeLaAccion(tipo, ficha), sePuedeDeshacer: true });
    }
  };
}

function deshacerLaUltima({ aplicacion }: PeticionDePantalla, dominio: string): void {
  const resultado = aplicacion.deshacer({ dominio });
  if (resultado.ok) {
    ultimosAvisos.delete(dominio);
  } else {
    ultimosAvisos.set(dominio, { texto: resultado.motivo, sePuedeDeshacer: false });
  }
}

/**
 * Revisión: `GET /material/revision?dominio=<dominio>&filtro=<filtro>`, con la pestaña Material marcada y el título
 * «Revisión del material». Reúne la `VistaDeRevision` (`cuerpoDeRevision`):
 * - `abrirRevision({ dominio, filtro })` con el `filtro` de la consulta si es `pendientes`, `sin_fuente`,
 *   `cita_no_encontrada` o `un_solo_paso`, y `pendientes` en los demás casos; sin `dominio`, o si la aplicación rechaza,
 *   la página es un 404 (rechazo tal cual);
 * - `fichasDelBorrador({ dominio })`, unidas a cada pieza por `id` (una pieza sin ficha no se pinta);
 * - a cada pieza con `tieneFuente`, su `fuente` de `verFuente({ dominio, pieza })`: `{ ok: true, …fuente }` o
 *   `{ ok: false, motivo }`;
 * - `accion`: el último aviso del dominio, que no se consume al leer: dura hasta la siguiente acción o `deshacer`.
 *
 * Las acciones, con `dominio`, `pieza` y `filtro` del formulario, redirigen a
 * `/material/revision?dominio=<encodeURIComponent>&filtro=<filtro>` (`filtro` solo si no es `pendientes`):
 * - `RUTA_DE_APROBAR` y `RUTA_DE_DESCARTAR`: `aprobarPieza` / `descartarPieza`; si aceptan, el aviso del dominio pasa a
 *   `textoDeLaAccion` (con la ficha de la pieza tomada ANTES de actuar) y `sePuedeDeshacer: true`; si rechazan, el aviso es el `motivo`, sin «Deshacer» (`sePuedeDeshacer: false`);
 * - `RUTA_DE_DESHACER`: `deshacer({ dominio })`; si acepta, quita el aviso; si rechaza, el aviso pasa a ser su `motivo`, sin «Deshacer».
 * Un dominio que no vale (`dominioValido`) redirige a `/material` sin hacer nada.
 *
 * El recurso `RUTA_DEL_DIAGRAMA` (`GET /material/diagrama?dominio=&pieza=`) da `diagramaDeLaPieza` como
 * `{ tipo: 'image/svg+xml', cuerpo }`.
 */
export const pantalla: PantallaWeb = {
  ruta: RUTA_DE_REVISION,
  pagina: (peticion) => {
    const vista = reunirLaVista(peticion);
    if (!vista.ok) {
      return vista;
    }
    return aceptar({ titulo: 'Revisión del material', cuerpo: cuerpoDeRevision(vista.valor), pestana: 'material' });
  },
  acciones: {
    [RUTA_DE_APROBAR]: accionDeRevision(actuarSobreLaPieza('aprobar')),
    [RUTA_DE_DESCARTAR]: accionDeRevision(actuarSobreLaPieza('descartar')),
    [RUTA_DE_DESHACER]: accionDeRevision(deshacerLaUltima),
  },
  recursos: {
    [RUTA_DEL_DIAGRAMA]: ({ aplicacion, parametros }) => {
      const diagrama = aplicacion.diagramaDeLaPieza({
        dominio: parametros.get('dominio') ?? '',
        pieza: parametros.get('pieza') ?? '',
      });
      return diagrama.ok ? aceptar({ tipo: 'image/svg+xml', cuerpo: diagrama.valor }) : diagrama;
    },
  },
};
