import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import {
  textoDeLaTarjeta,
  tarjetaDeRangos,
  tomarLaTarjeta,
} from '../../../../src/aplicacion/pant/tarjeta-de-rangos.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

/** El texto literal de la tarjeta, con la primera y la última semana ya escritas (PANT-12.5). */
function textoEsperado(primera: string, ultima: string): string {
  return (
    'Cada objetivo tiene un rango que dice cómo lo dominas hoy. Bronce: lo estás practicando, con tres niveles según tu ' +
    `acierto. Plata: lo dominas. Oro: lo sigues dominando en la prueba de ${primera}. Diamante: lo sigues ` +
    `dominando en la prueba de ${ultima}. Si dejas de dominarlo, vuelve a Bronce. Cada dominio tiene su fase: ` +
    'Novato, Intermedio, Avanzado y Experto. Los rangos son solo tuyos: no se comparan con nadie.'
  );
}

function parametrosConSemanas(semanas: readonly number[]): ParametrosJson {
  return { retencion_diferida_semanas: { valor: semanas } };
}

function entornoConSemanas(semanas: readonly number[]) {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const entorno: Entorno = {
    dependencias: dependenciasDePrueba(ficheros, () => parametrosConSemanas(semanas)),
    persona: new EstadoPersona(),
  };
  return { entorno, ficheros, contenidos };
}

/** Lo que hay guardado en `preferencias.json`, ya como objeto; `{}` si no hay fichero. */
function guardadoEnPreferencias(contenidos: Map<string, Uint8Array>): Record<string, unknown> {
  const bytes = contenidos.get('preferencias.json');
  if (bytes === undefined) {
    return {};
  }
  const objeto: unknown = JSON.parse(Buffer.from(bytes).toString('utf8'));
  return objeto as Record<string, unknown>;
}

/** Deja `preferencias.json` con ese texto, sea o no JSON válido. */
function dejarGuardado(contenidos: Map<string, Uint8Array>, texto: string): void {
  contenidos.set('preferencias.json', Buffer.from(texto, 'utf8'));
}

describe('textoDeLaTarjeta (@PANT-12.5)', () => {
  it('con [1, 4] es el texto literal con «1 semana» y «4 semanas»', () => {
    expect(textoDeLaTarjeta([1, 4])).toBe(textoEsperado('1 semana', '4 semanas'));
  });

  it('con una sola semana usa el singular en las dos', () => {
    expect(textoDeLaTarjeta([1])).toBe(textoEsperado('1 semana', '1 semana'));
  });

  it('con [2, 6] usa el plural en las dos', () => {
    expect(textoDeLaTarjeta([2, 6])).toBe(textoEsperado('2 semanas', '6 semanas'));
  });

  it('toma la menor para Oro y la mayor para Diamante aunque la lista venga sin ordenar', () => {
    expect(textoDeLaTarjeta([4, 1, 2])).toBe(textoEsperado('1 semana', '4 semanas'));
  });

  it('no nombra ninguna aplicación, marca ni producto', () => {
    expect(textoDeLaTarjeta([1, 4])).not.toMatch(/aplicaci|producto|marca/iu);
  });
});

describe('tarjetaDeRangos (@PANT-12.6)', () => {
  it('es el texto con las semanas de la configuración de ahora', () => {
    const { entorno } = entornoConSemanas([2, 6]);
    expect(tarjetaDeRangos(entorno)).toBe(textoEsperado('2 semanas', '6 semanas'));
  });

  it('se puede pedir cuantas veces se quiera y no escribe nada', () => {
    const { entorno, contenidos } = entornoConSemanas([1, 4]);
    expect(tarjetaDeRangos(entorno)).toBe(tarjetaDeRangos(entorno));
    expect(contenidos.has('preferencias.json')).toBe(false);
  });

  it('falla si la configuración no trae retencion_diferida_semanas', () => {
    const { ficheros } = ficherosEnMemoria();
    const entorno: Entorno = {
      // Sin parámetros en absoluto: `dependenciasDePrueba` trae de fondo las semanas de retención, así que se sustituye `leerParametros`.
      dependencias: { ...dependenciasDePrueba(ficheros, () => ({})), leerParametros: () => ({}) },
      persona: new EstadoPersona(),
    };
    expect(() => tarjetaDeRangos(entorno)).toThrow(/retencion_diferida_semanas/u);
  });
});

describe('tomarLaTarjeta (@PANT-12.1, @PANT-12.2, @PANT-12.3, @PANT-12.4)', () => {
  it('la primera vez devuelve el texto y la guarda como vista', () => {
    const { entorno, ficheros, contenidos } = entornoConSemanas([1, 4]);
    expect(tomarLaTarjeta(entorno, ficheros)).toBe(textoEsperado('1 semana', '4 semanas'));
    expect(guardadoEnPreferencias(contenidos)).toStrictEqual({ tarjetaVista: true });
  });

  it('la segunda vez no devuelve nada', () => {
    const { entorno, ficheros } = entornoConSemanas([1, 4]);
    tomarLaTarjeta(entorno, ficheros);
    expect(tomarLaTarjeta(entorno, ficheros)).toBeUndefined();
  });

  it('con tarjetaVista true no devuelve nada y no escribe', () => {
    const { entorno, ficheros, contenidos } = entornoConSemanas([1, 4]);
    dejarGuardado(contenidos, '{"tarjetaVista":true,"tema":"oscuro"}');
    const antes = contenidos.get('preferencias.json');
    expect(tomarLaTarjeta(entorno, ficheros)).toBeUndefined();
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('un fichero que no es JSON cuenta como no vista', () => {
    const { entorno, ficheros, contenidos } = entornoConSemanas([1, 4]);
    dejarGuardado(contenidos, 'esto no es json');
    expect(tomarLaTarjeta(entorno, ficheros)).toBe(textoEsperado('1 semana', '4 semanas'));
  });

  it('un tarjetaVista que no es true (texto «si») cuenta como no vista', () => {
    const { entorno, ficheros, contenidos } = entornoConSemanas([1, 4]);
    dejarGuardado(contenidos, '{"tarjetaVista":"si"}');
    expect(tomarLaTarjeta(entorno, ficheros)).toBe(textoEsperado('1 semana', '4 semanas'));
    expect(guardadoEnPreferencias(contenidos)['tarjetaVista']).toBe(true);
  });

  it('conserva el resto de claves y no toca avisoVisto', () => {
    const { entorno, ficheros, contenidos } = entornoConSemanas([1, 4]);
    dejarGuardado(contenidos, '{"tema":"oscuro","vibracion":false,"avisoVisto":true}');
    tomarLaTarjeta(entorno, ficheros);
    expect(guardadoEnPreferencias(contenidos)).toStrictEqual({
      tema: 'oscuro',
      vibracion: false,
      avisoVisto: true,
      tarjetaVista: true,
    });
  });

  it('no inventa avisoVisto si no estaba', () => {
    const { entorno, ficheros, contenidos } = entornoConSemanas([1, 4]);
    tomarLaTarjeta(entorno, ficheros);
    expect(Object.keys(guardadoEnPreferencias(contenidos))).not.toContain('avisoVisto');
  });
});
