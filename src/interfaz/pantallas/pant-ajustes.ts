import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import { esTema } from '../../aplicacion/pant/preferencias.ts';
import type { Preferencias, Tema } from '../../aplicacion/pant/preferencias.ts';
import { cuerpoDelBloqueDelAviso } from '../render/bloque-del-aviso.ts';
import { hojaDelTema, RUTA_DE_LA_HOJA_DEL_TEMA } from '../render/hoja-de-tema.ts';
import type { PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import {
  RUTA_DE_CANCELAR_SESION,
  RUTA_DE_ENVIAR_CODIGO,
  RUTA_DE_INICIAR_SESION,
  cuerpoDelBloqueClaudeCode,
} from './ajustes/bloque-claude-code.ts';
import type { VistaDeClaudeCode } from './ajustes/bloque-claude-code.ts';
import { borrarElTema, exportarElTema, importarElTema, renombrarElTema } from './ajustes/acciones-de-temas.ts';
import {
  cuerpoDelBloqueDeMisTemas,
  RUTA_DE_BORRAR_TEMA,
  RUTA_DE_EXPORTAR_TEMA,
  RUTA_DE_IMPORTAR_TEMA,
  RUTA_DE_RENOMBRAR_TEMA,
} from './ajustes/bloque-de-mis-temas.ts';
import type { VistaDeMisTemas } from './ajustes/bloque-de-mis-temas.ts';
import { CAMPO_DEL_TEMA_ELEGIDO, cuerpoDelBloqueDelTema, RUTA_DE_ELEGIR_TEMA } from './ajustes/bloque-del-tema.ts';
import { tomarElRechazoDeTemas } from './temas/rechazo-de-temas.ts';
import {
  apuntarElRechazoDelCodigo,
  quitarElRechazoDelCodigo,
  rechazoDelCodigoDe,
} from './ajustes/rechazo-del-codigo.ts';

// Ajustes (§17.6), en `/ajustes`: el tema (PANT-4), el modo y la vibración (PANT-3). Maqueta: `docs/areas/PANT/maquetas/ajustes.html`.
// El bloque de Claude Code es de `pant-pantallas-material` (`ajustes/bloque-claude-code.ts`); el del tema, `ajustes/bloque-del-tema.ts`.

/** Los tres modos, en el orden del control segmentado. */
const OPCIONES_DE_TEMA: readonly { readonly tema: Tema; readonly texto: string }[] = [
  { tema: 'automatico', texto: 'Automático' },
  { tema: 'claro', texto: 'Claro' },
  { tema: 'oscuro', texto: 'Oscuro' },
];

/** Lo que manda el interruptor de vibración cuando está encendido: una casilla sin marcar no se envía. */
const VIBRACION_ENCENDIDA = 'si';

/** Lo que manda el campo oculto que va delante del interruptor, que sí se envía siempre. */
const VIBRACION_APAGADA = 'no';

function segmentoDeTema({ tema, texto }: (typeof OPCIONES_DE_TEMA)[number], elegido: Tema): string {
  const marcado = tema === elegido ? ' checked' : '';
  return `<label class="segmento"><input type="radio" name="tema" value="${tema}"${marcado}>${texto}</label>`;
}

/** Abre el formulario de un bloque: uno por bloque, como la maqueta, con su título como nombre accesible. */
function abrirElFormulario(idDelTitulo: string): string {
  return `<form class="bloque" method="post" action="/ajustes" aria-labelledby="${idDelTitulo}">`;
}

/**
 * Cierra el formulario con su botón de guardar. Va en `<noscript>`: con JavaScript, el cliente guarda al cambiar un
 * control y el botón sobra; sin JavaScript, es la única manera de enviar el formulario.
 */
function cerrarElFormulario(textoDelBoton: string): string {
  return `<noscript><button class="boton boton--ancho" type="submit">${textoDelBoton}</button></noscript></form>`;
}

function bloqueDelModo(elegido: Tema): string {
  const segmentos = OPCIONES_DE_TEMA.map((opcion) => segmentoDeTema(opcion, elegido)).join('');
  return (
    abrirElFormulario('titulo-modo') +
    '<fieldset aria-describedby="ayuda-modo"><legend><h2 id="titulo-modo">Modo</h2></legend>' +
    `<div class="segmentos">${segmentos}</div></fieldset>` +
    '<p class="texto-suave" id="ayuda-modo">Automático sigue el modo del sistema.</p>' +
    cerrarElFormulario('Guardar el modo')
  );
}

/**
 * El campo oculto va delante del interruptor: con el interruptor apagado el navegador no envía la casilla, y sin él el
 * formulario no llevaría ningún `vibracion` y la acción no sabría que viene de este bloque. Con el interruptor
 * encendido se envían los dos (`vibracion=no&vibracion=si`) y la acción se queda con el `si`.
 */
function bloqueDeLaVibracion(encendida: boolean): string {
  const marcado = encendida ? ' checked' : '';
  return (
    abrirElFormulario('titulo-vibracion') +
    '<h2 id="titulo-vibracion">Vibración</h2>' +
    `<input type="hidden" name="vibracion" value="${VIBRACION_APAGADA}">` +
    '<div class="fila"><label for="vibracion">Vibrar al comprobar una respuesta</label>' +
    `<input class="interruptor" id="vibracion" name="vibracion" type="checkbox" role="switch" value="${VIBRACION_ENCENDIDA}" aria-describedby="ayuda-vibracion"${marcado}></div>` +
    '<p class="texto-suave" id="ayuda-vibracion">Un toque corto, el mismo con una respuesta correcta que con una incorrecta.</p>' +
    cerrarElFormulario('Guardar la vibración')
  );
}

/** Los dos últimos bloques de Ajustes: el de Claude Code y el apartado «Qué es esta aplicación» (PANT-9.5). */
interface DetrasDelModo {
  readonly claudeCode: VistaDeClaudeCode;
  readonly queEsEstaAplicacion: string;
}

/**
 * El `<main class="pantalla">` de Ajustes, con el `<h1>Ajustes</h1>` y, como la maqueta, un formulario `<form
 * class="bloque" method="post" action="/ajustes">` por bloque, cada uno con su `aria-labelledby` al `<h2>`:
 * - «Tema»: `cuerpoDelBloqueDelTema(temas.selector)`, el primero; su formulario envía a `RUTA_DE_ELEGIR_TEMA`;
 * - «Mis temas»: `cuerpoDelBloqueDeMisTemas(temas)`, detrás del selector: crear, editar, exportar, renombrar, borrar e importar;
 * - «Modo» (`titulo-modo`, antes «Tema»): el `fieldset` con el control segmentado (`segmentos`, `segmento`) de `tema`:
 *   Automático, Claro y Oscuro, con `checked` en el de las preferencias, y «Automático sigue el modo del sistema.»
 *   (`ayuda-modo`), enlazado al `fieldset` con `aria-describedby`;
 * - «Vibración» (`titulo-vibracion`): un `<input type="hidden" name="vibracion" value="no">` y detrás el interruptor
 *   `vibracion` (`interruptor`, `role="switch"`, `value="si"`), con `checked` si está encendida, la etiqueta «Vibrar
 *   al comprobar una respuesta» y «Un toque corto, el mismo con una respuesta correcta que con una incorrecta.»
 *   (`ayuda-vibracion`), enlazado al interruptor con `aria-describedby`. El campo oculto hace que el formulario lleve
 *   siempre `vibracion`, también con el interruptor apagado, y la acción sepa que viene de este bloque.
 * Los formularios del modo y de la vibración acaban con su botón (`boton boton--ancho`) dentro de `<noscript>`, «Guardar el modo» y «Guardar la
 * vibración»: con JavaScript, el cliente guarda al cambiar un control y el botón sobra.
 * Detrás de los dos va `cuerpoDelBloqueClaudeCode(detras.claudeCode)`, su propio bloque, y al final, justo antes de `</main>`,
 * `cuerpoDelBloqueDelAviso(detras.queEsEstaAplicacion)`: «Qué es esta aplicación», siempre, sin formulario ni botón (PANT-9.5).
 */
export function cuerpoDeAjustes(preferencias: Preferencias, temas: VistaDeMisTemas, detras: DetrasDelModo): string {
  return (
    '<main class="pantalla"><h1>Ajustes</h1>' +
    cuerpoDelBloqueDelTema(temas.selector) +
    cuerpoDelBloqueDeMisTemas(temas) +
    bloqueDelModo(preferencias.tema) +
    bloqueDeLaVibracion(preferencias.vibracion) +
    cuerpoDelBloqueClaudeCode(detras.claudeCode) +
    cuerpoDelBloqueDelAviso(detras.queEsEstaAplicacion) +
    '</main>'
  );
}

/**
 * Lo que cambia el formulario, solo lo que trae. Hay un formulario por bloque y cada uno envía sus campos: el del tema
 * trae `tema`; el de la vibración, `vibracion` (siempre, por el campo oculto), encendida si alguno de sus valores es `si`.
 * Un tema que no es uno de los tres no cambia nada, y un formulario sin nada válido da `{}`.
 */
function cambiosDelFormulario(parametros: URLSearchParams): Partial<Preferencias> {
  const tema = parametros.get('tema');
  const vibracion = parametros.getAll('vibracion');
  return {
    ...(esTema(tema) ? { tema } : {}),
    ...(vibracion.length > 0 ? { vibracion: vibracion.includes(VIBRACION_ENCENDIDA) } : {}),
  };
}

/** Elige el tema del selector: `elegirTema` con el campo `CAMPO_DEL_TEMA_ELEGIDO` (vacío si falta) y vuelve a `/ajustes`; un tema que no existe no cambia nada. */
function elegirElTema({ aplicacion, parametros }: PeticionDePantalla): string {
  aplicacion.elegirTema({ nombre: parametros.get(CAMPO_DEL_TEMA_ELEGIDO) ?? '' });
  return '/ajustes';
}

/** Lo que pide el bloque de Claude Code a la aplicación; si cualquiera de las dos consultas rechaza, ese rechazo. */
async function leerClaudeCode(aplicacion: Aplicacion): Promise<Resultado<VistaDeClaudeCode>> {
  const ajustes = await aplicacion.consultarAjustes();
  if (!ajustes.ok) {
    return ajustes;
  }
  const inicio = await aplicacion.consultarInicioSesion();
  if (!inicio.ok) {
    return inicio;
  }
  const rechazoDelCodigo = rechazoDelCodigoDe(aplicacion);
  return aceptar({
    sesionIniciada: ajustes.valor.sesionClaudeCode,
    inicio: inicio.valor,
    ...(rechazoDelCodigo === undefined ? {} : { rechazoDelCodigo }),
  });
}

/** Inicia el inicio de sesión. Un inicio nuevo no arrastra el rechazo del anterior; la aplicación no rechaza este caso. */
async function iniciarSesion({ aplicacion }: PeticionDePantalla): Promise<string> {
  await aplicacion.iniciarSesionClaudeCode();
  quitarElRechazoDelCodigo(aplicacion);
  return '/ajustes';
}

/**
 * Envía el código tal cual. Solo el motivo del rechazo del campo `codigo` se apunta y lleva a `#error-codigo`, para que
 * el foco vaya al mensaje; el código no se guarda ni se registra (MATE-8.6).
 */
async function enviarElCodigo({ aplicacion, parametros }: PeticionDePantalla): Promise<string> {
  const resultado = await aplicacion.enviarCodigo({ codigo: parametros.get('codigo') ?? '' });
  if (resultado.ok) {
    quitarElRechazoDelCodigo(aplicacion);
    return '/ajustes';
  }
  if (resultado.campo === 'codigo') {
    apuntarElRechazoDelCodigo(aplicacion, resultado.motivo);
    return '/ajustes#error-codigo';
  }
  return '/ajustes';
}

async function cancelarLaSesion({ aplicacion }: PeticionDePantalla): Promise<string> {
  await aplicacion.cancelarInicioSesion();
  quitarElRechazoDelCodigo(aplicacion);
  return '/ajustes';
}

/**
 * La pantalla Ajustes: el modelo de `abrirPantalla`, con la pestaña Ajustes marcada. Su acción `POST /ajustes`
 * llama a `cambiarPreferencias` solo con lo que trae el formulario: `tema`, si es uno de los tres valores; la
 * vibración, si trae algún `vibracion` (el bloque de la vibración siempre lo trae), encendida si uno de ellos es
 * `si`. Redirige a `/ajustes`.
 *
 * La página espera a la aplicación (`pagina` devuelve una promesa): además del modelo de `abrirPantalla`, pide
 * `consultarAjustes` (si hay sesión de Claude Code) y `consultarInicioSesion` (lo que pide el inicio en marcha); si
 * cualquiera de las dos rechaza, la página es un 404 como con el modelo. Con el inicio en marcha, el bloque sondea.
 * Pasa a `cuerpoDeAjustes` el `queEsEstaAplicacion` del modelo, para el apartado del aviso, y el motivo apuntado del último código rechazado (`rechazoDelCodigoDe`).
 *
 * Una acción del tema y una hoja: `RUTA_DE_ELEGIR_TEMA` (`elegirElTema`) redirige a `/ajustes`, y el recurso
 * `RUTA_DE_LA_HOJA_DEL_TEMA` (`/tema.css`, `text/css; charset=utf-8`) da `hojaDelTema(consultarTemaElegido())`: la de los
 * colores del tema personal elegido, o vacía si es de fábrica. Lo enlaza `documento` en todas las páginas.
 *
 * Los temas personales: tres acciones que redirigen (`acciones-de-temas.ts`) —`RUTA_DE_RENOMBRAR_TEMA`, `RUTA_DE_BORRAR_TEMA` y
 * `RUTA_DE_IMPORTAR_TEMA`— y el recurso `RUTA_DE_EXPORTAR_TEMA`. La página toma el rechazo que dejaron (`tomarElRechazoDeTemas`) y se lo pasa a
 * `cuerpoDeAjustes` con el selector.
 *
 * Tres acciones de Claude Code, cada una redirige a `/ajustes`:
 * - `RUTA_DE_INICIAR_SESION`: `iniciarSesionClaudeCode`, y quita el rechazo del código apuntado;
 * - `RUTA_DE_ENVIAR_CODIGO`: `enviarCodigo({ codigo })` con el campo `codigo` del formulario (vacío si falta). Si la
 *   aplicación rechaza con `campo` `codigo`, apunta su motivo y redirige a `/ajustes#error-codigo`; si acepta, quita el
 *   motivo apuntado. Cualquier otro rechazo no apunta nada. El código no se guarda ni se registra en ningún sitio;
 * - `RUTA_DE_CANCELAR_SESION`: `cancelarInicioSesion`, y quita el rechazo apuntado.
 */
export const pantalla: PantallaWeb = {
  ruta: '/ajustes',
  pagina: async ({ aplicacion, dispositivo }) => {
    const modelo = aplicacion.abrirPantalla({ dispositivo, pantalla: 'ajustes' });
    if (!modelo.ok) {
      return modelo;
    }
    // `abrirPantalla` devuelve el modelo de cualquier pantalla: para `ajustes` siempre es el de Ajustes, pero el tipo no lo sabe.
    if (modelo.valor.pantalla !== 'ajustes') {
      return rechazar('La aplicación no devolvió el modelo de Ajustes.');
    }
    const claudeCode = await leerClaudeCode(aplicacion);
    if (!claudeCode.ok) {
      return claudeCode;
    }
    return aceptar({
      titulo: 'Ajustes',
      cuerpo: cuerpoDeAjustes(
        modelo.valor.preferencias,
        { selector: modelo.valor.selectorDeTema, rechazo: tomarElRechazoDeTemas(aplicacion) },
        { claudeCode: claudeCode.valor, queEsEstaAplicacion: modelo.valor.queEsEstaAplicacion },
      ),
      pestana: 'ajustes',
    });
  },
  acciones: {
    '/ajustes': ({ aplicacion, parametros }) => {
      // Siempre se llama, aunque el formulario no traiga nada válido: con `{}` las preferencias se quedan como estaban.
      aplicacion.cambiarPreferencias(cambiosDelFormulario(parametros));
      return '/ajustes';
    },
    [RUTA_DE_ELEGIR_TEMA]: elegirElTema,
    [RUTA_DE_RENOMBRAR_TEMA]: renombrarElTema,
    [RUTA_DE_BORRAR_TEMA]: borrarElTema,
    [RUTA_DE_IMPORTAR_TEMA]: importarElTema,
    [RUTA_DE_INICIAR_SESION]: iniciarSesion,
    [RUTA_DE_ENVIAR_CODIGO]: enviarElCodigo,
    [RUTA_DE_CANCELAR_SESION]: cancelarLaSesion,
  },
  recursos: {
    [RUTA_DE_EXPORTAR_TEMA]: exportarElTema,
    [RUTA_DE_LA_HOJA_DEL_TEMA]: ({ aplicacion }) =>
      aceptar({ tipo: 'text/css; charset=utf-8', cuerpo: hojaDelTema(aplicacion.consultarTemaElegido()) }),
  },
};
