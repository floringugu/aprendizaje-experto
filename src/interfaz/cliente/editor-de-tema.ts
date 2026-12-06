// La parte del editor de un tema personal (`/temas/editar`) que no necesita DOM; la enchufa `principal.ts`.

/** El campo del interruptor claro/oscuro de la vista previa: lo lee el CSS (`:has`), no el servidor, y no va en la consulta. */
export const CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA = 'modo-de-la-vista-previa';

/** Dónde pide el cliente la hoja de la vista previa y la revisión del borrador; son las rutas de `pantallas/pant-temas.ts`. */
const RUTA_DE_LA_VISTA_PREVIA = '/temas/vista-previa.css';
const RUTA_DE_LA_REVISION = '/temas/editar';

/**
 * La consulta (`a=1&b=2`, sin `?`) que describe el editor: los campos del formulario, en su orden, sin el del modo de la vista
 * previa. Con ella el cliente pide la hoja de la vista previa (`/temas/vista-previa.css?`) y la revisión (`/temas/editar?`).
 */
export function consultaDelEditor(campos: Iterable<readonly [string, string]>): string {
  const consulta = new URLSearchParams();
  for (const [nombre, valor] of campos) {
    if (nombre !== CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA) {
      consulta.append(nombre, valor);
    }
  }
  return consulta.toString();
}

/**
 * La consulta de la revisión: la del editor más el campo del modo de la vista previa, que el servidor lee para que los enlaces
 * «Usar #rrggbb» del aviso que devuelve no vuelvan a claro. Si el formulario trae el campo más de una vez, vale el último.
 */
export function consultaDeLaRevision(campos: Iterable<readonly [string, string]>): string {
  const consulta = new URLSearchParams();
  for (const [nombre, valor] of campos) {
    if (nombre === CAMPO_DEL_MODO_DE_LA_VISTA_PREVIA) {
      consulta.set(nombre, valor);
    } else {
      consulta.append(nombre, valor);
    }
  }
  return consulta.toString();
}

/** La dirección de la hoja de la vista previa para esa consulta. */
export function direccionDeLaVistaPrevia(consulta: string): string {
  return `${RUTA_DE_LA_VISTA_PREVIA}?${consulta}`;
}

/** La dirección de la página del editor con esa consulta: de ella el cliente toma la comprobación nueva. */
export function direccionDeLaRevision(consulta: string): string {
  return `${RUTA_DE_LA_REVISION}?${consulta}`;
}

/**
 * Una función que ejecuta `accion` cuando pasan `pausaMs` sin que se la llame otra vez: cada llamada reinicia la espera, así
 * que una ráfaga de cambios (arrastrar el selector de color) pide una sola vez lo que hace falta al soltar.
 */
export function aplazar(accion: () => void, pausaMs: number): () => void {
  let pendiente: ReturnType<typeof setTimeout> | undefined;
  return () => {
    clearTimeout(pendiente);
    pendiente = setTimeout(accion, pausaMs);
  };
}
