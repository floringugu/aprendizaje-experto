import type { ParametrosJson } from './puertos.ts';

/** Valor numérico de un parámetro de `config/parametros/`; falla si falta o no es un número. */
export function parametroNumerico(parametros: ParametrosJson, nombre: string): number {
  const valor = parametros[nombre]?.valor;
  if (typeof valor !== 'number') {
    throw new Error(`El parámetro «${nombre}» de config/parametros/ falta o no es un número`);
  }
  return valor;
}

function esListaDeNumeros(valor: unknown): valor is readonly number[] {
  return Array.isArray(valor) && valor.every((elemento) => typeof elemento === 'number');
}

/** Lista de números de un parámetro de `config/parametros/`; falla si falta o no es una lista de números. */
export function parametroListaNumerica(parametros: ParametrosJson, nombre: string): readonly number[] {
  const valor = parametros[nombre]?.valor;
  if (!esListaDeNumeros(valor)) {
    throw new Error(`El parámetro «${nombre}» de config/parametros/ falta o no es una lista de números`);
  }
  return valor;
}

/** Un objeto cualquiera, con sus campos sin comprobar: ni una lista ni `null`, que también son `object`. */
function esObjeto(valor: unknown): valor is Readonly<Record<string, unknown>> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/**
 * Campo de texto de un parámetro cuyo valor es un objeto, como `principal` de `planificador_algoritmo`;
 * falla si el parámetro falta, su valor no es un objeto o el campo no es texto.
 */
export function parametroTexto(parametros: ParametrosJson, nombre: string, campo: string): string {
  const valor = parametros[nombre]?.valor;
  const texto = esObjeto(valor) ? valor[campo] : undefined;
  if (typeof texto !== 'string') {
    throw new Error(
      `El parámetro «${nombre}» de config/parametros/ falta, no es un objeto o su campo «${campo}» no es texto`,
    );
  }
  return texto;
}

/** Un objeto de una lista de `config/parametros/`, con sus campos ya comprobados. */
export type ObjetoDeParametro<Textos extends string, Numeros extends string> = Readonly<Record<Textos, string>> &
  Readonly<Record<Numeros, number>>;

/** Los campos que se piden a cada objeto de una lista: cuáles son texto y cuáles, números. */
interface CamposDeObjeto<Textos extends string, Numeros extends string> {
  readonly textos: readonly Textos[];
  readonly numeros: readonly Numeros[];
}

function tieneLosCampos<Textos extends string, Numeros extends string>(
  elemento: unknown,
  campos: CamposDeObjeto<Textos, Numeros>,
): elemento is ObjetoDeParametro<Textos, Numeros> {
  return (
    esObjeto(elemento) &&
    campos.textos.every((campo) => typeof elemento[campo] === 'string') &&
    campos.numeros.every((campo) => typeof elemento[campo] === 'number')
  );
}

/**
 * Lista de objetos de un parámetro, como `intervalo_repaso_por_horizonte`, en su orden. En cada objeto, los
 * campos de `textos` tienen que ser texto y los de `numeros`, números; los demás no se miran. Falla si el
 * parámetro falta o no es una lista, o si a un objeto le falta uno de esos campos o es de otro tipo.
 */
export function parametroListaDeObjetos<Textos extends string, Numeros extends string>(
  parametros: ParametrosJson,
  nombre: string,
  campos: { readonly textos: readonly Textos[]; readonly numeros: readonly Numeros[] },
): readonly ObjetoDeParametro<Textos, Numeros>[] {
  const valor = parametros[nombre]?.valor;
  if (!Array.isArray(valor)) {
    throw new Error(`El parámetro «${nombre}» de config/parametros/ falta o no es una lista`);
  }
  // `Array.isArray` deja `valor` como `any[]`; `unknown[]` obliga a comprobar cada elemento.
  const elementos: readonly unknown[] = valor;
  return elementos.map((elemento) => {
    if (!tieneLosCampos(elemento, campos)) {
      throw new Error(
        `El parámetro «${nombre}» de config/parametros/ tiene un elemento que no es un objeto con los campos ` +
          `de texto [${campos.textos.join(', ')}] y los campos numéricos [${campos.numeros.join(', ')}]`,
      );
    }
    return elemento;
  });
}

/**
 * El acierto con el que se aprueba un examen final, como fracción de 0 a 1 (0,85 es 85 %): el parámetro
 * `acierto_examen_final`. Falla, como `parametroNumerico`, si falta o no es un número.
 */
export function aciertoParaAprobar(parametros: ParametrosJson): number {
  return parametroNumerico(parametros, 'acierto_examen_final');
}
