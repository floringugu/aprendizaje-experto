import { aceptar } from '../../aplicacion/comun/resultado.ts';
import type { PantallaWeb } from '../render/pantalla-web.ts';

// La Sesión de práctica (§17.6), en `/practica`. Provisional: solo la cabecera de las maquetas
// (`docs/areas/PANT/maquetas/practica-*.html`); presentar, responder, la confianza y el feedback son de la
// siguiente parte de `pant-pantallas`. No lleva barra de pestañas.

/**
 * El `<main class="pantalla pantalla--sin-pestanas">` con la `cabecera` de las maquetas: el enlace a `/`
 * «Terminar la sesión» (`boton boton--secundario boton--icono`, con `aria-label` y el icono de la maqueta) y el
 * `<h1 class="titulo-barra">Sesión de práctica</h1>`.
 */
export function cuerpoDePractica(): string {
  return (
    '<main class="pantalla pantalla--sin-pestanas"><div class="cabecera">' +
    '<a class="boton boton--secundario boton--icono" href="/" aria-label="Terminar la sesión">' +
    '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>' +
    '<h1 class="titulo-barra">Sesión de práctica</h1></div></main>'
  );
}

/** La Sesión de práctica: comprueba la puerta con `abrirPantalla` y no lleva pestaña marcada. */
export const pantalla: PantallaWeb = {
  ruta: '/practica',
  pagina: ({ aplicacion, dispositivo }) => {
    const modelo = aplicacion.abrirPantalla({ dispositivo, pantalla: 'practica' });
    // Sin pestaña: la sesión de práctica ocupa toda la pantalla (`pantalla--sin-pestanas`).
    return modelo.ok ? aceptar({ titulo: 'Sesión de práctica', cuerpo: cuerpoDePractica() }) : modelo;
  },
};
