// Lo que comparten los tests de la corrección de las abiertas del examen (TARE-4): un examen con la pregunta abierta
// P4 de los antecedentes de TARE-4 y lo que dice la IA en cada pasada. No es un fichero de tests: vitest solo
// recoge los *.test.ts.
import type { ParametrosJson, PeticionDeCorreccion } from '../../../../src/aplicacion/comun/puertos.ts';
import type { ExamenComprobado, PreguntaDelExamen } from '../../../../src/dominio/tare/examen-final.ts';
import { cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';
import { INICIO, prepararExamen, type Preparado } from './preparacion-examen.ts';

type Abierta = Extract<PreguntaDelExamen, { readonly tipo: 'abierta' }>;

/** Una abierta con el criterio «Argumento» de TARE-4 (niveles 0, 1 y 2, y el 2 basta), del objetivo dado. */
function abiertaDeTresNiveles(id: string, objetivo: string): Abierta {
  return {
    tipo: 'abierta',
    id,
    objetivo,
    enunciado: `Enunciado de ${id}`,
    rubrica: [
      {
        criterio: 'Argumento',
        niveles: [
          { nivel: 0, descriptor: 'no da ningún argumento' },
          { nivel: 1, descriptor: 'da un argumento, pero no lo apoya en la teoría' },
          { nivel: 2, descriptor: 'da un argumento apoyado en la teoría' },
        ],
        nivel_que_basta: 2,
      },
    ],
    respuesta_de_referencia: `Respuesta de referencia de ${id}`,
    ejemplos_por_nivel: [
      { nivel: 0, ejemplo: 'Ejemplo del nivel 0' },
      { nivel: 2, ejemplo: 'Ejemplo del nivel 2' },
    ],
  };
}

/** La abierta P4, de O2, de los antecedentes de TARE-4. */
export const P4 = abiertaDeTresNiveles('P4', 'O2');
/** Otra abierta, P5, de O3, para los exámenes con dos abiertas. */
const P5 = abiertaDeTresNiveles('P5', 'O3');

/** Un examen de 90 minutos con la cerrada P1 de O1 (la correcta es «b») y las abiertas P4 y P5. */
export const EXAMEN_CON_ABIERTAS: ExamenComprobado = examenComprobado(
  [modelo({ documento: 'parcial-2024.pdf', minutos: 90 })],
  { minutos: 90, propuesta_por_la_ia: false },
  [cerradaComprobada('P1', 'O1'), P4, P5],
);

/** Una pasada de la IA, en el formato de R2, con una sola nota: la de «Argumento». */
export function pasadaDeLaIa(nivel: number, justificacion = `Justificación del nivel ${String(nivel)}`): unknown {
  return { criterios: [{ criterio: 'Argumento', nivel, justificacion }] };
}

/**
 * Lo que da la IA en cada pasada que le piden, contando todas desde la primera: `niveles[n]` es la nota de la pasada
 * `n`; las que sobran (si le piden más pasadas que niveles) las rechaza. Sirve para `IaDeExamenesFalsa.pasadaDe`.
 */
export function niveles(...notas: number[]): (peticion: PeticionDeCorreccion, numero: number) => Promise<unknown> {
  return (_peticion, numero) => {
    const nota = notas[numero];
    return nota === undefined
      ? Promise.reject(new Error('La IA no da más pasadas'))
      : Promise.resolve(pasadaDeLaIa(nota));
  };
}

/**
 * Un dominio con `EXAMEN_CON_ABIERTAS` empezado en `INICIO`, con P1 acertada («b») y las abiertas de `abiertas`
 * respondidas («Respuesta a <id>»). `parametros` gana sobre los del examen.
 */
export function conExamenRespondido(abiertas: readonly string[], parametros: ParametrosJson = {}): Preparado {
  const preparado = prepararExamen(INICIO, parametros);
  preparado.estado.examen.empezar(EXAMEN_CON_ABIERTAS, INICIO);
  preparado.estado.examen.responder('P1', 'b');
  abiertas.forEach((id) => {
    preparado.estado.examen.responder(id, `Respuesta a ${id}`);
  });
  return preparado;
}
