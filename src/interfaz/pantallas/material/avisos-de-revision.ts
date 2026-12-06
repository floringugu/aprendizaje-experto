import type { FiltroRevision } from '../../../aplicacion/mate/revision.ts';
import type { FichaDePieza } from '../../../aplicacion/pant/fichas-del-borrador.ts';
import { NOMBRE_DEL_TIPO } from './pieza-de-revision.ts';
import { RUTA_DE_REVISION } from './vista-revision.ts';
import type { AvisoDeAccion } from './vista-revision.ts';

// Lo que comparten las pantallas que actúan sobre una pieza del borrador (la Revisión, que aprueba y descarta, y Corregir):
// el aviso de la última acción de cada dominio, su texto y adónde se vuelve después.

/** Lo que dijo la última acción de cada dominio. No se consume al leer: dura hasta la siguiente acción o `deshacer`. */
const ultimosAvisos = new Map<string, AvisoDeAccion>();

/** El último aviso del dominio, si lo hay. */
export function avisoDeAccion(dominio: string): AvisoDeAccion | undefined {
  return ultimosAvisos.get(dominio);
}

/** Apunta `aviso` como el último del dominio, en lugar del anterior. */
export function apuntarAviso(dominio: string, aviso: AvisoDeAccion): void {
  ultimosAvisos.set(dominio, aviso);
}

/** Borra el aviso del dominio. */
export function quitarAviso(dominio: string): void {
  ultimosAvisos.delete(dominio);
}

const PARTICIPIOS = { aprobar: 'aprobad', descartar: 'descartad', corregir: 'corregid' } as const;

/** Lo que sigue al participio: corregir no saca la pieza del borrador (MATE-4.6), y el aviso lo dice. */
const COLA_DEL_AVISO = { aprobar: '.', descartar: '.', corregir: '; sigue pendiente de aprobar.' } as const;

/**
 * Lo que dice el aviso tras una acción: «<Tipo> <id> aprobado.», «… descartado.» o «… corregido; sigue pendiente de aprobar.» (con el
 * participio en femenino para una categoría o una tarea): «Ítem I7 aprobado.», «Tarea T3 descartada.», «Categoría C1
 * corregida; sigue pendiente de aprobar.».
 */
export function textoDeLaAccion(tipo: keyof typeof PARTICIPIOS, ficha: FichaDePieza): string {
  const femenino = ficha.tipo === 'categoria' || ficha.tipo === 'tarea';
  return `${NOMBRE_DEL_TIPO[ficha.tipo]} ${ficha.id} ${PARTICIPIOS[tipo]}${femenino ? 'a' : 'o'}${COLA_DEL_AVISO[tipo]}`;
}

/** Los filtros que acepta la consulta; cualquier otro valor (o ninguno) es `pendientes`. */
const FILTROS_ADMITIDOS: readonly FiltroRevision[] = ['pendientes', 'sin_fuente', 'cita_no_encontrada', 'un_solo_paso'];

/** El filtro de la consulta o del formulario (`filtro`). */
export function filtroDe(parametros: URLSearchParams): FiltroRevision {
  const pedido = parametros.get('filtro');
  return FILTROS_ADMITIDOS.find((filtro) => filtro === pedido) ?? 'pendientes';
}

/** Adonde se vuelve tras una acción: la Revisión del dominio, con el filtro si no es el de por defecto. */
export function revisionDe(dominio: string, filtro: FiltroRevision): string {
  const aparte = filtro === 'pendientes' ? '' : `&filtro=${filtro}`;
  return `${RUTA_DE_REVISION}?dominio=${encodeURIComponent(dominio)}${aparte}`;
}
