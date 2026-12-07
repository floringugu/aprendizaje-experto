import { parametroListaDeObjetos, parametroNumerico } from '../comun/parametros.ts';
import type { ParametrosJson } from '../comun/puertos.ts';
import {
  type AmbitoDeIconos,
  type CatalogoDeIconos,
  type IconoDelCatalogo,
  type ReglasDeNombre,
} from '../../dominio/mate/nombre-e-icono.ts';

// Las reglas del nombre y del icono de un objetivo (MATE-10) tal como están en `config/parametros/`: el único sitio
// de la aplicación que las lee. El dominio (`nombre-e-icono.ts`) las recibe ya hechas.

const PARAMETRO_CATALOGO = 'catalogo_iconos_objetivo';

/**
 * Los iconos de un ámbito. `parametroListaDeObjetos` solo sabe leer un parámetro por su nombre; para reutilizarlo con
 * una lista anidada se le da la lista envuelta como si fuera un parámetro, con un nombre que dice de qué ámbito es.
 */
function iconosDelAmbito(ambito: string, iconos: unknown): readonly IconoDelCatalogo[] {
  const nombre = `${PARAMETRO_CATALOGO}, iconos del ámbito «${ambito}»`;
  const lista = parametroListaDeObjetos({ [nombre]: { valor: iconos } }, nombre, {
    textos: ['id', 'tema'],
    numeros: [],
  });
  // Se copian solo `id` y `tema`: los demás campos que pudiera traer el JSON no pasan al catálogo.
  return lista.map(({ id, tema }) => ({ id, tema }));
}

/** El catálogo de iconos de `catalogo_iconos_objetivo`; lanza si falta o no tiene la forma `[{ambito, iconos:[{id, tema}]}]`. */
export function catalogoDeIconos(parametros: ParametrosJson): CatalogoDeIconos {
  const ambitos = parametroListaDeObjetos(parametros, PARAMETRO_CATALOGO, { textos: ['ambito'], numeros: [] });
  return ambitos.map((elemento): AmbitoDeIconos => {
    // `iconos` no está en el tipo de `elemento` (solo se comprobó `ambito`), así que se lee con `Reflect.get`.
    const iconos: unknown = Reflect.get(elemento, 'iconos');
    return { ambito: elemento.ambito, iconos: iconosDelAmbito(elemento.ambito, iconos) };
  });
}

/**
 * El largo máximo del nombre (`longitud_maxima_nombre_objetivo`) y el catálogo, como los pide el dominio. Lanza si un
 * parámetro falta o está mal: es un error de configuración, no de la persona.
 */
export function reglasDeNombre(parametros: ParametrosJson): ReglasDeNombre {
  return {
    maximo: parametroNumerico(parametros, 'longitud_maxima_nombre_objetivo'),
    catalogo: catalogoDeIconos(parametros),
  };
}
