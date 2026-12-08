import { describe, expect, it } from 'vitest';
import type { TareaListada } from '../../../../../src/aplicacion/tare/tareas.ts';
import { cuerpoDeTareasPracticadas } from '../../../../../src/interfaz/pantallas/tare/tareas-practicadas.ts';
import { HOSTIL, HOSTIL_ESCAPADO } from '../tare-de-prueba.ts';

// La vista de las tareas practicadas: corregidas, sin entregar y por practicar (TARE-1.1, TARE-1.6, TARE-1.9).

const TAREAS: readonly TareaListada[] = [
  { tarea: 'T1', practicada: true },
  { tarea: 'T2', practicada: true },
  { tarea: 'T3', practicada: false },
];

function vista(
  tareas: readonly TareaListada[] = TAREAS,
  corregidas: readonly string[] = ['T1'],
  dominio = 'Micro 1',
): string {
  return cuerpoDeTareasPracticadas({ dominio, tareas, corregidas: new Set(corregidas) });
}

describe('cuerpoDeTareasPracticadas', () => {
  it('@TARE-1.6 va en el marco «Tareas de práctica» con la vuelta a Hoy y el dominio como título de la sección', () => {
    const cuerpo = vista();

    expect(cuerpo).toContain('<h1 class="titulo-barra">Tareas de práctica</h1>');
    expect(cuerpo).toContain('href="/" aria-label="Volver a Hoy"');
    expect(cuerpo).toContain(
      '<section class="bloque" aria-labelledby="titulo-tareas"><h2 id="titulo-tareas">Micro 1</h2>',
    );
  });

  it('@TARE-1.6 cuenta las practicadas sobre el total', () => {
    expect(vista()).toContain('<p>Has practicado 2 de 3 tareas.</p>');
    expect(vista([{ tarea: 'T1', practicada: false }], [])).toContain('<p>Has practicado 0 de 1 tarea.</p>');
    expect(vista([{ tarea: 'T1', practicada: true }])).toContain('<p>Has practicado 1 de 1 tarea.</p>');
  });

  it('@TARE-1.9 una tarea practicada y corregida enseña «Ver la corrección» y la marca «Practicada» en verde', () => {
    expect(vista()).toContain(
      '<li><span class="pregunta__nombre"><span>Tarea T1</span>' +
        '<a href="/tarea/correccion?dominio=Micro%201&amp;tarea=T1&amp;criterio=1">Ver la corrección</a></span>' +
        '<span class="marca marca--hecho">Practicada</span></li>',
    );
  });

  it('@TARE-1.1 una tarea practicada sin corregir se abre otra vez para entregar su trabajo', () => {
    expect(vista()).toContain(
      '<li><span class="pregunta__nombre"><span>Tarea T2</span>' +
        '<a href="/tarea?dominio=Micro%201&amp;tarea=T2">Entregar mi trabajo</a>' +
        '<span class="texto-suave">Sin entregar</span></span><span class="marca">Practicada</span></li>',
    );
  });

  it('@TARE-1.1 una tarea por practicar solo enseña su nombre y la marca «Por practicar»', () => {
    expect(vista()).toContain(
      '<li><span class="pregunta__nombre"><span>Tarea T3</span></span><span class="marca">Por practicar</span></li>',
    );
  });

  it('@TARE-1.1 una tarea corregida pero no practicada no enseña la corrección', () => {
    const cuerpo = vista([{ tarea: 'T1', practicada: false }], ['T1']);

    expect(cuerpo).not.toContain('Ver la corrección');
    expect(cuerpo).toContain('Por practicar');
  });

  it('@TARE-1.6 lleva el orden de las tareas y la nota de que no cuenta para nada', () => {
    const cuerpo = vista();

    expect(cuerpo).toContain(
      '<p class="texto-suave">Las tareas se presentan en un orden, de menos a más difíciles. ' +
        'La corrección es una ayuda para mejorar: no cuenta para el dominio, la ayuda ni la fase.</p></section>',
    );
    expect(cuerpo.indexOf('Tarea T1')).toBeLessThan(cuerpo.indexOf('Tarea T2'));
    expect(cuerpo.indexOf('Tarea T2')).toBeLessThan(cuerpo.indexOf('Tarea T3'));
  });

  it('@TARE-1.1 si queda alguna por practicar, el formulario de pedir va fuera de la sección', () => {
    const cuerpo = vista();

    expect(cuerpo).toContain(
      '</section><form method="post" action="/tarea/pedir"><input type="hidden" name="dominio" value="Micro 1">' +
        '<button class="boton boton--ancho" type="submit">Tarea de práctica</button></form></main>',
    );
  });

  it('@TARE-1.6 si ya están todas practicadas, no hay formulario de pedir', () => {
    const cuerpo = vista(
      [
        { tarea: 'T1', practicada: true },
        { tarea: 'T2', practicada: true },
      ],
      ['T1', 'T2'],
    );

    expect(cuerpo).not.toContain('<form');
    expect(cuerpo).not.toContain('Tarea de práctica</button>');
  });

  it('escapa el dominio y las tareas hostiles en el texto, en los enlaces y en el campo oculto', () => {
    const codificado = encodeURIComponent(HOSTIL).replaceAll("'", '&#39;');
    const cuerpo = vista(
      [
        { tarea: HOSTIL, practicada: true },
        { tarea: `${HOSTIL}2`, practicada: true },
        { tarea: 'T3', practicada: false },
      ],
      [HOSTIL],
      HOSTIL,
    );

    expect(cuerpo).not.toContain(HOSTIL);
    expect(cuerpo).toContain(`<h2 id="titulo-tareas">${HOSTIL_ESCAPADO}</h2>`);
    expect(cuerpo).toContain(`<span>Tarea ${HOSTIL_ESCAPADO}</span>`);
    expect(cuerpo).toContain(`href="/tarea/correccion?dominio=${codificado}&amp;tarea=${codificado}&amp;criterio=1"`);
    expect(cuerpo).toContain(`href="/tarea?dominio=${codificado}&amp;tarea=${codificado}2"`);
    expect(cuerpo).toContain(`name="dominio" value="${HOSTIL_ESCAPADO}"`);
  });
});
