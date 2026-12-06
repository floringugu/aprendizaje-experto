import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';
import type { DescargaDeUnDominio } from './vista-descarga.ts';
import type { VistaDeMaterial } from './vista.ts';

/** De un dominio de Hoy, si se puede descargar lo aprobado (MATE-9): no si su contenido no se pudo leer. */
function descargaDe(
  estado: 'diagnostico_pendiente' | 'en_curso' | 'no_se_puede_abrir',
): DescargaDeUnDominio | undefined {
  if (estado === 'no_se_puede_abrir') {
    return undefined;
  }
  return estado === 'diagnostico_pendiente' ? 'tras_el_diagnostico' : 'disponible';
}

/**
 * Los dominios del índice de Hoy, para elegir uno, con lo que se puede descargar de cada uno: `disponible` con el
 * diagnóstico terminado, `tras_el_diagnostico` mientras no lo esté y ninguna entrada si su contenido no se pudo leer. Si
 * la aplicación rechaza, ninguno.
 */
export function dominiosDeHoy(
  aplicacion: Aplicacion,
  dispositivo: string,
): Required<Pick<VistaDeMaterial, 'dominios' | 'descargas'>> {
  const modelo = aplicacion.abrirPantalla({ dispositivo, pantalla: 'hoy' });
  // `abrirPantalla` devuelve el modelo de cualquier pantalla: para `hoy` siempre es el de Hoy, pero el tipo no lo sabe.
  const dominios = modelo.ok && modelo.valor.pantalla === 'hoy' ? modelo.valor.dominios : [];
  const descargas = new Map<string, DescargaDeUnDominio>();
  for (const { dominio, estado } of dominios) {
    const descarga = descargaDe(estado);
    if (descarga !== undefined) {
      descargas.set(dominio, descarga);
    }
  }
  return { dominios: dominios.map(({ dominio }) => dominio), descargas };
}
