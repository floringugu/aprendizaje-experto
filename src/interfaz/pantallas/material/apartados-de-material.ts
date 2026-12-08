import { escapar } from '../../render/documento.ts';
import type { VistaDeMaterial } from './vista.ts';
import { enlaceDeNombres } from './vista-iconos.ts';

// Los apartados de la lista de «Material» que no son un documento (MATE-10.9): hoy, el de los nombres y los iconos. Maqueta:
// `docs/areas/PANT/maquetas/material-aviso-iconos.html`.

/**
 * Un `<li>` por apartado de `apartados`: el título como enlace a la revisión de los nombres del dominio
 * (`enlaceDeNombres`, escapado) y, si tiene `marca`, `<span class="marca marca--aviso">` con ella; sin marca, solo el enlace.
 * Sin apartados, el texto vacío.
 */
export function itemsDeLosApartados(dominio: string, apartados: VistaDeMaterial['apartados'] = []): string {
  return apartados
    .map(({ titulo, marca }) => {
      const aviso = marca === '' ? '' : `<span class="marca marca--aviso">${escapar(marca)}</span>`;
      return `<li><a href="${escapar(enlaceDeNombres(dominio))}">${escapar(titulo)}</a>${aviso}</li>`;
    })
    .join('');
}
