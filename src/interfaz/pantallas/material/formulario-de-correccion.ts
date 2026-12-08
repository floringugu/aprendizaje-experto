import type { Fuente, ItemContenido } from '../../../aplicacion/comun/contenido.ts';
import type { Pendiente } from '../../../aplicacion/mate/mesa.ts';

// Corregir una pieza (decisión 10 de `pant-pantallas-material`): el formulario tiene un campo por parte de la pieza, y
// este módulo traduce entre la pieza y los campos. Es lógica pura, sin HTML ni aplicación.

/**
 * Lo que hay en cada campo del formulario, como texto y por el `name` del campo. Es el cuerpo del `POST` tal como llega, y
 * lo que se escribe al abrir la pantalla a partir de la pieza. Los campos, según la pieza:
 * - objetivo: `nombre` e `icono` (MATE-10.4), solo si la pieza los trae: un objetivo de un borrador viejo no tiene esos campos;
 * - `texto`: la instrucción (objetivo), el enunciado (ítem y tarea) o la descripción (categoría);
 * - `pasos` (ejemplo): un paso por línea;
 * - ítem: `feedback`; `reservado` (`'on'` si está marcada la casilla, `''` si no); y la respuesta, según su forma
 *   (`formaDeLaRespuesta`): de opciones, `opciones` (una por línea) y `correcta`; escrita, `aceptadas` (una por línea);
 *   numérica, `valor` y `unidades` (una por línea);
 * - tarea: `antes_de` (el id de la tarea delante de la cual va; vacío si no dice ninguna);
 * - la cita, solo si la pieza trae `fuente`: `documento`, `lugar` y `fragmento`.
 */
export type ValoresDelFormulario = Readonly<Record<string, string>>;

/** Cómo es la respuesta de un ítem: se elige entre opciones, se escribe una de las aceptadas o se escribe un número. */
export type FormaDeLaRespuesta = 'opciones' | 'aceptadas' | 'numerica';

type Respuesta = ItemContenido['respuesta'];

/**
 * La forma de la respuesta de la pieza si es un ítem (`'correcta' in respuesta`: opciones; `'aceptadas'`: escrita; `'valor'`:
 * numérica); `undefined` en cualquier otra pieza.
 */
export function formaDeLaRespuesta(pendiente: Pendiente): FormaDeLaRespuesta | undefined {
  return pendiente.tipo === 'item' ? formaDe(pendiente.pieza.respuesta) : undefined;
}

/** La forma de una respuesta: las tres se distinguen por la propiedad que solo tiene una de ellas. */
function formaDe(respuesta: Respuesta): FormaDeLaRespuesta {
  if ('correcta' in respuesta) {
    return 'opciones';
  }
  return 'aceptadas' in respuesta ? 'aceptadas' : 'numerica';
}

// --- De la pieza a los campos ---

/** Una lista como texto, una entrada por línea. */
const comoLineas = (lista: readonly string[]): string => lista.join('\n');

/** Los campos de la respuesta de un ítem, según su forma. */
function valoresDeLaRespuesta(respuesta: Respuesta): Record<string, string> {
  if ('correcta' in respuesta) {
    return { opciones: comoLineas(respuesta.opciones), correcta: respuesta.correcta };
  }
  if ('aceptadas' in respuesta) {
    return { aceptadas: comoLineas(respuesta.aceptadas) };
  }
  return { valor: String(respuesta.valor), unidades: comoLineas(respuesta.unidades ?? []) };
}

/** Los campos de la pieza que no son la cita, según su tipo. */
function valoresPropios(pendiente: Pendiente): Record<string, string> {
  switch (pendiente.tipo) {
    case 'objetivo': {
      const { nombre, icono, instruccion } = pendiente.pieza;
      return {
        ...(nombre === undefined ? {} : { nombre }),
        ...(icono === undefined ? {} : { icono }),
        texto: instruccion,
      };
    }
    case 'ejemplo':
      return { pasos: comoLineas(pendiente.pieza.pasos) };
    case 'item': {
      const { enunciado, feedback, reservado, respuesta } = pendiente.pieza;
      // La casilla marcada manda `'on'`; sin marcar, no manda nada y aquí vale `''`.
      return {
        texto: enunciado,
        feedback,
        reservado: reservado === true ? 'on' : '',
        ...valoresDeLaRespuesta(respuesta),
      };
    }
    case 'categoria':
      return { texto: pendiente.pieza.descripcion };
    case 'tarea':
      return { texto: pendiente.pieza.enunciado, antes_de: pendiente.pieza.antes_de ?? '' };
  }
}

/** Los campos de la cita, solo si la pieza la trae. */
const valoresDeLaFuente = (fuente: Fuente | undefined): Record<string, string> =>
  fuente === undefined ? {} : { documento: fuente.documento, lugar: fuente.lugar, fragmento: fuente.fragmento };

/**
 * Los valores con que se abre el formulario de la pieza: cada campo de `ValoresDelFormulario` que le toca, con lo que
 * tiene ahora. Las listas, una entrada por línea unidas con `\n`; el `valor` numérico con `String(valor)`; `reservado`
 * `'on'` solo si el ítem trae `reservado: true`; `antes_de` vacío si la tarea no lo trae.
 */
export function valoresDeLaPieza(pendiente: Pendiente): ValoresDelFormulario {
  return { ...valoresPropios(pendiente), ...valoresDeLaFuente(pendiente.pieza.fuente) };
}

// --- De los campos a la pieza ---

/** Lee un campo de los valores; el que falta vale `''`. */
type Lector = (nombre: string) => string;

/** Un texto del formulario sin espacios de los lados. */
const texto = (campo: Lector, nombre: string): string => campo(nombre).trim();

/** Un texto vacío como `undefined`, que `sinIndefinidos` quita: así la propiedad no está en vez de valer `''`. */
const noVacio = (valor: string): string | undefined => (valor === '' ? undefined : valor);

/** Las líneas de un campo, con `\r\n` o `\n`, sin espacios de los lados y sin las vacías. */
const lineas = (campo: Lector, nombre: string): string[] =>
  campo(nombre)
    .split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter((linea) => linea !== '');

/** Un número decimal escrito con cifras: signo opcional, y coma o punto decimal con cifras detrás. Ni `0x10` ni `1e3`. */
const NUMERO_DECIMAL = /^[+-]?\d+(?:[.,]\d+)?$/;

/** El número que dice el texto, solo si es un decimal con cifras; si no, o si no es finito, el texto, para que se rechace. */
function numeroODicho(dicho: string): number | string {
  if (!NUMERO_DECIMAL.test(dicho)) {
    return dicho;
  }
  const numero = Number(dicho.replace(',', '.'));
  return Number.isFinite(numero) ? numero : dicho;
}

/** La misma respuesta con lo que dicen sus campos; lo que el formulario no edita (la `tolerancia`) queda como estaba. */
function respuestaCorregida(respuesta: Respuesta, campo: Lector): Record<string, unknown> {
  // Las unidades quitadas son un `undefined`: la propiedad no debe quedar.
  return sinIndefinidos(respuestaEditada(respuesta, campo));
}

/** La respuesta editada según su forma, con `undefined` donde una propiedad debe quitarse. */
function respuestaEditada(respuesta: Respuesta, campo: Lector): Record<string, unknown> {
  switch (formaDe(respuesta)) {
    case 'opciones':
      return { ...respuesta, opciones: lineas(campo, 'opciones'), correcta: texto(campo, 'correcta') };
    case 'aceptadas':
      return { ...respuesta, aceptadas: lineas(campo, 'aceptadas') };
    case 'numerica': {
      const unidades = lineas(campo, 'unidades');
      return {
        ...respuesta,
        valor: numeroODicho(texto(campo, 'valor')),
        unidades: unidades.length === 0 ? undefined : unidades,
      };
    }
  }
}

/** Las partes de la pieza que el formulario edita, según su tipo; con `undefined` donde la propiedad debe quitarse. */
function camposEditados(pendiente: Pendiente, campo: Lector): Record<string, unknown> {
  switch (pendiente.tipo) {
    case 'objetivo': {
      const { nombre, icono } = pendiente.pieza;
      // El nombre o el icono que la pieza ya trae y la persona deja vacío se mandan vacíos: `corregirPieza` los rechaza
      // (MATE-10.5). Si la pieza no los trae (un borrador viejo), el formulario no los tiene y siguen sin estar.
      return {
        instruccion: texto(campo, 'texto'),
        nombre: nombre === undefined ? undefined : texto(campo, 'nombre'),
        icono: icono === undefined ? undefined : texto(campo, 'icono'),
      };
    }
    case 'ejemplo':
      return { pasos: lineas(campo, 'pasos') };
    case 'item':
      return {
        enunciado: texto(campo, 'texto'),
        feedback: texto(campo, 'feedback'),
        reservado: campo('reservado') === 'on' ? true : undefined,
        respuesta: respuestaCorregida(pendiente.pieza.respuesta, campo),
      };
    case 'categoria':
      return { descripcion: texto(campo, 'texto') };
    case 'tarea':
      return { enunciado: texto(campo, 'texto'), antes_de: noVacio(texto(campo, 'antes_de')) };
  }
}

/** La cita con lo que dicen sus campos, solo si la pieza ya la traía. */
const fuenteCorregida = (fuente: Fuente | undefined, campo: Lector): Fuente | undefined =>
  fuente === undefined
    ? undefined
    : {
        documento: texto(campo, 'documento'),
        lugar: texto(campo, 'lugar'),
        fragmento: texto(campo, 'fragmento'),
      };

/** El mismo objeto sin las propiedades que valen `undefined`: `corregirPieza` las vería como campos presentes. */
function sinIndefinidos(propiedades: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(propiedades).filter(([, valor]) => valor !== undefined));
}

/**
 * La pieza que se manda a `corregirPieza`: la original con lo que dicen los `valores` en las partes que el formulario
 * edita. Todo lo demás (el `id`, el `objetivo` y la `categoria` de un ítem, su `tipo` y `diagnostico`, la `tolerancia`
 * numérica, los `ejemplos_resueltos` y el `diagrama` de un objetivo, la `rubrica` de una tarea, el `objetivo` de un ejemplo
 * que va aparte…) queda como estaba. No valida nada: eso es de `corregirPieza`, y lo que no sirva se manda tal cual para que
 * lo rechace.
 * - `nombre` e `icono` de un objetivo: solo si la pieza ya los traía, sin espacios de los lados; vacíos se mandan vacíos.
 * - Los campos que el formulario enseña para esa pieza, si faltan en `valores`, valen `''`.
 * - Los textos van sin espacios de los lados. Las listas (`pasos`, `opciones`, `aceptadas`, `unidades`) se parten por
 *   líneas (`\r\n` o `\n`), sin espacios de los lados y sin las líneas vacías; un `unidades` sin ninguna línea quita la
 *   propiedad.
 * - `reservado`: si es `'on'`, `reservado: true`; si no, la propiedad no está. `antes_de` vacío quita la propiedad.
 * - `valor`: el número que dice el texto, solo si es un decimal escrito con cifras (signo opcional, coma o punto decimal);
 *   `0x10`, `1e3`, el texto vacío o un número que no es finito se mandan como texto, para que `corregirPieza` los rechace.
 * - `fuente`: solo si la pieza ya la traía, con `documento`, `lugar` y `fragmento` sin espacios de los lados. No se
 *   añade a una pieza que no la tiene.
 */
export function piezaCorregida(pendiente: Pendiente, valores: ValoresDelFormulario): Record<string, unknown> {
  const campo: Lector = (nombre) => valores[nombre] ?? '';
  const editados = camposEditados(pendiente, campo);
  return sinIndefinidos({
    ...pendiente.pieza,
    ...editados,
    fuente: fuenteCorregida(pendiente.pieza.fuente, campo),
  });
}

// --- Del rechazo al campo ---

/** Los campos del rechazo que son el `texto` del formulario, según el tipo de pieza. */
const CAMPOS_DEL_TEXTO: readonly string[] = ['enunciado', 'instruccion', 'descripcion'];
/** Los campos del rechazo que llevan en el formulario el mismo nombre. */
const CAMPOS_CON_SU_NOMBRE: readonly string[] = [
  'nombre',
  'icono',
  'feedback',
  'pasos',
  'antes_de',
  'documento',
  'lugar',
  'fragmento',
  'opciones',
  'correcta',
  'aceptadas',
  'valor',
  'unidades',
];
/** El primer campo de la respuesta de cada forma: junto a él sale un rechazo de la respuesta entera. */
const PRIMER_CAMPO: Readonly<Record<FormaDeLaRespuesta, string>> = {
  opciones: 'opciones',
  aceptadas: 'aceptadas',
  numerica: 'valor',
};

/** El nombre del control que corresponde al `campo` del rechazo, sin mirar aún si la pieza lo tiene. */
function nombreDelControl(campo: string, pendiente: Pendiente): string | undefined {
  if (CAMPOS_DEL_TEXTO.includes(campo)) {
    return 'texto';
  }
  if (campo === 'fuente') {
    return 'documento';
  }
  if (campo === 'respuesta' || campo === 'tolerancia') {
    const forma = formaDeLaRespuesta(pendiente);
    return forma === undefined ? undefined : PRIMER_CAMPO[forma];
  }
  return CAMPOS_CON_SU_NOMBRE.includes(campo) ? campo : undefined;
}

/**
 * El `name` del campo junto al que sale un rechazo de `corregirPieza`, según su `campo`; `undefined` si el campo no es de
 * ninguno del formulario y el motivo va arriba, sin campo:
 * - `enunciado`, `instruccion` y `descripcion`: `texto`;
 * - `nombre`, `icono`, `feedback`, `pasos`, `antes_de`, `documento`, `lugar`, `fragmento`: el mismo nombre; `fuente`: `documento`;
 * - `opciones`, `correcta`, `aceptadas`, `valor` y `unidades`: el mismo nombre, si el ítem tiene ese campo; `respuesta` (y
 *   `tolerancia`), el primer campo de su respuesta (`opciones`, `aceptadas` o `valor`, según su forma).
 * Si la pieza no tiene el campo que dice el rechazo (por ejemplo `feedback` en una tarea), `undefined`.
 */
export function controlDelRechazo(campo: string | undefined, pendiente: Pendiente): string | undefined {
  const nombre = campo === undefined ? undefined : nombreDelControl(campo, pendiente);
  // Un campo que la pieza no enseña (`feedback` en una tarea, `documento` sin fuente) deja el motivo arriba.
  return nombre !== undefined && nombre in valoresDeLaPieza(pendiente) ? nombre : undefined;
}
