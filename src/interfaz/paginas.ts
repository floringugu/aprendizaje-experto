import { rutaDeEstatico } from './estaticos.ts';
import { documento, escapar, NOMBRE_COMERCIAL } from './render/documento.ts';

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

/**
 * El manifiesto de la app instalable (`GET /manifest.webmanifest`), como JSON: `name` y `short_name` `NOMBRE_COMERCIAL`,
 * `lang` `es`, `id`, `start_url` y `scope` `/`, `display: "fullscreen"` (sin ninguna barra; decisión 2, y por eso D-PANT-7 no
 * cambia), `background_color` `#f6f1e7` (el papel de Base claro) y `theme_color` `#014ec4` (el acento de Base, el mismo del
 * icono), e `icons`: los PNG de 192 y 512 px (`/app/icono-192.png`, `/app/icono-512.png` de `publico/`, por `rutaDeEstatico`
 * con la `huella` para que el navegador los guarde un año), cada tamaño dos veces, con `purpose` `any` y `maskable` (el
 * símbolo cabe en el 80 % central). No lleva nada del progreso.
 */
export function manifiesto(huella: string): string {
  return JSON.stringify({
    name: NOMBRE_COMERCIAL,
    short_name: NOMBRE_COMERCIAL,
    lang: 'es',
    // `id` fija la identidad de la app aunque cambie el `start_url`; ambos y el `scope` son la raíz.
    id: RAIZ_DE_LA_APP,
    start_url: RAIZ_DE_LA_APP,
    scope: RAIZ_DE_LA_APP,
    display: 'fullscreen',
    background_color: COLOR_DE_FONDO,
    theme_color: COLOR_DE_ACENTO,
    icons: ICONOS_DE_LA_APP.flatMap((icono) => PROPOSITOS.map((purpose) => iconoDelManifiesto(huella, icono, purpose))),
  });
}

/** La raíz: el `id`, el `start_url` y el `scope` del manifiesto. */
const RAIZ_DE_LA_APP = '/';

/** El papel de Base claro y el acento de Base (el color del icono): `background_color` y `theme_color`. */
const COLOR_DE_FONDO = '#f6f1e7';
const COLOR_DE_ACENTO = '#014ec4';

/** Los PNG del icono: su ruta dentro de `publico/` y su lado en píxeles, como texto (`sizes` es `<ancho>x<alto>`). */
const ICONOS_DE_LA_APP: readonly { readonly ruta: string; readonly lado: string }[] = [
  { ruta: '/app/icono-192.png', lado: '192' },
  { ruta: '/app/icono-512.png', lado: '512' },
];

/** Cada tamaño sale dos veces: `any` (se usa tal cual) y `maskable` (el sistema lo recorta; el símbolo cabe en el centro). */
const PROPOSITOS = ['any', 'maskable'] as const;

function iconoDelManifiesto(
  huella: string,
  { ruta, lado }: (typeof ICONOS_DE_LA_APP)[number],
  purpose: (typeof PROPOSITOS)[number],
): object {
  return { src: rutaDeEstatico(huella, ruta), sizes: `${lado}x${lado}`, type: 'image/png', purpose };
}
