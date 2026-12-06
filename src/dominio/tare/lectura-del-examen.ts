// Leer el JSON que escribe la IA como un `ExamenComprobado` (TARE-2): formato, modelos citados, duración y lo que
// falta en las abiertas. Lo que depende del dominio (objetivos, proporción, enunciados vistos) lo mira
// `comprobarExamen`, en `examen-final.ts`.

import { sinIndefinidos } from '../comun/sin-indefinidos.ts';
import type {
  AbiertaDelExamen,
  CerradaDelExamen,
  CodigoDeFalta,
  CriterioDelExamen,
  ExamenComprobado,
  Falta,
  Lectura,
  ModeloDelExamen,
  PreguntaDelExamen,
} from './tipos-del-examen.ts';

type Registro = Readonly<Record<string, unknown>>;

/** El resultado de leer un trozo del examen: el valor, o las faltas que lo impiden. */
type Leido<Valor> =
  { readonly ok: true; readonly valor: Valor } | { readonly ok: false; readonly faltas: readonly Falta[] };

// Lo que sale de leer una pregunta antes de saber si cumple lo que no es de formato: la respuesta de referencia y el
// nivel que basta todavía pueden faltar.
type CriterioLeido = Omit<CriterioDelExamen, 'nivel_que_basta'> & { readonly nivel_que_basta?: unknown };
type AbiertaLeida = Omit<AbiertaDelExamen, 'rubrica' | 'respuesta_de_referencia'> & {
  readonly rubrica: readonly CriterioLeido[];
  readonly respuesta_de_referencia?: unknown;
};
type PreguntaLeida = CerradaDelExamen | AbiertaLeida;
type DuracionDelExamen = ExamenComprobado['duracion'];

// El orden en que `leerExamen` da las faltas. Dentro de un mismo código, el de las preguntas.
const ORDEN_DE_LAS_FALTAS: readonly CodigoDeFalta[] = [
  'formato_no_valido',
  'sin_modelo_citado',
  'sin_duracion',
  'abierta_sin_respuesta_de_referencia',
  'abierta_sin_ejemplo_de_nivel',
  'criterio_sin_nivel_que_basta',
];

// Una lista también es un `object` para JavaScript, pero el JSON de la IA no la admite donde va un objeto.
const esRegistro = (valor: unknown): valor is Registro =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esLista = (valor: unknown): valor is readonly unknown[] => Array.isArray(valor);
const esListaNoVacia = (valor: unknown): valor is readonly unknown[] => esLista(valor) && valor.length > 0;
const esTexto = (valor: unknown): valor is string => typeof valor === 'string';
// Un texto de solo espacios cuenta como vacío.
const esTextoNoVacio = (valor: unknown): valor is string => esTexto(valor) && valor.trim() !== '';
// `Number.isFinite` no convierte nada: un texto como «1» no es un número, y `Infinity` tampoco.
const esNumero = (valor: unknown): valor is number => Number.isFinite(valor);
const esPositivo = (valor: unknown): valor is number => esNumero(valor) && valor > 0;
const esEnteroNoNegativo = (valor: unknown): valor is number => Number.isInteger(valor) && Number(valor) >= 0;

export const falta = (codigo: CodigoDeFalta, pregunta?: string): Falta => sinIndefinidos({ codigo, pregunta });
const faltasDe = (lectura: Leido<unknown>): readonly Falta[] => (lectura.ok ? [] : lectura.faltas);
/** La falta, en una lista, si `hay`; si no, una lista vacía. */
export const si = (codigo: CodigoDeFalta, hay: boolean, pregunta?: string): Falta[] =>
  hay ? [falta(codigo, pregunta)] : [];

/** Sin repetidas (una falta por motivo, aunque dos modelos o dos preguntas fallen igual) y en el orden de `ORDEN_DE_LAS_FALTAS`. */
function ordenadas(faltas: readonly Falta[]): Falta[] {
  const unicas = [...new Map(faltas.map((repetible) => [JSON.stringify(repetible), repetible])).values()];
  return unicas.sort((una, otra) => ORDEN_DE_LAS_FALTAS.indexOf(una.codigo) - ORDEN_DE_LAS_FALTAS.indexOf(otra.codigo));
}

/** Una copia de `valor` solo con los `campos` que tiene: lo que sobra en el JSON de la IA se descarta. */
function conservar<Valor extends object, Campo extends keyof Valor>(
  valor: Valor,
  campos: readonly Campo[],
): Pick<Valor, Campo> {
  const presentes = campos.filter((campo) => valor[campo] !== undefined);
  return Object.fromEntries(presentes.map((campo) => [campo, valor[campo]])) as Pick<Valor, Campo>;
}

// --- Los modelos ---

function esModeloLeible(valor: unknown): valor is ModeloDelExamen {
  return (
    esRegistro(valor) &&
    esEnteroNoNegativo(valor['preguntas_cerradas']) &&
    esEnteroNoNegativo(valor['preguntas_abiertas']) &&
    (valor['minutos'] === undefined || esPositivo(valor['minutos'])) &&
    ['documento', 'universidad', 'direccion'].every(
      (campo) => valor[campo] === undefined || esTextoNoVacio(valor[campo]),
    )
  );
}

/** Un modelo está citado si dice su documento o, si no, su universidad y su dirección (F2). */
const estaCitado = (modelo: ModeloDelExamen): boolean =>
  modelo.documento !== undefined || (modelo.universidad !== undefined && modelo.direccion !== undefined);

/** Los modelos que se leen y las faltas de todos. Los que no se leen no están en `leidos`. */
function leerModelos(bruta: unknown): { readonly leidos: readonly ModeloDelExamen[]; readonly faltas: Falta[] } {
  const brutos = esLista(bruta) ? bruta : [];
  const leidos = brutos
    .filter(esModeloLeible)
    .map((modelo) =>
      conservar(modelo, [
        'documento',
        'universidad',
        'direccion',
        'preguntas_cerradas',
        'preguntas_abiertas',
        'minutos',
      ]),
    );
  return {
    leidos,
    faltas: [
      ...si('formato_no_valido', !esLista(bruta) || leidos.length < brutos.length),
      ...si('sin_modelo_citado', esLista(bruta) && (brutos.length === 0 || !leidos.every(estaCitado))),
    ],
  };
}

// --- La duración ---

const esDuracionLeible = (valor: unknown): valor is DuracionDelExamen =>
  esRegistro(valor) && esPositivo(valor['minutos']) && typeof valor['propuesta_por_la_ia'] === 'boolean';

// Si la duración sale de los modelos (`propuesta_por_la_ia: false`), alguno de los leídos tiene que traer minutos.
function leerDuracion(bruta: unknown, modelos: readonly ModeloDelExamen[]): Leido<DuracionDelExamen> {
  const sinMinutos = modelos.every(({ minutos }) => minutos === undefined);
  if (!esDuracionLeible(bruta) || (!bruta.propuesta_por_la_ia && sinMinutos)) {
    return { ok: false, faltas: [falta('sin_duracion')] };
  }
  return { ok: true, valor: conservar(bruta, ['minutos', 'propuesta_por_la_ia']) };
}

// --- Las preguntas ---

const esNivelLeible = (valor: unknown): boolean =>
  esRegistro(valor) && esNumero(valor['nivel']) && esTexto(valor['descriptor']);
const esEjemploLeible = (valor: unknown): boolean =>
  esRegistro(valor) && esNumero(valor['nivel']) && esTexto(valor['ejemplo']);

function esCriterioLeible(valor: unknown): valor is CriterioLeido {
  const niveles = esRegistro(valor) ? valor['niveles'] : undefined;
  return esRegistro(valor) && esTexto(valor['criterio']) && esListaNoVacia(niveles) && niveles.every(esNivelLeible);
}

function esCerradaLeible(pregunta: Registro): boolean {
  const opciones = pregunta['opciones'];
  return esLista(opciones) && opciones.length > 1 && opciones.includes(pregunta['correcta']) && opciones.every(esTexto);
}

function esAbiertaLeible(pregunta: Registro): boolean {
  const rubrica = pregunta['rubrica'];
  const ejemplos = pregunta['ejemplos_por_nivel'];
  return (
    esListaNoVacia(rubrica) && rubrica.every(esCriterioLeible) && esLista(ejemplos) && ejemplos.every(esEjemploLeible)
  );
}

function esPreguntaLeible(valor: unknown): valor is PreguntaLeida {
  return (
    esRegistro(valor) &&
    ['id', 'objetivo', 'enunciado'].every((campo) => esTextoNoVacio(valor[campo])) &&
    (valor['tipo'] === 'cerrada' ? esCerradaLeible(valor) : valor['tipo'] === 'abierta' && esAbiertaLeible(valor))
  );
}

const esAbiertaLeida = (pregunta: PreguntaLeida): pregunta is AbiertaLeida => pregunta.tipo === 'abierta';
const idDeLaPregunta = (pregunta: unknown): string | undefined =>
  esRegistro(pregunta) && esTextoNoVacio(pregunta['id']) ? pregunta['id'] : undefined;

function copiarPregunta(pregunta: PreguntaLeida): PreguntaDelExamen {
  if (pregunta.tipo === 'cerrada') {
    return conservar(pregunta, ['tipo', 'id', 'objetivo', 'enunciado', 'opciones', 'correcta']);
  }
  return {
    ...conservar(pregunta, ['tipo', 'id', 'objetivo', 'enunciado']),
    rubrica: pregunta.rubrica.map((criterio) => ({
      criterio: criterio.criterio,
      niveles: criterio.niveles.map((nivel) => conservar(nivel, ['nivel', 'descriptor'])),
      // Ya se sabe que es un número y que es un texto: `Number` y `String` solo le dan el tipo a TypeScript.
      nivel_que_basta: Number(criterio.nivel_que_basta),
    })),
    respuesta_de_referencia: String(pregunta.respuesta_de_referencia),
    ejemplos_por_nivel: pregunta.ejemplos_por_nivel.map((ejemplo) => conservar(ejemplo, ['nivel', 'ejemplo'])),
  };
}

/** Las faltas de una abierta que no son de formato, con su `pregunta`. Un nivel con un ejemplo vacío cuenta como sin ejemplo. */
function faltasDeAbierta(abierta: AbiertaLeida): Falta[] {
  const niveles = abierta.rubrica.flatMap((criterio) => criterio.niveles.map(({ nivel }) => nivel));
  const conEjemplo = abierta.ejemplos_por_nivel
    .filter(({ ejemplo }) => esTextoNoVacio(ejemplo))
    .map(({ nivel }) => nivel);
  // Sin `nivel_que_basta`, o con uno que no es de sus niveles, no es igual a ninguno de ellos.
  const sinNivelQueBasta = abierta.rubrica.some(({ niveles: suyos, nivel_que_basta: basta }) =>
    suyos.every(({ nivel }) => nivel !== basta),
  );
  return [
    ...si('abierta_sin_respuesta_de_referencia', !esTextoNoVacio(abierta.respuesta_de_referencia), abierta.id),
    ...si(
      'abierta_sin_ejemplo_de_nivel',
      niveles.some((nivel) => !conEjemplo.includes(nivel)),
      abierta.id,
    ),
    ...si('criterio_sin_nivel_que_basta', sinNivelQueBasta, abierta.id),
  ];
}

function leerPreguntas(bruta: unknown): Leido<readonly PreguntaDelExamen[]> {
  if (!esListaNoVacia(bruta)) {
    return { ok: false, faltas: [falta('formato_no_valido')] };
  }
  const leibles = bruta.filter(esPreguntaLeible);
  // Los ids repetidos se miran solo entre las que se leen: una mal escrita ya da su falta de formato con su id.
  const ids = leibles.map(({ id }) => id);
  const faltas = [
    ...bruta
      .filter((pregunta) => !esPreguntaLeible(pregunta))
      .map((pregunta) => falta('formato_no_valido', idDeLaPregunta(pregunta))),
    // Dos preguntas con el mismo `id`: de la segunda en adelante.
    ...ids.filter((id, posicion) => ids.indexOf(id) !== posicion).map((id) => falta('formato_no_valido', id)),
    ...leibles.filter(esAbiertaLeida).flatMap(faltasDeAbierta),
  ];
  return faltas.length > 0 ? { ok: false, faltas } : { ok: true, valor: leibles.map(copiarPregunta) };
}

/**
 * Lee el JSON de la IA con el formato de `ExamenComprobado`, sin mirar el dominio. Rechaza con una falta por
 * motivo, todas las que haya, en este orden:
 * - `formato_no_valido`: no es un objeto; `modelos` o `preguntas` no son listas, o `preguntas` está vacía; un
 *   modelo no es un objeto con `preguntas_cerradas` y `preguntas_abiertas` enteros ≥ 0 (y `minutos`, si está,
 *   positivo; `documento`, `universidad` y `direccion`, si están, textos no vacíos); una pregunta no tiene `tipo`
 *   `cerrada` o `abierta`, o `id`, `objetivo` y `enunciado` de texto no vacío; dos preguntas con el mismo `id`; una
 *   cerrada sin al menos dos `opciones` de texto, o con `correcta` que no está entre ellas; una abierta sin
 *   `rubrica` (lista no vacía de criterios con `criterio` de texto y `niveles` no vacíos de `{ nivel, descriptor }`)
 *   o sin `ejemplos_por_nivel` en lista de `{ nivel, ejemplo }`.
 * - `sin_modelo_citado`: `modelos` vacía, o un modelo sin `documento` y sin `universidad` con `direccion` (F2).
 * - `sin_duracion`: falta `duracion`, sus `minutos` no son positivos o `propuesta_por_la_ia` no es booleano, o dice que
 *   sale de los modelos (`propuesta_por_la_ia: false`) y ningún modelo tiene `minutos`.
 * - En cada abierta, con su `pregunta`: `abierta_sin_respuesta_de_referencia` (falta o es un texto vacío),
 *   `abierta_sin_ejemplo_de_nivel` (algún `nivel` de sus criterios sin ejemplo de texto no vacío) y
 *   `criterio_sin_nivel_que_basta` (algún criterio sin `nivel_que_basta`, o con uno que no es de sus niveles).
 * Una falta de formato en una pregunta lleva su `id` si lo tiene. Lo que sobra (propiedades de más) se descarta.
 */
export function leerExamen(json: unknown): Lectura {
  if (!esRegistro(json)) {
    return { ok: false, faltas: [falta('formato_no_valido')] };
  }
  const modelos = leerModelos(json['modelos']);
  const duracion = leerDuracion(json['duracion'], modelos.leidos);
  const preguntas = leerPreguntas(json['preguntas']);
  if (modelos.faltas.length === 0 && duracion.ok && preguntas.ok) {
    return { ok: true, examen: { modelos: modelos.leidos, duracion: duracion.valor, preguntas: preguntas.valor } };
  }
  return { ok: false, faltas: ordenadas([...modelos.faltas, ...faltasDe(duracion), ...faltasDe(preguntas)]) };
}
