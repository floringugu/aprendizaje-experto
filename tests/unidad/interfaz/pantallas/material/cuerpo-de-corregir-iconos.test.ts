import { describe, expect, it } from 'vitest';
import type { Pendiente } from '../../../../../src/aplicacion/mate/mesa.ts';
import { iconoDeObjetivo } from '../../../../../src/interfaz/iconos/icono.ts';
import { cuerpoDeCorregir } from '../../../../../src/interfaz/pantallas/material/cuerpo-de-corregir.ts';
import { valoresDeLaPieza } from '../../../../../src/interfaz/pantallas/material/formulario-de-correccion.ts';
import type { VistaDeCorregir } from '../../../../../src/interfaz/pantallas/material/vista-corregir.ts';
import { objetivo } from '../../../aplicacion/comun/revision-fabricas.ts';
import { OBJETIVO } from './piezas-del-formulario.ts';

// El nombre y el icono de un objetivo en el formulario de Corregir (@MATE-10.4, @MATE-10.5, @MATE-10.17).

const NOMBRADO: Pendiente = {
  tipo: 'objetivo',
  pieza: { ...objetivo('O1'), nombre: 'Derivadas', icono: 'derivadas' },
};
const REJILLA = {
  iconos: ['derivadas', 'limites'],
  elegido: 'derivadas',
  verTodos: true,
  longitudMaximaDelNombre: 30,
  nombresDeLosIconos: { derivadas: 'Derivadas', limites: 'Límites' },
};

function vistaDe(pendiente: Pendiente, cambios: Partial<VistaDeCorregir> = {}): VistaDeCorregir {
  return { dominio: 'dom', filtro: 'pendientes', pendiente, valores: valoresDeLaPieza(pendiente), ...cambios };
}

describe('cuerpoDeCorregir: el nombre y el icono de un objetivo', () => {
  // @MATE-10.4
  it('el nombre es un campo de hasta 30 caracteres, antes de la instrucción', () => {
    const html = cuerpoDeCorregir(vistaDe(NOMBRADO, { rejilla: REJILLA }));
    expect(html).toContain(
      '<div class="campo"><label for="nombre">Nombre</label><p class="texto-suave" id="ayuda-nombre">Hasta 30 caracteres.</p>' +
        '<input type="text" id="nombre" name="nombre" value="Derivadas" autocomplete="off" spellcheck="false" maxlength="30" aria-describedby="ayuda-nombre"></div>',
    );
    expect(html.indexOf('id="nombre"')).toBeLessThan(html.indexOf('id="texto"'));
  });

  // @MATE-10.4, @MATE-10.17
  it('el icono es un grupo de radio con los de la rejilla, el actual marcado, y «Ver todos» debajo', () => {
    const html = cuerpoDeCorregir(vistaDe(NOMBRADO, { rejilla: REJILLA, filtro: 'sin_fuente' }));
    expect(html).toContain('<fieldset><legend class="etiqueta">Icono</legend><div class="rejilla">');
    expect(html).toContain(
      `<input type="radio" name="icono" value="derivadas" checked>${iconoDeObjetivo('derivadas')}`,
    );
    expect(html).toContain('<input type="radio" name="icono" value="limites">');
    expect(html).toContain(
      '</div></fieldset><a class="boton boton--secundario boton--ancho" href="/material/iconos?dominio=dom&amp;objetivo=O1&amp;desde=corregir&amp;filtro=sin_fuente">Ver todos</a>',
    );
  });

  // @MATE-10.4
  it('sin rejilla el nombre no lleva tope ni ayuda', () => {
    const html = cuerpoDeCorregir(vistaDe(NOMBRADO));
    expect(html).toContain('<div class="campo"><label for="nombre">Nombre</label><input type="text" id="nombre"');
    expect(html).not.toContain('maxlength');
  });

  // @MATE-10.17
  it('sin «Ver todos» en la rejilla no sale el enlace', () => {
    const html = cuerpoDeCorregir(vistaDe(NOMBRADO, { rejilla: { ...REJILLA, verTodos: false } }));
    expect(html).not.toContain('Ver todos');
  });

  // @MATE-10.17
  it('sin sugeridos solo está el icono actual, y sin rejilla también', () => {
    const solo = cuerpoDeCorregir(vistaDe(NOMBRADO, { rejilla: { ...REJILLA, iconos: [] } }));
    expect(solo.match(/type="radio"/g)).toHaveLength(1);
    const sin = cuerpoDeCorregir(vistaDe(NOMBRADO));
    expect(sin.match(/type="radio"/g)).toHaveLength(1);
    expect(sin).not.toContain('Ver todos');
  });

  // @MATE-10.5
  it('un icono escrito que no está en la rejilla se añade y va marcado', () => {
    const html = cuerpoDeCorregir(
      vistaDe(NOMBRADO, { rejilla: REJILLA, valores: { ...valoresDeLaPieza(NOMBRADO), icono: 'cohete' } }),
    );
    expect(html).toContain('value="cohete" checked>');
    expect(html).not.toContain('value="derivadas" checked>');
  });

  // @MATE-10.5
  it('el rechazo del nombre sale junto al campo y el del icono, tras el grupo', () => {
    const delNombre = cuerpoDeCorregir(
      vistaDe(NOMBRADO, { rejilla: REJILLA, rechazo: { control: 'nombre', motivo: 'Falta el nombre.' } }),
    );
    expect(delNombre).toContain('<div class="campo campo--error">');
    expect(delNombre).toContain(
      '<p class="campo__error" id="error-nombre" role="alert" tabindex="-1">Falta el nombre.</p>',
    );
    expect(delNombre).toContain('aria-invalid="true" aria-describedby="error-nombre ayuda-nombre"');
    const delIcono = cuerpoDeCorregir(
      vistaDe(NOMBRADO, { rejilla: REJILLA, rechazo: { control: 'icono', motivo: 'No está en el catálogo.' } }),
    );
    expect(delIcono).toContain(
      '</fieldset><p class="campo__error" id="error-icono" role="alert" tabindex="-1">No está en el catálogo.</p>',
    );
  });

  // @MATE-10.4
  it('un objetivo de un borrador viejo no tiene nombre ni icono en el formulario', () => {
    const html = cuerpoDeCorregir(vistaDe(OBJETIVO));
    expect(html).not.toContain('id="nombre"');
    expect(html).not.toContain('type="radio"');
  });
});
