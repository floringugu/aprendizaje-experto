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

function segmentoDeTema({ tema, texto }: (typeof OPCIONES_DE_TEMA)[number], elegido: Tema): string {
  const marcado = tema === elegido ? ' checked' : '';
  return `<label class="segmento"><input type="radio" name="tema" value="${tema}"${marcado}>${texto}</label>`;
}

function bloqueDelTema(elegido: Tema): string {
  const segmentos = OPCIONES_DE_TEMA.map((opcion) => segmentoDeTema(opcion, elegido)).join('');
  return (
    '<fieldset><legend><h2 id="titulo-tema">Tema</h2></legend>' +
    `<div class="segmentos">${segmentos}</div></fieldset>` +
    '<p class="texto-suave">Automático sigue el tema del sistema.</p>'
  );
}

function bloqueDeLaVibracion(encendida: boolean): string {
  const marcado = encendida ? ' checked' : '';
  return (
    '<h2 id="titulo-vibracion">Vibración</h2>' +
    '<div class="fila"><label for="vibracion">Vibrar al comprobar una respuesta</label>' +
    `<input class="interruptor" id="vibracion" name="vibracion" type="checkbox" role="switch" value="${VIBRACION_ENCENDIDA}"${marcado}></div>` +
    '<p class="texto-suave">Un toque corto, el mismo con una respuesta correcta que con una incorrecta.</p>'
  );
}

/**
 * El `<main class="pantalla">` de Ajustes, con el `<h1>Ajustes</h1>` y un solo `<form class="bloque" method="post"
 * action="/ajustes">` con:
 * - el `fieldset` «Tema» con el control segmentado (`segmentos`, `segmento`) de `tema`: Automático, Claro y
 *   Oscuro, con `checked` en el de las preferencias, y «Automático sigue el tema del sistema.»;
 * - «Vibración»: el interruptor `vibracion` (`interruptor`, `role="switch"`, `value="si"`), con `checked` si
 *   está encendida, la etiqueta «Vibrar al comprobar una respuesta» y «Un toque corto, el mismo con una
 *   respuesta correcta que con una incorrecta.»;
 * - el botón «Guardar los ajustes» (`boton boton--ancho`) dentro de `<noscript>`: con JavaScript, el cliente envía
 *   el formulario al cambiar un control y el botón sobra.
 */
export function cuerpoDeAjustes(preferencias: Preferencias): string {
  return (
    '<main class="pantalla"><h1>Ajustes</h1>' +
    '<form class="bloque" method="post" action="/ajustes">' +
    bloqueDelTema(preferencias.tema) +
    bloqueDeLaVibracion(preferencias.vibracion) +
    '<noscript><button class="boton boton--ancho" type="submit">Guardar los ajustes</button></noscript></form></main>'
  );
}

/**
 * La pantalla Ajustes: el modelo de `abrirPantalla`, con la pestaña Ajustes marcada. Su acción `POST /ajustes`
 * llama a `cambiarPreferencias` con `tema`, solo si es uno de los tres valores, y `vibracion`, encendida si el
 * formulario trae `vibracion=si` (una casilla sin marcar no se envía), y redirige a `/ajustes`.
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
      const tema = parametros.get('tema');
      // Un tema que no es uno de los tres no cambia el tema, pero la vibración sí se guarda: el formulario es uno solo.
      aplicacion.cambiarPreferencias({
        vibracion: parametros.get('vibracion') === VIBRACION_ENCENDIDA,
        ...(esTema(tema) ? { tema } : {}),
      });
      return '/ajustes';
    },
  },
};
