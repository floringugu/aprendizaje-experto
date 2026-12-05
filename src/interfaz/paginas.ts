import type { ModeloDePantalla } from '../aplicacion/pant/pantallas.ts';
import type { Preferencias } from '../aplicacion/pant/preferencias.ts';

// Las páginas que da el servidor por sí mismo (PANT, «El servidor»).

const TITULOS: Readonly<Record<ModeloDePantalla['pantalla'], string>> = {
  hoy: 'Hoy',
  practica: 'Sesión de práctica',
  ajustes: 'Ajustes',
};

function escapar(texto: string): string {
  return texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function pagina(tema: string, titulo: string, cuerpo: string): string {
  return (
    '<!doctype html>' +
    `<html lang="es" data-tema="${escapar(tema)}"><head><meta charset="utf-8">` +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    `<title>${escapar(titulo)}</title></head><body>${cuerpo}</body></html>`
  );
}

/**
 * La página del PC con el QR y, debajo, el mismo enlace en texto por si la cámara no lo lee. Una clave nueva
 * en cada carga (PANT-1.1). `svg` es el QR ya dibujado y no se escapa; `enlace` sí.
 */
export function paginaDeEmparejamiento(svg: string, enlace: string): string {
  return pagina(
    'automatico',
    'Emparejar el móvil',
    `<main><h1>Emparejar el móvil</h1><p>Lee este código con la cámara del móvil.</p>${svg}` +
      `<p>${escapar(enlace)}</p></main>`,
  );
}

/**
 * La página de una pantalla con solo su título, hasta que `pant-pantallas` ponga las de verdad. Ya lleva el
 * tema de las preferencias en `<html data-tema="…">` (PANT-3.2).
 */
export function paginaProvisional(modelo: ModeloDePantalla, preferencias: Preferencias): string {
  const titulo = TITULOS[modelo.pantalla];
  return pagina(preferencias.tema, titulo, `<main><h1>${escapar(titulo)}</h1></main>`);
}
