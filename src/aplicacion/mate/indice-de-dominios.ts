import type { Ficheros } from '../comun/puertos.ts';

// Qué dominios hay (PANT, decisión 7 de `pant-pantallas`): el puerto `Ficheros` no sabe listar carpetas, así que
// hay un índice, como el del material (`material-guardado.ts`). Va en la raíz de la carpeta de datos y no en
// `contenido/`, donde chocaría con un dominio llamado `dominios`:
//
//   dominios.json    la lista de dominios, en el orden en que entraron
//
// Un dominio entra cuando se escribe por primera vez un contenido aprobado con al menos un objetivo (`escribirPar`).
//
// Este módulo codifica y lee el JSON por su cuenta, sin `codificarJson` ni `leerJson` de `mesa-guardada.ts`:
// `escribirPar` (en `mesa-guardada.ts`) importa de aquí, y importar también en sentido contrario sería un
// ciclo entre los dos módulos.

const RUTA_DEL_INDICE = 'dominios.json';

/**
 * Apunta el dominio en el índice si no está, al final; si ya está, no escribe nada. El dominio llega ya
 * validado por `dominioValido`.
 */
export function apuntarDominio(ficheros: Ficheros, dominio: string): void {
  const dominios = leerDominios(ficheros);
  if (dominios.includes(dominio)) {
    return;
  }
  // JSON sangrado con dos espacios, como el resto de ficheros de la aplicación, para poder abrirlo a mano.
  const texto = JSON.stringify([...dominios, dominio], null, '  ');
  ficheros.escribir(RUTA_DEL_INDICE, new TextEncoder().encode(texto));
}

/**
 * Los dominios del índice, en el orden en que entraron. Sin fichero, ninguno. Un fichero que no es JSON o
 * no es una lista de textos cuenta como vacío, y cada entrada que no es un texto se ignora: el índice lo
 * escribe la aplicación, y un índice estropeado no tumba la pantalla Hoy.
 */
export function leerDominios(ficheros: Ficheros): readonly string[] {
  const bytes = ficheros.leer(RUTA_DEL_INDICE);
  if (bytes === undefined) {
    return [];
  }
  const json = leerJsonSiEsJson(bytes);
  if (!Array.isArray(json)) {
    return [];
  }
  const entradas: readonly unknown[] = json;
  return entradas.filter((entrada): entrada is string => typeof entrada === 'string');
}

// El JSON de los bytes, o `undefined` si no son JSON: un índice estropeado cuenta como vacío en vez de lanzar.
function leerJsonSiEsJson(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch (error) {
    // `JSON.parse` solo lanza `SyntaxError` con un texto que no es JSON; cualquier otro error no es de esto.
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return undefined;
  }
}
