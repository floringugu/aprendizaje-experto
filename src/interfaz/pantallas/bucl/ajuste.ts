import type { CambioDeAyuda, ModeloDeBucle, ResultadoDeObjetivo } from '../../../aplicacion/pant/pantalla-bucle.ts';
import { escapar } from '../../render/documento.ts';
import { desplegable, etiquetaDelPaso, nombreDelObjetivo } from './marco.ts';

// El paso 3 del bucle semanal, «Ajuste de la ayuda» (AYUD-2): una frase llana por objetivo, solo lo que cambia
// (decisiones del dueño en «## Maqueta aprobada» de `docs/tickets/bucl-pantallas.md`). Maqueta:
// `docs/areas/BUCL/maquetas/Main.dc.html`, líneas 150-180.

const EXPLICACION_DEL_PRIMER_BUCLE =
  '<p>Un ejemplo resuelto te enseña un problema paso a paso. Si aciertas mucho sin ayuda, te enseña un paso menos, y ese lo resuelves tú. Si te cuesta, vuelve a enseñártelo.</p>';

const COMO_SE_DECIDE =
  '<p>Cuentan los problemas que respondiste esta semana sin ayuda. Con un 85 % o más de aciertos, el ejemplo te enseña un paso menos, empezando por el último. Por debajo, vuelve a enseñarte uno. Si no respondiste ninguno, no cambia. Solo cambia aquí, una vez por semana. Cuando ya no queda ningún paso por enseñar, ese objetivo se practica solo con problemas.</p>';

const SIN_CAMBIOS = '<p><strong>Esta semana tu ayuda no cambia en ningún objetivo.</strong></p>';

const MARCA_DEL_CAMBIO: Readonly<Record<CambioDeAyuda['cambio'], string>> = {
  menos: '<span class="marca marca--hecho">Menos ayuda</span>',
  mas: '<span class="marca marca--aviso">Más ayuda</span>',
};

const FRASE_DEL_CAMBIO: Readonly<Record<CambioDeAyuda['cambio'], string>> = {
  menos: 'Un paso menos: el último paso de cada ejemplo lo resuelves tú.',
  mas: 'Un paso más: el ejemplo vuelve a enseñarte el último paso.',
};

/** El acierto sin ayuda del objetivo, si el paso 1 lo enseñó; un objetivo sin intentos de la semana no lo tiene. */
function aciertoDelObjetivo(resultados: readonly ResultadoDeObjetivo[], objetivo: string): string {
  const resultado = resultados.find((candidato) => candidato.objetivo === objetivo);
  return resultado === undefined
    ? ''
    : `<p class="texto-suave">${String(resultado.porcentaje)} % de acierto sin ayuda</p>`;
}

/** Un objetivo que cambia: su nombre, la marca, la frase y, si lo hay, su acierto. */
function cambioDelObjetivo(cambio: CambioDeAyuda, modelo: ModeloDeBucle): string {
  const { nombres, resultados } = modelo;
  return (
    `<div class="cambio"><span class="bucle__objetivo">${escapar(nombreDelObjetivo(nombres, cambio.objetivo))}</span>${MARCA_DEL_CAMBIO[cambio.cambio]}` +
    `<p>${FRASE_DEL_CAMBIO[cambio.cambio]}</p>${aciertoDelObjetivo(resultados, cambio.objetivo)}</div>`
  );
}

/** «A sigue igual.», «A y B siguen igual.» o «A, B y C siguen igual.»: comas entre los primeros y «y» ante el último. */
function frasePorLosQueSiguenIgual(objetivos: readonly string[], porNombre: ModeloDeBucle['nombres']): string {
  if (objetivos.length === 0) {
    return '';
  }
  const nombres = objetivos.map((objetivo) => escapar(nombreDelObjetivo(porNombre, objetivo)));
  const ultimo = nombres.slice(-1).join('');
  const anteriores = nombres.slice(0, -1);
  const enumeracion = anteriores.length === 0 ? ultimo : `${anteriores.join(', ')} y ${ultimo}`;
  const verbo = anteriores.length === 0 ? 'sigue' : 'siguen';
  return `<p>${enumeracion} ${verbo} igual.</p>`;
}

/**
 * La ficha, `<article class="ficha">` con la etiqueta (`etiquetaDelPaso(modelo.pasos, 'ajuste_ayuda')`),
 * `<h2 class="ficha__texto">Tus ejemplos resueltos, desde hoy</h2>` y, por este orden:
 * 1. Con `ajuste.primerBucle`, el párrafo explicativo de la maqueta (línea 159), tal cual.
 * 2. Por cada `ajuste.cambios`, `<div class="cambio">` con `<span class="bucle__objetivo">` (el nombre del objetivo, `modelo.nombres`; sin él, su id), la marca
 *    `<span class="marca marca--hecho">Menos ayuda</span>` (`menos`) o `<span class="marca marca--aviso">Más ayuda</span>`
 *    (`mas`), la frase `<p>` («Un paso menos: el último paso de cada ejemplo lo resuelves tú.» para `menos`; «Un paso más: el
 *    ejemplo vuelve a enseñarte el último paso.» para `mas`) y, si el objetivo está en `modelo.resultados`, `<p
 *    class="texto-suave">N % de acierto sin ayuda</p>`.
 * 3. Con `ajuste.siguenIgual` no vacío, `<p>` (cada objetivo por su nombre, como en 2) «A sigue igual.» (uno) o «A y B siguen igual.» (dos) o «A, B y C siguen igual.»
 *    (más: separados por comas y la última con «y»).
 * 4. Sin `cambios`, `<p><strong>Esta semana tu ayuda no cambia en ningún objetivo.</strong></p>` (y los que siguen igual, si hay,
 *    van tras él).
 * 5. El desplegable «Cómo se decide» (`desplegable` de `marco.ts`) con el texto de la maqueta (línea 176), abierto solo con
 *    `ajuste.primerBucle`.
 * Todo texto escapado con `escapar`.
 */
export function cuerpoDeAjuste(modelo: ModeloDeBucle): string {
  const { ajuste } = modelo;
  const explicacion = ajuste.primerBucle ? EXPLICACION_DEL_PRIMER_BUCLE : '';
  const cambios =
    ajuste.cambios.length === 0
      ? SIN_CAMBIOS
      : ajuste.cambios.map((cambio) => cambioDelObjetivo(cambio, modelo)).join('');
  return (
    `<article class="ficha"><p class="etiqueta texto-suave">${etiquetaDelPaso(modelo.pasos, 'ajuste_ayuda')}</p>` +
    '<h2 class="ficha__texto">Tus ejemplos resueltos, desde hoy</h2>' +
    `${explicacion}${cambios}${frasePorLosQueSiguenIgual(ajuste.siguenIgual, modelo.nombres)}` +
    `${desplegable('Cómo se decide', COMO_SE_DECIDE, ajuste.primerBucle)}</article>`
  );
}
