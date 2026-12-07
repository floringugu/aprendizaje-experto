import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { CorreccionDelExamen, ResultadoDelExamen } from '../../../../src/aplicacion/tare/examen-final.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-examen-correccion.ts';
import {
  HOSTIL,
  HOSTIL_ESCAPADO,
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

type Criterio = CorreccionDelExamen['criterios'][number];

/** Un criterio de «p2», con nivel y, si lo hay, el nivel que basta. */
function criterio(nombre: string, nivel: number, nivelQueBasta?: number): Criterio {
  return {
    criterio: nombre,
    nivel,
    ...(nivelQueBasta === undefined ? {} : { nivelQueBasta }),
    descriptorNivel: `descriptor ${nombre}`,
    descriptorNivelMaximo: `máximo ${nombre}`,
    justificacion: `porque ${nombre}`,
    notas: [nivel, nivel, nivel],
  };
}

/** La corrección de «p2» con esos criterios y, si se da, lo que contestó la persona. */
function correccionDe(criterios: readonly Criterio[], respuesta?: string): Resultado<CorreccionDelExamen> {
  return aceptar({
    pregunta: 'p2',
    enunciado: 'Enunciado de la segunda',
    ...(respuesta === undefined ? {} : { respuesta }),
    criterios,
    resultado: 'fallada',
    avisos: ['la_nota_de_la_ia_puede_tener_errores'],
    notaDudosa: false,
  });
}

/** Un examen entregado en el que «p2» (abierta) está fallada y respondida. */
const P2_FALLADA: Resultado<ResultadoDelExamen> = aceptar({
  corrigiendo: false,
  aprobado: false,
  acierto: { acertadas: 0, cuentan: 1 },
  aciertoParaAprobar: 85,
  preguntas: [{ id: 'p2', objetivo: 'Elasticidad', tipo: 'abierta', resultado: 'fallada', respondida: true }],
  objetivosFallados: ['Elasticidad'],
});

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
      correccion: aceptar({
        pregunta: 'p2',
        enunciado: 'Segunda pregunta',
        criterios: [],
        resultado: 'corrigiendo',
        avisos: [],
        notaDudosa: false,
      }),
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
        aciertoParaAprobar: 85,
        preguntas: [{ id: HOSTIL, objetivo: 'Oferta', tipo: 'abierta', resultado: 'fallada', respondida: true }],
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

describe('el enunciado y la respuesta (TARE-4.5)', () => {
  it('enseña el enunciado y la respuesta de la persona en su cita, escapados', async () => {
    const cuerpo = await cuerpoCon(CONSULTA, { correccion: correccionDe([criterio('Argumento', 1)], HOSTIL) });

    expect(cuerpo).toContain('<p class="enunciado">Enunciado de la segunda</p>');
    expect(cuerpo).toContain(
      `<blockquote class="cita cita--respuesta"><p>Tu respuesta</p><p>${HOSTIL_ESCAPADO}</p></blockquote>`,
    );
    expect(cuerpo).not.toContain(HOSTIL);
  });

  it('sin respuesta, enseña el enunciado y no la cita', async () => {
    const cuerpo = await cuerpoCon(CONSULTA, { correccion: correccionDe([criterio('Argumento', 1)]) });

    expect(cuerpo).toContain('<p class="enunciado">Enunciado de la segunda</p></section>');
    expect(cuerpo).not.toContain('blockquote');
  });
});

describe('el nivel que basta (TARE-4.5)', () => {
  const CRITERIOS = [criterio('Argumento', 1, 2), criterio('Teoría', 2, 2), criterio('Claridad', 1)];

  it('«Tu nivel» es roja por debajo del nivel que basta, y la ficha dice cuál basta', async () => {
    const cuerpo = await cuerpoCon(CONSULTA, { correccion: correccionDe(CRITERIOS) });

    expect(cuerpo).toContain('<span class="marca marca--fallo">Nivel 1</span>');
    expect(cuerpo).toContain(
      '<p class="texto-suave">Para acertar esta pregunta basta el nivel 2 en este criterio.</p></article>',
    );
  });

  it('«Tu nivel» es verde si llega al nivel que basta', async () => {
    const cuerpo = await cuerpoCon(`${CONSULTA}&criterio=2`, { correccion: correccionDe(CRITERIOS) });

    expect(cuerpo).toContain('<span class="marca marca--hecho">Nivel 2</span>');
  });

  it('un criterio sin nivelQueBasta no lleva color ni la línea del nivel que basta', async () => {
    const cuerpo = await cuerpoCon(`${CONSULTA}&criterio=3`, { correccion: correccionDe(CRITERIOS) });

    expect(cuerpo).toContain('<span class="marca">Nivel 1</span>');
    expect(cuerpo).not.toContain('Para acertar');
  });
});

describe('por qué está fallada (TARE-4.5)', () => {
  const MOTIVO =
    '<p>Está fallada porque en «Teoría» tu nivel es el 1 y basta el 3. Un criterio que no llega al nivel que basta ya la falla.</p>';

  it('en el último criterio, tras la marca, con el primer criterio que no llega', async () => {
    const criterios = [criterio('Argumento', 2, 1), criterio('Teoría', 1, 3), criterio('Claridad', 1, 2)];
    const cuerpo = await cuerpoCon(`${CONSULTA}&criterio=3`, {
      resultado: P2_FALLADA,
      correccion: correccionDe(criterios),
    });

    expect(cuerpo).toContain(`</span></div>${MOTIVO}<a class="boton boton--ancho"`);
    expect(cuerpo.split('Está fallada porque').length).toBe(2);
  });

  it('escapa el nombre del criterio', async () => {
    const cuerpo = await cuerpoCon(CONSULTA, {
      resultado: P2_FALLADA,
      correccion: correccionDe([criterio(HOSTIL, 1, 2)]),
    });

    expect(cuerpo).toContain(`en «${HOSTIL_ESCAPADO}» tu nivel es el 1 y basta el 2.`);
    expect(cuerpo).not.toContain(HOSTIL);
  });

  it('fallada sin ningún criterio por debajo, sin motivo (no se inventa)', async () => {
    const criterios = [criterio('Argumento', 2, 2), criterio('Teoría', 1)];
    const cuerpo = await cuerpoCon(`${CONSULTA}&criterio=2`, {
      resultado: P2_FALLADA,
      correccion: correccionDe(criterios),
    });

    expect(cuerpo).toContain('<span class="marca marca--fallo">Fallada</span>');
    expect(cuerpo).not.toContain('Está fallada porque');
  });

  it('acertada, sin motivo aunque un criterio esté por debajo', async () => {
    const cuerpo = await cuerpoCon(`${CONSULTA}&criterio=2`, {
      correccion: correccionDe([criterio('A', 1, 2), criterio('B', 1, 2)]),
    });

    expect(cuerpo).toContain('<span class="marca marca--hecho">Acertada</span>');
    expect(cuerpo).not.toContain('Está fallada porque');
  });
});
