import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';
import type { PeticionDeTrabajo } from '../../../aplicacion/tare/tareas.ts';

// Lo que la pantalla de las tareas de práctica recuerda de cada trabajo entregado (ticket `tare-practica-pantallas`): el texto
// del trabajo, que la corrección de la aplicación no guarda, y si la IA sigue corrigiéndolo. Solo en memoria, como la corrección
// (`src/aplicacion/tare/estado-tareas.ts`): se pierde con un reinicio. La clave es JSON `[dominio, tarea]`; no lleva el
// dispositivo porque la corrección de la aplicación tampoco.

const entregas = new Map<string, Entrega>();

// JSON y no `dominio + tarea` pegados: así «a» + «bc» y «ab» + «c» no comparten clave.
function claveDeLaTarea(dominio: string, tarea: string): string {
  return JSON.stringify([dominio, tarea]);
}

/** Un trabajo entregado: su texto y si la IA aún lo corrige. */
export interface Entrega {
  readonly trabajo: string;
  readonly corrigiendo: boolean;
}

/** La entrega de la tarea, o `undefined` si la persona no ha entregado trabajo en esta ejecución. */
export function entregaDe(dominio: string, tarea: string): Entrega | undefined {
  return entregas.get(claveDeLaTarea(dominio, tarea));
}

/**
 * Guarda `trabajo` como entrega de la tarea con `corrigiendo: true` y lanza, sin esperarla, `aplicacion.entregarTrabajoDeTarea(peticion)`; al acabar (acepte o rechace) la entrega queda con `corrigiendo: false`. El rechazo no se enseña
 * aquí: la página de la entrega lo ve como una corrección sin criterios o sin corrección (`consultarCorreccionDeTarea`). Una
 * entrega nueva de la misma tarea sustituye a la anterior; si había otra en marcha, su final no pisa a la nueva.
 */
export function empezarLaEntrega(aplicacion: Aplicacion, peticion: PeticionDeTrabajo): void {
  const { dominio, tarea, trabajo } = peticion;
  const clave = claveDeLaTarea(dominio, tarea);
  const enMarcha: Entrega = { trabajo, corrigiendo: true };
  entregas.set(clave, enMarcha);
  // Al acabar, la entrega pasa a `corrigiendo: false`, pero solo si sigue siendo ésta: si la persona entregó otra vez mientras
  // tanto, o se vaciaron las entregas, el final de la vieja no debe pisar a la nueva.
  const alAcabar = (): void => {
    if (entregas.get(clave) === enMarcha) entregas.set(clave, { trabajo, corrigiendo: false });
  };
  // Con `then(alAcabar, alAcabar)` el rechazo queda gestionado aquí: no escapa como promesa sin atender. No se enseña: la
  // página de la entrega lo ve como una corrección sin criterios o sin corrección.
  void aplicacion.entregarTrabajoDeTarea(peticion).then(alAcabar, alAcabar);
}

/** Vacía las entregas recordadas; solo para los tests. */
export function olvidarLasEntregas(): void {
  entregas.clear();
}
