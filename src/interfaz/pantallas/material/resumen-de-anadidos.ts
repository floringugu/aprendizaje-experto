import { escapar } from '../../render/documento.ts';
import type { ResultadoDeAnadir } from './vista.ts';

// El resumen de una subida de ficheros en el bloque «Añadir material»: dice cuántos entraron y, de cada fichero, si
// entró y, si no, por qué. Lo pinta `cuerpoDeMaterial` y lo comparten el formulario del dominio y la hoja de Material.

/** «La página 2 no tiene texto» o «Las páginas 2, 5 y 7 no tienen texto» (@MATE-1.7): el último número va con «y». */
export function paginasEnTexto(paginas: readonly number[]): string {
  const ultima = String(paginas.at(-1));
  const anteriores = paginas.slice(0, -1).join(', ');
  return paginas.length === 1
    ? `La página ${ultima} no tiene texto`
    : `Las páginas ${anteriores} y ${ultima} no tienen texto`;
}

/** El titular según cuántos de los `total` ficheros se añadieron. Con un solo fichero no se cuenta: se dice «el fichero». */
function titularDe(anadidos: number, total: number): string {
  if (total === 1) {
    return anadidos === 1 ? 'Se ha añadido el fichero.' : 'No se ha añadido el fichero.';
  }
  if (anadidos === total) {
    return `Se han añadido los ${String(total)} ficheros.`;
  }
  if (anadidos === 0) {
    return 'No se ha añadido ningún fichero.';
  }
  return `Se han añadido ${String(anadidos)} de ${String(total)} ficheros.`;
}

/** Lo que va detrás de la marca: el motivo del rechazo o las páginas sin texto del fichero añadido (@MATE-1.7). */
function notaDe(anadido: ResultadoDeAnadir): string {
  if (!anadido.ok) {
    return `<p class="texto-suave">${escapar(anadido.motivo)}</p>`;
  }
  return anadido.paginasSinTexto.length === 0
    ? ''
    : `<p class="texto-suave">${paginasEnTexto(anadido.paginasSinTexto)}.</p>`;
}

/** El nombre del fichero entre comillas, escapado; el rechazo sin nombre (no se eligió ninguno) lleva solo su motivo. */
function cabeceraDelItem(anadido: ResultadoDeAnadir): string {
  const { nombre } = anadido;
  if (nombre === undefined) {
    return '';
  }
  const marca = anadido.ok ? 'Añadido' : 'No añadido';
  return `<span>«${escapar(nombre)}»</span><span class="marca">${marca}</span>`;
}

function itemDe(anadido: ResultadoDeAnadir): string {
  return `<li>${cabeceraDelItem(anadido)}${notaDe(anadido)}</li>`;
}

/**
 * El resumen de lo que se subió: `<div id="anadido-ficheros" role="status" tabindex="-1">` con un `<p>` de titular y una
 * `<ul class="lista">` con un `<li>` por fichero, en orden. Solo cuenta los resultados de origen `fichero`; sin ninguno,
 * es una cadena vacía. Todo texto de fuera (nombres, motivos) va escapado.
 */
export function resumenDeAnadidos(anadidos: readonly ResultadoDeAnadir[]): string {
  const ficheros = anadidos.filter(({ origen }) => origen === 'fichero');
  if (ficheros.length === 0) {
    return '';
  }
  const titular = titularDe(ficheros.filter(({ ok }) => ok).length, ficheros.length);
  return (
    `<div id="anadido-ficheros" role="status" tabindex="-1"><p>${titular}</p>` +
    `<ul class="lista">${ficheros.map(itemDe).join('')}</ul></div>`
  );
}
