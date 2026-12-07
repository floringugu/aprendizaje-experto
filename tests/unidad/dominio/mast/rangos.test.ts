import { describe, expect, it } from 'vitest';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import type { EntradaDeRango, RangoCalculado } from '../../../../src/dominio/mast/rangos.ts';
import { rangoDeDominio, rangoDeObjetivo } from '../../../../src/dominio/mast/rangos.ts';

// Los antecedentes de MAST-9 a MAST-11: cortes del 50 % y el 70 %, y retención a 1 y 4 semanas; el objetivo
// dominado el 2026-03-02 a las 09:00, así que sus ventanas empiezan el 2026-03-09 y el 2026-03-30 a esa hora.
const CORTES = { bronceII: 0.5, bronceIII: 0.7 };
const DOMINADO = new Date('2026-03-02T09:00:00Z');
const SEMANA_1 = new Date('2026-03-09T10:00:00Z');
const SEMANA_4 = new Date('2026-03-30T10:00:00Z');

/** Un objetivo sin dominar, con intentos y 20 ítems respondidos, con los cambios de `cambios`. */
function entrada(cambios: Partial<EntradaDeRango> = {}): EntradaDeRango {
  return {
    dominadoDesde: undefined,
    hayIntentos: true,
    aciertoSinAyuda: 0.4,
    cortes: CORTES,
    semanasDeRetencion: [1, 4],
    pruebasDeRetencion: [],
    ...cambios,
  };
}

/** Un objetivo dominado el `DOMINADO` con esas pruebas de retención. */
const dominadoCon = (pruebas: readonly Date[], semanas: readonly number[] = [1, 4]): RangoCalculado =>
  rangoDeObjetivo(
    entrada({ dominadoDesde: DOMINADO, aciertoSinAyuda: 1, semanasDeRetencion: semanas, pruebasDeRetencion: pruebas }),
  );

describe('rangoDeObjetivo sin dominar', () => {
  it.each<[number, RangoCalculado]>([
    [0.49, { rango: 'Bronce', nivel: 'I' }],
    [0.5, { rango: 'Bronce', nivel: 'II' }],
    [0.69, { rango: 'Bronce', nivel: 'II' }],
    [0.7, { rango: 'Bronce', nivel: 'III' }],
    [0.84, { rango: 'Bronce', nivel: 'III' }],
  ])('@MAST-10.1 un acierto del %s da su nivel de Bronce: el corte ya sube de nivel', (acierto, esperado) => {
    expect(rangoDeObjetivo(entrada({ aciertoSinAyuda: acierto }))).toStrictEqual(esperado);
  });

  it('@MAST-10.1 con el 85 % el objetivo está dominado, y lo decide dominadoDesde, no el acierto', () => {
    expect(rangoDeObjetivo(entrada({ aciertoSinAyuda: 0.85, dominadoDesde: DOMINADO }))).toStrictEqual({
      rango: 'Plata',
    });
    // Sin dominadoDesde, ni el 85 % ni el 100 % pasan de Bronce III: el dominio no se deduce del acierto.
    expect(rangoDeObjetivo(entrada({ aciertoSinAyuda: 0.85 }))).toStrictEqual({ rango: 'Bronce', nivel: 'III' });
  });

  it.each<[number, RangoCalculado]>([
    [0.59, { rango: 'Bronce', nivel: 'I' }],
    [0.6, { rango: 'Bronce', nivel: 'II' }],
    [0.79, { rango: 'Bronce', nivel: 'II' }],
    [0.8, { rango: 'Bronce', nivel: 'III' }],
  ])('@MAST-10.2 con los cortes en 0,60 y 0,80, un acierto del %s da su nivel', (acierto, esperado) => {
    const cortes = { bronceII: 0.6, bronceIII: 0.8 };
    expect(rangoDeObjetivo(entrada({ aciertoSinAyuda: acierto, cortes }))).toStrictEqual(esperado);
  });

  it('regla que la feature no cubre: con intentos pero sin acierto medido (faltan ítems), Bronce I', () => {
    expect(rangoDeObjetivo(entrada({ aciertoSinAyuda: undefined }))).toStrictEqual({ rango: 'Bronce', nivel: 'I' });
  });

  it('@MAST-9.1 sin intentos, sin rango', () => {
    expect(rangoDeObjetivo(entrada({ hayIntentos: false, aciertoSinAyuda: undefined }))).toStrictEqual({});
  });

  it('@MAST-11.1 un objetivo que no está dominado es Bronce aunque tenga pruebas de retención hechas', () => {
    const pruebas = [SEMANA_1, SEMANA_4];
    expect(rangoDeObjetivo(entrada({ aciertoSinAyuda: 0.8, pruebasDeRetencion: pruebas }))).toStrictEqual({
      rango: 'Bronce',
      nivel: 'III',
    });
  });
});

describe('rangoDeObjetivo dominado', () => {
  it.each<[string, readonly Date[], RangoCalculado]>([
    ['sin pruebas, Plata', [], { rango: 'Plata' }],
    ['con la prueba de la semana 1, Oro', [SEMANA_1], { rango: 'Oro' }],
    ['con las de las semanas 1 y 4, Diamante', [SEMANA_1, SEMANA_4], { rango: 'Diamante' }],
    ['con solo la de la semana 4, Diamante', [SEMANA_4], { rango: 'Diamante' }],
  ])('@MAST-9.4 @MAST-9.5 @MAST-10.3 %s, y sin nivel', (_nombre, pruebas, esperado) => {
    expect(dominadoCon(pruebas)).toStrictEqual(esperado);
  });

  it('regla que la feature no cubre: una prueba entre la ventana de la semana 1 y la de la semana 4 da Oro', () => {
    expect(dominadoCon([new Date('2026-03-20T10:00:00Z')])).toStrictEqual({ rango: 'Oro' });
  });

  it('@MAST-9.6 las semanas son las que se le dan: con 2 y 8, la prueba de la semana 2 da Oro y la de la 8, Diamante', () => {
    const semana2 = new Date('2026-03-16T10:00:00Z');
    const semana8 = new Date('2026-04-27T10:00:00Z');
    expect(dominadoCon([semana2], [2, 8])).toStrictEqual({ rango: 'Oro' });
    expect(dominadoCon([semana2, semana8], [2, 8])).toStrictEqual({ rango: 'Diamante' });
    // Con 2 y 8, la prueba del 2026-03-09 (semana 1) cae antes de la primera ventana y no cuenta.
    expect(dominadoCon([SEMANA_1], [2, 8])).toStrictEqual({ rango: 'Plata' });
  });

  it('regla que la feature no cubre: con una sola semana configurada, su prueba ya da Diamante', () => {
    expect(dominadoCon([SEMANA_1], [1])).toStrictEqual({ rango: 'Diamante' });
  });

  it('regla que la feature no cubre: la semana mayor es Diamante aunque la configuración venga sin ordenar', () => {
    expect(dominadoCon([SEMANA_1], [4, 1])).toStrictEqual({ rango: 'Oro' });
    expect(dominadoCon([SEMANA_4], [4, 1])).toStrictEqual({ rango: 'Diamante' });
  });

  it('@MAST-11.3 una prueba anterior a dominadoDesde no cuenta', () => {
    const antes = new Date('2026-03-01T10:00:00Z');
    expect(dominadoCon([antes])).toStrictEqual({ rango: 'Plata' });
    expect(dominadoCon([antes, SEMANA_1])).toStrictEqual({ rango: 'Oro' });
  });

  it('regla que la feature no cubre: la prueba justo en el instante de la ventana ya cuenta, un milisegundo antes no', () => {
    // La ventana de la semana 1 se abre en DOMINADO + 1 semana, a las 09:00 (`fechasDeRetencion`); el «desde» es inclusivo.
    const inicioDeSemana1 = new Date('2026-03-09T09:00:00Z');
    const unMsAntes = new Date(inicioDeSemana1.getTime() - 1);
    expect(dominadoCon([inicioDeSemana1])).toStrictEqual({ rango: 'Oro' });
    expect(dominadoCon([unMsAntes])).toStrictEqual({ rango: 'Plata' });
  });

  it('regla que la feature no cubre: una prueba meses después de la semana mayor sigue dando Diamante', () => {
    // La ventana de la semana mayor no se cierra: la última prueba que toca vale hasta que llegue otra.
    expect(dominadoCon([new Date('2026-08-01T10:00:00Z')])).toStrictEqual({ rango: 'Diamante' });
  });
});

describe('rangoDeDominio', () => {
  it.each<[Fase, boolean, string | undefined]>([
    ['diagnostico', false, undefined],
    ['diagnostico', true, undefined],
    ['novato', false, 'Novato'],
    ['intermedio', false, 'Intermedio'],
    ['avanzado_experto', false, 'Avanzado'],
    ['avanzado_experto', true, 'Experto'],
  ])('@MAST-12.1 la fase %s con nivel experto %s es %s', (fase, nivelExperto, esperado) => {
    expect(rangoDeDominio(fase, nivelExperto)).toBe(esperado);
  });

  it('regla que la feature no cubre: el nivel experto solo cuenta en avanzado_experto', () => {
    expect(rangoDeDominio('novato', true)).toBe('Novato');
    expect(rangoDeDominio('intermedio', true)).toBe('Intermedio');
  });
});
