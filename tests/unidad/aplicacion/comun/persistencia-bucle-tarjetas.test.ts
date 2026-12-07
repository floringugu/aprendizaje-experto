import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import { DOMINIO_VACIO, LUNES, guardada, recargada } from './persistencia-fabricas.ts';

// Las tarjetas de calibración del bucle en `progreso.json` (BUCL-2.6, CALI-5.9): `tarjetas` (el objetivo cuyas
// tarjetas enseñó el bucle) y `tarjetasEnsenadas` (el acumulado). Un fichero anterior a ellas carga igual.

const revisa = (lugar: string): string => `progreso.json no cumple el formato: revisa ${lugar}.`;
const ULTIMO = 'dominios.ficticio.bucle.ultimo';
/** El `inicio` del primer bucle, que el segundo guarda como `anterior`. */
const ULTIMO_INICIO = '2026-03-02T09:00:00.000Z';

/** Una persona con un bucle que enseñó las tarjetas de O2 después de las de O1. */
function personaConTarjetas(): EstadoPersona {
  const persona = new EstadoPersona();
  const { bucle } = persona.estadoDe('ficticio');
  bucle.empezar({ inicio: LUNES, desde: 0, hasta: 3, ajustes: [], tarjetas: 'O1' });
  bucle.terminar('si X, entonces Y');
  bucle.empezar({ inicio: LUNES, desde: 3, hasta: 6, ajustes: [], tarjetas: 'O2' });
  return persona;
}

/** El `ultimo` de un bucle ya escrito, con lo que se cambie; `undefined` quita la propiedad. */
const ultimo = (cambios: Readonly<Record<string, unknown>> = {}) => ({
  inicio: '2026-03-02T09:00:00.000Z',
  desde: 0,
  hasta: 3,
  paso: 'resultados',
  ajustes: [],
  tarjetasEnsenadas: [],
  ...cambios,
});

function fichero(bucleUltimo: unknown): Uint8Array {
  const dominio = { ...DOMINIO_VACIO, bucle: { ultimo: bucleUltimo } };
  return new TextEncoder().encode(JSON.stringify({ version: 1, dominios: { ficticio: dominio } }));
}

function cargar(bytes: Uint8Array) {
  const escribir = vi.fn();
  const resultado = cargarProgreso({ leer: () => bytes, escribir });
  expect(escribir).not.toHaveBeenCalled();
  return resultado;
}

describe('persistencia del bucle: tarjetas de calibración', () => {
  it('@CALI-5.9 escribe `tarjetas` y `tarjetasEnsenadas` dentro del último bucle', () => {
    expect(guardada(personaConTarjetas())).toStrictEqual({
      version: 1,
      dominios: {
        ficticio: {
          ...DOMINIO_VACIO,
          bucle: {
            ultimo: ultimo({
              anterior: ULTIMO_INICIO,
              desde: 3,
              hasta: 6,
              tarjetas: 'O2',
              tarjetasEnsenadas: ['O1', 'O2'],
            }),
            intencion: 'si X, entonces Y',
          },
        },
      },
    });
  });

  it('@CALI-5.9 un bucle sin tarjetas no escribe `tarjetas`, pero sí lo ya enseñado', () => {
    const persona = personaConTarjetas();
    const { bucle } = persona.estadoDe('ficticio');
    bucle.empezar({ inicio: LUNES, desde: 6, hasta: 9, ajustes: [] });
    const escrito = guardada(persona);
    const bucleEscrito = (escrito as { dominios: { ficticio: { bucle: { ultimo: object } } } }).dominios.ficticio.bucle;
    expect(bucleEscrito.ultimo).toStrictEqual(
      ultimo({ anterior: ULTIMO_INICIO, desde: 6, hasta: 9, tarjetasEnsenadas: ['O1', 'O2'] }),
    );
  });

  it('@CALI-5.9 ida y vuelta: se recarga el objetivo de las tarjetas y la lista de enseñadas', () => {
    const { ultimo: cargado } = recargada(personaConTarjetas()).estadoDe('ficticio').bucle;
    expect(cargado?.tarjetas).toBe('O2');
    expect(cargado?.tarjetasEnsenadas).toStrictEqual(['O1', 'O2']);
  });

  it('@CALI-5.9 un progreso anterior, sin `tarjetas` ni `tarjetasEnsenadas`, carga con la lista vacía', () => {
    const { tarjetasEnsenadas, ...antiguo } = ultimo();
    expect(tarjetasEnsenadas).toStrictEqual([]);
    const resultado = cargar(fichero(antiguo));
    if (!resultado.ok) throw new Error(resultado.motivo);
    const cargado = resultado.valor.estadoDe('ficticio').bucle.ultimo;
    expect(cargado).toStrictEqual({
      inicio: LUNES,
      desde: 0,
      hasta: 3,
      paso: 'resultados',
      ajustes: [],
      tarjetasEnsenadas: [],
    });
    expect(cargado !== undefined && 'tarjetas' in cargado).toBe(false);
  });

  it.each([
    ['tarjetas', 5],
    ['tarjetas', null],
    ['tarjetasEnsenadas', 'O1'],
    ['tarjetasEnsenadas', null],
    ['tarjetasEnsenadas', {}],
  ])('rechaza «%s» con %j y nombra el lugar', (propiedad, malo) => {
    expect(cargar(fichero(ultimo({ [propiedad]: malo })))).toStrictEqual({
      ok: false,
      motivo: revisa(`${ULTIMO}.${propiedad}`),
    });
  });

  it('rechaza un elemento de `tarjetasEnsenadas` que no es texto, nombrando su posición', () => {
    expect(cargar(fichero(ultimo({ tarjetasEnsenadas: ['O1', 2] })))).toStrictEqual({
      ok: false,
      motivo: revisa(`${ULTIMO}.tarjetasEnsenadas[1]`),
    });
  });
});
