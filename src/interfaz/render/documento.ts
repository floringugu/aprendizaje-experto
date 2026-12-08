import type { Tema } from '../../aplicacion/pant/preferencias.ts';
import type { TemaVisible } from '../../aplicacion/pant/temas.ts';
import { rutaDeEstatico } from '../estaticos.ts';
import { paletaDelTema, RUTA_DE_LA_HOJA_DEL_TEMA } from './hoja-de-tema.ts';

// Las piezas comunes de las páginas (PANT, «Una pantalla por fichero»): el documento y la barra de pestañas,
// con las clases del CSS de `src/interfaz/publico/estilo/`, copiado de las maquetas.

/** El nombre comercial, siempre así escrito (`pant-pantalla-completa`, decisión 4): el título de cada página y el `name` del manifiesto. */
export const NOMBRE_COMERCIAL = 'Periciapp';

/** La ruta del manifiesto de la app instalable; la sirve el servidor sin emparejar y cada página la enlaza. */
export const RUTA_DEL_MANIFIESTO = '/manifest.webmanifest';

/** Las tres pestañas de la barra (§17.6). */
export type Pestana = 'hoy' | 'material' | 'ajustes';

/** El texto con `&`, `<`, `>`, `"` y `'` escapados, para el cuerpo y los atributos. */
export function escapar(texto: string): string {
  // `&` el primero: si no, volvería a escapar el `&` de las entidades que van poniendo los demás.
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Los iconos de las maquetas (`hoy.html`): el sol, la hoja con líneas y los deslizadores. Son decorativos. */
const ICONOS: Readonly<Record<Pestana, string>> = {
  hoy:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/>' +
    '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  material:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/>' +
    '<path d="M14 3v4h4M10 12h5M10 16h5"/></svg>',
  ajustes:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/>' +
    '<circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
};

/** Las pestañas, en el orden de la barra. */
const PESTANAS: readonly { readonly pestana: Pestana; readonly ruta: string; readonly texto: string }[] = [
  { pestana: 'hoy', ruta: '/', texto: 'Hoy' },
  { pestana: 'material', ruta: '/material', texto: 'Material' },
  { pestana: 'ajustes', ruta: '/ajustes', texto: 'Ajustes' },
];

interface PartesDelDocumento {
  /** La huella de la versión (`huellaDeLosEstaticos`): con ella el documento arma las rutas del CSS y del código (`rutaDeEstatico`). */
  readonly huella: string;
  /** El modo: automático, claro u oscuro (`data-tema`). */
  readonly tema: Tema;
  /** El tema de colores elegido en Ajustes: da `data-paleta` y, si es personal, la hoja `/tema.css` (PANT-4). Sin él, Base: la página del PC no lo usa. */
  readonly temaElegido?: TemaVisible | undefined;
  /** Sin escapar: lo escapa `documento`. */
  readonly titulo: string;
  /** HTML ya armado; no se escapa. */
  readonly cuerpo: string;
  readonly pestana?: Pestana | undefined;
  /** La vibración de Ajustes: el cliente la lee de `data-vibracion` en `<html>` para vibrar al comprobar (§17.4). */
  readonly vibracion: boolean;
}

/** ` data-paleta="…"` (con el espacio delante) si el tema elegido no es Base; si no, nada. */
function atributoDeLaPaleta(tema: TemaVisible | undefined): string {
  const paleta = tema === undefined ? undefined : paletaDelTema(tema);
  return paleta === undefined ? '' : ` data-paleta="${escapar(paleta)}"`;
}

/** El enlace a la hoja de colores, solo con un tema personal: uno de fábrica sale del CSS común. */
function enlaceDeLaHojaDelTema(tema: TemaVisible | undefined): string {
  return tema?.personal === true ? `<link rel="stylesheet" href="${RUTA_DE_LA_HOJA_DEL_TEMA}">` : '';
}

/**
 * La página completa, en español: `<html lang="es" data-tema="…" data-vibracion="si|no">` (PANT-3.2, §17.4),
 * `viewport` con `viewport-fit=cover`, `<title>` (`<título> · Periciapp`, con `NOMBRE_COMERCIAL`; el título se escapa),
 * `<link rel="manifest" href="/manifest.webmanifest">` (`RUTA_DEL_MANIFIESTO`, sin versión: la huella va dentro del manifiesto), la hoja `/estilo/estilo.css`, `/hoja-dialogo.css`, el módulo del cliente
 * (`<script type="module" src="/cliente/principal.ts">`) y el cuerpo. Las tres rutas salen de `rutaDeEstatico(huella, …)`
 * (`/v/<huella>/estilo/estilo.css`…): la página no escribe ninguna sin la versión. Con `pestana`, detrás del cuerpo va la barra
 * de pestañas (`barraDePestanas`).
 *
 * El tema elegido (`temaElegido`): con `paletaDelTema` distinto de `undefined`, `<html … data-paleta="…">` (después de
 * `data-tema`; Base no lleva atributo). Si el tema es personal, `<link rel="stylesheet" href="/tema.css">`
 * (`RUTA_DE_LA_HOJA_DEL_TEMA`) justo detrás de la hoja de estilo, antes de la de los diálogos. Esa hoja no lleva versión: son los colores personales
 * y va con `no-store`.
 */
export function documento(partes: PartesDelDocumento): string {
  const barra = partes.pestana === undefined ? '' : barraDePestanas(partes.pestana);
  return (
    '<!doctype html>' +
    `<html lang="es" data-tema="${escapar(partes.tema)}"${atributoDeLaPaleta(partes.temaElegido)} data-vibracion="${partes.vibracion ? 'si' : 'no'}"><head><meta charset="utf-8">` +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
    `<title>${escapar(partes.titulo)} · ${NOMBRE_COMERCIAL}</title><link rel="manifest" href="${RUTA_DEL_MANIFIESTO}">` +
    `<link rel="stylesheet" href="${rutaDeEstatico(partes.huella, '/estilo/estilo.css')}">${enlaceDeLaHojaDelTema(partes.temaElegido)}` +
    // La hoja de la fuente como `<dialog>` y el diagrama como `<img>`: lo que la hoja de las maquetas no tiene.
    `<link rel="stylesheet" href="${rutaDeEstatico(partes.huella, '/hoja-dialogo.css')}">` +
    // Un módulo se carga diferido: no bloquea el pintado, y el cliente (§17.4) lee `data-vibracion` ya con el DOM listo.
    `<script type="module" src="${rutaDeEstatico(partes.huella, '/cliente/principal.ts')}"></script></head>` +
    `<body>${partes.cuerpo}${barra}</body></html>`
  );
}

/**
 * La barra Hoy · Material · Ajustes de las maquetas (`<nav class="pestanas" aria-label="Pantallas">`): un enlace
 * `.pestana` a `/`, `/material` y `/ajustes`, cada uno con el icono de las maquetas (`aria-hidden`), y
 * `aria-current="page"` en la marcada.
 */
export function barraDePestanas(marcada: Pestana): string {
  const enlaces = PESTANAS.map(({ pestana, ruta, texto }) => {
    // `aria-current="page"` es lo que le dice a un lector de pantalla (y al CSS) cuál es la pestaña abierta.
    const actual = pestana === marcada ? ' aria-current="page"' : '';
    return `<a class="pestana" href="${ruta}"${actual}>${ICONOS[pestana]}${texto}</a>`;
  });
  return `<nav class="pestanas" aria-label="Pantallas">${enlaces.join('')}</nav>`;
}
