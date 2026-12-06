import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { PantallaWeb, PeticionDePantalla, RecursoDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDelDocumento } from './material/documento-para-leer.ts';
import { ficheroDeAnki } from './material/fichero-de-anki.ts';
import {
  RUTA_DE_DESCARGAR,
  RUTA_DEL_DIAGRAMA_DE_DESCARGA,
  RUTA_DEL_FICHERO_DE_ANKI,
} from './material/vista-descarga.ts';

// La descarga de lo aprobado de un dominio (MATE-9): el documento para leer o imprimir y el fichero de Anki. Los enlaces
// están en Material (`mate-material.ts`), junto a cada dominio. Interfaz elegida y descartada: «Mecanismo» de
// `docs/areas/MATE.md`.

const MOTIVO_SIN_DIAGRAMA = 'No hay diagrama.';

function dominioDe(peticion: PeticionDePantalla): { readonly dominio: string } {
  return { dominio: peticion.parametros.get('dominio') ?? '' };
}

/** El SVG del diagrama de la instrucción de `objetivo` o, con `ejemplo`, el de ese ejemplo resuelto. */
const diagramaDelDocumento: RecursoDePantalla = (peticion) => {
  const documento = peticion.aplicacion.descargarParaLeer(dominioDe(peticion));
  if (!documento.ok) {
    return documento;
  }
  const objetivo = documento.valor.objetivos.find(({ id }) => id === peticion.parametros.get('objetivo'));
  const ejemplo = peticion.parametros.get('ejemplo');
  const diagrama =
    ejemplo === null ? objetivo?.diagrama : objetivo?.ejemplos.find(({ id }) => id === ejemplo)?.diagrama;
  return diagrama === undefined ? rechazar(MOTIVO_SIN_DIAGRAMA) : aceptar({ tipo: 'image/svg+xml', cuerpo: diagrama });
};

/** El fichero de Anki como adjunto: el navegador lo guarda como `<dominio>-anki.txt` (un dominio válido no lleva más que letras, números, «_» y «-»). */
const ficheroParaAnki: RecursoDePantalla = (peticion) => {
  const peticionDominio = dominioDe(peticion);
  const tarjetas = peticion.aplicacion.descargarParaAnki(peticionDominio);
  return tarjetas.ok
    ? aceptar({
        tipo: 'text/plain; charset=utf-8',
        cuerpo: ficheroDeAnki(tarjetas.valor),
        adjunto: `${peticionDominio.dominio}-anki.txt`,
      })
    : tarjetas;
};

/**
 * La descarga: `GET /material/descargar?dominio=<dominio>` es el documento para leer (`cuerpoDelDocumento`), sin barra de
 * pestañas y con el título «<dominio>, para leer», que el navegador propone como nombre del PDF. Sus recursos `GET`:
 * - `RUTA_DEL_FICHERO_DE_ANKI` (`?dominio=`): `descargarParaAnki` como `ficheroDeAnki`, `text/plain` y adjunto
 *   `<dominio>-anki.txt`;
 * - `RUTA_DEL_DIAGRAMA_DE_DESCARGA` (`?dominio=&objetivo=` y `&ejemplo=`): el SVG de la instrucción o del ejemplo, como
 *   `image/svg+xml`; sin diagrama, 404.
 * Si la aplicación rechaza (el dominio no vale, el contenido falla o el diagnóstico no está terminado), la página y los
 * recursos son un 404 sin datos: Material no enseña el enlace en ese caso.
 */
export const pantalla: PantallaWeb = {
  ruta: RUTA_DE_DESCARGAR,
  pagina: (peticion) => {
    const documento = peticion.aplicacion.descargarParaLeer(dominioDe(peticion));
    return documento.ok
      ? aceptar({ titulo: `${documento.valor.dominio}, para leer`, cuerpo: cuerpoDelDocumento(documento.valor) })
      : documento;
  },
  recursos: {
    [RUTA_DEL_FICHERO_DE_ANKI]: ficheroParaAnki,
    [RUTA_DEL_DIAGRAMA_DE_DESCARGA]: diagramaDelDocumento,
  },
};
