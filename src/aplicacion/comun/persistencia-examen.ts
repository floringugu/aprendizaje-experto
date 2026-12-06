import { leerExamen } from '../../dominio/tare/examen-final.ts';
import type { PreguntaCorregida, ResultadoDePregunta } from '../../dominio/tare/examen-final.ts';
import type { ExamenDelDominio, ExamenEnCurso, ExamenEntregado } from '../tare/estado-examen.ts';
import { ausente, dentroDe, elementos, falla, fecha, subregistro, texto, unoDe } from './persistencia-lectura.ts';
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
  if (ausente(dominio, 'examen')) {
    return;
  }
  const campos = subregistro(dominio, 'examen', prefijo);
  const lugar = dentroDe(prefijo, 'examen');
  examen.restaurar(
    ausente(campos, 'enCurso')
      ? undefined
      : enCursoDe(subregistro(campos, 'enCurso', lugar), dentroDe(lugar, 'enCurso')),
    elementos(campos, 'entregados', lugar).map(({ campos: entregado, prefijo: donde }) =>
      entregadoDe(entregado, donde),
    ),
  );
}

function enCursoDe(campos: Registro, prefijo: string): ExamenEnCurso {
  // El examen se guardó tal cual lo dio `comprobarExamen`, con los nombres del formato de la IA: se vuelve a leer
  // con `leerExamen`, que lo rechaza si falta algo o es de otro tipo (también si falta `examen`).
  const lectura = leerExamen(campos['examen']);
  if (!lectura.ok) {
    return falla(prefijo, 'examen');
  }
  return {
    examen: lectura.examen,
    empezadoEn: fecha(campos, 'empezadoEn', prefijo),
    respuestas: respuestasDe(subregistro(campos, 'respuestas', prefijo), dentroDe(prefijo, 'respuestas')),
  };
}

/** En el fichero, un objeto `{ pregunta: texto }`; en memoria, un mapa. Cada respuesta tiene que ser un texto. */
function respuestasDe(campos: Registro, prefijo: string): ReadonlyMap<string, string> {
  return new Map(Object.keys(campos).map((pregunta): [string, string] => [pregunta, texto(campos, pregunta, prefijo)]));
}

function entregadoDe(campos: Registro, prefijo: string): ExamenEntregado {
  return {
    entregadoEn: fecha(campos, 'entregadoEn', prefijo),
    preguntas: elementos(campos, 'preguntas', prefijo).map(({ campos: pregunta, prefijo: donde }) =>
      preguntaCorregidaDe(pregunta, donde),
    ),
  };
}

const tipoDeLaPregunta = unoDe<PreguntaCorregida['tipo']>({ cerrada: true, abierta: true });
const resultadoDeLaPregunta = unoDe<ResultadoDePregunta>({ acertada: true, fallada: true, dudosa: true });

function preguntaCorregidaDe(campos: Registro, prefijo: string): PreguntaCorregida {
  return {
    id: texto(campos, 'id', prefijo),
    objetivo: texto(campos, 'objetivo', prefijo),
    tipo: tipoDeLaPregunta(campos, 'tipo', prefijo),
    enunciado: texto(campos, 'enunciado', prefijo),
    // Sin `respuesta` la persona no la respondió: no se inventa una.
    respuesta: ausente(campos, 'respuesta') ? undefined : texto(campos, 'respuesta', prefijo),
    resultado: resultadoDeLaPregunta(campos, 'resultado', prefijo),
  };
}

/**
 * El examen como va en el fichero, con las fechas en texto ISO y sin `respuesta` en las preguntas sin responder.
 * Sin examen en curso ni entregados no se escribe `examen`: el fichero es el mismo que antes del examen final.
 */
export function examenAJson(examen: ExamenDelDominio): { readonly examen?: unknown } {
  const { enCurso, entregados } = examen;
  if (enCurso === undefined && entregados.length === 0) {
    return {};
  }
  return {
    examen: {
      ...(enCurso === undefined ? {} : { enCurso: enCursoAJson(enCurso) }),
      entregados: entregados.map(entregadoAJson),
    },
  };
}

function enCursoAJson({ examen, empezadoEn, respuestas }: ExamenEnCurso) {
  return { examen, empezadoEn: empezadoEn.toISOString(), respuestas: Object.fromEntries(respuestas) };
}

function entregadoAJson({ entregadoEn, preguntas }: ExamenEntregado) {
  return { entregadoEn: entregadoEn.toISOString(), preguntas: preguntas.map(preguntaCorregidaAJson) };
}

/** `respuesta` solo va si la persona respondió: `JSON.stringify` ya omitiría `undefined`, pero así lo dice el código. */
function preguntaCorregidaAJson({ id, objetivo, tipo, enunciado, respuesta, resultado }: PreguntaCorregida) {
  return {
    id,
    objetivo,
    tipo,
    enunciado,
    ...(respuesta === undefined ? {} : { respuesta }),
    resultado,
  };
}
