import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import { textoDeLaFalta } from '../../aplicacion/pant/pantalla-examen.ts';
import type { EstadoDelExamen, ExamenPresentado, ResultadoDeEmpezar } from '../../aplicacion/tare/examen-final.ts';
import type { AccionDePantalla, Pagina, PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { cuerpoDeEmpezar, cuerpoDeNoCumple } from './tare/empezar.ts';
import type { VistaDeNoCumple } from './tare/empezar.ts';
import { cuerpoEnCurso } from './tare/en-curso.ts';
import { paginaDeCorrigiendo, TITULO_DEL_EXAMEN } from './tare/pagina-de-corrigiendo.ts';

// El examen final: empezarlo, hacerlo y entregarlo (TARE, ticket `tare-examen-pantallas`; decisiones en su «## Diseño»). El
// estado está en el servidor (el dominio guarda el examen y cada respuesta); las rutas:
//
//   GET  /examen?dominio=<d>[&n=<k>]   la vista que toca (abajo)
//   POST /examen/empezar     { dominio }                                 pide el examen otra vez; 303 a /examen?dominio=<d>
//   POST /examen/responder   { dominio, pregunta, n, respuesta, va }     guarda la respuesta; 303 a la pregunta anterior o siguiente
//   POST /examen/entregar    { dominio, pregunta?, respuesta? }          guarda la respuesta de la vista y entrega; 303 al resultado
//
// Cada vista es una función de `src/interfaz/pantallas/tare/`; este fichero solo elige la vista, llama a la aplicación y
// recuerda las faltas del último examen que no cumplió.

/** Las faltas del último examen que no se presentó, por dispositivo y dominio. Se pierde con un reinicio. La clave es JSON. */
export const FALTAS = new Map<string, Omit<VistaDeNoCumple, 'dominio'>>();

const RUTA_DE_HOY = '/';
const AVISO_SIN_OFERTA = 'El examen final aparece al dominar todos los objetivos.';

/** La clave de `FALTAS`: una lista en JSON, porque con un separador suelto dos pares distintos podrían chocar. */
function claveDeLasFaltas(dispositivo: string, dominio: string): string {
  return JSON.stringify([dispositivo, dominio]);
}

/** `/examen?dominio=<d>`, con `&n=<n>` si se dice la pregunta. */
function rutaDelExamen(dominio: string, n?: number): string {
  const base = `/examen?dominio=${encodeURIComponent(dominio)}`;
  return n === undefined ? base : `${base}&n=${String(n)}`;
}

/** El entero que dice `texto`, o `undefined` si no hay texto o no es un entero (`1.5`, `abc`, vacío). */
function enteroDe(texto: string | null): number | undefined {
  return texto !== null && /^-?\d+$/.test(texto.trim()) ? Number(texto) : undefined;
}

/**
 * Pide el examen y, si no se presenta, recuerda sus faltas ya redactadas para este dispositivo y dominio. Lo comparten la
 * página (cuando toca pedirlo) y `/examen/empezar`.
 */
async function pedirElExamen(
  aplicacion: Aplicacion,
  dispositivo: string,
  dominio: string,
): Promise<Resultado<ResultadoDeEmpezar>> {
  const empezado = await aplicacion.empezarExamenFinal({ dominio });
  if (empezado.ok && !empezado.valor.presentado) {
    const { faltas, ofrece } = empezado.valor;
    FALTAS.set(claveDeLasFaltas(dispositivo, dominio), { faltas: faltas.map(textoDeLaFalta), ofrece });
  }
  return empezado;
}

function paginaDelExamenFinal(cuerpo: string): Resultado<Pagina> {
  return aceptar({ titulo: TITULO_DEL_EXAMEN, cuerpo });
}

/**
 * La pregunta (de 1 en adelante) a la que lleva un examen cuando la petición no dice una pregunta válida: la primera sin
 * responder y, si todas tienen respuesta, la última. Sin ninguna respondida no hay pregunta: `undefined` (toca el resumen).
 */
function preguntaPorDefecto(preguntas: ExamenPresentado['preguntas']): number | undefined {
  if (preguntas.every((pregunta) => pregunta.respuesta === undefined)) {
    return undefined;
  }
  const sinResponder = preguntas.findIndex((pregunta) => pregunta.respuesta === undefined);
  // `findIndex` da -1 si todas tienen respuesta: entonces se vuelve a la última.
  return sinResponder === -1 ? preguntas.length : sinResponder + 1;
}

/**
 * La vista de un examen en curso: la pregunta `n` si es una de las del examen, con su respuesta guardada. Si no, la primera
 * sin responder (o la última, si todas lo están); sin ninguna respondida, el resumen que lleva a la primera.
 */
function paginaEnCurso(
  estado: Extract<EstadoDelExamen, { entregado: false }>,
  dominio: string,
  n: number | undefined,
): Resultado<Pagina> {
  const { examen } = estado;
  const total = examen.preguntas.length;
  const enRango = n !== undefined && n >= 1 && n <= total;
  const elegida = enRango ? n : preguntaPorDefecto(examen.preguntas);
  if (elegida === undefined) {
    return paginaDelExamenFinal(cuerpoDeEmpezar(dominio, examen));
  }
  // Con `exactOptionalPropertyTypes`, `respuesta` no puede ir como `undefined`: solo se añade si la pregunta la tiene.
  const respuesta = examen.preguntas[elegida - 1]?.respuesta;
  const vista = { dominio, examen, n: elegida, ahora: new Date(), ...(respuesta === undefined ? {} : { respuesta }) };
  return paginaDelExamenFinal(cuerpoEnCurso(vista));
}

/**
 * Sin examen en curso: las faltas del último que no se presentó, si se recuerdan; si no, pide el examen cuando el dominio lo
 * ofrece. Un examen que no se presenta deja sus faltas recordadas para la próxima vez.
 */
async function paginaSinExamenEnCurso(
  { aplicacion, dispositivo }: PeticionDePantalla,
  dominio: string,
): Promise<Resultado<Pagina>> {
  const recordadas = FALTAS.get(claveDeLasFaltas(dispositivo, dominio));
  if (recordadas !== undefined) {
    return paginaDelExamenFinal(cuerpoDeNoCumple({ dominio, ...recordadas }));
  }
  const oferta = aplicacion.consultarOfertaExamenFinal({ dominio });
  if (!oferta.ok) {
    return oferta;
  }
  if (!oferta.valor.ofrecido) {
    return rechazar(AVISO_SIN_OFERTA);
  }
  const empezado = await pedirElExamen(aplicacion, dispositivo, dominio);
  if (!empezado.ok) {
    return empezado;
  }
  if (empezado.valor.presentado) {
    return paginaDelExamenFinal(cuerpoDeEmpezar(dominio, empezado.valor.examen));
  }
  const { faltas, ofrece } = empezado.valor;
  return paginaDelExamenFinal(cuerpoDeNoCumple({ dominio, faltas: faltas.map(textoDeLaFalta), ofrece }));
}

async function paginaDelExamen(peticion: PeticionDePantalla): Promise<Resultado<Pagina>> {
  const { aplicacion, parametros } = peticion;
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return rechazar('Falta el dominio del examen.');
  }
  // Un examen que se entregó solo por tiempo se corrige con la IA antes de enseñar nada (TARE-2.10).
  const corregido = await aplicacion.corregirExamenFinalPendiente({ dominio });
  if (!corregido.ok) {
    return corregido;
  }
  const estado = aplicacion.consultarExamenFinal({ dominio });
  if (estado.ok) {
    if (!estado.valor.entregado) {
      return paginaEnCurso(estado.valor, dominio, enteroDe(parametros.get('n')));
    }
    if (estado.valor.corrigiendo) {
      return paginaDeCorrigiendo(aplicacion, dominio);
    }
  }
  // Entregado y corregido, o sin ningún examen (el caso de uso rechaza): no hay nada en curso.
  return await paginaSinExamenEnCurso(peticion, dominio);
}

/** Una acción que lee el `dominio` del formulario; sin él, redirige a Hoy. */
function accionDelDominio(
  hacer: (peticion: PeticionDePantalla, dominio: string) => string | Promise<string>,
): AccionDePantalla {
  return (peticion) => {
    const dominio = peticion.parametros.get('dominio');
    return dominio === null ? RUTA_DE_HOY : hacer(peticion, dominio);
  };
}

/** `/examen/empezar`: borra las faltas de antes y pide el examen otra vez; la página enseña el resultado. */
async function empezarElExamen({ aplicacion, dispositivo }: PeticionDePantalla, dominio: string): Promise<string> {
  FALTAS.delete(claveDeLasFaltas(dispositivo, dominio));
  await pedirElExamen(aplicacion, dispositivo, dominio);
  return rutaDelExamen(dominio);
}

/**
 * Guarda la respuesta de la vista. Una respuesta vacía no se envía: no borra la que ya hay guardada. Si el caso de uso rechaza (no hay examen o la pregunta no es suya) no hay nada que hacer: la página lo dirá.
 */
function guardarLaRespuesta({ aplicacion, parametros }: PeticionDePantalla, dominio: string, pregunta: string): void {
  const respuesta = parametros.get('respuesta') ?? '';
  if (respuesta !== '') {
    aplicacion.responderPreguntaDelExamen({ dominio, pregunta, respuesta });
  }
}

/** `/examen/responder`: guarda la respuesta y va a la pregunta anterior, la siguiente o la misma, según `va`. */
function responderLaPregunta(peticion: PeticionDePantalla, dominio: string): string {
  const { parametros } = peticion;
  const pregunta = parametros.get('pregunta');
  if (pregunta === null) {
    return RUTA_DE_HOY;
  }
  guardarLaRespuesta(peticion, dominio, pregunta);
  const n = enteroDe(parametros.get('n'));
  if (n === undefined) {
    return rutaDelExamen(dominio);
  }
  const va = parametros.get('va');
  const destino = va === 'anterior' ? n - 1 : va === 'siguiente' ? n + 1 : n;
  return rutaDelExamen(dominio, destino);
}

/** `/examen/entregar`: guarda la respuesta de la vista, si la hay, y entrega; sin examen en curso, vuelve a `/examen`. */
async function entregarElExamen(peticion: PeticionDePantalla, dominio: string): Promise<string> {
  const pregunta = peticion.parametros.get('pregunta');
  if (pregunta !== null) {
    guardarLaRespuesta(peticion, dominio, pregunta);
  }
  const entregado = await peticion.aplicacion.entregarExamenFinal({ dominio });
  return entregado.ok ? `/examen/resultado?dominio=${encodeURIComponent(dominio)}` : rutaDelExamen(dominio);
}

/**
 * La pantalla del examen final, `ruta` `/examen`:
 * - `pagina`: sin `dominio`, rechaza. Antes de nada llama a `aplicacion.corregirExamenFinalPendiente({ dominio })` (corrige con
 *   la IA un examen que se entregó solo al acabarse el tiempo, TARE-2.10); si rechaza (dominio que no existe), rechaza con su
 *   motivo. Luego `consultarExamenFinal({ dominio })`:
 *   - examen en curso (`entregado: false`): con `n` un entero de 1 al total de preguntas, `cuerpoEnCurso` (`./tare/en-curso.ts`)
 *     con `ahora` `new Date()`; sin `n` o fuera de rango, `cuerpoDeEmpezar` (`./tare/empezar.ts`), el resumen que lleva a `n=1`;
 *   - entregado y `corrigiendo`: `paginaDeCorrigiendo` (`./tare/pagina-de-corrigiendo.ts`);
 *   - entregado y corregido, o sin ningún examen (rechaza): no hay examen en curso. Si hay faltas recordadas del dispositivo
 *     y el dominio, `cuerpoDeNoCumple` con ellas; si no, y `consultarOfertaExamenFinal` dice `ofrecido`, pide el examen con
 *     `empezarExamenFinal({ dominio })` —el botón «Examen final» de Hoy es un enlace a esta ruta—: presentado, el resumen
 *     (`cuerpoDeEmpezar`); no presentado, recuerda las faltas y `cuerpoDeNoCumple`; si `empezarExamenFinal` rechaza, rechaza
 *     con su motivo. Si no se ofrece, rechaza con «El examen final aparece al dominar todos los objetivos.».
 *   Las faltas se guardan ya redactadas con `textoDeLaFalta` (`src/aplicacion/pant/pantalla-examen.ts`). Las páginas llevan
 *   `titulo` `TITULO_DEL_EXAMEN` (`./tare/pagina-de-corrigiendo.ts`) y ninguna pestaña.
 *   Las respuestas guardadas llegan en `examen.preguntas[i].respuesta`: con `n` en rango, `cuerpoEnCurso` recibe la de esa pregunta
 *   (`respuesta`) y el campo vuelve relleno. Sin `n` o fuera de rango: si ninguna pregunta tiene respuesta, el resumen
 *   (`cuerpoDeEmpezar`, que lleva a `n=1`); si alguna la tiene, la vista de la primera pregunta sin responder, y si todas la
 *   tienen, la de la última. No se guardan respuestas en memoria.
 * - `acciones['/examen/empezar']`: sin `dominio`, redirige a `/`. Borra las faltas recordadas, pide el examen con
 *   `empezarExamenFinal` y, si no se presenta, las recuerda; redirige a `/examen?dominio=<d>` (con `encodeURIComponent`).
 * - `acciones['/examen/responder']`: sin `dominio` o sin `pregunta`, redirige a `/`. Con `respuesta` no vacía, llama a
 *   `responderPreguntaDelExamen({ dominio, pregunta, respuesta })` (si rechaza, sigue); una `respuesta` vacía no se envía (no borra la guardada). Redirige a `/examen?dominio=<d>&n=<n-1>` con `va=anterior`, `n+1` con
 *   `va=siguiente`, o a `n` si no hay `va` o `n` no es un entero; sin `n`, a `/examen?dominio=<d>`.
 * - `acciones['/examen/entregar']`: sin `dominio`, redirige a `/`. Con `pregunta` y `respuesta` no vacía, la guarda como
 *   `/examen/responder` (la vista que se ve es la última que escribió la persona). Llama a `entregarExamenFinal`; si acepta,
 *   redirige a `/examen/resultado?dominio=<d>`; si rechaza (no había examen en curso), a `/examen?dominio=<d>`.
 */
export const pantalla: PantallaWeb = {
  ruta: '/examen',
  pagina: paginaDelExamen,
  acciones: {
    '/examen/empezar': accionDelDominio(empezarElExamen),
    '/examen/responder': accionDelDominio(responderLaPregunta),
    '/examen/entregar': accionDelDominio(entregarElExamen),
  },
};
