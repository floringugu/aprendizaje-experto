import { pantalla } from '../../../../src/interfaz/pantallas/mate-material.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { cuerpoDelDominio } from './peticion-de-prueba.ts';

// Lo que dicen los tests de redactar un borrador del aviso de Material (mate-material-redactar y mate-material-trozos).

/** El `#aviso-del-borrador` de `GET /material?dominio=<dominio>`: lo que hay entre la cabecera y el bloque del material. */
export function avisoDe(peticion: PeticionDePantalla, dominio: string): string {
  const [, resto = ''] = cuerpoDelDominio(pantalla, peticion, dominio).split('<h1>Material</h1>');
  return resto.split('<section class="bloque" aria-labelledby="titulo-material">')[0] ?? '';
}

/** El aviso vacío: el contenedor siempre existe y es una región viva, aunque no haya nada que decir. */
export const AVISO_VACIO = '<div id="aviso-del-borrador" role="status"></div>';

/** Cede el turno hasta que se hayan atendido todas las promesas que ya están resueltas. */
export const esperar = (): Promise<void> => new Promise((resolver) => setTimeout(resolver));
