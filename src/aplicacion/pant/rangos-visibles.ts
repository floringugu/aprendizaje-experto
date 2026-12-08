import type { RangoCalculado } from '../../dominio/mast/rangos.ts';
import type { NombreDeRangoDeDominio } from '../../dominio/mast/rangos.ts';
import type { EstadoEnRuta } from '../../dominio/mast/ruta.ts';
import type { ColorDeRango, InsigniaDeRango, ObjetivoDeProgreso, RangoDeUnDominio } from './pantallas.ts';

// Cómo se ven los rangos (PANT-10, PANT-11): del rango o la fase que calcula MAST a lo que enseñan Hoy y «Progreso». Funciones
// puras, sin estado, sin ficheros y sin reloj.

/**
 * Lo que Hoy enseña de la fase de un dominio: su nombre («Novato», «Intermedio», «Avanzado» o «Experto») y su color
 * (`fase-novato`, `fase-intermedio`, `fase-avanzado`, `fase-experto`). Sin nombre (`undefined`: el dominio está en el
 * diagnóstico, MAST-12.2), sale en gris (`sin-rango`) y el resultado no lleva la clave `nombre` (PANT-10.2).
 */
export function rangoVisibleDeUnDominio(nombre: NombreDeRangoDeDominio | undefined): RangoDeUnDominio {
  // Sin nombre se omite la clave: con `exactOptionalPropertyTypes` no se escribe `nombre: undefined` (PANT-10.2).
  return nombre === undefined ? { color: 'sin-rango' } : { nombre, color: COLOR_DE_LA_FASE[nombre] };
}

/** El color de cada fase, `fase-<nombre en minúscula>` (PANT-13). Escrito a mano para que el compilador compruebe cada uno. */
const COLOR_DE_LA_FASE: Readonly<Record<NombreDeRangoDeDominio, ColorDeRango>> = {
  Novato: 'fase-novato',
  Intermedio: 'fase-intermedio',
  Avanzado: 'fase-avanzado',
  Experto: 'fase-experto',
};

/** El color de cada rango de un objetivo, `rango-<nombre en minúscula>` (PANT-13). */
const COLOR_DEL_RANGO: Readonly<Record<NonNullable<RangoCalculado['rango']>, ColorDeRango>> = {
  Bronce: 'rango-bronce',
  Plata: 'rango-plata',
  Oro: 'rango-oro',
  Diamante: 'rango-diamante',
};

/** Lo que «Progreso» enseña del rango de un objetivo, sin su nombre ni su icono, que son de la fila entera. */
export type ParadaDeObjetivo = Pick<ObjetivoDeProgreso, 'color' | 'candado' | 'rango'> & {
  readonly insignia?: InsigniaDeRango;
};

/**
 * La parada de un objetivo según su estado en la ruta y su rango calculado (PANT-11.2, PANT-11.3, PANT-14):
 * - cerrado: color `sin-rango`, `candado` verdadero, `rango` «Cerrado» y sin insignia;
 * - sin rango (abierto y sin practicar): `sin-rango`, sin candado, «Sin practicar» y sin insignia;
 * - con rango: el color `rango-<minúscula>`, sin candado, y `rango` «Bronce I», «Bronce II», «Bronce III», «Plata», «Oro» o «Diamante»;
 *   la insignia es una `medalla` con su `rango` (y su `nivel` solo en Bronce), o una `gema` en Diamante.
 * Un objetivo cerrado nunca lleva rango, así que el estado manda sobre `calculado`.
 */
export function paradaDeUnObjetivo(estado: EstadoEnRuta, calculado: RangoCalculado): ParadaDeObjetivo {
  // El estado manda sobre `calculado`: un objetivo cerrado nunca lleva rango (PANT-11.2).
  if (estado === 'cerrado') {
    return { color: 'sin-rango', candado: true, rango: 'Cerrado' };
  }
  if (calculado.rango === undefined) {
    return { color: 'sin-rango', candado: false, rango: 'Sin practicar' };
  }
  return {
    color: COLOR_DEL_RANGO[calculado.rango],
    candado: false,
    rango: textoDelRango(calculado.rango, calculado.nivel),
    insignia: insigniaDe(calculado.rango, calculado.nivel),
  };
}

/** Lo que dice la lista: el nombre del rango y, solo en Bronce, su nivel («Bronce II»); Plata, Oro y Diamante van sin nivel (PANT-11.3). */
function textoDelRango(rango: NonNullable<RangoCalculado['rango']>, nivel: RangoCalculado['nivel']): string {
  return rango === 'Bronce' && nivel !== undefined ? `${rango} ${nivel}` : rango;
}

/** La insignia del círculo: una gema en Diamante y una medalla en los demás, con `nivel` solo en Bronce (PANT-14). */
function insigniaDe(rango: NonNullable<RangoCalculado['rango']>, nivel: RangoCalculado['nivel']): InsigniaDeRango {
  if (rango === 'Diamante') {
    return { forma: 'gema', rango };
  }
  // Sin nivel se omite la clave, por `exactOptionalPropertyTypes`.
  return rango === 'Bronce' && nivel !== undefined ? { forma: 'medalla', rango, nivel } : { forma: 'medalla', rango };
}
