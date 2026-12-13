import { describe, expect, it } from 'vitest';
import type { IntentoDeCalibracion, OrigenDelIntento } from '../../../../src/dominio/cali/intentos.ts';
import { type SiluetaDeCalibracion, siluetasDeCalibracion } from '../../../../src/dominio/cali/siluetas.ts';

/** El mínimo de ítems de los antecedentes del feature. */
const MINIMO = 5;
/** El nombre que se enseña de un objetivo: aquí, su id. */
const ID = (objetivo: string): string => objetivo;
const FECHA = new Date('2026-03-02T10:00:00Z');

interface CambiosDelIntento {
  objetivo?: string;
  correcta?: boolean;
  sinAyuda?: boolean;
  reservado?: boolean;
  fecha?: Date;
  origen?: OrigenDelIntento;
  confianza?: number;
}

/** Un intento de práctica del ítem `item` de O1, con la fecha de los escenarios; `cambios` pisa lo que haga falta. */
function intento(item: string, cambios: CambiosDelIntento = {}): IntentoDeCalibracion {
  const { origen = 'intento', confianza = 50, ...datos } = cambios;
  const base = { item, objetivo: 'O1', correcta: true, sinAyuda: true, reservado: false, fecha: FECHA, ...datos };
  return origen === 'reintento' ? { ...base, origen } : { ...base, origen, confianza };
}

/**
 * «En O1 respondió `total` ítems con una confianza media de `confianza` y acertó `aciertos`»: `total` intentos
 * con esa confianza, los `aciertos` primeros correctos y sin ayuda.
 */
function ultimosIntentos(
  grupo: { objetivo: string; total: number; confianza: number; aciertos: number },
  reservado = false,
): IntentoDeCalibracion[] {
  const marca = reservado ? 'R' : 'P';
  return Array.from({ length: grupo.total }, (_, i) =>
    intento(`${grupo.objetivo}-${marca}${String(i)}`, {
      objetivo: grupo.objetivo,
      confianza: grupo.confianza,
      correcta: i < grupo.aciertos,
      sinAyuda: i < grupo.aciertos,
      reservado,
    }),
  );
}

function deO1(total: number, confianza: number, aciertos: number): IntentoDeCalibracion[] {
  return ultimosIntentos({ objetivo: 'O1', total, confianza, aciertos });
}

/** La silueta de un objetivo y grupo, o `undefined` si no sale. */
function silueta(
  siluetas: SiluetaDeCalibracion[],
  objetivo: string,
  grupo: 'practicados' | 'reservados' = 'practicados',
): SiluetaDeCalibracion | undefined {
  return siluetas.find((s) => s.objetivo === objetivo && s.grupo === grupo);
}

describe('siluetasDeCalibracion', () => {
  it('@CALI-4.1 cada objetivo con ítems respondidos tiene su silueta', () => {
    const intentos = [...deO1(10, 80, 6), ...ultimosIntentos({ objetivo: 'O2', total: 8, confianza: 60, aciertos: 6 })];
    const siluetas = siluetasDeCalibracion(intentos, MINIMO, ID);
    expect(silueta(siluetas, 'O1')?.dibujo).toMatchObject({ contorno: 80, relleno: 60, frecuencia: '6 de 10' });
    expect(silueta(siluetas, 'O2')?.dibujo).toMatchObject({ contorno: 60, relleno: 75, frecuencia: '6 de 8' });
    expect(siluetas.filter((s) => s.objetivo === 'O3')).toEqual([]);
    expect(siluetas).toHaveLength(2);
  });

  it.each([
    {
      confianza: 80,
      aciertos: 5,
      relleno: 50,
      forma: 'contorno_sobresale',
      frase: 'La confianza supera al acierto en 30 puntos',
    },
    { confianza: 60, aciertos: 6, relleno: 60, forma: 'ajustada', frase: 'Confianza y acierto coinciden' },
    {
      confianza: 40,
      aciertos: 7,
      relleno: 70,
      forma: 'relleno_sobresale',
      frase: 'El acierto supera a la confianza en 30 puntos',
    },
  ])(
    '@CALI-4.2 con confianza $confianza y $aciertos aciertos el relleno es $relleno y la forma $forma',
    ({ confianza, aciertos, relleno, forma, frase }) => {
      const [resultado] = siluetasDeCalibracion(deO1(10, confianza, aciertos), MINIMO, ID);
      expect(resultado?.dibujo).toEqual({
        contorno: confianza,
        relleno,
        frecuencia: `${String(aciertos)} de 10`,
        forma,
        frase,
      });
      expect(resultado?.texto).toBe(frase);
    },
  );

  it('@CALI-4.3 los porcentajes salen enteros y la diferencia se calcula con ellos', () => {
    const [resultado] = siluetasDeCalibracion(deO1(7, 80, 4), MINIMO, ID);
    expect(resultado?.dibujo).toMatchObject({
      contorno: 80,
      relleno: 57,
      frecuencia: '4 de 7',
      frase: 'La confianza supera al acierto en 23 puntos',
    });
  });

  it('@CALI-4.4 los reservados tienen su propia silueta y no se mezclan con los practicados', () => {
    const reservados = ultimosIntentos({ objetivo: 'O1', total: 6, confianza: 80, aciertos: 3 }, true);
    const siluetas = siluetasDeCalibracion([...deO1(10, 80, 9), ...reservados], MINIMO, ID);
    expect(siluetas.map((s) => s.grupo)).toEqual(['practicados', 'reservados']);
    expect(silueta(siluetas, 'O1')?.dibujo).toMatchObject({ contorno: 80, relleno: 90, frecuencia: '9 de 10' });
    expect(silueta(siluetas, 'O1', 'reservados')?.dibujo).toMatchObject({
      contorno: 80,
      relleno: 50,
      frecuencia: '3 de 6',
    });
  });

  it('@CALI-4.5 con 4 ítems solo hay el texto «Aún no hay datos suficientes: 4 de 5 ítems», sin silueta', () => {
    const [resultado] = siluetasDeCalibracion(deO1(4, 80, 2), MINIMO, ID);
    expect(resultado?.dibujo).toBeUndefined();
    expect(resultado?.texto).toBe('Aún no hay datos suficientes: 4 de 5 ítems');
  });

  it('@CALI-4.5 con 5 ítems sale la silueta con el contorno al 80 % y el relleno al 40 %, «2 de 5»', () => {
    const [resultado] = siluetasDeCalibracion(deO1(5, 80, 2), MINIMO, ID);
    expect(resultado?.dibujo).toMatchObject({ contorno: 80, relleno: 40, frecuencia: '2 de 5' });
    expect(resultado?.texto).toBe('La confianza supera al acierto en 40 puntos');
  });

  it('@CALI-4.6 el mínimo se aplica por objetivo y por grupo de ítems', () => {
    const intentos = [
      ...deO1(6, 70, 3),
      ...ultimosIntentos({ objetivo: 'O1', total: 4, confianza: 70, aciertos: 1 }, true),
      ...ultimosIntentos({ objetivo: 'O2', total: 2, confianza: 70, aciertos: 1 }),
    ];
    const siluetas = siluetasDeCalibracion(intentos, MINIMO, ID);
    expect(silueta(siluetas, 'O1')?.dibujo).toMatchObject({ contorno: 70, relleno: 50, frecuencia: '3 de 6' });
    const casosNuevos = silueta(siluetas, 'O1', 'reservados');
    expect(casosNuevos?.dibujo).toBeUndefined();
    expect(casosNuevos?.texto).toBe('Aún no hay datos suficientes: 4 de 5 ítems');
    const o2 = silueta(siluetas, 'O2');
    expect(o2?.dibujo).toBeUndefined();
    expect(o2?.texto).toBe('Aún no hay datos suficientes: 2 de 5 ítems');
  });

  it('@CALI-4.7 el intento de exploración no entra en la silueta', () => {
    const intentos = [
      intento('I1', { confianza: 80 }),
      intento('I2', { confianza: 60, correcta: false, sinAyuda: false }),
      intento('I3', { confianza: 90, correcta: false, sinAyuda: false, origen: 'exploracion' }),
    ];
    const [resultado] = siluetasDeCalibracion(intentos, 2, ID);
    expect(resultado?.dibujo).toMatchObject({ contorno: 70, relleno: 50, frecuencia: '1 de 2' });
  });

  it('@CALI-4.8 el mínimo de ítems se lee de la configuración', () => {
    const [resultado] = siluetasDeCalibracion(deO1(3, 80, 2), 3, ID);
    expect(resultado?.dibujo).toMatchObject({ contorno: 80, relleno: 67, frecuencia: '2 de 3' });
  });

  it('@CALI-4.9 las prepreguntas no entran en la silueta', () => {
    const intentos = [
      intento('I1', { confianza: 80 }),
      intento('I2', { confianza: 60, correcta: false, sinAyuda: false }),
      intento('I3', { confianza: 90, correcta: false, sinAyuda: false, origen: 'prepregunta' }),
      intento('I4', { confianza: 70, correcta: false, sinAyuda: false, origen: 'prepregunta' }),
    ];
    const [resultado] = siluetasDeCalibracion(intentos, 2, ID);
    expect(resultado?.dibujo).toMatchObject({ contorno: 70, relleno: 50, frecuencia: '1 de 2' });
  });

  it('@CALI-4.10 los reintentos no entran en la silueta', () => {
    const intentos: IntentoDeCalibracion[] = [
      intento('I1', { confianza: 80 }),
      intento('I2', { confianza: 60, correcta: false, sinAyuda: false }),
      intento('I2', { origen: 'reintento', correcta: true }),
    ];
    const [resultado] = siluetasDeCalibracion(intentos, 2, ID);
    expect(resultado?.dibujo).toMatchObject({ contorno: 70, relleno: 50, frecuencia: '1 de 2' });
  });

  it('acertar con ayuda no rellena la silueta, y la ayuda sin acertar tampoco', () => {
    const intentos = [
      intento('I1', { correcta: true, sinAyuda: false }),
      intento('I2', { correcta: false, sinAyuda: true }),
      intento('I3', { correcta: true, sinAyuda: true }),
      intento('I4', { correcta: false, sinAyuda: false }),
    ];
    const [resultado] = siluetasDeCalibracion(intentos, 4, ID);
    expect(resultado?.dibujo).toMatchObject({ relleno: 25, frecuencia: '1 de 4' });
  });

  it('cada ítem cuenta con su último intento, su confianza y su acierto', () => {
    const intentos = [
      intento('I1', { confianza: 90, correcta: true, fecha: new Date('2026-03-01T10:00:00Z') }),
      intento('I1', { confianza: 30, correcta: false, sinAyuda: false, fecha: new Date('2026-03-08T10:00:00Z') }),
    ];
    const [resultado] = siluetasDeCalibracion(intentos, 1, ID);
    expect(resultado?.dibujo).toMatchObject({ contorno: 30, relleno: 0, frecuencia: '0 de 1' });
  });

  it('@CALI-4.3 el contorno y el relleno se redondean al entero más cercano, y la mitad sube', () => {
    // Confianza media 72,5 (sube a 73) y relleno 1 de 8 = 12,5 (sube a 13).
    const intentos = Array.from({ length: 8 }, (_, i) =>
      intento(`I${String(i)}`, { confianza: i < 4 ? 70 : 75, correcta: i === 0, sinAyuda: i === 0 }),
    );
    const [resultado] = siluetasDeCalibracion(intentos, 1, ID);
    expect(resultado?.dibujo).toMatchObject({ contorno: 73, relleno: 13, frecuencia: '1 de 8' });
    expect(resultado?.dibujo?.frase).toBe('La confianza supera al acierto en 60 puntos');
  });

  it('@CALI-4.3 el contorno y el relleno bajan cuando la fracción pasa de la mitad por debajo', () => {
    // Confianza media 492 / 7 = 70,29 (baja a 70) y relleno 1 de 7 = 14,29 (baja a 14).
    const intentos = Array.from({ length: 7 }, (_, i) =>
      intento(`I${String(i)}`, { confianza: i === 0 ? 72 : 70, correcta: i === 0, sinAyuda: i === 0 }),
    );
    const [resultado] = siluetasDeCalibracion(intentos, 1, ID);
    expect(resultado?.dibujo).toMatchObject({ contorno: 70, relleno: 14, frecuencia: '1 de 7' });
  });

  it('los objetivos salen en el orden en que aparecen y los practicados antes que los reservados', () => {
    const intentos = [
      ...ultimosIntentos({ objetivo: 'O2', total: 1, confianza: 50, aciertos: 1 }, true),
      ...ultimosIntentos({ objetivo: 'O2', total: 1, confianza: 50, aciertos: 1 }),
      ...ultimosIntentos({ objetivo: 'O1', total: 1, confianza: 50, aciertos: 1 }),
    ];
    const siluetas = siluetasDeCalibracion(intentos, 1, ID);
    expect(siluetas.map((s) => `${s.objetivo} ${s.grupo}`)).toEqual([
      'O2 practicados',
      'O2 reservados',
      'O1 practicados',
    ]);
  });

  it('@CALI-6.4 el título empieza por el objetivo y el grupo: «O1, ítems practicados» y «O1, casos nuevos»', () => {
    const reservados = ultimosIntentos({ objetivo: 'O1', total: 1, confianza: 50, aciertos: 1 }, true);
    const siluetas = siluetasDeCalibracion([...deO1(1, 50, 1), ...reservados], 1, ID);
    expect(siluetas.map((s) => s.titulo)).toEqual(['O1, ítems practicados', 'O1, casos nuevos']);
  });

  it('@CALI-6.4 el aviso de datos insuficientes también lleva el título de su grupo', () => {
    const reservados = ultimosIntentos({ objetivo: 'O1', total: 1, confianza: 50, aciertos: 1 }, true);
    expect(siluetasDeCalibracion(reservados, MINIMO, ID)[0]?.titulo).toBe('O1, casos nuevos');
  });

  it('@CALI-6.4 el título lleva el nombre del objetivo, no su id', () => {
    const nombres: Record<string, string> = { O1: 'Sumas' };
    const reservados = ultimosIntentos({ objetivo: 'O1', total: 1, confianza: 50, aciertos: 1 }, true);
    const siluetas = siluetasDeCalibracion(
      [...deO1(1, 50, 1), ...reservados],
      1,
      (objetivo) => nombres[objetivo] ?? '?',
    );
    expect(siluetas.map((silueta) => silueta.titulo)).toStrictEqual([
      'Sumas, ítems practicados',
      'Sumas, casos nuevos',
    ]);
    expect(siluetas.map((silueta) => silueta.objetivo)).toStrictEqual(['O1', 'O1']);
  });

  it('sin intentos que cuenten no hay siluetas', () => {
    const soloExploracion = [intento('I1', { origen: 'exploracion' })];
    expect(siluetasDeCalibracion(soloExploracion, 1, ID)).toEqual([]);
  });
});
