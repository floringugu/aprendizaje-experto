import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import { esTema } from '../../aplicacion/pant/preferencias.ts';
import type { Preferencias, Tema } from '../../aplicacion/pant/preferencias.ts';
import type { PantallaWeb } from '../render/pantalla-web.ts';

// Ajustes (§17.6), en `/ajustes`: el tema y la vibración (PANT-3). Maqueta: `docs/areas/PANT/maquetas/ajustes.html`.
// El inicio de sesión de Claude Code lo añade `pant-pantallas-material`; el selector de tema base, `pant-temas`.

/** Los tres temas, en el orden del control segmentado. */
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

function bloqueDelTema(elegido: Tema): string {
  const segmentos = OPCIONES_DE_TEMA.map((opcion) => segmentoDeTema(opcion, elegido)).join('');
  return (
    abrirElFormulario('titulo-tema') +
    '<fieldset aria-describedby="ayuda-tema"><legend><h2 id="titulo-tema">Tema</h2></legend>' +
    `<div class="segmentos">${segmentos}</div></fieldset>` +
    '<p class="texto-suave" id="ayuda-tema">Automático sigue el tema del sistema.</p>' +
    cerrarElFormulario('Guardar el tema')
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

/**
 * El `<main class="pantalla">` de Ajustes, con el `<h1>Ajustes</h1>` y, como la maqueta, un formulario `<form
 * class="bloque" method="post" action="/ajustes">` por bloque, cada uno con su `aria-labelledby` al `<h2>`:
 * - «Tema» (`titulo-tema`): el `fieldset` con el control segmentado (`segmentos`, `segmento`) de `tema`:
 *   Automático, Claro y Oscuro, con `checked` en el de las preferencias, y «Automático sigue el tema del sistema.»
 *   (`ayuda-tema`), enlazado al `fieldset` con `aria-describedby`;
 * - «Vibración» (`titulo-vibracion`): un `<input type="hidden" name="vibracion" value="no">` y detrás el interruptor
 *   `vibracion` (`interruptor`, `role="switch"`, `value="si"`), con `checked` si está encendida, la etiqueta «Vibrar
 *   al comprobar una respuesta» y «Un toque corto, el mismo con una respuesta correcta que con una incorrecta.»
 *   (`ayuda-vibracion`), enlazado al interruptor con `aria-describedby`. El campo oculto hace que el formulario lleve
 *   siempre `vibracion`, también con el interruptor apagado, y la acción sepa que viene de este bloque.
 * Cada formulario acaba con su botón (`boton boton--ancho`) dentro de `<noscript>`, «Guardar el tema» y «Guardar la
 * vibración»: con JavaScript, el cliente guarda al cambiar un control y el botón sobra.
 */
export function cuerpoDeAjustes(preferencias: Preferencias): string {
  return (
    '<main class="pantalla"><h1>Ajustes</h1>' +
    bloqueDelTema(preferencias.tema) +
    bloqueDeLaVibracion(preferencias.vibracion) +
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

/**
 * La pantalla Ajustes: el modelo de `abrirPantalla`, con la pestaña Ajustes marcada. Su acción `POST /ajustes`
 * llama a `cambiarPreferencias` solo con lo que trae el formulario: `tema`, si es uno de los tres valores; la
 * vibración, si trae algún `vibracion` (el bloque de la vibración siempre lo trae), encendida si uno de ellos es
 * `si`. Redirige a `/ajustes`.
 */
export const pantalla: PantallaWeb = {
  ruta: '/ajustes',
  pagina: ({ aplicacion, dispositivo }) => {
    const modelo = aplicacion.abrirPantalla({ dispositivo, pantalla: 'ajustes' });
    if (!modelo.ok) {
      return modelo;
    }
    // `abrirPantalla` devuelve el modelo de cualquier pantalla: para `ajustes` siempre es el de Ajustes, pero el tipo no lo sabe.
    if (modelo.valor.pantalla !== 'ajustes') {
      return rechazar('La aplicación no devolvió el modelo de Ajustes.');
    }
    return aceptar({ titulo: 'Ajustes', cuerpo: cuerpoDeAjustes(modelo.valor.preferencias), pestana: 'ajustes' });
  },
  acciones: {
    '/ajustes': ({ aplicacion, parametros }) => {
      // Siempre se llama, aunque el formulario no traiga nada válido: con `{}` las preferencias se quedan como estaban.
      aplicacion.cambiarPreferencias(cambiosDelFormulario(parametros));
      return '/ajustes';
    },
  },
};
