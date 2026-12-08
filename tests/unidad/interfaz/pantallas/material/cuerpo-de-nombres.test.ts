import { describe, expect, it } from 'vitest';
import { cuerpoDeNombres } from '../../../../../src/interfaz/pantallas/material/cuerpo-de-nombres.ts';
import type { VistaDeNombres } from '../../../../../src/interfaz/pantallas/material/cuerpo-de-nombres.ts';
import { rejillaDeIconos } from '../../../../../src/interfaz/pantallas/material/rejilla-de-iconos.ts';
import type { PropuestaDeNombre } from '../../../../../src/aplicacion/mate/nombres-e-iconos-tipos.ts';
import { iconoDeObjetivo } from '../../../../../src/interfaz/iconos/icono.ts';

// El cuerpo de la revisión «Nombres e iconos» (@MATE-10.11, @MATE-10.14 y @MATE-10.17): el HTML que pinta `mate-nombres.ts`,
// sin la aplicación.

const NOMBRES = { i1: 'Uno', i2: 'Dos', i3: 'Tres', 'tema-general': 'Tema general' };

const MARCA = 'Propuesto por la IA';

/** Tres objetivos: dos con propuesta de la IA y el tercero sin nombre y sin marca. */
const FILA_1: PropuestaDeNombre = {
  objetivo: 'O1',
  instruccion: 'Instrucción de O1',
  marca: MARCA,
  nombre: 'Fracciones',
  icono: 'i1',
  rejilla: ['i1', 'i2'],
};
const FILA_2: PropuestaDeNombre = {
  objetivo: 'O2',
  instruccion: 'Instrucción de O2',
  marca: MARCA,
  nombre: 'Límites',
  icono: 'i2',
  rejilla: ['i2', 'i3'],
};
const FILA_3: PropuestaDeNombre = {
  objetivo: 'O3',
  instruccion: 'Instrucción de O3',
  marca: '',
  nombre: '',
  icono: '',
  rejilla: [],
};
const PROPUESTAS = [FILA_1, FILA_2, FILA_3];

const VISTA: VistaDeNombres = {
  dominio: 'mate',
  propuestas: PROPUESTAS,
  abierta: 0,
  fila: {
    nombre: 'Fracciones',
    icono: 'i1',
    rejilla: {
      iconos: ['i1', 'i2'],
      elegido: 'i1',
      verTodos: true,
      nombresDeLosIconos: NOMBRES,
      longitudMaximaDelNombre: 30,
    },
  },
  nombresDeLosIconos: NOMBRES,
};

/** El cuerpo de la vista de prueba con estos cambios. */
const cuerpoCon = (cambios: Partial<VistaDeNombres>): string => cuerpoDeNombres({ ...VISTA, ...cambios });

/** La vista de prueba con la fila abierta con estos cambios. */
const cuerpoConFila = (cambios: Partial<VistaDeNombres['fila']>): string =>
  cuerpoCon({ fila: { ...VISTA.fila, ...cambios } });

/** La vista con la tercera fila (sin nombre ni marca) abierta, con el catálogo entero en vez de sugeridos. */
const SIN_SUGERIDOS: VistaDeNombres = {
  ...VISTA,
  abierta: 2,
  fila: {
    nombre: '',
    icono: '',
    rejilla: { iconos: [], elegido: '', verTodos: true, nombresDeLosIconos: NOMBRES, longitudMaximaDelNombre: 30 },
    catalogo: {
      elegido: '',
      ambitos: [
        { ambito: 'Ámbito A', iconos: ['i1', 'i2'] },
        { ambito: 'Tema general', iconos: ['tema-general'] },
      ],
      nombresDeLosIconos: NOMBRES,
    },
  },
};

describe('cuerpoDeNombres', () => {
  // @MATE-10.11
  it('abre con el enlace de volver, el título y la frase de la IA si alguna fila lleva marca', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo.startsWith('<main class="pantalla"><a class="boton boton--secundario boton--volver" ')).toBe(true);
    expect(cuerpo).toContain('href="/material?dominio=mate"');
    expect(cuerpo).toContain('<svg class="icono"');
    expect(cuerpo).toContain('Volver a Material</a>');
    expect(cuerpo).toContain('<h1>Nombres e iconos</h1>');
    expect(cuerpo).toContain(
      '<p class="texto-suave">La IA propone un nombre corto y un icono para cada objetivo: cámbialos si quieres. Mientras no los apruebes, «Progreso» enseña los propuestos.</p>',
    );
    expect(cuerpo).not.toContain('Escribe un nombre corto');
  });

  // @MATE-10.14
  it('sin ninguna marca, la frase pide escribir el nombre y elegir el icono', () => {
    const sinMarca = PROPUESTAS.map((fila) => ({ ...fila, marca: '' }));
    const cuerpo = cuerpoCon({ propuestas: sinMarca });
    expect(cuerpo).toContain(
      '<p class="texto-suave">Escribe un nombre corto y elige un icono para cada objetivo. «Progreso» enseña lo que escribas mientras no lo apruebes.</p>',
    );
    expect(cuerpo).not.toContain('La IA propone');
    expect(cuerpo).not.toContain('marca--aviso');
  });

  // @MATE-10.11
  it('el dominio del enlace de volver se codifica y se escapa', () => {
    const cuerpo = cuerpoCon({ dominio: 'a&b' });
    expect(cuerpo).toContain('href="/material?dominio=a%26b"');
    expect(cuerpo).toContain('name="dominio" value="a&amp;b"');
  });

  // @MATE-10.11
  it('una sección por fila, con «Objetivo n de total» y la marca solo en las que la tienen', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo).toContain('<section class="bloque" aria-labelledby="objetivo-1">');
    expect(cuerpo).toContain('<section class="bloque" aria-labelledby="objetivo-3">');
    expect(cuerpo).toContain(
      `<div class="revision__fila"><h2 id="objetivo-1">Objetivo 1 de 3</h2><span class="marca marca--aviso">${MARCA}</span></div>`,
    );
    expect(cuerpo).toContain('<h2 id="objetivo-2">Objetivo 2 de 3</h2>');
    expect(cuerpo).toContain('<h2 id="objetivo-3">Objetivo 3 de 3</h2>');
    expect(cuerpo.split('marca marca--aviso').length - 1).toBe(2);
  });

  // @MATE-10.11
  it('las filas cerradas enseñan el dibujo, el nombre y «Cambiar» con la dirección de su fila', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo).toContain(
      `<span class="objetivo">${iconoDeObjetivo('i2')}<span class="objetivo__nombre">Límites</span></span>`,
    );
    expect(cuerpo).toContain(
      '<a class="boton boton--secundario boton--ancho" href="/material/nombres?dominio=mate&amp;objetivo=O2" aria-label="Cambiar el nombre y el icono de Límites">Cambiar</a>',
    );
    // La fila abierta no lleva «Cambiar» ni nombre en texto de fila cerrada.
    expect(cuerpo).not.toContain('objetivo=O1" aria-label');
  });

  // @MATE-10.14
  it('una fila cerrada sin nombre se nombra con su instrucción, también en «Cambiar»', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo).toContain('<span class="objetivo__nombre">Instrucción de O3</span>');
    expect(cuerpo).toContain('aria-label="Cambiar el nombre y el icono de Instrucción de O3"');
  });

  // @MATE-10.11
  it('el texto de fuera va escapado en las filas cerradas', () => {
    const rara = { ...FILA_2, nombre: '<b>"Hola" & adiós</b>' };
    const cuerpo = cuerpoCon({ propuestas: [FILA_1, rara] });
    expect(cuerpo).toContain('&lt;b&gt;&quot;Hola&quot; &amp; adiós&lt;/b&gt;');
    expect(cuerpo).not.toContain('<b>');
    const conMarca = cuerpoCon({ propuestas: [{ ...FILA_1, marca: '<i>x</i>' }] });
    expect(conMarca).toContain('<span class="marca marca--aviso">&lt;i&gt;x&lt;/i&gt;</span>');
  });

  // @MATE-10.11
  it('el objetivo de la fila abierta no se escribe en la dirección sin codificar', () => {
    const rara = { ...FILA_2, objetivo: 'O 2&' };
    const cuerpo = cuerpoCon({ propuestas: [FILA_1, rara] });
    expect(cuerpo).toContain('href="/material/nombres?dominio=mate&amp;objetivo=O%202%26"');
  });

  // @MATE-10.17
  it('la fila abierta lleva la vista previa y el formulario con los ocultos y el botón de guardar', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo).toContain(
      `<span class="tema" aria-hidden="true">${iconoDeObjetivo('i1')}</span><p class="texto-suave">Así se verá en «Progreso», sin rango todavía.</p>`,
    );
    expect(cuerpo).toContain('<form method="post" action="/material/nombres">');
    expect(cuerpo).toContain('<input type="hidden" name="dominio" value="mate">');
    expect(cuerpo).toContain('<input type="hidden" name="objetivo" value="O1">');
    expect(cuerpo).toContain('<button class="boton boton--ancho" type="submit">Guardar</button>');
    // Solo la fila abierta tiene formulario de guardar.
    expect(cuerpo.split('action="/material/nombres"').length - 1).toBe(1);
  });

  // @MATE-10.17
  it('el campo del nombre lleva el máximo, la ayuda enlazada y el nombre de la fila', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo).toContain('<label for="nombre-1">Nombre</label>');
    expect(cuerpo).toContain('id="nombre-1" name="nombre" value="Fracciones"');
    expect(cuerpo).toContain('maxlength="30"');
    expect(cuerpo).toContain('aria-describedby="ayuda-nombre-1"');
    expect(cuerpo).toContain('<p class="texto-suave" id="ayuda-nombre-1">Hasta 30 caracteres.</p>');
    expect(cuerpo).not.toContain('aria-invalid');
  });

  // @MATE-10.17
  it('la fila abierta es la que dice `abierta`, con su posición en los ids', () => {
    const cuerpo = cuerpoCon({
      abierta: 1,
      fila: { ...VISTA.fila, nombre: 'Límites', icono: 'i2' },
    });
    expect(cuerpo).toContain('<label for="nombre-2">Nombre</label>');
    expect(cuerpo).toContain('<input type="hidden" name="objetivo" value="O2">');
    expect(cuerpo).toContain(
      'href="/material/nombres?dominio=mate&amp;objetivo=O1" aria-label="Cambiar el nombre y el icono de Fracciones"',
    );
    expect(cuerpo).not.toContain('objetivo=O2" aria-label');
  });

  // @MATE-10.11
  it('el nombre de la fila abierta va escapado y la instrucción no sale si la fila tiene nombre', () => {
    const cuerpo = cuerpoConFila({ nombre: '"><script>' });
    expect(cuerpo).toContain('value="&quot;&gt;&lt;script&gt;"');
    expect(cuerpo).not.toContain('<script>');
    expect(cuerpo).not.toContain('Instrucción de O1');
  });

  // @MATE-10.14
  it('la fila abierta sin nombre enseña su instrucción, escapada', () => {
    const vista: VistaDeNombres = {
      ...SIN_SUGERIDOS,
      propuestas: [FILA_1, FILA_2, { ...FILA_3, instruccion: 'Suma <b>' }],
    };
    const cuerpo = cuerpoDeNombres(vista);
    expect(cuerpo).toContain('<p class="texto-suave">Suma &lt;b&gt;</p>');
    expect(cuerpo).toContain('id="nombre-3" name="nombre" value=""');
  });

  // @MATE-10.17
  it('con sugeridos, la rejilla va en un fieldset con el elegido marcado y «Ver todos» debajo', () => {
    const cuerpo = cuerpoCon({});
    const rejilla = rejillaDeIconos({
      campo: 'icono',
      iconos: ['i1', 'i2'],
      elegido: 'i1',
      nombresDeLosIconos: NOMBRES,
    });
    expect(cuerpo).toContain(
      `<fieldset><legend class="etiqueta">Iconos que sugiere la IA</legend>${rejilla}</fieldset>`,
    );
    expect(cuerpo).toContain('type="radio" name="icono" value="i1" checked');
    expect(cuerpo).not.toContain('value="i2" checked');
    expect(cuerpo).toContain(
      '<a class="boton boton--secundario boton--ancho" href="/material/iconos?dominio=mate&amp;objetivo=O1&amp;desde=nombres">Ver todos</a>',
    );
    expect(cuerpo).not.toContain('<h3');
  });

  // @MATE-10.17
  it('el icono marcado es el que lleva la fila, aunque la rejilla traiga otro elegido', () => {
    const cuerpo = cuerpoConFila({ icono: 'i2' });
    expect(cuerpo).toContain('type="radio" name="icono" value="i2" checked');
    expect(cuerpo).not.toContain('value="i1" checked');
  });

  // @MATE-10.14
  it('sin sugeridos, el catálogo va por ámbitos con su título, sin «Ver todos»', () => {
    const cuerpo = cuerpoDeNombres(SIN_SUGERIDOS);
    expect(cuerpo).toContain('<legend class="etiqueta">Iconos</legend>');
    expect(cuerpo).not.toContain('Iconos que sugiere la IA');
    expect(cuerpo).toContain('<h3 id="ambito-0">Ámbito A</h3>');
    expect(cuerpo).toContain('<h3 id="ambito-1">Tema general</h3>');
    expect(cuerpo).toContain('role="radiogroup" aria-labelledby="ambito-0"');
    expect(cuerpo).toContain('role="radiogroup" aria-labelledby="ambito-1"');
    expect(cuerpo).toContain('type="radio" name="icono" value="tema-general"');
    expect(cuerpo).not.toContain('Ver todos');
  });

  // @MATE-10.14
  it('sin sugeridos, el icono escrito por la persona sale marcado en su ámbito', () => {
    const vista: VistaDeNombres = { ...SIN_SUGERIDOS, fila: { ...SIN_SUGERIDOS.fila, icono: 'tema-general' } };
    const cuerpo = cuerpoDeNombres(vista);
    expect(cuerpo).toContain('type="radio" name="icono" value="tema-general" checked');
    expect(cuerpo).not.toContain('value="i1" checked');
  });

  // @MATE-10.14
  it('una fila sin sugeridos ni catálogo no revienta: sin rejilla ni «Ver todos»', () => {
    const sinCatalogo = { nombre: '', icono: '', rejilla: SIN_SUGERIDOS.fila.rejilla };
    const cuerpo = cuerpoDeNombres({ ...SIN_SUGERIDOS, fila: sinCatalogo });
    expect(cuerpo).not.toContain('type="radio"');
    expect(cuerpo).toContain('type="submit">Guardar</button>');
  });

  // @MATE-10.17
  it('el rechazo del nombre marca el campo y enlaza el motivo, escapado', () => {
    const cuerpo = cuerpoConFila({ rechazo: { control: 'nombre', motivo: 'Es <muy> largo' } });
    expect(cuerpo).toContain('<div class="campo campo--error"><label for="nombre-1">');
    expect(cuerpo).toContain('aria-invalid="true"');
    expect(cuerpo).toContain('aria-describedby="error-nombre ayuda-nombre-1"');
    expect(cuerpo).toContain(
      '<p class="campo__error" id="error-nombre" role="alert" tabindex="-1">Es &lt;muy&gt; largo</p>',
    );
  });

  // @MATE-10.17
  it('el rechazo del icono va tras la rejilla y antes de «Ver todos»', () => {
    const cuerpo = cuerpoConFila({ rechazo: { control: 'icono', motivo: 'Ese icono no está' } });
    const error = '<p class="campo__error" id="error-icono" role="alert" tabindex="-1">Ese icono no está</p>';
    expect(cuerpo).toContain(error);
    expect(cuerpo.indexOf('</fieldset>')).toBeLessThan(cuerpo.indexOf(error));
    expect(cuerpo.indexOf(error)).toBeLessThan(cuerpo.indexOf('Ver todos</a>'));
    expect(cuerpo).not.toContain('aria-invalid');
    expect(cuerpo).not.toContain('campo--error');
  });

  // @MATE-10.17
  it('un rechazo que no es de un campo va arriba del formulario, sin marcar ningún campo', () => {
    const cuerpo = cuerpoConFila({ rechazo: { motivo: 'No se pudo guardar' } });
    expect(cuerpo).toContain(
      '<p class="campo__error" id="error-general" role="alert" tabindex="-1">No se pudo guardar</p>',
    );
    expect(cuerpo).not.toContain('campo--error');
    expect(cuerpo).not.toContain('aria-invalid');
    expect(cuerpo.indexOf('id="error-general"')).toBeLessThan(cuerpo.indexOf('<label for="nombre-1">'));
  });

  // @MATE-10.13
  it('al final, el formulario de aprobar con el dominio y el botón', () => {
    const cuerpo = cuerpoCon({});
    const aprobar =
      '<form method="post" action="/material/nombres/aprobar"><input type="hidden" name="dominio" value="mate">' +
      '<button class="boton boton--ancho" type="submit">Aprobar los nombres y los iconos</button></form></main>';
    expect(cuerpo.endsWith(aprobar)).toBe(true);
  });

  // @MATE-10.11
  it('sin filas lo dice, y no hay botón de aprobar ni formulario de guardar', () => {
    const cuerpo = cuerpoCon({
      propuestas: [],
      abierta: -1,
      fila: { nombre: '', icono: '', rejilla: { ...VISTA.fila.rejilla, iconos: [] } },
    });
    expect(cuerpo).toContain('<p class="texto-suave">No hay nombres ni iconos por revisar.</p>');
    expect(cuerpo).not.toContain('<section');
    expect(cuerpo).not.toContain('<form');
    expect(cuerpo).not.toContain('Aprobar los nombres');
    expect(cuerpo).toContain('<h1>Nombres e iconos</h1>');
  });
});
