import { describe, expect, it } from 'vitest';
import type { TareaPresentada } from '../../../../../src/aplicacion/tare/tareas.ts';
import { cuerpoDeTarea, type VistaDeTarea } from '../../../../../src/interfaz/pantallas/tare/tarea.ts';
import { HOSTIL, HOSTIL_ESCAPADO } from '../tare-de-prueba.ts';

// La vista de una tarea de práctica: enunciado, texto profesional, rúbrica y campo del trabajo (TARE-1.2, TARE-1.5).

const TAREA: TareaPresentada = {
  tarea: 'T3',
  enunciado: 'Escribe una recomendación breve.',
  rubrica: [
    {
      criterio: 'Planteamiento',
      niveles: [
        { nivel: 0, descriptor: 'no identifica qué se decide' },
        { nivel: 1, descriptor: 'lo identifica, pero elige mal' },
        { nivel: 2, descriptor: 'lo identifica y elige bien' },
      ],
    },
    {
      criterio: 'Uso de datos',
      niveles: [
        { nivel: 0, descriptor: 'no usa datos' },
        { nivel: 1, descriptor: 'usa datos' },
      ],
    },
  ],
  fuente: { documento: 'informe.pdf', lugar: 'apartado 3', fragmento: 'Las ventas bajaron un 3 %.' },
  pideAutoevaluacion: false,
};

function vista(cambios: Partial<VistaDeTarea> = {}): VistaDeTarea {
  return { dominio: 'Micro 1', tarea: TAREA, posicion: 3, total: 5, ...cambios };
}

describe('cuerpoDeTarea', () => {
  it('@TARE-1.2 enseña el marco, el enunciado y la posición de la tarea', () => {
    const cuerpo = cuerpoDeTarea(vista());

    expect(cuerpo).toContain('<h1 class="titulo-barra">Tarea de práctica</h1>');
    expect(cuerpo).toContain('href="/" aria-label="Volver a Hoy"');
    expect(cuerpo).toContain('<section class="bloque bloque--cielo" aria-labelledby="titulo-tarea">');
    expect(cuerpo).toContain('<p class="etiqueta texto-suave">Micro 1 · tarea 3 de 5</p>');
    expect(cuerpo).toContain('<h2 id="titulo-tarea">Tarea T3</h2>');
    expect(cuerpo).toContain('<p>Escribe una recomendación breve.</p>');
  });

  it('@TARE-1.5 con fuente enseña el texto profesional citado', () => {
    const cuerpo = cuerpoDeTarea(vista());

    expect(cuerpo).toContain('<h2 id="titulo-texto">El texto profesional</h2>');
    expect(cuerpo).toContain('<p class="texto-suave">«informe.pdf», apartado 3</p>');
    expect(cuerpo).toContain('<blockquote class="cita"><p>Las ventas bajaron un 3 %.</p></blockquote>');
  });

  it('@TARE-1.5 sin fuente no hay bloque del texto profesional', () => {
    const { tarea, enunciado, rubrica, pideAutoevaluacion } = TAREA;
    const sinFuente: TareaPresentada = { tarea, enunciado, rubrica, pideAutoevaluacion };

    const cuerpo = cuerpoDeTarea(vista({ tarea: sinFuente }));

    expect(cuerpo).not.toContain('titulo-texto');
    expect(cuerpo).not.toContain('blockquote');
    expect(cuerpo).toContain('titulo-rubrica');
  });

  it('@TARE-1.2 la rúbrica sale entera, con el aviso de que la IA corrige', () => {
    const cuerpo = cuerpoDeTarea(vista());

    expect(cuerpo).toContain('<h2 id="titulo-rubrica">La rúbrica</h2>');
    expect(cuerpo).toContain(
      '<p class="texto-suave">La IA corrige tu trabajo con estos criterios y niveles. Tú no lo puntúas.</p>',
    );
    expect(cuerpo).toContain('<p class="dato__nombre">Planteamiento</p>');
    expect(cuerpo).toContain('<p class="dato__nombre">Uso de datos</p>');
    expect(cuerpo.match(/<ul class="lista lista--niveles">/g)).toHaveLength(2);
    expect(cuerpo.match(/<li>/g)).toHaveLength(5);
  });

  it('@TARE-1.2 solo el nivel de mayor número de cada criterio lleva marca--hecho', () => {
    const cuerpo = cuerpoDeTarea(vista());

    expect(cuerpo).toContain('<li><span class="marca">Nivel 0</span><span>no identifica qué se decide</span></li>');
    expect(cuerpo).toContain('<li><span class="marca">Nivel 1</span><span>lo identifica, pero elige mal</span></li>');
    expect(cuerpo).toContain(
      '<li><span class="marca marca--hecho">Nivel 2</span><span>lo identifica y elige bien</span></li>',
    );
    expect(cuerpo).toContain('<li><span class="marca marca--hecho">Nivel 1</span><span>usa datos</span></li>');
    expect(cuerpo.match(/marca--hecho/g)).toHaveLength(2);
  });

  it('@TARE-1.2 los niveles salen en el orden de la rúbrica, aunque no vayan de menor a mayor', () => {
    const desordenada: TareaPresentada = {
      ...TAREA,
      rubrica: [
        {
          criterio: 'Claridad',
          niveles: [
            { nivel: 2, descriptor: 'dos' },
            { nivel: 0, descriptor: 'cero' },
            { nivel: 1, descriptor: 'uno' },
          ],
        },
      ],
    };

    const cuerpo = cuerpoDeTarea(vista({ tarea: desordenada }));

    expect(cuerpo.indexOf('Nivel 2')).toBeLessThan(cuerpo.indexOf('Nivel 0'));
    expect(cuerpo.indexOf('Nivel 0')).toBeLessThan(cuerpo.indexOf('Nivel 1'));
    expect(cuerpo).toContain('<span class="marca marca--hecho">Nivel 2</span>');
    expect(cuerpo.match(/marca--hecho/g)).toHaveLength(1);
  });

  it('@TARE-1.2 el formulario envía el dominio y la tarea y deja el campo vacío si no hay trabajo', () => {
    const cuerpo = cuerpoDeTarea(vista());

    expect(cuerpo).toContain('<form class="pregunta" method="post" action="/tarea/entregar">');
    expect(cuerpo).toContain('<input type="hidden" name="dominio" value="Micro 1">');
    expect(cuerpo).toContain('<input type="hidden" name="tarea" value="T3">');
    expect(cuerpo).toContain('<div class="campo">');
    expect(cuerpo).toContain('<label for="trabajo">Tu trabajo</label>');
    expect(cuerpo).toContain('<textarea id="trabajo" name="trabajo" rows="9"></textarea>');
    expect(cuerpo).toContain('<button class="boton boton--ancho" type="submit">Entregar mi trabajo</button>');
    expect(cuerpo).toContain(
      '<p class="texto-suave">No tienes que ponerte nota: la corrige la IA, criterio a criterio.</p>',
    );
    expect(cuerpo).not.toContain('campo__error');
    expect(cuerpo).not.toContain('aria-invalid');
  });

  it('@TARE-1.2 con trabajo, vuelve a ponerlo en el campo', () => {
    const cuerpo = cuerpoDeTarea(vista({ trabajo: 'Sí conviene subirlo.' }));

    expect(cuerpo).toContain('<textarea id="trabajo" name="trabajo" rows="9">Sí conviene subirlo.</textarea>');
  });

  it('@TARE-1.2 en blanco, marca el campo con el error y lo enlaza con aria', () => {
    const cuerpo = cuerpoDeTarea(vista({ enBlanco: true }));

    expect(cuerpo).toContain('<div class="campo campo--error">');
    expect(cuerpo).toContain(
      '<textarea id="trabajo" name="trabajo" rows="9" aria-invalid="true" aria-describedby="error-trabajo"></textarea>',
    );
    expect(cuerpo).toContain('<p class="campo__error" id="error-trabajo">Escribe tu trabajo antes de entregarlo.</p>');
  });

  it('con enBlanco a false no hay error', () => {
    const cuerpo = cuerpoDeTarea(vista({ enBlanco: false }));

    expect(cuerpo).not.toContain('campo--error');
    expect(cuerpo).not.toContain('error-trabajo');
  });

  it('escapa todo texto dinámico', () => {
    const hostil: TareaPresentada = {
      tarea: HOSTIL,
      enunciado: HOSTIL,
      rubrica: [{ criterio: HOSTIL, niveles: [{ nivel: 1, descriptor: HOSTIL }] }],
      fuente: { documento: HOSTIL, lugar: HOSTIL, fragmento: HOSTIL },
      pideAutoevaluacion: false,
    };

    const cuerpo = cuerpoDeTarea(vista({ dominio: HOSTIL, tarea: hostil, trabajo: HOSTIL }));

    expect(cuerpo).not.toContain(HOSTIL);
    // Once apariciones: dominio (etiqueta y campo oculto), id de la tarea (título y campo oculto), enunciado, tres de la fuente,
    // criterio, descriptor y trabajo.
    expect(cuerpo.split(HOSTIL_ESCAPADO)).toHaveLength(12);
  });
});
