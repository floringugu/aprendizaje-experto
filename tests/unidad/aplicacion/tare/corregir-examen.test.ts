import { describe, expect, it } from 'vitest';
import {
  cifrasDeLaCorreccion,
  corregirAbiertas,
  corregirConLaIa,
} from '../../../../src/aplicacion/tare/corregir-examen.ts';
import type { ExamenEnCurso } from '../../../../src/aplicacion/tare/estado-examen.ts';
import { cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';
import { EXAMEN_CON_ABIERTAS, niveles, P4, pasadaDeLaIa } from './correccion-auxiliar.ts';
import { DIFERENCIA_MAXIMA, INICIO, PASADAS_POR_PREGUNTA, prepararExamen } from './preparacion-examen.ts';

const CIFRAS = { pasadas: PASADAS_POR_PREGUNTA, diferenciaMaxima: DIFERENCIA_MAXIMA };
const SOLO_P4 = new Map([['P4', 'Mi argumento']]);

/** Lo que corrige la IA de `entrega`, con las notas que da en cada pasada. */
async function corregir(entrega: { respuestas: ReadonlyMap<string, string> }, ...notas: number[]) {
  const { ia } = prepararExamen();
  ia.pasadaDe = niveles(...notas);
  const corregidas = await corregirAbiertas(ia, { examen: EXAMEN_CON_ABIERTAS, ...entrega }, CIFRAS);
  return { corregidas, ia };
}

describe('corregirAbiertas: qué se le pide a la IA', () => {
  it('@TARE-4.1 una cerrada respondida no se le pide a la IA: se corrige sola', async () => {
    const { corregidas, ia } = await corregir({ respuestas: new Map([['P1', 'b']]) });
    expect(ia.correcciones).toStrictEqual([]);
    expect(corregidas).toStrictEqual(new Map());
  });

  it('@TARE-4.1 una abierta sin responder no se le pide a la IA: ya está fallada', async () => {
    const { corregidas, ia } = await corregir({ respuestas: new Map([['P1', 'a']]) });
    expect(ia.correcciones).toHaveLength(0);
    expect(corregidas.size).toBe(0);
  });

  it('@TARE-4.2 pide tantas pasadas por abierta como dicen las cifras, cada una con lo que la IA necesita', async () => {
    const { ia } = await corregir({ respuestas: SOLO_P4 }, 2, 2, 2);
    const peticion = {
      pregunta: 'Enunciado de P4',
      // La rúbrica va sin `nivel_que_basta`: la IA no debe saber qué nota basta.
      rubrica: [{ criterio: 'Argumento', niveles: P4.rubrica[0]?.niveles }],
      respuestaDeReferencia: 'Respuesta de referencia de P4',
      ejemplosPorNivel: P4.ejemplos_por_nivel,
      respuesta: 'Mi argumento',
    };
    expect(ia.correcciones).toStrictEqual([peticion, peticion, peticion]);
  });

  it('@TARE-4.2 con otra cifra de pasadas pide esas: 5 en lugar de 3', async () => {
    const { ia } = prepararExamen();
    ia.pasadaDe = niveles(2, 2, 2, 2, 2);
    const corregidas = await corregirAbiertas(
      ia,
      { examen: EXAMEN_CON_ABIERTAS, respuestas: SOLO_P4 },
      { pasadas: 5, diferenciaMaxima: DIFERENCIA_MAXIMA },
    );
    expect(ia.correcciones).toHaveLength(5);
    expect(corregidas.get('P4')?.criterios[0]?.notas).toStrictEqual([2, 2, 2, 2, 2]);
  });

  it('@TARE-4.2 pide las pasadas de cada abierta respondida, una pregunta tras otra y en el orden del examen', async () => {
    const respuestas = new Map([
      ['P5', 'Respuesta a P5'],
      ['P4', 'Respuesta a P4'],
    ]);
    const { ia } = await corregir({ respuestas }, 2, 2, 2, 1, 1, 1);
    expect(ia.correcciones.map(({ pregunta }) => pregunta)).toStrictEqual([
      'Enunciado de P4',
      'Enunciado de P4',
      'Enunciado de P4',
      'Enunciado de P5',
      'Enunciado de P5',
      'Enunciado de P5',
    ]);
  });

  it('@TARE-4.2 las pasadas de una pregunta se piden a la vez, y la siguiente pregunta no, hasta que acaban', async () => {
    const { ia } = prepararExamen();
    const pendientes: ((json: unknown) => void)[] = [];
    ia.pasadaDe = () =>
      new Promise((resolver) => {
        pendientes.push(resolver);
      });
    const respuestas = new Map([
      ['P4', 'Respuesta a P4'],
      ['P5', 'Respuesta a P5'],
    ]);
    const terminada = corregirAbiertas(ia, { examen: EXAMEN_CON_ABIERTAS, respuestas }, CIFRAS);
    await new Promise((resolver) => setTimeout(resolver, 0));
    // Las tres pasadas de P4 ya están pedidas, sin esperar a ninguna; las de P5 todavía no.
    expect(ia.correcciones.map(({ pregunta }) => pregunta)).toStrictEqual(Array(3).fill('Enunciado de P4'));
    pendientes.splice(0).forEach((resolver) => {
      resolver(pasadaDeLaIa(2));
    });
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(ia.correcciones).toHaveLength(6);
    pendientes.splice(0).forEach((resolver) => {
      resolver(pasadaDeLaIa(2));
    });
    expect((await terminada).size).toBe(2);
  });
});

describe('corregirAbiertas: qué sale de las pasadas', () => {
  it.each<[number[], number, 'acertada' | 'fallada']>([
    [[2, 2, 1], 2, 'acertada'],
    [[1, 2, 1], 1, 'fallada'],
    [[0, 1, 1], 1, 'fallada'],
  ])('@TARE-4.2 las notas %j dan la mediana %i en «Argumento» y la pregunta %s', async (notas, mediana, resultado) => {
    const { corregidas } = await corregir({ respuestas: SOLO_P4 }, ...notas);
    expect(corregidas.get('P4')?.resultado).toBe(resultado);
    expect(corregidas.get('P4')?.criterios[0]?.mediana).toBe(mediana);
    expect(corregidas.get('P4')?.criterios[0]?.notas).toStrictEqual(notas);
  });

  it('@TARE-4.3 las notas 0, 2 y 1 se separan más de un nivel: la pregunta es dudosa', async () => {
    const { corregidas } = await corregir({ respuestas: SOLO_P4 }, 0, 2, 1);
    expect(corregidas.get('P4')?.resultado).toBe('dudosa');
    expect(corregidas.get('P4')?.criterios[0]?.dudosa).toBe(true);
  });

  it('@TARE-4.3 la diferencia máxima sale de las cifras: con 2 niveles, las notas 0, 2 y 1 ya no son dudosas', async () => {
    const { ia } = prepararExamen();
    ia.pasadaDe = niveles(0, 2, 1);
    const corregidas = await corregirAbiertas(
      ia,
      { examen: EXAMEN_CON_ABIERTAS, respuestas: SOLO_P4 },
      { pasadas: PASADAS_POR_PREGUNTA, diferenciaMaxima: 2 },
    );
    expect(corregidas.get('P4')?.resultado).toBe('fallada');
  });

  it('@TARE-4.5 guarda la justificación y los descriptores de la corrección', async () => {
    const { ia } = prepararExamen();
    ia.pasadaDe = () => Promise.resolve(pasadaDeLaIa(1, 'Defiende la postura, pero no cita ninguna teoría.'));
    const corregidas = await corregirAbiertas(ia, { examen: EXAMEN_CON_ABIERTAS, respuestas: SOLO_P4 }, CIFRAS);
    expect(corregidas.get('P4')?.criterios).toStrictEqual([
      {
        criterio: 'Argumento',
        notas: [1, 1, 1],
        mediana: 1,
        justificacion: 'Defiende la postura, pero no cita ninguna teoría.',
        descriptorDeLaMediana: 'da un argumento, pero no lo apoya en la teoría',
        descriptorDelNivelMasAlto: 'da un argumento apoyado en la teoría',
        dudosa: false,
        nivelQueBasta: 2,
      },
    ]);
  });

  it('@TARE-4.3 una pasada que la IA rechaza no cuenta: con las otras dos se corrige', async () => {
    const { ia } = prepararExamen();
    ia.pasadaDe = (_peticion, numero) =>
      numero === 1 ? Promise.reject(new Error('La IA falló')) : Promise.resolve(pasadaDeLaIa(2));
    const corregidas = await corregirAbiertas(ia, { examen: EXAMEN_CON_ABIERTAS, respuestas: SOLO_P4 }, CIFRAS);
    expect(corregidas.get('P4')?.resultado).toBe('acertada');
    expect(corregidas.get('P4')?.criterios[0]?.notas).toStrictEqual([2, 2]);
  });

  it('@TARE-4.3 una pasada que no se lee no cuenta: se ignora la del nivel que no existe', async () => {
    const { ia } = prepararExamen();
    // El nivel 7 no es de «Argumento»; las otras dos pasadas sí se leen.
    ia.pasadaDe = (_peticion, numero) => Promise.resolve(pasadaDeLaIa(numero === 0 ? 7 : 1));
    const corregidas = await corregirAbiertas(ia, { examen: EXAMEN_CON_ABIERTAS, respuestas: SOLO_P4 }, CIFRAS);
    expect(corregidas.get('P4')?.criterios[0]?.notas).toStrictEqual([1, 1]);
  });

  it('@TARE-4.3 un fallo de la IA que se lanza sin devolver una promesa tampoco rechaza: la pasada no cuenta', async () => {
    const { ia } = prepararExamen();
    ia.pasadaDe = () => {
      throw new Error('La IA falló sin promesa');
    };
    const corregidas = await corregirAbiertas(ia, { examen: EXAMEN_CON_ABIERTAS, respuestas: SOLO_P4 }, CIFRAS);
    expect(corregidas).toStrictEqual(new Map());
  });

  it('@TARE-4.3 si ninguna pasada se lee, la pregunta no entra en el resultado y las demás sí', async () => {
    const { ia } = prepararExamen();
    // P4 pide las pasadas 0, 1 y 2 (todas fallan); P5, las 3, 4 y 5 (todas dan 2).
    ia.pasadaDe = (_peticion, numero) =>
      numero < PASADAS_POR_PREGUNTA ? Promise.reject(new Error('La IA falló')) : Promise.resolve(pasadaDeLaIa(2));
    const respuestas = new Map([
      ['P4', 'Respuesta a P4'],
      ['P5', 'Respuesta a P5'],
    ]);
    const corregidas = await corregirAbiertas(ia, { examen: EXAMEN_CON_ABIERTAS, respuestas }, CIFRAS);
    expect([...corregidas.keys()]).toStrictEqual(['P5']);
  });

  it('@TARE-4.1 un examen sin abiertas no pide nada y no corrige nada', async () => {
    const { ia } = prepararExamen();
    const soloCerradas = examenComprobado([modelo({ minutos: 90 })], { minutos: 90, propuesta_por_la_ia: false }, [
      cerradaComprobada('P1', 'O1'),
    ]);
    const corregidas = await corregirAbiertas(ia, { examen: soloCerradas, respuestas: new Map([['P1', 'b']]) }, CIFRAS);
    expect(corregidas).toStrictEqual(new Map());
    expect(ia.correcciones).toHaveLength(0);
  });
});

describe('cifrasDeLaCorreccion', () => {
  it('@TARE-4.2 son las cifras de la configuración, que se leen en cada uso', () => {
    const parametros: Record<string, { valor: unknown }> = {
      correcciones_por_pregunta_abierta: { valor: 5 },
      diferencia_maxima_nota_dudosa: { valor: 2 },
    };
    const { entorno } = prepararExamen(INICIO, parametros);
    expect(cifrasDeLaCorreccion(entorno.dependencias)).toStrictEqual({ pasadas: 5, diferenciaMaxima: 2 });
    parametros['correcciones_por_pregunta_abierta'] = { valor: 7 };
    parametros['diferencia_maxima_nota_dudosa'] = { valor: 0 };
    expect(cifrasDeLaCorreccion(entorno.dependencias)).toStrictEqual({ pasadas: 7, diferenciaMaxima: 0 });
  });

  it('@TARE-4.2 si falta una cifra, falla diciendo cuál', () => {
    const { entorno } = prepararExamen(INICIO, { correcciones_por_pregunta_abierta: { valor: 'tres' } });
    expect(() => cifrasDeLaCorreccion(entorno.dependencias)).toThrow('correcciones_por_pregunta_abierta');
  });
});

describe('corregirConLaIa', () => {
  const EN_CURSO: ExamenEnCurso = { examen: EXAMEN_CON_ABIERTAS, empezadoEn: INICIO, respuestas: SOLO_P4 };

  it('@TARE-4.2 corrige con la IA que da el entorno, con las cifras que recibe', async () => {
    const { entorno, ia } = prepararExamen();
    ia.pasadaDe = niveles(2, 2, 1);
    const corregidas = await corregirConLaIa(entorno, EN_CURSO, CIFRAS);
    expect(corregidas.get('P4')?.resultado).toBe('acertada');
    expect(ia.correcciones).toHaveLength(3);
  });

  it('@TARE-4.3 sin IA configurada no corrige ninguna: quedarán dudosas', async () => {
    const { entorno, quitarLaIa } = prepararExamen();
    quitarLaIa();
    expect(await corregirConLaIa(entorno, EN_CURSO, CIFRAS)).toStrictEqual(new Map());
  });
});
