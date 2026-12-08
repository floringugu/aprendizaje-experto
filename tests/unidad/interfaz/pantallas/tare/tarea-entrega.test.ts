import { describe, expect, it } from 'vitest';
import type { CorreccionDeTarea, CriterioDeTareaCorregido } from '../../../../../src/aplicacion/tare/tareas.ts';
import {
  cuerpoDeLaEntrega,
  estadoDeLaEntrega,
  type EstadoDeLaEntrega,
} from '../../../../../src/interfaz/pantallas/tare/tarea-entrega.ts';
import { HOSTIL, HOSTIL_ESCAPADO } from '../tare-de-prueba.ts';

// La vista de la entrega de un trabajo: corrigiendo, lista o sin corrección (TARE-1.2, TARE-1.7, TARE-1.9).

const CRITERIO: CriterioDeTareaCorregido = {
  criterio: 'Planteamiento',
  nivel: 2,
  notaDudosa: false,
  descriptorNivel: 'lo identifica',
  descriptorNivelMaximo: 'lo identifica y elige bien',
  justificacion: 'porque sí',
  notas: [2, 2, 2],
};

function correccion(criterios: readonly CriterioDeTareaCorregido[]): CorreccionDeTarea {
  return { tarea: 'T3', criterios, respuestaDeReferencia: 'ref', avisos: ['la_nota_de_la_ia_puede_tener_errores'] };
}

function vista(
  estado: EstadoDeLaEntrega,
  cambios: { dominio?: string; tarea?: string; trabajo?: string } = {},
): string {
  return cuerpoDeLaEntrega({ dominio: 'Micro 1', tarea: 'T3', estado, trabajo: 'Mi trabajo', ...cambios });
}

describe('estadoDeLaEntrega', () => {
  it('@TARE-1.7 corrigiendo, mientras la IA corrige, con o sin corrección guardada', () => {
    expect(estadoDeLaEntrega(true, undefined)).toBe('corrigiendo');
    expect(estadoDeLaEntrega(true, correccion([CRITERIO]))).toBe('corrigiendo');
  });

  it('@TARE-1.9 lista si la corrección tiene algún criterio', () => {
    expect(estadoDeLaEntrega(false, correccion([CRITERIO]))).toBe('lista');
  });

  it('@TARE-1.7 sin corrección si no hay corrección o no tiene criterios (la IA no pudo)', () => {
    expect(estadoDeLaEntrega(false, undefined)).toBe('sin_correccion');
    expect(estadoDeLaEntrega(false, correccion([]))).toBe('sin_correccion');
  });
});

describe('cuerpoDeLaEntrega', () => {
  it('@TARE-1.2 va en el marco «Tarea T3» con la vuelta a las tareas', () => {
    const cuerpo = vista('lista');

    expect(cuerpo).toContain('<h1 class="titulo-barra">Tarea T3</h1>');
    expect(cuerpo).toContain('href="/tareas?dominio=Micro%201" aria-label="Volver a las tareas"');
  });

  it('@TARE-1.7 corrigiendo: bloque limón que se sondea, con la barra y sin enlaces ni formulario', () => {
    const cuerpo = vista('corrigiendo');

    expect(cuerpo).toContain(
      '<section class="bloque bloque--limon" id="estado-entrega" data-sondear role="status" aria-labelledby="titulo-entrega">',
    );
    expect(cuerpo).toContain('<h2 id="titulo-entrega">Corrigiendo tu trabajo</h2>');
    expect(cuerpo).toContain(
      '<p>Has entregado tu trabajo de la tarea T3. La IA lo está corrigiendo con la rúbrica, criterio a criterio.</p>',
    );
    expect(cuerpo).toContain('<progress class="bucle__barra" aria-label="Corrigiendo tu trabajo"></progress>');
    expect(cuerpo).toContain(
      '<p class="texto-suave">Cuando acabe verás la corrección. No tendrá una nota en conjunto: es una ayuda para mejorar, no cuenta para el dominio, la ayuda ni la fase.</p>',
    );
    expect(cuerpo).not.toContain('<form');
    expect(cuerpo).not.toContain('Ver la corrección');
  });

  it('@TARE-1.9 lista: bloque menta sin sondeo y con el enlace al primer criterio', () => {
    const cuerpo = vista('lista');

    expect(cuerpo).toContain(
      '<section class="bloque bloque--menta" id="estado-entrega" role="status" aria-labelledby="titulo-entrega">',
    );
    expect(cuerpo).not.toContain('data-sondear');
    expect(cuerpo).toContain('<h2 id="titulo-entrega">Tu corrección está lista</h2>');
    expect(cuerpo).toContain('<p>La IA ha corregido tu trabajo de la tarea T3, criterio a criterio.</p>');
    expect(cuerpo).toContain(
      '<a class="boton boton--ancho" href="/tarea/correccion?dominio=Micro%201&amp;tarea=T3&amp;criterio=1">Ver la corrección</a>',
    );
    expect(cuerpo).not.toContain('<progress');
    expect(cuerpo).not.toContain('<form');
  });

  it('@TARE-1.7 sin corrección: bloque melocotón sin sondeo y con el formulario de reintento sin el trabajo', () => {
    const cuerpo = vista('sin_correccion');

    expect(cuerpo).toContain(
      '<section class="bloque bloque--melocoton" id="estado-entrega" role="status" aria-labelledby="titulo-entrega">',
    );
    expect(cuerpo).not.toContain('data-sondear');
    expect(cuerpo).toContain('<h2 id="titulo-entrega">La IA no pudo corregir tu trabajo ahora.</h2>');
    expect(cuerpo).toContain('<p>Tu trabajo sigue aquí. Puedes entregarlo otra vez.</p>');
    expect(cuerpo).toContain(
      '<form method="post" action="/tarea/entregar">' +
        '<input type="hidden" name="dominio" value="Micro 1">' +
        '<input type="hidden" name="tarea" value="T3">' +
        '<button class="boton boton--ancho" type="submit">Entregar otra vez</button></form>',
    );
    // La pantalla usa el trabajo guardado: el formulario no lo manda.
    expect(cuerpo).not.toContain('name="trabajo"');
  });

  it('@TARE-1.2 enseña el trabajo entregado en todos los estados', () => {
    for (const estado of ['corrigiendo', 'lista', 'sin_correccion'] as const) {
      expect(vista(estado)).toContain(
        '<section class="bloque" aria-labelledby="titulo-trabajo"><h2 id="titulo-trabajo">Tu trabajo</h2>' +
          '<blockquote class="cita cita--respuesta"><p>Mi trabajo</p></blockquote></section>',
      );
    }
  });

  it('escapa el dominio, la tarea y el trabajo hostiles en cada estado', () => {
    for (const estado of ['corrigiendo', 'lista', 'sin_correccion'] as const) {
      const cuerpo = vista(estado, { dominio: HOSTIL, tarea: HOSTIL, trabajo: HOSTIL });

      expect(cuerpo).not.toContain(HOSTIL);
      expect(cuerpo).toContain(`<p>${HOSTIL_ESCAPADO}</p></blockquote>`);
      expect(cuerpo).toContain(`<h1 class="titulo-barra">Tarea ${HOSTIL_ESCAPADO}</h1>`);
    }
  });

  it('escapa y codifica el dominio y la tarea en el enlace y en el formulario', () => {
    const codificado = encodeURIComponent(HOSTIL).replaceAll("'", '&#39;');

    expect(vista('lista', { dominio: HOSTIL, tarea: HOSTIL })).toContain(
      `href="/tarea/correccion?dominio=${codificado}&amp;tarea=${codificado}&amp;criterio=1"`,
    );
    expect(vista('sin_correccion', { dominio: HOSTIL, tarea: HOSTIL })).toContain(
      `name="dominio" value="${HOSTIL_ESCAPADO}"><input type="hidden" name="tarea" value="${HOSTIL_ESCAPADO}">`,
    );
  });
});
