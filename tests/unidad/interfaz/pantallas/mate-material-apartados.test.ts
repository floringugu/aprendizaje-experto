import { describe, expect, it, vi } from 'vitest';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { cuerpoDeMaterial, pantalla } from '../../../../src/interfaz/pantallas/mate-material.ts';
import { itemsDeLosApartados } from '../../../../src/interfaz/pantallas/material/apartados-de-material.ts';
import type { VistaDeMaterial } from '../../../../src/interfaz/pantallas/material/vista.ts';
import { conCasos, paginasDe, peticionConBorrador } from './peticion-de-prueba.ts';

// El apartado «Nombres e iconos de los objetivos» de la lista de Material (@MATE-10.9, @MATE-10.14) y la petición de los
// nombres al abrir la pantalla (@MATE-10.7). Maqueta: `docs/areas/PANT/maquetas/material-aviso-iconos.html`.

const TITULO = 'Nombres e iconos de los objetivos';
const POR_REVISAR = { titulo: TITULO, marca: 'Por revisar' };
const SIN_MARCA = { titulo: TITULO, marca: '' };
const ENLACE = '<a href="/material/nombres?dominio=ficticio">Nombres e iconos de los objetivos</a>';

const vistaCon = (resto: Partial<VistaDeMaterial>): VistaDeMaterial => ({
  dominio: 'ficticio',
  dominios: [],
  documentos: [{ documento: 'apuntes.pdf' }],
  borrador: { estado: 'ninguno' },
  ...resto,
});

describe('itemsDeLosApartados', () => {
  it('@MATE-10.9 con propuesta, el enlace a la revisión lleva la marca «Por revisar»', () => {
    expect(itemsDeLosApartados('ficticio', [POR_REVISAR])).toBe(
      `<li>${ENLACE}<span class="marca marca--aviso">Por revisar</span></li>`,
    );
  });

  it('@MATE-10.14 sin propuesta, el enlace va solo, sin marca', () => {
    expect(itemsDeLosApartados('ficticio', [SIN_MARCA])).toBe(`<li>${ENLACE}</li>`);
  });

  it('sin apartados no hay nada, y el dominio y el texto se escapan', () => {
    expect(itemsDeLosApartados('ficticio')).toBe('');
    expect(itemsDeLosApartados('a&b', [{ titulo: '<b>', marca: '"' }])).toBe(
      '<li><a href="/material/nombres?dominio=a%26b">&lt;b&gt;</a><span class="marca marca--aviso">&quot;</span></li>',
    );
  });
});

describe('cuerpoDeMaterial con apartados', () => {
  it('@MATE-10.9 va en la lista de los documentos, tras el último', () => {
    const cuerpo = cuerpoDeMaterial(vistaCon({ apartados: [POR_REVISAR] }));

    expect(cuerpo).toContain('<ul class="lista"><li><span>apuntes.pdf</span>');
    expect(cuerpo).toContain(`</form></li><li>${ENLACE}<span class="marca marca--aviso">Por revisar</span></li></ul>`);
  });

  it('@MATE-10.14 sin documentos sale en su propia lista, bajo «Aún no hay material»', () => {
    const cuerpo = cuerpoDeMaterial(vistaCon({ documentos: [], apartados: [SIN_MARCA] }));

    expect(cuerpo).toContain(`<p>Aún no hay material de este dominio.</p><ul class="lista"><li>${ENLACE}</li></ul>`);
    expect(cuerpo).not.toContain('Redactar un borrador');
  });

  it('sin apartados la lista es la de antes', () => {
    expect(cuerpoDeMaterial(vistaCon({}))).not.toContain('/material/nombres');
  });
});

describe('GET /material?dominio=<dominio>', () => {
  const { cuerpoDe } = paginasDe(pantalla);

  it('@MATE-10.9 enseña el apartado con «Por revisar» si el borrador tiene una propuesta', () => {
    const peticion = peticionConBorrador('ficticio', {
      propuestas_de_nombre: [{ objetivo: 'O1', nombre: 'Límites', icono: 'tema-general' }],
    });

    expect(cuerpoDe(peticion, 'dominio=ficticio')).toContain(
      `<li>${ENLACE}<span class="marca marca--aviso">Por revisar</span></li>`,
    );
  });

  it('@MATE-10.7 abrir Material pide a la IA los nombres del dominio, sin esperarla', () => {
    const pedir = vi.fn(() => new Promise<never>(() => undefined));
    const peticion = conCasos(peticionConBorrador('ficticio', {}), {
      documentosDeMaterial: () => aceptar([]),
      pedirNombresEIconos: pedir,
    });

    expect(cuerpoDe(peticion, 'dominio=ficticio')).toContain('Material de ficticio');
    expect(pedir).toHaveBeenCalledExactlyOnceWith({ dominio: 'ficticio' });
  });
});
