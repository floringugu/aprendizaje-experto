import { describe, expect, it } from 'vitest';
import {
  aciertoEnProblemas,
  ajustarPasosRetirados,
  type EntradaDeAjuste,
  type OrigenDeRespuesta,
  type RespuestaDeLaSemana,
} from '../../../../src/dominio/ayud/ajuste.ts';

/** `total` respuestas del mismo origen, de las que `correctas` son aciertos. */
function respuestas(correctas: number, total: number, origen: OrigenDeRespuesta = 'problema'): RespuestaDeLaSemana[] {
  return Array.from({ length: total }, (_, i) => ({ correcta: i < correctas, origen }));
}

/** Los valores de los antecedentes de la feature: umbral 0,85, 1 paso por ajuste y 3 pasos en total. */
function entrada(cambios: Partial<EntradaDeAjuste>): EntradaDeAjuste {
  return {
    pasosRetirados: 1,
    pasosTotales: 3,
    respuestas: [],
    umbralRetiradaAyuda: 0.85,
    pasosRetiradosPorAjuste: 1,
    ...cambios,
  };
}

describe('ajustarPasosRetirados', () => {
  it.each([
    { antes: 0, aciertos: 20, despues: 1 },
    { antes: 1, aciertos: 17, despues: 2 },
    { antes: 2, aciertos: 16, despues: 1 },
    { antes: 1, aciertos: 10, despues: 0 },
  ])(
    '@AYUD-2.1 con $antes pasos retirados y $aciertos de 20 aciertos quedan $despues',
    ({ antes, aciertos, despues }) => {
      const resultado = ajustarPasosRetirados(entrada({ pasosRetirados: antes, respuestas: respuestas(aciertos, 20) }));
      expect(resultado).toBe(despues);
    },
  );

  it('@AYUD-2.2 con la ayuda completa y un acierto bajo no baja de 0', () => {
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 0, respuestas: respuestas(5, 20) }))).toBe(0);
  });

  it('@AYUD-2.2 con pasos por ajuste 2 y un solo paso retirado, la devolución se queda en 0', () => {
    const resultado = ajustarPasosRetirados(
      entrada({ pasosRetirados: 1, pasosRetiradosPorAjuste: 2, respuestas: respuestas(0, 4) }),
    );
    expect(resultado).toBe(0);
  });

  it('@AYUD-2.3 con toda la ayuda retirada, un acierto alto no retira más', () => {
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 3, respuestas: respuestas(20, 20) }))).toBe(3);
  });

  it('@AYUD-2.3 con pasos por ajuste 2 la retirada se corta en pasosTotales', () => {
    const resultado = ajustarPasosRetirados(
      entrada({ pasosRetirados: 2, pasosRetiradosPorAjuste: 2, respuestas: respuestas(20, 20) }),
    );
    expect(resultado).toBe(3);
  });

  it('@AYUD-2.4 una caída del acierto devuelve un paso', () => {
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 3, respuestas: respuestas(12, 20) }))).toBe(2);
  });

  it('@AYUD-2.5 sin ninguna respuesta no cambia, aunque el umbral fuera 0', () => {
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 1, respuestas: [], umbralRetiradaAyuda: 0 }))).toBe(1);
  });

  it('@AYUD-2.5 sin problemas respondidos no cambia con ninguna ayuda retirada', () => {
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 0, respuestas: [] }))).toBe(0);
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 3, respuestas: [] }))).toBe(3);
  });

  // @AYUD-2.6 («la ayuda no cambia fuera del bucle semanal») es del llamador: esta función solo se
  // ejecuta en el bucle semanal y no guarda estado. Aquí se comprueba que es pura: mismas respuestas,
  // mismo resultado, y la entrada no se modifica.
  it('@AYUD-2.6 es pura: la misma entrada da el mismo resultado y no se modifica', () => {
    const original = entrada({ pasosRetirados: 1, respuestas: respuestas(20, 20) });
    const copia = structuredClone(original);
    const primero = ajustarPasosRetirados(original);
    const segundo = ajustarPasosRetirados(original);
    expect(primero).toBe(2);
    expect(segundo).toBe(primero);
    expect(original).toStrictEqual(copia);
  });

  it.each([
    { umbral: 0.75, pasos: 1, despues: 2 },
    { umbral: 0.75, pasos: 2, despues: 3 },
    { umbral: 0.8, pasos: 1, despues: 0 },
  ])('@AYUD-2.7 con umbral $umbral y $pasos pasos por ajuste, 15 de 20 deja $despues', ({ umbral, pasos, despues }) => {
    const resultado = ajustarPasosRetirados(
      entrada({
        pasosRetirados: 1,
        respuestas: respuestas(15, 20),
        umbralRetiradaAyuda: umbral,
        pasosRetiradosPorAjuste: pasos,
      }),
    );
    expect(resultado).toBe(despues);
  });

  it('@AYUD-2.7 un acierto igual al umbral retira y uno justo por debajo devuelve', () => {
    // 17/20 = 0,85 exacto; 16/20 = 0,8 queda por debajo.
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 1, respuestas: respuestas(17, 20) }))).toBe(2);
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 1, respuestas: respuestas(16, 20) }))).toBe(0);
  });

  it('@AYUD-2.7 con umbral 1 solo retira quien acierta todo', () => {
    const base = { pasosRetirados: 1, umbralRetiradaAyuda: 1 };
    expect(ajustarPasosRetirados(entrada({ ...base, respuestas: respuestas(4, 4) }))).toBe(2);
    expect(ajustarPasosRetirados(entrada({ ...base, respuestas: respuestas(3, 4) }))).toBe(0);
  });

  it('@AYUD-2.1 el acierto es correctas entre problemas, no entre otra cantidad', () => {
    // 1 de 2 = 0,5: con umbral 0,5 retira; con 0,6 devuelve. Dos ítems distintos de los 20 de la feature.
    const unDeDos = respuestas(1, 2);
    expect(ajustarPasosRetirados(entrada({ respuestas: unDeDos, umbralRetiradaAyuda: 0.5 }))).toBe(2);
    expect(ajustarPasosRetirados(entrada({ respuestas: unDeDos, umbralRetiradaAyuda: 0.6 }))).toBe(0);
  });

  it('@AYUD-5.6 una sola respuesta correcta de exploración no cambia la ayuda', () => {
    const resultado = ajustarPasosRetirados(
      entrada({ pasosRetirados: 0, respuestas: respuestas(1, 1, 'exploracion') }),
    );
    expect(resultado).toBe(0);
  });

  it('@AYUD-8.12 solo prepreguntas correctas no cambian la ayuda', () => {
    const resultado = ajustarPasosRetirados(
      entrada({ pasosRetirados: 0, respuestas: respuestas(3, 3, 'prepregunta') }),
    );
    expect(resultado).toBe(0);
  });

  it('@AYUD-5.6 solo prepreguntas y exploración incorrectas tampoco devuelven pasos', () => {
    const resultado = ajustarPasosRetirados(
      entrada({
        pasosRetirados: 2,
        respuestas: [...respuestas(0, 3, 'prepregunta'), ...respuestas(0, 2, 'exploracion')],
      }),
    );
    expect(resultado).toBe(2);
  });

  it('@AYUD-5.6 los aciertos de exploración y prepreguntas no suben el acierto de los problemas', () => {
    // Problemas: 1 de 2 = 0,5 (devuelve). Si se contaran las otras serían 11 de 12 y retiraría.
    const todas = [...respuestas(1, 2), ...respuestas(5, 5, 'exploracion'), ...respuestas(5, 5, 'prepregunta')];
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 2, respuestas: todas }))).toBe(1);
  });

  it('@AYUD-8.12 los fallos de exploración y prepreguntas no bajan el acierto de los problemas', () => {
    // Problemas: 2 de 2 = 1 (retira). Si se contaran las otras serían 2 de 12 y devolvería.
    const todas = [...respuestas(2, 2), ...respuestas(0, 5, 'exploracion'), ...respuestas(0, 5, 'prepregunta')];
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 1, respuestas: todas }))).toBe(2);
  });

  it('@AYUD-2.1 el orden de las respuestas no importa', () => {
    const mezcladas = [
      { correcta: false, origen: 'exploracion' },
      { correcta: true, origen: 'problema' },
      { correcta: true, origen: 'prepregunta' },
      { correcta: false, origen: 'problema' },
    ] satisfies RespuestaDeLaSemana[];
    // Problemas: 1 de 2 = 0,5, por debajo del umbral 0,85.
    expect(ajustarPasosRetirados(entrada({ pasosRetirados: 2, respuestas: mezcladas }))).toBe(1);
  });
});

describe('aciertoEnProblemas', () => {
  it('@AYUD-2.5 sin ninguna respuesta no hay acierto que medir', () => {
    expect(aciertoEnProblemas([])).toBeUndefined();
  });

  it.each<OrigenDeRespuesta>(['exploracion', 'prepregunta'])(
    '@AYUD-5.6 @AYUD-8.12 si solo hay respuestas de %s no hay acierto que medir',
    (origen) => {
      expect(aciertoEnProblemas(respuestas(3, 3, origen))).toBeUndefined();
    },
  );

  it('@AYUD-5.6 @AYUD-8.12 la exploración y las prepreguntas no cuentan, ni aciertos ni fallos', () => {
    const mezcla = [...respuestas(1, 2), ...respuestas(0, 5, 'exploracion'), ...respuestas(5, 5, 'prepregunta')];
    expect(aciertoEnProblemas(mezcla)).toBe(0.5);
  });

  it.each([
    { correctas: 0, total: 4, acierto: 0 },
    { correctas: 3, total: 4, acierto: 0.75 },
    { correctas: 17, total: 20, acierto: 0.85 },
    { correctas: 4, total: 4, acierto: 1 },
  ])('@AYUD-2.1 $correctas de $total problemas correctos dan $acierto', ({ correctas, total, acierto }) => {
    expect(aciertoEnProblemas(respuestas(correctas, total))).toBe(acierto);
  });
});
