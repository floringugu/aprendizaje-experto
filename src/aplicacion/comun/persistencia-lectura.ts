// Los lectores de `progreso.json` y el paso de una fecha a texto, que comparten `persistencia.ts` y los módulos que
// cargan y guardan una parte del progreso (`persistencia-autoexplicaciones.ts`). Cada lector lee `registro[propiedad]`,
// que `prefijo` sitúa en el fichero; si falta o es de otro tipo, el fichero está mal.

export const RUTA = 'progreso.json';

/** Un objeto del JSON, ya sabido que es un objeto y no una lista, un texto o `null`. */
export type Registro = Readonly<Record<string, unknown>>;

/** Un registro de una lista, con el prefijo de su lugar en el fichero. */
export interface Elemento {
  readonly campos: Registro;
  readonly prefijo: string;
}

/**
 * El fichero no se puede leer. Se lanza dentro de este módulo y `cargarProgreso` lo convierte en un rechazo:
 * así los lectores de abajo no pasan un `Resultado` por cada propiedad. Cualquier otro error (el del disco)
 * no es de esto y sube tal cual.
 */
export class FormatoRoto extends Error {}

/** `prefijo` + `propiedad` es el lugar del fallo (`dominios.O1.intentos[0].fecha`): lo que la persona debe revisar. */
export function falla(prefijo: string, propiedad: string): never {
  throw new FormatoRoto(`${RUTA} no cumple el formato: revisa ${prefijo}${propiedad}.`);
}

/** El prefijo de lo que hay dentro de `propiedad`: el lugar de sus propiedades empieza por él. */
export const dentroDe = (prefijo: string, propiedad: string): string => `${prefijo}${propiedad}.`;

export const esRegistro = (valor: unknown): valor is Registro =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

// Los lectores de una propiedad: `registro[propiedad]`, que `prefijo` sitúa en el fichero. Si falta o es de
// otro tipo, el fichero está mal.

export function texto(registro: Registro, propiedad: string, prefijo: string): string {
  const valor = registro[propiedad];
  return typeof valor === 'string' ? valor : falla(prefijo, propiedad);
}

/** Un número finito: ni `NaN` ni infinito, que `JSON.stringify` escribe como `null`. */
export function cifra(registro: Registro, propiedad: string, prefijo: string): number {
  const valor = registro[propiedad];
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : falla(prefijo, propiedad);
}

export function booleano(registro: Registro, propiedad: string, prefijo: string): boolean {
  const valor = registro[propiedad];
  return typeof valor === 'boolean' ? valor : falla(prefijo, propiedad);
}

/** Un texto que `Date` lee: el ISO que escribe `toISOString`. */
export function fecha(registro: Registro, propiedad: string, prefijo: string): Date {
  const instante = new Date(texto(registro, propiedad, prefijo));
  return Number.isNaN(instante.getTime()) ? falla(prefijo, propiedad) : instante;
}

export function subregistro(registro: Registro, propiedad: string, prefijo: string): Registro {
  const valor = registro[propiedad];
  return esRegistro(valor) ? valor : falla(prefijo, propiedad);
}

/** Un texto que es una de las claves de `opciones`: un contexto o una fase que existe. */
export function unoDe<Opcion extends string>(opciones: Readonly<Record<Opcion, unknown>>) {
  return (registro: Registro, propiedad: string, prefijo: string): Opcion => {
    const valor = texto(registro, propiedad, prefijo);
    return Object.hasOwn(opciones, valor) ? (valor as Opcion) : falla(prefijo, propiedad);
  };
}

/** Los registros de la lista `registro[propiedad]`, en su orden, cada uno con el lugar que ocupa. */
export function elementos(registro: Registro, propiedad: string, prefijo: string): Elemento[] {
  const lista = registro[propiedad];
  if (!Array.isArray(lista)) {
    return falla(prefijo, propiedad);
  }
  return lista.map((campos: unknown, posicion) => {
    const lugar = `${propiedad}[${String(posicion)}]`;
    return esRegistro(campos) ? { campos, prefijo: dentroDe(prefijo, lugar) } : falla(prefijo, lugar);
  });
}

export const ausente = (registro: Registro, propiedad: string): boolean => registro[propiedad] === undefined;

/** Un lector de una propiedad, como `texto` o `cifra`: lee `registro[propiedad]`, que `prefijo` sitúa en el fichero. */
export type Lector<Valor> = (registro: Registro, propiedad: string, prefijo: string) => Valor;

/**
 * El lector de una lista cuyos elementos lee `lector`; cualquier otra cosa, o un elemento que `lector` no admita, es
 * un fichero roto que nombra el lugar del elemento (`tareas[2]`).
 */
export function listaDe<Valor>(lector: Lector<Valor>): Lector<Valor[]> {
  return (registro, propiedad, prefijo) => {
    const lista: unknown = registro[propiedad];
    if (!Array.isArray(lista)) return falla(prefijo, propiedad);
    const elementosDeLaLista: readonly unknown[] = lista;
    return elementosDeLaLista.map((elemento, posicion) => {
      // El elemento se lee como la propiedad de un registro de uno: así falla con su lugar, sin otro mensaje.
      const lugar = `${propiedad}[${String(posicion)}]`;
      return lector({ [lugar]: elemento }, lugar, prefijo);
    });
  };
}

/** Como `listaDe`, pero una propiedad que falta es una lista vacía: la lista es opcional en el fichero. */
export function listaOpcionalDe<Valor>(lector: Lector<Valor>): Lector<Valor[]> {
  const lista = listaDe(lector);
  return (registro, propiedad, prefijo) => (ausente(registro, propiedad) ? [] : lista(registro, propiedad, prefijo));
}

/** Una lista de textos. */
export const listaDeTextos = listaDe(texto);

/** Una lista de textos que, si falta la propiedad, es la vacía. */
export const listaOpcionalDeTextos = listaOpcionalDe(texto);

/** La misma entrada con su `fecha` en texto ISO, que es como va en el fichero. */
export const conFechaEnTexto = <Entrada extends { readonly fecha: Date }>(entrada: Entrada) => ({
  ...entrada,
  fecha: entrada.fecha.toISOString(),
});
