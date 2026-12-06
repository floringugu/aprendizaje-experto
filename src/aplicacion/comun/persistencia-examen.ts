import type { ExamenDelDominio } from '../tare/estado-examen.ts';
import type { Registro } from './persistencia-lectura.ts';

// El «Examen final» en `progreso.json` (TARE-2): la propiedad `examen` de cada dominio,
//
//   "examen"?: { "enCurso"?: { "examen": <ExamenComprobado>, "empezadoEn", "respuestas": { "<pregunta>": <texto>, … } },
//                "entregados": [ { "entregadoEn", "preguntas": [ { "id", "objetivo", "tipo", "enunciado",
//                                                                  "respuesta"?, "resultado" }, … ] }, … ] }
//
// `examen` va con los nombres del formato de la IA, tal cual lo dio `comprobarExamen`, y se vuelve a leer con
// `leerExamen`. Es opcional: quien nunca ha empezado un examen no la tiene.

/**
 * Recarga el examen del dominio con `restaurar`. Sin `examen` (un fichero anterior, o quien nunca ha empezado
 * uno) no hay examen en curso ni entregados. Lanza `FormatoRoto` (con `falla`, que nombra el lugar) si falta una
 * propiedad o es de otro tipo, una fecha no se lee, el `examen` en curso no se lee con `leerExamen`, una respuesta
 * no es texto, el `tipo` no es `cerrada` ni `abierta` o el `resultado` no es `acertada`, `fallada` ni `dudosa`.
 */
export function cargarExamen(examen: ExamenDelDominio, dominio: Registro, prefijo: string): void {
  throw new Error('sin cuerpo');
}

/**
 * El examen como va en el fichero, con las fechas en texto ISO y sin `respuesta` en las preguntas sin responder.
 * Sin examen en curso ni entregados no se escribe `examen`: el fichero es el mismo que antes del examen final.
 */
export function examenAJson(examen: ExamenDelDominio): { readonly examen?: unknown } {
  throw new Error('sin cuerpo');
}
