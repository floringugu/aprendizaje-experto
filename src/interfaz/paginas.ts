import { documento, escapar } from './render/documento.ts';

// Las páginas que da el servidor por sí mismo (PANT, «El servidor»): las de las pantallas están en `pantallas/`.

/**
 * La página del PC con el QR y, debajo, el mismo enlace en texto por si la cámara no lo lee. Una clave nueva
 * en cada carga (PANT-1.1). `svg` es el QR ya dibujado y no se escapa; `enlace` sí. Sin barra de pestañas: el PC
 * no es el móvil, y el tema es el del sistema.
 */
export function paginaDeEmparejamiento(svg: string, enlace: string): string {
  return documento({
    tema: 'automatico',
    // El PC no vibra: el cliente de esta página no tiene a qué responder.
    vibracion: false,
    titulo: 'Emparejar el móvil',
    cuerpo:
      '<main class="pantalla pantalla--sin-pestanas"><h1>Emparejar el móvil</h1>' +
      `<p>Lee este código con la cámara del móvil.</p>${svg}<p>${escapar(enlace)}</p></main>`,
  });
}
