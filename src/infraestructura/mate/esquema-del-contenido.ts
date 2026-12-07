// El valor de `--json-schema` de la redacción con Claude Code (PANT, «Adaptadores»; plan §0, «Formato del contenido»):
// la forma exacta de lo que entrega la IA, pieza a pieza, para que la entrega real cumpla el formato (ticket
// `pant-cierre`, decisión 5 del 06-12-2026). Es solo datos; no lee nada ni lanza nada.

const TEXTO = { type: 'string', minLength: 1 };
const LISTA_DE_TEXTOS = { type: 'array', minItems: 1, items: TEXTO };

/** De dónde sale la pieza: el mismo `Fuente` de contenido.ts. */
const FUENTE = {
  type: 'object',
  properties: { documento: TEXTO, lugar: TEXTO, fragmento: TEXTO },
  required: ['documento', 'lugar', 'fragmento'],
};

/** Un ejemplo resuelto: dentro de su objetivo (`ejemplos_resueltos`) no lleva `objetivo`; aparte, sí. */
const EJEMPLO_RESUELTO = {
  type: 'object',
  properties: { id: TEXTO, pasos: LISTA_DE_TEXTOS, diagrama: TEXTO, fuente: FUENTE },
  required: ['id', 'pasos'],
};

/**
 * El nombre y el icono de un objetivo, como los pide la IA (O2 y O3 de `config/peticion-ia.md`, MATE-10): el icono y los
 * sugeridos son ids del catálogo. Que un id esté de verdad en el catálogo, el largo del nombre y que los sugeridos
 * sean 11 los decide la aplicación, no el esquema.
 */
const NOMBRE_E_ICONO = {
  nombre: TEXTO,
  icono: TEXTO,
  iconos_sugeridos: LISTA_DE_TEXTOS,
};

const OBJETIVO = {
  type: 'object',
  properties: {
    id: TEXTO,
    instruccion: TEXTO,
    ejemplos_resueltos: { type: 'array', items: EJEMPLO_RESUELTO },
    diagrama: TEXTO,
    fuente: FUENTE,
    ...NOMBRE_E_ICONO,
  },
  required: ['id', 'instruccion', 'ejemplos_resueltos', 'nombre', 'icono', 'iconos_sugeridos'],
};

/** Las tres respuestas posibles de un ítem (contenido.ts, `RespuestaContenido`): opciones, aceptadas o número. */
const RESPUESTA = {
  anyOf: [
    {
      type: 'object',
      properties: { opciones: LISTA_DE_TEXTOS, correcta: TEXTO },
      required: ['opciones', 'correcta'],
    },
    { type: 'object', properties: { aceptadas: LISTA_DE_TEXTOS }, required: ['aceptadas'] },
    {
      type: 'object',
      properties: { valor: { type: 'number' }, unidades: LISTA_DE_TEXTOS, tolerancia: { type: 'number' } },
      required: ['valor'],
    },
  ],
};

const ITEM = {
  type: 'object',
  properties: {
    id: TEXTO,
    objetivo: TEXTO,
    categoria: TEXTO,
    tipo: { enum: ['hecho', 'problema'] },
    enunciado: TEXTO,
    respuesta: RESPUESTA,
    feedback: TEXTO,
    fuente: FUENTE,
  },
  required: ['id', 'objetivo', 'tipo', 'enunciado', 'respuesta', 'feedback'],
};

const CATEGORIA = {
  type: 'object',
  properties: { id: TEXTO, descripcion: TEXTO, grupo_parecidas: TEXTO, fuente: FUENTE },
  required: ['id', 'descripcion'],
};

const TAREA = {
  type: 'object',
  properties: {
    id: TEXTO,
    enunciado: TEXTO,
    rubrica: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          criterio: TEXTO,
          niveles: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              properties: { nivel: { type: 'number' }, descriptor: TEXTO },
              required: ['nivel', 'descriptor'],
            },
          },
        },
        required: ['criterio', 'niveles'],
      },
    },
    fuente: FUENTE,
  },
  required: ['id', 'enunciado', 'rubrica'],
};

/**
 * La forma exacta del formato del contenido (contenido.ts), pieza a pieza. No pide `diagnostico` en los ítems aunque el
 * formato lo exige: lo pone la aplicación en `false` (`sinDiagnostico`, redaccion-formato.ts), no la IA (@MATE-2.6).
 * Las cinco listas pueden faltar (la aplicación lo tolera) y `ejemplos_resueltos` de la raíz son los que van
 * aparte, con el `objetivo` del que cuelgan. Qué piezas cumplen el formato lo sigue decidiendo la aplicación
 * (MATE-2.3), que comprueba más de lo que dice el esquema.
 */
export const ESQUEMA_DEL_CONTENIDO = {
  type: 'object',
  properties: {
    objetivos: { type: 'array', items: OBJETIVO },
    ejemplos_resueltos: {
      type: 'array',
      items: {
        ...EJEMPLO_RESUELTO,
        properties: { ...EJEMPLO_RESUELTO.properties, objetivo: TEXTO },
        required: [...EJEMPLO_RESUELTO.required, 'objetivo'],
      },
    },
    items: { type: 'array', items: ITEM },
    categorias: { type: 'array', items: CATEGORIA },
    tareas: { type: 'array', items: TAREA },
  },
};

/**
 * Lo que entrega la IA al pedirle solo el nombre y el icono de objetivos ya aprobados (O3, MATE-10.7): para cada uno su
 * `id`, su `nombre`, su `icono` y sus `iconos_sugeridos`, y nada más.
 */
export const ESQUEMA_DE_LOS_NOMBRES = {
  type: 'object',
  properties: {
    objetivos: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: TEXTO, ...NOMBRE_E_ICONO },
        required: ['id', 'nombre', 'icono', 'iconos_sugeridos'],
      },
    },
  },
  required: ['objetivos'],
};
