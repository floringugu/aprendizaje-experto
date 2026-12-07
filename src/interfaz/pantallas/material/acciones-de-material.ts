import type { Aplicacion } from '../../../aplicacion/comun/aplicacion.ts';
import { dominioValido } from '../../../aplicacion/comun/dominio-valido.ts';
import { rechazar } from '../../../aplicacion/comun/resultado.ts';
import { BYTES_MAXIMOS_DESCARGA_WEB } from '../../../dominio/comun/unidades.ts';
import type { AccionDePantalla, ArchivoSubido, PeticionDePantalla } from '../../render/pantalla-web.ts';
import { apuntarElAvisoDeSubida, apuntarLoAnadido, fragmentoDe, resultadoDeAnadir } from './anadidos.ts';
import { RUTA_DE_MATERIAL } from './vista.ts';
import type { ResultadoDeAnadir } from './vista.ts';

// Las acciones `POST` de Material que añaden material (`mate-material.ts` las registra): qué piden a la aplicación,
// qué apuntan para el `GET` siguiente y adónde redirigen. Están aparte porque `mate-material.ts` está en el tope de
// `max-lines`.

const MOTIVO_SIN_FICHERO = 'Elige un fichero.';
const MOTIVO_SIN_URL = 'Escribe la dirección de una página.';
const MOTIVO_FICHERO_GRANDE = 'Pasa de 50 MB.';
const AVISO_SUBIDA_GRANDE = 'No se ha añadido nada: la subida pasa de 200 MB. Sube menos ficheros cada vez.';

/** Adonde redirige una acción sin dominio al que volver: la página de elegir dominio, con el aviso en el foco. */
const AVISO_DE_SUBIDA = `${RUTA_DE_MATERIAL}#aviso-de-subida`;

/** Adonde redirige una acción: el Material del dominio. */
function materialDe(dominio: string): string {
  return `${RUTA_DE_MATERIAL}?dominio=${encodeURIComponent(dominio)}`;
}

/**
 * Una acción sobre el dominio del formulario que redirige a su Material, con el fragmento que devuelve `hacer` (vacío o
 * `#id`). Con un dominio que no vale no hace nada: apunta el aviso, con el motivo de `dominioValido`, y redirige a la
 * página de elegir dominio, que lo dice.
 */
export function accionSobreElDominio(
  hacer: (peticion: PeticionDePantalla, dominio: string) => Promise<string>,
): AccionDePantalla {
  return async (peticion) => {
    const dominio = peticion.parametros.get('dominio') ?? '';
    const validez = dominioValido(dominio);
    if (!validez.ok) {
      apuntarElAvisoDeSubida(`No se ha añadido nada. ${validez.motivo}`);
      return AVISO_DE_SUBIDA;
    }
    return materialDe(dominio) + (await hacer(peticion, dominio));
  };
}

/**
 * Un fichero a la aplicación, o rechazado sin llamarla si pasa del tope de una descarga (el de la subida entera ya lo
 * vigiló el servidor): así uno grande no impide que entren los demás.
 */
async function anadirUnFichero(
  aplicacion: Aplicacion,
  dominio: string,
  { nombre, bytes }: ArchivoSubido,
): Promise<ResultadoDeAnadir> {
  const resultado =
    bytes.length > BYTES_MAXIMOS_DESCARGA_WEB
      ? rechazar(MOTIVO_FICHERO_GRANDE)
      : await aplicacion.anadirMaterial({ dominio, nombre, bytes });
  return resultadoDeAnadir('fichero', nombre, resultado);
}

/**
 * Los ficheros de `archivos.get('fichero')`, uno detrás de otro y en su orden (la aplicación escribe en disco y no se le
 * piden dos añadidos a la vez). Apunta un resultado por fichero y, sin ninguno, un rechazo sin nombre.
 */
async function subirLosFicheros({ aplicacion, archivos }: PeticionDePantalla, dominio: string): Promise<string> {
  const ficheros = archivos?.get('fichero') ?? [];
  const resultados: ResultadoDeAnadir[] = [];
  for (const fichero of ficheros) {
    resultados.push(await anadirUnFichero(aplicacion, dominio, fichero));
  }
  if (resultados.length === 0) {
    resultados.push(resultadoDeAnadir('fichero', '', rechazar(MOTIVO_SIN_FICHERO)));
  }
  apuntarLoAnadido(dominio, resultados);
  return fragmentoDe(resultados);
}

const subirAlDominio = accionSobreElDominio(subirLosFicheros);

/**
 * `RUTA_DE_SUBIR`. Una subida que pasó del tope del servidor no trae dominio ni ficheros (no se leyó el cuerpo): se
 * apunta el aviso y se redirige a la página de elegir dominio, sin llamar a la aplicación. Si no, `subirLosFicheros`.
 */
export const accionDeSubir: AccionDePantalla = (peticion) => {
  if (peticion.subidaDemasiadoGrande === true) {
    apuntarElAvisoDeSubida(AVISO_SUBIDA_GRANDE);
    return Promise.resolve(AVISO_DE_SUBIDA);
  }
  return subirAlDominio(peticion);
};

async function anadirLaPagina({ aplicacion, parametros }: PeticionDePantalla, dominio: string): Promise<string> {
  const url = (parametros.get('url') ?? '').trim();
  const resultado = url === '' ? rechazar(MOTIVO_SIN_URL) : await aplicacion.anadirMaterial({ dominio, url });
  const anadido = resultadoDeAnadir('url', url, resultado);
  apuntarLoAnadido(dominio, [anadido]);
  return fragmentoDe([anadido]);
}

/** `RUTA_DE_LA_URL`: la dirección del formulario (sin espacios de los lados) a `anadirMaterial`. */
export const accionDeLaUrl: AccionDePantalla = accionSobreElDominio(anadirLaPagina);
