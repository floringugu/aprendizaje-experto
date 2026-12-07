import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../../src/aplicacion/comun/resultado.ts';
import {
  paginaDeCorrigiendo,
  TITULO_DEL_EXAMEN,
} from '../../../../../src/interfaz/pantallas/tare/pagina-de-corrigiendo.ts';
import {
  ENTREGADO_CORRIGIENDO,
  HOSTIL,
  RESULTADO_CORRIGIENDO,
  esperarEscapado,
  peticionDeTare,
} from '../tare-de-prueba.ts';

// La página «Corrigiendo el examen» (TARE-2.10): con las respuestas de `consultarExamenFinal` y las preguntas del resultado.

describe('el título', () => {
  it('es «Examen final» (TARE-2.10)', () => {
    expect(TITULO_DEL_EXAMEN).toBe('Examen final');
  });
});

describe('paginaDeCorrigiendo', () => {
  it('de un examen entregado que espera a la IA, enseña «Corrigiendo el examen» sin pestaña (TARE-2.10)', () => {
    const { peticion, llamadas } = peticionDeTare({
      estado: aceptar(ENTREGADO_CORRIGIENDO),
      resultado: aceptar(RESULTADO_CORRIGIENDO),
    });

    const pagina = paginaDeCorrigiendo(peticion.aplicacion, 'Micro 1');

    expect(pagina.ok).toBe(true);
    if (!pagina.ok) {
      return;
    }
    expect(pagina.valor.titulo).toBe(TITULO_DEL_EXAMEN);
    expect(pagina.valor.pestana).toBeUndefined();
    expect(pagina.valor.cuerpo).toContain('<h2 id="titulo-corrigiendo">Corrigiendo el examen</h2>');
    expect(pagina.valor.cuerpo).toContain('se entregó con tus 4 respuestas');
    expect(pagina.valor.cuerpo).toContain('La pregunta sin responder cuenta como fallada.');
    expect(llamadas.orden).toEqual(['consultarExamenFinal', 'consultarResultadoExamenFinal']);
    expect(llamadas.dominios).toEqual(['Micro 1', 'Micro 1']);
  });

  it('con un examen en curso, rechaza: «No hay un examen que se esté corrigiendo.» (TARE-2.10)', () => {
    const { peticion, llamadas } = peticionDeTare({
      estado: aceptar({
        entregado: false,
        examen: { preguntas: [], modelos: [], duracion: { minutos: 60, origen: 'ia' }, empezadoEn: '2026-01-01' },
      }),
    });

    expect(paginaDeCorrigiendo(peticion.aplicacion, 'Micro')).toEqual({
      ok: false,
      motivo: 'No hay un examen que se esté corrigiendo.',
    });
    expect(llamadas.orden).toEqual(['consultarExamenFinal']);
  });

  it('si consultarExamenFinal rechaza, con su motivo y sin consultar el resultado (TARE-2.10)', () => {
    const { peticion, llamadas } = peticionDeTare({
      estado: rechazar('El dominio no existe.'),
      resultado: rechazar('Otro motivo.'),
    });

    expect(paginaDeCorrigiendo(peticion.aplicacion, 'nada')).toEqual({ ok: false, motivo: 'El dominio no existe.' });
    expect(llamadas.orden).toEqual(['consultarExamenFinal']);
  });

  it('si consultarResultadoExamenFinal rechaza, con su motivo (TARE-2.10)', () => {
    const { peticion } = peticionDeTare({
      estado: aceptar(ENTREGADO_CORRIGIENDO),
      resultado: rechazar('Aún no has entregado ningún examen final.'),
    });

    expect(paginaDeCorrigiendo(peticion.aplicacion, 'Micro')).toEqual({
      ok: false,
      motivo: 'Aún no has entregado ningún examen final.',
    });
  });

  it('escapa un dominio con caracteres especiales (TARE-2.10)', () => {
    const { peticion } = peticionDeTare({
      estado: aceptar(ENTREGADO_CORRIGIENDO),
      resultado: aceptar({
        ...RESULTADO_CORRIGIENDO,
        preguntas: [{ id: 'p1', objetivo: HOSTIL, tipo: 'abierta', resultado: 'corrigiendo', respondida: true }],
      }),
    });

    const pagina = paginaDeCorrigiendo(peticion.aplicacion, HOSTIL);

    expect(pagina.ok).toBe(true);
    if (pagina.ok) {
      esperarEscapado(pagina.valor.cuerpo);
    }
  });
});
