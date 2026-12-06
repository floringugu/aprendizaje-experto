import { BLOQUES, esTemaBase } from '../../dominio/pant/temas-de-fabrica.ts';
import { esColor } from '../../dominio/pant/color.ts';
import { esObjeto } from './es-objeto.ts';
import type { BorradorDeTema } from './temas.ts';

// Comprobar que algo que llega de fuera (una petición, `preferencias.json` o un fichero de tema) es el borrador de un tema: el
// tipo de TypeScript no basta, porque en runtime puede llegar cualquier cosa.

/** Un borrador bien formado, o el campo que falla y por qué (`campo` es el de la petición: `base`, `fondo`, `acento`, `bloque-…`). */
export type LecturaDeBorrador =
  | { readonly ok: true; readonly valor: BorradorDeTema }
  | { readonly ok: false; readonly campo: string; readonly motivo: string };

function noValido(campo: string, motivo: string): LecturaDeBorrador {
  return { ok: false, campo, motivo };
}

/** Si es un texto `#rrggbb` en minúsculas, que es como se guardan los colores. */
function esColorDeTema(valor: unknown): valor is string {
  return typeof valor === 'string' && esColor(valor);
}

/**
 * Las claves de `campos` que faltan o sobran respecto a `esperadas`, dichas en una frase; `undefined` si son exactamente esas.
 * `donde` completa la frase («del fichero», «de los bloques»).
 */
export function motivoDeClaves(
  campos: Readonly<Record<string, unknown>>,
  esperadas: readonly string[],
  donde: string,
): string | undefined {
  const presentes = Object.keys(campos);
  const faltan = esperadas.filter((clave) => !presentes.includes(clave));
  const sobran = presentes.filter((clave) => !esperadas.includes(clave));
  if (faltan.length === 0 && sobran.length === 0) {
    return undefined;
  }
  const partes = [
    faltan.length === 0 ? '' : `faltan ${faltan.join(', ')}`,
    sobran.length === 0 ? '' : `sobran ${sobran.join(', ')}`,
  ];
  return `Las claves ${donde} no son las que tocan: ${partes.filter((parte) => parte !== '').join(' y ')}.`;
}

/** El primer color del borrador que no es `#rrggbb`, con su campo; `undefined` si todos valen. */
function primerColorNoValido(campos: Readonly<Record<string, unknown>>): LecturaDeBorrador | undefined {
  const { bloques } = campos;
  if (!esColorDeTema(campos['fondo'])) {
    return noValido('fondo', 'El fondo tiene que ser un color #rrggbb.');
  }
  if (!esColorDeTema(campos['acento'])) {
    return noValido('acento', 'El acento tiene que ser un color #rrggbb.');
  }
  if (!esObjeto(bloques)) {
    return noValido('bloques', 'Los bloques tienen que ser un objeto con un color por bloque.');
  }
  const mal = BLOQUES.find((bloque) => !esColorDeTema(bloques[bloque]));
  return mal === undefined
    ? undefined
    : noValido(`bloque-${mal}`, `El bloque «${mal}» tiene que ser un color #rrggbb.`);
}

/**
 * El borrador que lleva `valor`: una `base` de fábrica, `fondo`, `acento` y un color por bloque, todos `#rrggbb`. Ignora otras
 * claves de arriba (el fichero de un tema lleva además `nombre`, que mira quien lo lee), pero los bloques tienen que ser exactamente
 * los cuatro. El borrador que devuelve es una copia con solo esos campos.
 */
export function leerBorrador(valor: unknown): LecturaDeBorrador {
  if (!esObjeto(valor)) {
    return noValido('borrador', 'El tema tiene que ser un objeto con la base, el fondo, el acento y los bloques.');
  }
  const { base, bloques } = valor;
  if (typeof base !== 'string' || !esTemaBase(base)) {
    return noValido('base', 'La base tiene que ser uno de los temas de fábrica: Base, Mar, Arcilla o Prado.');
  }
  const rechazo = primerColorNoValido(valor);
  if (rechazo !== undefined) {
    return rechazo;
  }
  // `primerColorNoValido` ya comprobó que `bloques` es un objeto; aquí solo falta que no traiga otros bloques.
  const motivo = motivoDeClaves(bloques as Readonly<Record<string, unknown>>, BLOQUES, 'de los bloques');
  if (motivo !== undefined) {
    return noValido('bloques', motivo);
  }
  const { fondo, acento } = valor as unknown as BorradorDeTema;
  const colores = bloques as BorradorDeTema['bloques'];
  return {
    ok: true,
    valor: {
      base,
      fondo,
      acento,
      bloques: {
        melocoton: colores.melocoton,
        menta: colores.menta,
        cielo: colores.cielo,
        limon: colores.limon,
      },
    },
  };
}
