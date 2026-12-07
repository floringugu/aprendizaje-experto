// Los esquemas JSON que se le pasan a Claude Code con `--json-schema` (ver `ia-de-examenes-en-pc.ts`). Dicen la
// forma; lo que un esquema no dice (los objetivos cubiertos, la proporción, los enunciados vistos…) lo comprueba la
// aplicación (TARE-2.7).

const TEXTO = { type: 'string', minLength: 1 };
const LISTA_DE_TEXTOS = { type: 'array', minItems: 1, items: TEXTO };
/** Un número de preguntas: entero, y puede ser 0 (un examen sin abiertas). */
const CANTIDAD = { type: 'integer', minimum: 0 };
/** Una duración en minutos: entera y de al menos uno. */
const MINUTOS = { type: 'integer', minimum: 1 };

/** `{ "examenes": [ { "documento", "preguntas_cerradas", "preguntas_abiertas", "minutos"? }, … ] }`. */
export const ESQUEMA_DEL_RECONOCIMIENTO = {
  type: 'object',
  properties: {
    examenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: { documento: TEXTO, preguntas_cerradas: CANTIDAD, preguntas_abiertas: CANTIDAD, minutos: MINUTOS },
        required: ['documento', 'preguntas_cerradas', 'preguntas_abiertas'],
      },
    },
  },
  required: ['examenes'],
};

/**
 * Un modelo citado: del material (`documento`) o de internet (`universidad` y `direccion`). El esquema no puede
 * decir «uno u otro», así que ninguno es obligatorio aquí: que el modelo esté citado (F2) lo mira la aplicación.
 */
const MODELO = {
  type: 'object',
  properties: {
    documento: TEXTO,
    universidad: TEXTO,
    direccion: TEXTO,
    preguntas_cerradas: CANTIDAD,
    preguntas_abiertas: CANTIDAD,
    minutos: MINUTOS,
  },
  required: ['preguntas_cerradas', 'preguntas_abiertas'],
};

const DURACION = {
  type: 'object',
  properties: { minutos: MINUTOS, propuesta_por_la_ia: { type: 'boolean' } },
  required: ['minutos', 'propuesta_por_la_ia'],
};

/** Los campos de toda pregunta: de qué objetivo es y su enunciado. */
const CAMPOS_DE_LA_PREGUNTA = { id: TEXTO, objetivo: TEXTO, enunciado: TEXTO };

const PREGUNTA_CERRADA = {
  type: 'object',
  properties: { tipo: { enum: ['cerrada'] }, ...CAMPOS_DE_LA_PREGUNTA, opciones: LISTA_DE_TEXTOS, correcta: TEXTO },
  required: ['tipo', 'id', 'objetivo', 'enunciado', 'opciones', 'correcta'],
};

/** El nivel de un criterio: su número y lo que se ve en la respuesta que llega a él (T3). */
const NIVEL = {
  type: 'object',
  properties: { nivel: { type: 'number' }, descriptor: TEXTO },
  required: ['nivel', 'descriptor'],
};

/** Un criterio de la rúbrica de una abierta: sus niveles y el nivel que basta para darlo por logrado (F8). */
const CRITERIO = {
  type: 'object',
  properties: {
    criterio: TEXTO,
    niveles: { type: 'array', minItems: 1, items: NIVEL },
    nivel_que_basta: { type: 'number' },
  },
  required: ['criterio', 'niveles', 'nivel_que_basta'],
};

const PREGUNTA_ABIERTA = {
  type: 'object',
  properties: {
    tipo: { enum: ['abierta'] },
    ...CAMPOS_DE_LA_PREGUNTA,
    rubrica: { type: 'array', minItems: 1, items: CRITERIO },
    respuesta_de_referencia: TEXTO,
    ejemplos_por_nivel: {
      type: 'array',
      items: {
        type: 'object',
        properties: { nivel: { type: 'number' }, ejemplo: TEXTO },
        required: ['nivel', 'ejemplo'],
      },
    },
  },
  required: ['tipo', 'id', 'objetivo', 'enunciado', 'rubrica', 'respuesta_de_referencia', 'ejemplos_por_nivel'],
};

const EXAMEN = {
  type: 'object',
  properties: {
    modelos: { type: 'array', items: MODELO },
    duracion: DURACION,
    preguntas: { type: 'array', items: { anyOf: [PREGUNTA_CERRADA, PREGUNTA_ABIERTA] } },
  },
  required: ['modelos', 'duracion', 'preguntas'],
};

/**
 * `{ "examen": <examen> | null }`, con el examen en el formato de `ExamenDeLaIa` (`src/aplicacion/tare/
 * examen-final.ts`): `modelos`, `duracion` y `preguntas`, cerradas (con `opciones` y `correcta`) o abiertas (con
 * `rubrica` de criterios con `niveles` y `nivel_que_basta`, `respuesta_de_referencia` y `ejemplos_por_nivel`).
 * `null` es la respuesta de la IA cuando debía buscar modelos en internet y no halló ninguno (F9).
 */
export const ESQUEMA_DEL_EXAMEN = {
  type: 'object',
  properties: { examen: { anyOf: [EXAMEN, { type: 'null' }] } },
  required: ['examen'],
};

/**
 * Una nota de una pasada de corrección: el criterio de la rúbrica, el nivel que se le da y por qué (R2). Que el criterio
 * y el nivel sean los de la rúbrica de la pregunta no lo puede decir el esquema: lo mira la aplicación (`leerPasada`).
 */
const NOTA_DE_LA_CORRECCION = {
  type: 'object',
  properties: { criterio: TEXTO, nivel: { type: 'number' }, justificacion: TEXTO },
  required: ['criterio', 'nivel', 'justificacion'],
};

/**
 * `{ "criterios": [ { "criterio", "nivel", "justificacion" }, … ] }`: una pasada de corrección de una pregunta abierta,
 * con una nota por criterio (R2). Es el formato que lee `leerPasada` (`src/dominio/tare/correccion-abierta.ts`).
 */
export const ESQUEMA_DE_LA_CORRECCION = {
  type: 'object',
  properties: { criterios: { type: 'array', minItems: 1, items: NOTA_DE_LA_CORRECCION } },
  required: ['criterios'],
};
