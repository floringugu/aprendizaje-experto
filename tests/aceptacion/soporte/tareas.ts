import assert from 'node:assert/strict';
import type { Fuente } from '../../../src/aplicacion/comun/contenido.ts';
import type { TareaContenido } from '../../../src/aplicacion/comun/contenido.ts';
import type { CorreccionDeTarea, TareaPresentada } from '../../../src/aplicacion/tare/tareas.ts';
import { llegarAFase } from './acciones.ts';
import { filasDelDominio } from './csv.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { fotoDelProgreso } from './pantalla-de-calibracion.ts';

// Lo que comparten los pasos del orden de las tareas, del texto profesional y de la corrección de la IA (TARE-1).
// Va aparte de contenido.ts, acciones.ts y mundo.ts, que comparten los pasos de todas las áreas.

const LUGAR_DEL_TEXTO = 'página 1';
const FRAGMENTO_DEL_TEXTO = 'Fragmento del texto profesional que la tarea obliga a leer.';

/**
 * La tarea parte de un texto profesional real (plan §0, hueco 1, petición T5): su `fuente` cita el
 * documento y su enunciado lo nombra. La tarea tiene que estar ya en el contenido.
 */
export function partirDeTextoProfesional(actual: Mundo, tarea: string, documento: string): void {
  const contenido = actual.contenido();
  const fuente: Fuente = { documento, lugar: LUGAR_DEL_TEXTO, fragmento: FRAGMENTO_DEL_TEXTO };
  assert.ok(
    contenido.tareas.some((candidata) => candidata.id === tarea),
    `El contenido no tiene la tarea ${tarea}`,
  );
  contenido.tareas = contenido.tareas.map((candidata) =>
    candidata.id === tarea
      ? { ...candidata, enunciado: `Lee ${documento} y resuelve lo que plantea.`, fuente }
      : candidata,
  );
}

/**
 * El documento del que parte la tarea presentada, o `undefined` si no lo dice. La aplicación lo da en
 * `fuente.documento`, con la forma de `Fuente`: hoy `TareaPresentada` no lo lleva y la implementación
 * de TARE lo añade (el paso falla hasta entonces).
 */
export function textoProfesionalPresentado(presentada: TareaPresentada): string | undefined {
  const { fuente } = presentada as TareaPresentada & { readonly fuente?: Fuente };
  return fuente?.documento;
}

/**
 * La persona llega a la fase avanzada y practica, en el orden del contenido, las tareas indicadas: la
 * aplicación presenta cada una en su turno. Falla aquí si una tarea no es la que toca.
 */
export function practicarEnOrden(actual: Mundo, tareas: readonly string[]): void {
  llegarAFase(actual, 'avanzado_experto');
  const app = actual.aplicacion();
  tareas.forEach((tarea) => {
    actual.tareas.tareaPresentada = aceptado(app.pedirTarea({ dominio: actual.dominio }));
    assert.equal(actual.tareas.tareaPresentada.tarea, tarea, `La aplicación debía presentar ${tarea} en su turno`);
  });
}

/**
 * La persona llega a la fase avanzada, pide tareas hasta que le toca la indicada y la deja
 * practicada en la aplicación. El contenido tiene que estar completo.
 */
export function practicarTarea(actual: Mundo, tarea: string): void {
  llegarAFase(actual, 'avanzado_experto');
  const app = actual.aplicacion();
  const encontrada = actual.contenido().tareas.some(() => {
    actual.tareas.tareaPresentada = aceptado(app.pedirTarea({ dominio: actual.dominio }));
    return actual.tareas.tareaPresentada.tarea === tarea;
  });
  assert.ok(encontrada, `La aplicación no presenta ${tarea}`);
}

// --- La corrección del trabajo de una tarea (TARE-1.2, TARE-1.7 a TARE-1.10) ---------------------------------

const TRABAJO_DE_LA_PERSONA = 'Trabajo de la persona';
/** Los ficheros que el trabajo de una tarea no debe tocar: las respuestas que cuentan y los cambios de la ayuda. */
const FICHEROS_DEL_PROGRESO = ['respuestas.csv', 'cambios_ayuda.csv'] as const;

/** Si el contenido de prueba tiene la tarea `id`: así los pasos compartidos con los ítems saben a qué casos llamar. */
export function esTareaDelContenido(actual: Mundo, id: string): boolean {
  return actual.contenido().tareas.some((tarea) => tarea.id === id);
}

/** El progreso de la persona y las filas de los ficheros que cuentan, en un texto para comparar antes y después (TARE-1.10). */
export function fotoDeLaPersona(actual: Mundo): string {
  const ficheros = FICHEROS_DEL_PROGRESO.map((fichero) => filasDelDominio(actual, fichero));
  return JSON.stringify({ progreso: fotoDelProgreso(actual), ficheros });
}

/**
 * La tarea trae una respuesta de referencia escrita con ella (TARE-1). `TareaContenido` aún no la admite (lo añade la
 * implementación de TARE): es el único punto donde el soporte la declara, como `declararAbierta` con las abiertas.
 */
export function fijarReferenciaDeTarea(actual: Mundo, tarea: string, referencia: string): void {
  const campos = { referencia } as unknown as Partial<TareaContenido>;
  actual.contenido().cambiarTarea(tarea, campos);
}

/**
 * La persona practica la tarea y entrega su trabajo: la IA lo corrige con lo que el «Cuando» haya preparado. Antes de
 * entregar, anota el progreso y los ficheros, para ver después que la corrección no los cambia (TARE-1.10).
 */
export async function entregarTrabajoDeTarea(actual: Mundo, tarea: string): Promise<void> {
  practicarTarea(actual, tarea);
  actual.tareas.fotoAntesDeEntregar = fotoDeLaPersona(actual);
  aceptado(
    await actual
      .aplicacion()
      .entregarTrabajoDeTarea({ dominio: actual.dominio, tarea, trabajo: TRABAJO_DE_LA_PERSONA }),
  );
}

/** Consulta la corrección de la tarea y la deja donde la leen los pasos de TARE (la de tarea y la vista compartida). */
export function consultarCorreccionDeTarea(actual: Mundo, tarea: string): CorreccionDeTarea {
  const correccion = aceptado(actual.listo().consultarCorreccionDeTarea({ dominio: actual.dominio, tarea }));
  actual.tareas.correccionDeTarea = correccion;
  actual.tareas.correccion = correccion;
  return correccion;
}
