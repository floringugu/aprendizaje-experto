import type { ItemContenido } from '../../../../../src/aplicacion/comun/contenido.ts';
import type { EjemploDeObjetivoAprobado, Pendiente } from '../../../../../src/aplicacion/mate/mesa.ts';
import { valoresDeLaPieza } from '../../../../../src/interfaz/pantallas/material/formulario-de-correccion.ts';
import {
  categoria,
  ejemplo,
  FUENTE_BUENA,
  item,
  objetivo,
  tarea,
} from '../../../aplicacion/comun/revision-fabricas.ts';

// Las piezas de prueba del formulario de «Corregir una pieza»: una por tipo y forma, para sus tests.

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';
export const RUBRICA = [{ criterio: 'Planteamiento', niveles: [{ nivel: 0, descriptor: 'Descriptor' }] }];

// --- Las piezas de prueba, una por tipo y forma ---

export const dentro = (pieza = ejemplo('E1')): Pendiente => ({ tipo: 'ejemplo', pieza, objetivo: 'O1', aparte: false });
const EJEMPLO_APARTE: EjemploDeObjetivoAprobado = { ...ejemplo('E2'), objetivo: 'O0' };
// Un ejemplo que va aparte ya trae el `objetivo` ya aprobado al que pertenece.
export const aparte = (): Pendiente => ({ tipo: 'ejemplo', pieza: EJEMPLO_APARTE, objetivo: 'O0', aparte: true });
export const deItem = (pieza: ItemContenido): Pendiente => ({ tipo: 'item', pieza });

export const OBJETIVO: Pendiente = { tipo: 'objetivo', pieza: { ...objetivo('O1', [ejemplo('E1')]), diagrama: SVG } };
export const ITEM_OPCIONES = deItem({ ...item('I1'), categoria: 'C1', tipo: 'problema', diagnostico: true });
export const ITEM_ESCRITO = deItem({ ...item('I2'), respuesta: { aceptadas: ['uno', 'one'] } });
export const ITEM_NUMERICO = deItem({
  ...item('I3'),
  respuesta: { valor: 2.5, unidades: ['m', 'metros'], tolerancia: 0.1 },
});
export const ITEM_NUMERICO_SIN_UNIDADES = deItem({ ...item('I4'), respuesta: { valor: 0.5 } });
export const CATEGORIA: Pendiente = { tipo: 'categoria', pieza: { ...categoria('C1'), grupo_parecidas: 'G1' } };
export const TAREA: Pendiente = { tipo: 'tarea', pieza: tarea('T1') };
export const TAREA_ANTES_DE: Pendiente = { tipo: 'tarea', pieza: { ...tarea('T2'), antes_de: 'T1' } };

export const TODAS: readonly (readonly [string, Pendiente])[] = [
  ['un objetivo con ejemplos y diagrama', OBJETIVO],
  ['un ejemplo dentro de su objetivo', dentro()],
  ['un ejemplo que va aparte', aparte()],
  ['un ítem de opciones', ITEM_OPCIONES],
  ['un ítem de respuesta escrita', ITEM_ESCRITO],
  ['un ítem numérico con unidades y tolerancia', ITEM_NUMERICO],
  ['un ítem numérico sin unidades', ITEM_NUMERICO_SIN_UNIDADES],
  ['una categoría con grupo', CATEGORIA],
  ['una tarea sin antes_de', TAREA],
  ['una tarea con antes_de', TAREA_ANTES_DE],
];

/** La pieza con la cita, para los tests de `fuente`. El `as` es porque al esparcir, TypeScript no ve que toda pieza admite `fuente`. */
export const conFuente = (pendiente: Pendiente): Pendiente =>
  ({ ...pendiente, pieza: { ...pendiente.pieza, fuente: FUENTE_BUENA } }) as Pendiente;

/** Los valores de la pieza con esos campos cambiados. */
export const cambiando = (pendiente: Pendiente, cambios: Record<string, string>): Record<string, string> => ({
  ...valoresDeLaPieza(pendiente),
  ...cambios,
});

/** La respuesta de un ítem corregido. */
export function respuestaDe(pieza: Record<string, unknown>): unknown {
  return pieza['respuesta'];
}
