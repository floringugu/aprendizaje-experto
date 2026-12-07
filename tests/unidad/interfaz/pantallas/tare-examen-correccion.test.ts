import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-examen-correccion.ts';
import {
  HOSTIL,
  cuerpoDeLa,
  esperarElMotivo,
  esperarElTituloDelExamen,
  esperarLaRuta,
  esperarRechazoSinLlamar,
  paginaDeLa,
  peticionDeTare,
} from './tare-de-prueba.ts';
import type { Escenario } from './tare-de-prueba.ts';

// La pantalla de la corrección de una pregunta abierta (TARE-4.5): `GET /examen/correccion?dominio=<d>&pregunta=<id>&criterio=<k>`.

const CONSULTA = 'dominio=Micro+1&pregunta=p2';

/** El cuerpo de la página de la corrección para `consulta`; falla si la pantalla rechaza. */
async function cuerpoCon(consulta: string, escenario: Escenario = {}): Promise<string> {
  return await cuerpoDeLa(pantalla, peticionDeTare(escenario).peticion, consulta);
}

describe('la ruta', () => {
  it('es /examen/correccion y no tiene acciones (TARE-4.5)', () => {
    esperarLaRuta(pantalla, '/examen/correccion');
  });
});

describe('cuándo rechaza', () => {
  it('sin dominio o sin pregunta, sin llamar a ningún caso de uso (TARE-4.5)', async () => {
    await esperarRechazoSinLlamar(pantalla, ['pregunta=p2', 'dominio=Micro', '']);
  });

  it('si corregirExamenFinalPendiente rechaza, con su motivo y sin consultar nada más (TARE-2.10)', async () => {
    await esperarElMotivo(
      pantalla,
      { corregir: rechazar('El dominio no existe.') },
      { consulta: CONSULTA, motivo: 'El dominio no existe.', orden: ['corregirExamenFinalPendiente'] },
    );
  });

  it('si consultarResultadoExamenFinal rechaza, con su motivo y sin pedir la corrección (TARE-4.5)', async () => {
    await esperarElMotivo(
      pantalla,
      { resultado: rechazar('Sin examen entregado.') },
      {
        consulta: CONSULTA,
        motivo: 'Sin examen entregado.',
        orden: ['corregirExamenFinalPendiente', 'consultarResultadoExamenFinal'],
      },
    );
  });

  it('si consultarCorreccionDePregunta rechaza, con su motivo (TARE-4.5)', async () => {
    await esperarElMotivo(
      pantalla,
      { correccion: rechazar('Esa pregunta no tiene corrección.') },
      {
        consulta: CONSULTA,
        motivo: 'Esa pregunta no tiene corrección.',
        orden: ['corregirExamenFinalPendiente', 'consultarResultadoExamenFinal', 'consultarCorreccionDePregunta'],
      },
    );
  });

  it('con una pregunta que no es del examen: «Esa pregunta no es del examen.» (TARE-4.5)', async () => {
    await esperarElMotivo(
      pantalla,
      {},
      {
        consulta: 'dominio=Micro&pregunta=p9',
        motivo: 'Esa pregunta no es del examen.',
        orden: ['corregirExamenFinalPendiente', 'consultarResultadoExamenFinal', 'consultarCorreccionDePregunta'],
      },
    );
  });
});

describe('la página', () => {
  it('corrige lo pendiente, consulta el resultado y la pregunta, y enseña la ficha (TARE-2.10, TARE-4.5)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    const pagina = await paginaDeLa(pantalla, peticion, CONSULTA);

    esperarElTituloDelExamen(pagina);
    expect(pagina.cuerpo).toContain('<h1 class="titulo-barra">Corrección de la P2</h1>');
    expect(llamadas.orden).toEqual([
      'corregirExamenFinalPendiente',
      'consultarResultadoExamenFinal',
      'consultarCorreccionDePregunta',
    ]);
    expect(llamadas.dominios).toEqual(['Micro 1', 'Micro 1', 'Micro 1']);
    expect(llamadas.preguntas).toEqual(['p2']);
  });

  it('una pregunta que espera a la IA enseña «Corrigiendo…» en vez de las fichas (TARE-2.10)', async () => {
    const cuerpo = await cuerpoCon(CONSULTA, {
      correccion: aceptar({ pregunta: 'p2', criterios: [], resultado: 'corrigiendo', avisos: [], notaDudosa: false }),
    });

    expect(cuerpo).toContain('<p role="status">Corrigiendo…</p>');
  });

  it('escapa un dominio y una pregunta con caracteres especiales (TARE-4.5)', async () => {
    const consulta = `dominio=${encodeURIComponent(HOSTIL)}&pregunta=${encodeURIComponent(HOSTIL)}`;
    const cuerpo = await cuerpoCon(consulta, {
      resultado: aceptar({
        corrigiendo: false,
        aprobado: false,
        acierto: { acertadas: 0, cuentan: 1 },
        preguntas: [{ id: HOSTIL, objetivo: 'Oferta', tipo: 'abierta', resultado: 'fallada' }],
        objetivosFallados: [],
      }),
    });

    expect(cuerpo).not.toContain(HOSTIL);
    // Codificado para la consulta (`encodeURIComponent`) y escapado para el atributo (`'` queda como `&#39;`).
    expect(cuerpo).toContain('dominio=%3Cb%20a%3D%221%22%20c%3D&#39;2&#39;%3E%26&amp;pregunta=%3Cb%20a');
  });
});

describe('el criterio', () => {
  it('sin criterio enseña el primero (TARE-4.5)', async () => {
    const cuerpo = await cuerpoCon(CONSULTA);

    expect(cuerpo).toContain('criterio=2');
    expect(cuerpo).not.toContain('criterio=3');
  });

  it('con un criterio entero enseña ese (TARE-4.5)', async () => {
    const cuerpo = await cuerpoCon(`${CONSULTA}&criterio=2`);

    expect(cuerpo).toContain('criterio=1');
    expect(cuerpo).toContain('criterio=3');
  });

  it('con algo que no es un entero, el primero (TARE-4.5)', async () => {
    const primero = await cuerpoCon(CONSULTA);

    expect(await cuerpoCon(`${CONSULTA}&criterio=dos`)).toBe(primero);
    expect(await cuerpoCon(`${CONSULTA}&criterio=1.5`)).toBe(primero);
    expect(await cuerpoCon(`${CONSULTA}&criterio=`)).toBe(primero);
  });

  it('un criterio negativo o que se pasa del rango lo acota la vista al primero o al último (TARE-4.5)', async () => {
    const primero = await cuerpoCon(CONSULTA);
    const ultimo = await cuerpoCon(`${CONSULTA}&criterio=3`);

    expect(await cuerpoCon(`${CONSULTA}&criterio=-4`)).toBe(primero);
    expect(await cuerpoCon(`${CONSULTA}&criterio=0`)).toBe(primero);
    expect(await cuerpoCon(`${CONSULTA}&criterio=99`)).toBe(ultimo);
  });
});
