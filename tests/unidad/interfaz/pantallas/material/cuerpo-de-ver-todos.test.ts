import { describe, expect, it } from 'vitest';
import { cuerpoDeVerTodos } from '../../../../../src/interfaz/pantallas/material/cuerpo-de-ver-todos.ts';
import type { VistaDeVerTodos } from '../../../../../src/interfaz/pantallas/material/cuerpo-de-ver-todos.ts';
import { rejillaDeIconos } from '../../../../../src/interfaz/pantallas/material/rejilla-de-iconos.ts';

// El cuerpo de «Ver todos» (@MATE-10.18 y @MATE-10.19): el HTML que pinta `mate-iconos.ts`, sin la aplicación.

const NOMBRES = { i1: 'Uno', i2: 'Dos', 'tema-general': 'Tema general' };

const VISTA: VistaDeVerTodos = {
  dominio: 'mate',
  objetivo: 'O1',
  desde: 'corregir',
  filtro: 'pendientes',
  nombreDelObjetivo: 'Derivadas',
  volver: '/material/corregir?dominio=mate&pieza=O1',
  catalogo: {
    elegido: 'i2',
    ambitos: [
      { ambito: 'Matemáticas', iconos: ['i1', 'i2'] },
      { ambito: 'Tema general', iconos: ['tema-general'] },
    ],
    nombresDeLosIconos: NOMBRES,
  },
};

/** El cuerpo de la vista de prueba con estos cambios. */
const cuerpoCon = (cambios: Partial<VistaDeVerTodos>): string => cuerpoDeVerTodos({ ...VISTA, ...cambios });

describe('cuerpoDeVerTodos', () => {
  // @MATE-10.18
  it('volver desde Corregir enlaza a la corrección, con la flecha y la dirección escapada', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo.startsWith('<main class="pantalla"><a class="boton boton--secundario boton--volver" ')).toBe(true);
    expect(cuerpo).toContain('href="/material/corregir?dominio=mate&amp;pieza=O1"');
    expect(cuerpo).toContain('<svg class="icono"');
    expect(cuerpo).toContain('aria-hidden="true"');
    expect(cuerpo).toContain('Volver a la corrección');
    expect(cuerpo).not.toContain('Volver a la revisión');
  });

  // @MATE-10.18
  it('volver desde la revisión «Nombres e iconos» lo dice con su texto', () => {
    const cuerpo = cuerpoCon({ desde: 'nombres', volver: '/material/nombres?dominio=mate&objetivo=O1' });
    expect(cuerpo).toContain('href="/material/nombres?dominio=mate&amp;objetivo=O1"');
    expect(cuerpo).toContain('Volver a la revisión');
    expect(cuerpo).not.toContain('Volver a la corrección');
  });

  // @MATE-10.18
  it('lleva el título «Todos los iconos» y la frase con el nombre del objetivo', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo).toContain('<h1>Todos los iconos</h1>');
    expect(cuerpo).toContain('<p class="texto-suave">Para «Derivadas».</p>');
  });

  // @MATE-10.18
  it('sin nombre del objetivo, la frase no sale', () => {
    const { dominio, objetivo, desde, filtro, catalogo, volver } = VISTA;
    const cuerpo = cuerpoDeVerTodos({ dominio, objetivo, desde, filtro, catalogo, volver });
    expect(cuerpo).not.toContain('Para «');
    expect(cuerpo).not.toContain('texto-suave');
  });

  // @MATE-10.18
  it('escapa el nombre del objetivo en la frase', () => {
    const cuerpo = cuerpoCon({ nombreDelObjetivo: '<b>&"' });
    expect(cuerpo).toContain('Para «&lt;b&gt;&amp;&quot;».');
    expect(cuerpo).not.toContain('<b>');
  });

  // @MATE-10.18
  it('el formulario envía por POST a /material/iconos con el dominio, el objetivo y de dónde se viene', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo).toContain('<form method="post" action="/material/iconos">');
    expect(cuerpo).toContain('<input type="hidden" name="dominio" value="mate">');
    expect(cuerpo).toContain('<input type="hidden" name="objetivo" value="O1">');
    expect(cuerpo).toContain('<input type="hidden" name="desde" value="corregir">');
  });

  // @MATE-10.18
  it('desde Corregir con un filtro que no es «pendientes», lo lleva oculto', () => {
    const cuerpo = cuerpoCon({ filtro: 'sin_fuente' });
    expect(cuerpo).toContain('<input type="hidden" name="filtro" value="sin_fuente">');
  });

  // @MATE-10.18
  it('con el filtro «pendientes», o desde la revisión de nombres, no lleva campo filtro', () => {
    expect(cuerpoCon({ filtro: 'pendientes' })).not.toContain('name="filtro"');
    expect(cuerpoCon({ desde: 'nombres', filtro: 'sin_fuente' })).not.toContain('name="filtro"');
  });

  // @MATE-10.18
  it('escapa los valores de los campos ocultos', () => {
    const cuerpo = cuerpoCon({ dominio: 'a"b', objetivo: '<O1>' });
    expect(cuerpo).toContain('name="dominio" value="a&quot;b"');
    expect(cuerpo).toContain('name="objetivo" value="&lt;O1&gt;"');
  });

  // @MATE-10.18
  it('un bloque por ámbito, en su orden, con su título y su rejilla nombrada por él', () => {
    const cuerpo = cuerpoCon({});
    const primero =
      '<section class="bloque" aria-labelledby="ambito-0"><h2 id="ambito-0">Matemáticas</h2>' +
      `${rejillaDeIconos({ campo: 'icono', iconos: ['i1', 'i2'], elegido: 'i2', nombresDeLosIconos: NOMBRES, etiquetadaPor: 'ambito-0' })}</section>`;
    const segundo =
      '<section class="bloque" aria-labelledby="ambito-1"><h2 id="ambito-1">Tema general</h2>' +
      `${rejillaDeIconos({ campo: 'icono', iconos: ['tema-general'], elegido: 'i2', nombresDeLosIconos: NOMBRES, etiquetadaPor: 'ambito-1' })}</section>`;
    expect(cuerpo).toContain(primero + segundo);
    expect(cuerpo.match(/<section /g)).toHaveLength(2);
  });

  // @MATE-10.18
  it('solo el icono elegido del objetivo va marcado, y con el nombre del icono al lado', () => {
    const cuerpo = cuerpoCon({});
    expect(cuerpo.match(/ checked/g)).toHaveLength(1);
    expect(cuerpo).toContain('type="radio" name="icono" value="i2" checked');
    expect(cuerpo).toContain('<span class="oculto">Uno</span>');
  });

  // @MATE-10.19
  it('termina con el botón «Usar este icono» dentro del formulario', () => {
    const cuerpo = cuerpoCon({});
    expect(
      cuerpo.endsWith('<button class="boton boton--ancho" type="submit">Usar este icono</button></form></main>'),
    ).toBe(true);
  });

  // @MATE-10.18
  it('escapa los títulos de los ámbitos', () => {
    const cuerpo = cuerpoCon({
      catalogo: { elegido: '', ambitos: [{ ambito: 'A<&>', iconos: [] }], nombresDeLosIconos: {} },
    });
    expect(cuerpo).toContain('<h2 id="ambito-0">A&lt;&amp;&gt;</h2>');
  });
});
