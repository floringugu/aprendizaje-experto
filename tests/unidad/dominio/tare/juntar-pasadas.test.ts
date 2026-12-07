import { describe, expect, it } from 'vitest';
import { juntarPasadas, type CriterioACorregir, type Pasada } from '../../../../src/dominio/tare/correccion-abierta.ts';
import {
  ARGUMENTO,
  criterioDeDosNiveles,
  DESCRIPTOR_DEL_1,
  DESCRIPTOR_DEL_2,
  pasadaDeArgumento,
  pasadasDeArgumento,
} from './rubrica-auxiliar.ts';

describe('juntarPasadas con un criterio', () => {
  const RUBRICA = [ARGUMENTO];
  const DIFERENCIA_MAXIMA = 1;

  /** El único criterio corregido de juntar estas pasadas de «Argumento». */
  function corregirArgumento(pasadas: readonly Pasada[], diferenciaMaxima = DIFERENCIA_MAXIMA) {
    const corregida = juntarPasadas(RUBRICA, pasadas, diferenciaMaxima);
    return { resultado: corregida.resultado, criterio: corregida.criterios[0] };
  }

  it.each<[number[], number, 'acertada' | 'fallada']>([
    [[2, 2, 1], 2, 'acertada'],
    [[1, 2, 1], 1, 'fallada'],
    [[0, 1, 1], 1, 'fallada'],
  ])('@TARE-4.2 las tres notas %j dan la mediana %i y la pregunta %s', (niveles, mediana, resultado) => {
    const corregida = corregirArgumento(pasadasDeArgumento(...niveles));

    expect(corregida.resultado).toBe(resultado);
    expect(corregida.criterio?.mediana).toBe(mediana);
    expect(corregida.criterio?.notas).toStrictEqual(niveles);
    expect(corregida.criterio?.dudosa).toBe(false);
  });

  it('@TARE-4.3 si la nota más alta y la más baja se separan más de un nivel, la pregunta es dudosa', () => {
    const corregida = corregirArgumento(pasadasDeArgumento(0, 2, 1));

    expect(corregida.resultado).toBe('dudosa');
    expect(corregida.criterio?.dudosa).toBe(true);
    expect(corregida.criterio?.mediana).toBe(1);
  });

  it('@TARE-4.3 la separación se compara con `diferenciaMaxima`: el límite no es dudosa y pasarlo, sí', () => {
    expect(corregirArgumento(pasadasDeArgumento(1, 1, 2), 1).criterio?.dudosa).toBe(false);
    expect(corregirArgumento(pasadasDeArgumento(1, 1, 2), 0).criterio?.dudosa).toBe(true);
    expect(corregirArgumento(pasadasDeArgumento(0, 2, 1), 2).resultado).toBe('fallada');
  });

  it('@TARE-4.2 las notas salen en el orden de las pasadas, sin ordenar', () => {
    expect(corregirArgumento(pasadasDeArgumento(2, 0, 2, 1), 2).criterio?.notas).toStrictEqual([2, 0, 2, 1]);
  });

  it('@TARE-4.2 con un número par de pasadas, la mediana es la menor de las dos del medio', () => {
    // Ordenadas, 0 1 2 2: las del medio son 1 y 2.
    expect(corregirArgumento(pasadasDeArgumento(2, 0, 2, 1), 2).criterio?.mediana).toBe(1);
    expect(corregirArgumento(pasadasDeArgumento(2, 1)).criterio?.mediana).toBe(1);
    expect(corregirArgumento(pasadasDeArgumento(1, 2)).criterio?.mediana).toBe(1);
  });

  it('@TARE-4.2 con una sola pasada, su nota es la mediana y nunca es dudosa', () => {
    const corregida = corregirArgumento(pasadasDeArgumento(2), 0);

    expect(corregida.criterio?.mediana).toBe(2);
    expect(corregida.criterio?.dudosa).toBe(false);
    expect(corregida.resultado).toBe('acertada');
  });

  it('@TARE-4.3 sin ninguna pasada, la pregunta es dudosa y no tiene criterios', () => {
    expect(juntarPasadas(RUBRICA, [], DIFERENCIA_MAXIMA)).toStrictEqual({ resultado: 'dudosa', criterios: [] });
  });

  it('@TARE-4.5 la justificación es la de la primera pasada cuyo nivel es la mediana', () => {
    const pasadas = [
      pasadaDeArgumento(2, 'Una pasada generosa'),
      pasadaDeArgumento(1, 'La primera con la mediana'),
      pasadaDeArgumento(1, 'La segunda con la mediana'),
    ];

    expect(corregirArgumento(pasadas).criterio?.justificacion).toBe('La primera con la mediana');
  });

  it('@TARE-4.5 si la primera pasada ya tiene la mediana, su justificación es la que sale', () => {
    const pasadas = [pasadaDeArgumento(1, 'Primera'), pasadaDeArgumento(2, 'Segunda'), pasadaDeArgumento(1, 'Tercera')];

    expect(corregirArgumento(pasadas).criterio?.justificacion).toBe('Primera');
  });

  it('@TARE-4.5 mediana 1: da el descriptor del 1, el del nivel más alto y la justificación de la IA', () => {
    const pasadas = [
      pasadaDeArgumento(2, 'Cita la teoría.'),
      pasadaDeArgumento(1, 'Defiende la postura, pero no cita ninguna teoría.'),
      pasadaDeArgumento(1, 'Otra justificación.'),
    ];
    const { criterio } = corregirArgumento(pasadas);

    expect(criterio?.mediana).toBe(1);
    expect(criterio?.descriptorDeLaMediana).toBe(DESCRIPTOR_DEL_1);
    expect(criterio?.descriptorDelNivelMasAlto).toBe(DESCRIPTOR_DEL_2);
    expect(criterio?.justificacion).toBe('Defiende la postura, pero no cita ninguna teoría.');
  });

  it('@TARE-4.5 el nivel más alto es el de número mayor, esté donde esté en la lista de niveles', () => {
    const desordenado: CriterioACorregir = {
      criterio: 'Argumento',
      niveles: [
        { nivel: 2, descriptor: DESCRIPTOR_DEL_2 },
        { nivel: 0, descriptor: 'no da ningún argumento' },
        { nivel: 1, descriptor: DESCRIPTOR_DEL_1 },
      ],
      nivel_que_basta: 2,
    };
    const { criterios } = juntarPasadas([desordenado], pasadasDeArgumento(1, 1, 1), DIFERENCIA_MAXIMA);

    expect(criterios[0]?.descriptorDelNivelMasAlto).toBe(DESCRIPTOR_DEL_2);
    expect(criterios[0]?.descriptorDeLaMediana).toBe(DESCRIPTOR_DEL_1);
  });

  it('@TARE-4.5 una nota con un nivel que no es de la rúbrica no lleva descriptor, pero no rompe la corrección', () => {
    const { criterio, resultado } = corregirArgumento(pasadasDeArgumento(5, 5, 5));

    expect(criterio?.mediana).toBe(5);
    expect(criterio?.descriptorDeLaMediana).toBe('');
    expect(resultado).toBe('acertada');
  });

  it('@TARE-4.2 una pasada sin la nota de un criterio de la rúbrica es un fallo del programa y lanza', () => {
    const sinNota = new Map<string, { nivel: number; justificacion: string }>();

    expect(() => juntarPasadas(RUBRICA, [pasadaDeArgumento(2), sinNota], DIFERENCIA_MAXIMA)).toThrow(
      'La pasada no tiene nota para el criterio «Argumento»',
    );
  });
});

describe('juntarPasadas con varios criterios', () => {
  const DIFERENCIA_MAXIMA = 1;
  const ESTRUCTURA = criterioDeDosNiveles('Estructura', 1);
  const ESTILO = criterioDeDosNiveles('Estilo');
  const RUBRICA = [ARGUMENTO, ESTRUCTURA, ESTILO];

  /** Una pasada con el nivel de «Argumento», el de «Estructura» y el de «Estilo». */
  function pasada(argumento: number, estructura: number, estilo: number): Pasada {
    return new Map([
      ['Estilo', { nivel: estilo, justificacion: `Estilo ${String(estilo)}` }],
      ['Estructura', { nivel: estructura, justificacion: `Estructura ${String(estructura)}` }],
      ['Argumento', { nivel: argumento, justificacion: `Argumento ${String(argumento)}` }],
    ]);
  }

  const todasIguales = (argumento: number, estructura: number, estilo: number): Pasada[] =>
    [1, 2, 3].map(() => pasada(argumento, estructura, estilo));

  it('@TARE-4.2 los criterios salen en el orden de la rúbrica, no en el de las pasadas', () => {
    const { criterios } = juntarPasadas(RUBRICA, todasIguales(2, 1, 1), DIFERENCIA_MAXIMA);

    expect(criterios.map(({ criterio }) => criterio)).toStrictEqual(['Argumento', 'Estructura', 'Estilo']);
    expect(criterios.map(({ justificacion }) => justificacion)).toStrictEqual([
      'Argumento 2',
      'Estructura 1',
      'Estilo 1',
    ]);
  });

  it('@TARE-4.2 está acertada si en todos los criterios con nivel que basta la mediana llega a él', () => {
    expect(juntarPasadas(RUBRICA, todasIguales(2, 1, 1), DIFERENCIA_MAXIMA).resultado).toBe('acertada');
  });

  it('@TARE-4.2 está fallada si en un criterio con nivel que basta la mediana no llega, aunque los demás sí', () => {
    expect(juntarPasadas(RUBRICA, todasIguales(2, 0, 1), DIFERENCIA_MAXIMA).resultado).toBe('fallada');
    expect(juntarPasadas(RUBRICA, todasIguales(1, 1, 1), DIFERENCIA_MAXIMA).resultado).toBe('fallada');
  });

  it('@TARE-4.2 un criterio sin nivel que basta no decide: con su mediana en 0, la pregunta puede estar acertada', () => {
    const { resultado, criterios } = juntarPasadas(RUBRICA, todasIguales(2, 1, 0), DIFERENCIA_MAXIMA);

    expect(criterios[2]?.mediana).toBe(0);
    expect(resultado).toBe('acertada');
  });

  it('@TARE-4.3 es dudosa si algún criterio lo es, aunque los demás estén acertados o fallados', () => {
    const conEstructuraDudosa = [pasada(2, 0, 1), pasada(2, 1, 1), pasada(2, 1, 1)];
    // La separación de «Estructura» es 1 (0 y 1): hace falta una diferencia máxima de 0 para que sea dudosa.
    expect(juntarPasadas(RUBRICA, conEstructuraDudosa, 0).resultado).toBe('dudosa');
    expect(juntarPasadas(RUBRICA, conEstructuraDudosa, 0).criterios.map(({ dudosa }) => dudosa)).toStrictEqual([
      false,
      true,
      false,
    ]);
    expect(juntarPasadas(RUBRICA, conEstructuraDudosa, DIFERENCIA_MAXIMA).resultado).toBe('acertada');
  });

  it('@TARE-4.3 un criterio dudoso sin nivel que basta también hace dudosa la pregunta', () => {
    const conEstiloDudoso = [pasada(2, 1, 0), pasada(2, 1, 1), pasada(2, 1, 1)];

    expect(juntarPasadas(RUBRICA, conEstiloDudoso, 0).resultado).toBe('dudosa');
  });
});

describe('juntarPasadas: el nivel que basta de cada criterio', () => {
  it('@TARE-4.5 cada criterio corregido lleva el nivel que basta de la rúbrica cuando lo tiene', () => {
    const { criterios } = juntarPasadas([ARGUMENTO], pasadasDeArgumento(2), 1);

    expect(criterios[0]?.nivelQueBasta).toBe(2);
  });

  it('@TARE-4.5 un criterio sin nivel que basta sale sin la propiedad, no con undefined', () => {
    const rubrica = [criterioDeDosNiveles('Estilo')];
    const pasada: Pasada = new Map([['Estilo', { nivel: 1, justificacion: 'Bien escrito' }]]);

    const { criterios } = juntarPasadas(rubrica, [pasada], 1);

    expect(criterios[0]).not.toHaveProperty('nivelQueBasta');
  });

  it('@TARE-4.5 cada criterio lleva el suyo, aunque otro de la rúbrica no tenga', () => {
    const rubrica = [criterioDeDosNiveles('Estilo'), criterioDeDosNiveles('Estructura', 1)];
    const pasada: Pasada = new Map([
      ['Estilo', { nivel: 1, justificacion: 'a' }],
      ['Estructura', { nivel: 1, justificacion: 'b' }],
    ]);

    const { criterios } = juntarPasadas(rubrica, [pasada], 1);

    expect(criterios.map((criterio) => 'nivelQueBasta' in criterio)).toStrictEqual([false, true]);
    expect(criterios[1]?.nivelQueBasta).toBe(1);
  });
});
