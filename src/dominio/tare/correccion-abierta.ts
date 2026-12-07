// La corrección de una pregunta abierta sin la IA (TARE-4.2 a TARE-4.4; la usan también las abiertas de la práctica,
// RECU-7, y las tareas): leer cada pasada que da la IA y juntarlas, criterio a criterio, en la mediana y la nota
// dudosa. Quien llama pide las pasadas a la IA (`correcciones_por_pregunta_abierta` veces, cada una por separado) y
// le pasa a `juntarPasadas` las que se leyeron.

import { sinIndefinidos } from '../comun/sin-indefinidos.ts';

/** Un criterio de la rúbrica, con sus niveles y descriptores y, si lo hay, el nivel que basta para acertar. */
export interface CriterioACorregir {
  readonly criterio: string;
  readonly niveles: readonly { readonly nivel: number; readonly descriptor: string }[];
  /** En una tarea no hay nivel que baste: el criterio no decide si se acierta. */
  readonly nivel_que_basta?: number;
}

/** Lo que da la IA en un criterio en una pasada. */
interface NotaDeLaPasada {
  readonly nivel: number;
  readonly justificacion: string;
}

/** Una pasada leída: criterio → su nota. Tiene una nota por cada criterio de la rúbrica, y solo esas. */
export type Pasada = ReadonlyMap<string, NotaDeLaPasada>;

export interface CriterioCorregido {
  readonly criterio: string;
  /** El nivel de cada pasada, en el orden de las pasadas. */
  readonly notas: readonly number[];
  /** La nota del medio; con un número par de pasadas, la menor de las dos del medio. */
  readonly mediana: number;
  /** La justificación de la primera pasada cuyo nivel es la mediana. */
  readonly justificacion: string;
  readonly descriptorDeLaMediana: string;
  readonly descriptorDelNivelMasAlto: string;
  /** La nota más alta y la más baja se separan más que `diferenciaMaxima`: el criterio es nota dudosa. */
  readonly dudosa: boolean;
  /** El `nivel_que_basta` del criterio en la rúbrica; sin la propiedad si el criterio no lo tiene (una tarea). */
  readonly nivelQueBasta?: number;
}

export interface AbiertaCorregida {
  /**
   * `dudosa` si algún criterio lo es o si no hay ninguna pasada; si no, `acertada` si en todos los criterios con
   * `nivel_que_basta` la mediana llega a él, y `fallada` si no.
   */
  readonly resultado: 'acertada' | 'fallada' | 'dudosa';
  /** En el orden de la rúbrica; vacío sin pasadas. */
  readonly criterios: readonly CriterioCorregido[];
}

// --- Lo que necesita `leerPasada` ---

// Una lista también es un `object` para JavaScript, pero el JSON de la IA no la admite donde va un objeto.
const esRegistro = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esLista = (valor: unknown): valor is readonly unknown[] => Array.isArray(valor);

/** El criterio y la nota de un elemento de `criterios`. */
interface NotaLeida {
  readonly criterio: string;
  readonly nota: NotaDeLaPasada;
}

/** `undefined` si el elemento no tiene los tres campos con su tipo, si su criterio no está en `rubrica` o si su nivel no es de ese criterio. */
function leerNota(elemento: unknown, rubrica: readonly CriterioACorregir[]): NotaLeida | undefined {
  if (!esRegistro(elemento)) {
    return undefined;
  }
  const { criterio, nivel, justificacion } = elemento;
  if (typeof criterio !== 'string' || typeof nivel !== 'number' || typeof justificacion !== 'string') {
    return undefined;
  }
  const delaRubrica = rubrica.find((candidato) => candidato.criterio === criterio);
  // Sin criterio en la rúbrica, `?.` da `undefined`; solo `true` es un nivel que el criterio conoce.
  if (delaRubrica?.niveles.some((conocido) => conocido.nivel === nivel) !== true) {
    return undefined;
  }
  return { criterio, nota: { nivel, justificacion } };
}

/**
 * Lee la corrección que da la IA en una pasada, con el formato de R2 (`config/peticion-ia.md`):
 * `{ "criterios": [{ "criterio", "nivel", "justificacion" }, …] }`. Devuelve `undefined` si no es ese formato, si
 * falta un criterio de `rubrica` o sobra uno que no está en ella, si un criterio se repite, si un `nivel` no es uno
 * de los niveles de su criterio o si una `justificacion` no es texto. Una pasada que no se lee no cuenta.
 */
export function leerPasada(json: unknown, rubrica: readonly CriterioACorregir[]): Pasada | undefined {
  if (!esRegistro(json) || !esLista(json['criterios'])) {
    return undefined;
  }
  const notas = new Map<string, NotaDeLaPasada>();
  for (const elemento of json['criterios']) {
    const leida = leerNota(elemento, rubrica);
    // Un criterio que no es de la rúbrica o que se repite invalida la pasada entera.
    if (leida === undefined || notas.has(leida.criterio)) {
      return undefined;
    }
    notas.set(leida.criterio, leida.nota);
  }
  // Como no sobra ninguno ni se repite, solo queda mirar que no falte ninguno de la rúbrica.
  return rubrica.every(({ criterio }) => notas.has(criterio)) ? notas : undefined;
}

/**
 * Junta las pasadas leídas, criterio a criterio en el orden de `rubrica` (TARE-4.2 y TARE-4.3): la mediana de sus
 * niveles, su justificación, el descriptor de la mediana y el del nivel más alto, y si es nota dudosa, que lo es
 * cuando la nota más alta y la más baja se separan más de `diferenciaMaxima` niveles. Con eso, el resultado de la
 * pregunta (`AbiertaCorregida`).
 */
export function juntarPasadas(
  rubrica: readonly CriterioACorregir[],
  pasadas: readonly Pasada[],
  diferenciaMaxima: number,
): AbiertaCorregida {
  if (pasadas.length === 0) {
    return { resultado: 'dudosa', criterios: [] };
  }
  const corregidos = rubrica.map((criterio) => ({
    criterio,
    corregido: corregirCriterio(criterio, pasadas, diferenciaMaxima),
  }));
  return { resultado: resultadoDeLaAbierta(corregidos), criterios: corregidos.map(({ corregido }) => corregido) };
}

// --- Lo que necesita `juntarPasadas` ---

// En `src/` no hay números sueltos: la mediana parte las notas en dos mitades.
const DOS_MITADES = 1 + 1;

/** La nota de `pasada` en `criterio`. Una `Pasada` leída con `leerPasada` las tiene todas: si falta, es un fallo del programa. */
function notaDelCriterio(pasada: Pasada, criterio: string): NotaDeLaPasada {
  const nota = pasada.get(criterio);
  if (nota === undefined) {
    throw new Error(`La pasada no tiene nota para el criterio «${criterio}»`);
  }
  return nota;
}

/**
 * La nota del medio; con un número par, la menor de las dos del medio. Es la más alta de la mitad baja de las notas
 * ordenadas (redondeando la mitad hacia arriba): así no hace falta mirar una posición que el tipo no garantiza.
 */
function medianaDe(notas: readonly number[]): number {
  const ordenadas = notas.toSorted((una, otra) => una - otra);
  return Math.max(...ordenadas.slice(0, Math.ceil(ordenadas.length / DOS_MITADES)));
}

/**
 * La primera nota cuyo nivel es `nivel`. Sin valor inicial, `reduce` parte de la primera nota y se queda con la
 * elegida en cuanto tiene ese nivel; nunca recibe una lista vacía porque `juntarPasadas` ya descartó el caso sin
 * pasadas.
 */
function primeraConNivel(notas: readonly NotaDeLaPasada[], nivel: number): NotaDeLaPasada {
  return notas.reduce((elegida, nota) => (elegida.nivel === nivel ? elegida : nota));
}

/** El descriptor de `nivel`. Un nivel que no es de la rúbrica no sale de `leerPasada`: sin descriptor, el texto vacío antes que un fallo. */
function descriptorDe(criterio: CriterioACorregir, nivel: number): string {
  return criterio.niveles.find((conocido) => conocido.nivel === nivel)?.descriptor ?? '';
}

function corregirCriterio(
  criterio: CriterioACorregir,
  pasadas: readonly Pasada[],
  diferenciaMaxima: number,
): CriterioCorregido {
  const delasPasadas = pasadas.map((pasada) => notaDelCriterio(pasada, criterio.criterio));
  const notas = delasPasadas.map(({ nivel }) => nivel);
  const mediana = medianaDe(notas);
  const nivelMasAlto = Math.max(...criterio.niveles.map(({ nivel }) => nivel));
  return {
    criterio: criterio.criterio,
    notas,
    mediana,
    justificacion: primeraConNivel(delasPasadas, mediana).justificacion,
    descriptorDeLaMediana: descriptorDe(criterio, mediana),
    descriptorDelNivelMasAlto: descriptorDe(criterio, nivelMasAlto),
    dudosa: Math.max(...notas) - Math.min(...notas) > diferenciaMaxima,
    // Sin `nivel_que_basta` (una tarea) el campo se omite: `exactOptionalPropertyTypes` no admite `undefined`.
    ...sinIndefinidos({ nivelQueBasta: criterio.nivel_que_basta }),
  };
}

/** Un criterio de la rúbrica junto a su corrección: `nivel_que_basta` solo está en la rúbrica. */
interface CriterioConCorreccion {
  readonly criterio: CriterioACorregir;
  readonly corregido: CriterioCorregido;
}

function resultadoDeLaAbierta(corregidos: readonly CriterioConCorreccion[]): AbiertaCorregida['resultado'] {
  if (corregidos.some(({ corregido }) => corregido.dudosa)) {
    return 'dudosa';
  }
  // Un criterio sin `nivel_que_basta` no decide si se acierta (una tarea no tiene nivel que baste).
  const llegan = corregidos.every(
    ({ criterio, corregido }) =>
      criterio.nivel_que_basta === undefined || corregido.mediana >= criterio.nivel_que_basta,
  );
  return llegan ? 'acertada' : 'fallada';
}
