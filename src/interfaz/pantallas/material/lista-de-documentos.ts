import type { DocumentoDeMaterial } from '../../../aplicacion/mate/paginas-a-redactar.ts';
import { escapar } from '../../render/documento.ts';
import { RUTA_DE_REDACTAR } from './vista.ts';

// La lista de documentos de Material, con lo que hace falta para redactar cada uno (MATE-2.30 a 2.33): un botón
// «Redactar un borrador» por documento y, en un PDF de más páginas que el máximo, las páginas, lo redactado y los
// campos «Desde» y «Hasta». Es HTML de formularios sin JavaScript. Está aparte porque `mate-material.ts` está en el
// tope de `max-lines`.

/** La marca de un documento: «URL» si es una dirección y, si no, su extensión en mayúsculas (PDF, PPTX, DOCX). */
function marcaDelDocumento(documento: string): string {
  if (/^https?:\/\//.test(documento)) {
    return 'URL';
  }
  return documento.slice(documento.lastIndexOf('.') + 1).toUpperCase();
}

/** Un campo numérico de página («Desde» o «Hasta»), ya relleno con la propuesta y acotado a las páginas del PDF. */
function campoDePagina(nombre: 'desde' | 'hasta', indice: number, fila: DocumentoDeMaterial): string {
  const etiqueta = nombre === 'desde' ? 'Desde' : 'Hasta';
  const id = `${nombre}-${String(indice)}`;
  const valor = fila.propuesto?.[nombre];
  const relleno = valor === undefined ? '' : ` value="${String(valor)}"`;
  const maximo = fila.paginas === undefined ? '' : ` max="${String(fila.paginas)}"`;
  return (
    `<div class="campo"><label for="${id}">${etiqueta}</label>` +
    `<input id="${id}" name="${nombre}" type="number" inputmode="numeric" min="1"${maximo}${relleno}></div>`
  );
}

/** Lo que dice de un PDF largo: cuántas páginas tiene, qué lleva redactado, y los campos «Desde» y «Hasta». */
function paginasDelDocumento(indice: number, fila: DocumentoDeMaterial): string {
  if (fila.paginas === undefined) {
    return '';
  }
  const redactado =
    fila.redactado === undefined ? '' : `<p class="texto-suave">Redactado: págs. ${escapar(fila.redactado)}</p>`;
  return (
    `<p class="texto-suave">${String(fila.paginas)} páginas</p>${redactado}` +
    campoDePagina('desde', indice, fila) +
    campoDePagina('hasta', indice, fila)
  );
}

/** El formulario de un documento: `dominio` y `documento` ocultos, sus páginas si las tiene y el botón. */
function formularioDeRedactar(dominio: string, indice: number, fila: DocumentoDeMaterial): string {
  return (
    `<form method="post" action="${RUTA_DE_REDACTAR}">` +
    `<input type="hidden" name="dominio" value="${escapar(dominio)}">` +
    `<input type="hidden" name="documento" value="${escapar(fila.documento)}">` +
    paginasDelDocumento(indice, fila) +
    '<button class="boton boton--secundario boton--ancho" type="submit">Redactar un borrador</button></form>'
  );
}

/**
 * Los `li` de los documentos, uno por fila y en su orden: el nombre, su `span.marca` y, si no se está `redactando`
 * (la aplicación ignoraría otra redacción), su formulario `POST` a `RUTA_DE_REDACTAR`. No hay desplegable: cada
 * documento lleva su botón «Redactar un borrador» y su formulario. Un PDF de más páginas que el máximo (la fila trae
 * `paginas`) añade, dentro del formulario, «N páginas», «Redactado: págs. …» si hay algo redactado, y los campos «Desde» y «Hasta»
 * (`input type="number"` con `label`) rellenos con `propuesto`. Sin JavaScript: el formulario manda `desde` y `hasta`.
 */
export function itemsDeLosDocumentos(
  dominio: string,
  documentos: readonly DocumentoDeMaterial[],
  redactando: boolean,
): string {
  return documentos
    .map((fila, indice) => {
      const redactar = redactando ? '' : formularioDeRedactar(dominio, indice, fila);
      return `<li><span>${escapar(fila.documento)}</span><span class="marca">${marcaDelDocumento(fila.documento)}</span>${redactar}</li>`;
    })
    .join('');
}
