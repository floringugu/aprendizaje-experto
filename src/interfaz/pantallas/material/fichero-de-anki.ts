import type { TarjetaDeAnki, TarjetasParaAnki } from '../../../aplicacion/mate/descarga.ts';
import { escapar } from '../../render/documento.ts';

// El texto del fichero de Anki (MATE-9): una tarjeta por línea, con tres campos separados por tabuladores (delante,
// detrás y etiqueta). Anki lo importa con las cabeceras de abajo; un paquete `.apkg` pediría una dependencia y no se hace.

/** Las cabeceras que lee Anki: campos con tabuladores, HTML en los campos y las etiquetas en la tercera columna. */
const CABECERAS = ['#separator:tab', '#html:true', '#tags column:3'];

/**
 * Un texto como campo de Anki. Con `#html:true` el campo es HTML, así que se escapa; y un tabulador o un salto de línea
 * partirían la tarjeta, así que van como `&#9;` y `<br>`. Un campo que empezara por `#` pasaría por un comentario de las
 * cabeceras y Anki descartaría la línea.
 */
function campo(texto: string): string {
  const html = escapar(texto)
    .replaceAll(/\r\n|\r|\n/g, '<br>')
    .replaceAll('\t', '&#9;');
  return html.startsWith('#') ? `&#35;${html.slice(1)}` : html;
}

function delante(tarjeta: TarjetaDeAnki): string {
  const { enunciado, opciones } = tarjeta.delante;
  const lista =
    opciones === undefined ? '' : `<ul>${opciones.map((opcion) => `<li>${campo(opcion)}</li>`).join('')}</ul>`;
  return `${campo(enunciado)}${lista}`;
}

/** Todas las respuestas aceptadas, cada una en su línea, y debajo el feedback. */
function detras(tarjeta: TarjetaDeAnki): string {
  const { respuestas, feedback } = tarjeta.detras;
  return `${respuestas.map(campo).join('<br>')}<br><br>${campo(feedback)}`;
}

/** Las cabeceras y una línea por tarjeta, en el orden del contenido. La etiqueta no lleva espacios y va tal cual. */
export function ficheroDeAnki({ tarjetas }: TarjetasParaAnki): string {
  const lineas = tarjetas.map((tarjeta) => [delante(tarjeta), detras(tarjeta), tarjeta.etiqueta].join('\t'));
  return `${[...CABECERAS, ...lineas].join('\n')}\n`;
}
