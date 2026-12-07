import { escapar } from '../../render/documento.ts';

// El marco común de las vistas del examen final y del nivel experto (TARE, ticket `tare-examen-pantallas`, «## Diseño»):
// el `<main>` sin pestañas con su cabecera de «×». Cada vista (`src/interfaz/pantallas/tare/<vista>.ts`) arma el resto.
// Maqueta aprobada: `docs/areas/TARE/maquetas/*.html`. Todo texto del contenido va escapado con `escapar`
// (`src/interfaz/render/documento.ts`). Sin estilos en línea ni `<style>`: la CSP es `default-src 'self'`.

const ICONO_DE_LA_EQUIS =
  '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/** Adónde lleva la «×» de la cabecera y qué dice su `aria-label`. */
export interface SalidaDeLaCabecera {
  readonly href: string;
  readonly etiqueta: string;
}

/**
 * El contenido del `<body>` de una vista: `<main class="pantalla pantalla--sin-pestanas">` con, primero, la cabecera
 * `<div class="cabecera">` — `<a class="boton boton--secundario boton--icono" href="<salida.href>" aria-label="<salida.etiqueta>">`
 * con el icono de la equis (`<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`) y
 * `<h1 class="titulo-barra"><titulo></h1>` — y después `contenido`, tal cual (quien llama lo escapa). `href` y `etiqueta`
 * y `titulo` se escapan aquí con `escapar`.
 */
export function marcoDelExamen(titulo: string, salida: SalidaDeLaCabecera, contenido: string): string {
  const cabecera =
    `<div class="cabecera"><a class="boton boton--secundario boton--icono" href="${escapar(salida.href)}" ` +
    `aria-label="${escapar(salida.etiqueta)}">${ICONO_DE_LA_EQUIS}</a>` +
    `<h1 class="titulo-barra">${escapar(titulo)}</h1></div>`;
  return `<main class="pantalla pantalla--sin-pestanas">${cabecera}${contenido}</main>`;
}

/** La ruta con el dominio: `<ruta>?dominio=<d>`, con `encodeURIComponent` (`/examen` da `/examen?dominio=Micro%201`). */
export function rutaDelDominio(ruta: string, dominio: string): string {
  // El dominio puede traer espacios o `&`: `encodeURIComponent` los deja en la dirección sin romper la consulta.
  return `${ruta}?dominio=${encodeURIComponent(dominio)}`;
}

/** El campo oculto `<input type="hidden" name="dominio" value="<d>">`, con el dominio escapado. */
export function campoDelDominio(dominio: string): string {
  return `<input type="hidden" name="dominio" value="${escapar(dominio)}">`;
}
