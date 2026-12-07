import { documento, escapar } from './render/documento.ts';

// Las páginas que da el servidor por sí mismo (PANT, «El servidor»): las de las pantallas están en `pantallas/`.

/**
 * La página del PC con el QR y, debajo, el mismo enlace en texto por si la cámara no lo lee. Una clave nueva
 * en cada carga (PANT-1.1). `huella` es la de la versión de los estáticos. `svg` es el QR ya dibujado y no se escapa; `enlace` sí. Sin barra de pestañas: el PC
 * no es el móvil, y el tema es el del sistema.
 */
export function paginaDeEmparejamiento(svg: string, enlace: string, huella: string): string {
  return documento({
    huella,
    tema: 'automatico',
    // El PC no vibra: el cliente de esta página no tiene a qué responder.
    vibracion: false,
    titulo: 'Emparejar el móvil',
    cuerpo:
      '<main class="pantalla pantalla--sin-pestanas"><h1>Emparejar el móvil</h1>' +
      `<p>Lee este código con la cámara del móvil.</p>${svg}<p>${escapar(enlace)}</p></main>`,
  });
}

/**
 * La página del 403 de una pantalla pedida desde un móvil sin emparejar (maqueta `403.html`): los pasos para emparejar,
 * sin ningún dato del progreso, igual para toda pantalla. Sin barra de pestañas, y el tema es el del sistema.
 */
export function paginaSinEmparejar(huella: string): string {
  return documento({
    huella,
    tema: 'automatico',
    vibracion: false,
    titulo: 'Este dispositivo no está emparejado',
    cuerpo:
      '<main class="pantalla pantalla--sin-pestanas"><h1>Este dispositivo no está emparejado</h1>' +
      '<p>Sin emparejar no se ve ninguna pantalla.</p>' +
      '<section class="bloque bloque--melocoton" aria-labelledby="titulo-pasos"><h2 id="titulo-pasos">Pasos para emparejar</h2>' +
      '<ol class="pasos"><li>En el PC, abre el enlace que el servidor escribe en la terminal al arrancar.</li>' +
      '<li>Lee el QR de esa página con la cámara del móvil.</li></ol></section></main>',
  });
}
