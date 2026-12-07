import type { CriterioCorregido } from '../../dominio/tare/correccion-abierta.ts';
import { leerExamen } from '../../dominio/tare/examen-final.ts';
import type { PreguntaCorregida, ResultadoDePregunta } from '../../dominio/tare/examen-final.ts';
import type { ExamenDelDominio, ExamenEnCurso, ExamenEntregado, ExamenPorCorregir } from '../tare/estado-examen.ts';
import {
  ausente,
  booleano,
  cifra,
  dentroDe,
  elementos,
  falla,
  fecha,
  subregistro,
  texto,
  unoDe,
} from './persistencia-lectura.ts';
import type { Registro } from './persistencia-lectura.ts';

// El «Examen final» en `progreso.json` (TARE-2): la propiedad `examen` de cada dominio,
//
//   "examen"?: { "enCurso"?: { "examen": <ExamenComprobado>, "empezadoEn", "respuestas": { "<pregunta>": <texto>, … } },
//                "entregados": [ { "entregadoEn", "preguntas": [ { "id", "objetivo", "tipo", "enunciado",
//                                                                  "respuesta"?, "resultado", "criterios"? }, … ] }, … ],
//                "porCorregir"?: { "examen", "empezadoEn", "respuestas", "entregadoEn" } }
//
// `porCorregir` es el examen entregado por tiempo que espera a la IA (`ExamenPorCorregir`): como `enCurso`, más la
// fecha de la entrega.
//
// `criterios` solo lo lleva una abierta que corrigió la IA (TARE-4.5, INST-1.4): una lista de `CriterioCorregido`,
// [ { "criterio", "notas": [<número>, …], "mediana", "justificacion", "descriptorDeLaMediana",
//     "descriptorDelNivelMasAlto", "dudosa", "nivelQueBasta"? }, … ], con los mismos nombres que el tipo. `nivelQueBasta`
// es opcional (un criterio de una tarea no lo tiene, y un guardado anterior al campo tampoco): si está, es un número.
//
// `examen` va con los nombres del formato de la IA, tal cual lo dio `comprobarExamen`, y se vuelve a leer con
// `leerExamen`. Es opcional: quien nunca ha empezado un examen no la tiene.

/**
 * Recarga el examen del dominio con `restaurar`. Sin `examen` (un fichero anterior, o quien nunca ha empezado
 * uno) no hay examen en curso, ni por corregir, ni entregados; sin `porCorregir`, no hay ninguno por corregir. Lanza `FormatoRoto` (con `falla`, que nombra el lugar) si falta una
 * propiedad o es de otro tipo, una fecha no se lee, el `examen` en curso no se lee con `leerExamen`, una respuesta
 * no es texto, el `tipo` no es `cerrada` ni `abierta`, el `resultado` no es `acertada`, `fallada` ni `dudosa`, o
 * unos `criterios` no son una lista de criterios con todas sus propiedades del tipo que tocan. Una pregunta sin
 * `criterios` se carga sin la propiedad, no con una lista vacía.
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
    ausente(campos, 'porCorregir')
      ? undefined
      : porCorregirDe(subregistro(campos, 'porCorregir', lugar), dentroDe(lugar, 'porCorregir')),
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

/** Como el examen en curso, más la fecha de la entrega: `fecha` falla si no está o no se lee. */
function porCorregirDe(campos: Registro, prefijo: string): ExamenPorCorregir {
  return { ...enCursoDe(campos, prefijo), entregadoEn: fecha(campos, 'entregadoEn', prefijo) };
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
    // Solo la abierta que corrigió la IA los lleva: sin ellos, la propiedad no está (no es una lista vacía).
    ...(ausente(campos, 'criterios') ? {} : { criterios: criteriosDe(campos, prefijo) }),
  };
}

function criteriosDe(campos: Registro, prefijo: string): readonly CriterioCorregido[] {
  return elementos(campos, 'criterios', prefijo).map(({ campos: criterio, prefijo: donde }) =>
    criterioCorregidoDe(criterio, donde),
  );
}

function criterioCorregidoDe(campos: Registro, prefijo: string): CriterioCorregido {
  return {
    criterio: texto(campos, 'criterio', prefijo),
    notas: notasDe(campos, prefijo),
    mediana: cifra(campos, 'mediana', prefijo),
    justificacion: texto(campos, 'justificacion', prefijo),
    descriptorDeLaMediana: texto(campos, 'descriptorDeLaMediana', prefijo),
    descriptorDelNivelMasAlto: texto(campos, 'descriptorDelNivelMasAlto', prefijo),
    dudosa: booleano(campos, 'dudosa', prefijo),
    // Opcional: sin él la propiedad no está (`exactOptionalPropertyTypes` no admite `undefined`); si está, un número.
    ...(ausente(campos, 'nivelQueBasta') ? {} : { nivelQueBasta: cifra(campos, 'nivelQueBasta', prefijo) }),
  };
}

/** Una lista de números finitos (como `cifra`); cualquier otra cosa, o un elemento que no lo sea, nombra el lugar. */
function notasDe(campos: Registro, prefijo: string): readonly number[] {
  const lista: unknown = campos['notas'];
  if (!Array.isArray(lista)) {
    return falla(prefijo, 'notas');
  }
  const notas: readonly unknown[] = lista;
  return notas.map((nota, posicion) =>
    typeof nota === 'number' && Number.isFinite(nota) ? nota : falla(prefijo, `notas[${String(posicion)}]`),
  );
}

/**
 * El examen como va en el fichero, con las fechas en texto ISO y sin `respuesta` en las preguntas sin responder.
 * Sin examen en curso, ni por corregir, ni entregados no se escribe `examen`: el fichero es el mismo que antes del examen final.
 */
export function examenAJson(examen: ExamenDelDominio): { readonly examen?: unknown } {
  const { enCurso, entregados, porCorregir } = examen;
  if (enCurso === undefined && porCorregir === undefined && entregados.length === 0) {
    return {};
  }
  return {
    examen: {
      ...(enCurso === undefined ? {} : { enCurso: enCursoAJson(enCurso) }),
      entregados: entregados.map(entregadoAJson),
      ...(porCorregir === undefined ? {} : { porCorregir: porCorregirAJson(porCorregir) }),
    },
  };
}

function enCursoAJson({ examen, empezadoEn, respuestas }: ExamenEnCurso) {
  return { examen, empezadoEn: empezadoEn.toISOString(), respuestas: Object.fromEntries(respuestas) };
}

/** Como el examen en curso, más la fecha de la entrega en ISO. */
function porCorregirAJson(porCorregir: ExamenPorCorregir) {
  return { ...enCursoAJson(porCorregir), entregadoEn: porCorregir.entregadoEn.toISOString() };
}

function entregadoAJson({ entregadoEn, preguntas }: ExamenEntregado) {
  return { entregadoEn: entregadoEn.toISOString(), preguntas: preguntas.map(preguntaCorregidaAJson) };
}

/**
 * `respuesta` solo va si la persona respondió y `criterios`, solo si la IA corrigió la pregunta: `JSON.stringify` ya
 * omitiría `undefined`, pero así lo dice el código. Los criterios van con los nombres de `CriterioCorregido`.
 */
function preguntaCorregidaAJson({ id, objetivo, tipo, enunciado, respuesta, resultado, criterios }: PreguntaCorregida) {
  return {
    id,
    objetivo,
    tipo,
    enunciado,
    ...(respuesta === undefined ? {} : { respuesta }),
    resultado,
    ...(criterios === undefined ? {} : { criterios }),
  };
}
