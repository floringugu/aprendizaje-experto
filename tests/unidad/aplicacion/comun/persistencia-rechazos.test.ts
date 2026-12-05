import { describe, expect, it, vi } from 'vitest';
import { cargarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import type { Ficheros } from '../../../../src/aplicacion/comun/puertos.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import { PROGRESO_CON_DE_TODO, RUTA } from './persistencia-fabricas.ts';

// Cada rechazo de `cargarProgreso` (regla que la feature no cubre): parte de un fichero bueno, estropea una
// sola cosa y comprueba que el motivo nombra `progreso.json` y el lugar exacto, y que el fichero queda intacto.

/** En JSON, un número que no es finito no existe: se escribe como este texto y se cambia por `1e999` (infinito). */
const INFINITO = '<<infinito>>';

const revisa = (lugar: string): string => `progreso.json no cumple el formato: revisa ${lugar}.`;
const NO_ES_JSON = 'progreso.json no es un JSON en UTF-8: revisa el fichero.';

/** El fichero bueno con `valor` en `lugar` (`dominios.ficticio.intentos[0].fecha`); `undefined` quita la propiedad. */
function conValor(lugar: string, valor: unknown): Uint8Array {
  // Por JSON y no con `structuredClone`: este conserva los objetos compartidos (la memoria de SM-2 es una sola).
  const copia = JSON.parse(JSON.stringify(PROGRESO_CON_DE_TODO)) as Record<string, unknown>;
  const camino = lugar.replace(/\[(\d+)\]/g, '.$1').split('.');
  const propiedad = camino.pop() ?? '';
  const contenedor = camino.reduce((actual, clave) => actual[clave] as Record<string, unknown>, copia);
  contenedor[propiedad] = valor;
  return new TextEncoder().encode(JSON.stringify(copia).replaceAll(`"${INFINITO}"`, '1e999'));
}

/** Carga el fichero con esos bytes y comprueba que `cargarProgreso` no escribe nada. */
function cargarSinEscribir(bytes: Uint8Array) {
  const { ficheros, contenidos } = ficherosEnMemoria();
  contenidos.set(RUTA, bytes);
  const escribir = vi.spyOn(ficheros, 'escribir');
  const resultado = cargarProgreso(ficheros);
  expect(escribir).not.toHaveBeenCalled();
  expect(contenidos.get(RUTA)).toBe(bytes);
  return resultado;
}

const DOMINIO = 'dominios.ficticio.';

/** Los valores malos de cada propiedad de un dominio, con su lugar desde `dominios.ficticio.`. */
const MALOS_DEL_DOMINIO: readonly (readonly [string, readonly unknown[]])[] = [
  ['intentos', [undefined, null, {}, 'x', 5]],
  ['intentos[0]', [null, [], 'x', 5]],
  ['intentos[2]', [null]],
  ['intentos[0].fecha', [undefined, null, 5, 'ayer', '']],
  ['intentos[1].contexto', [undefined, 5, 'desconocido', 'toString']],
  ['intentos[0].item', [undefined, null, 5]],
  ['intentos[0].objetivo', [undefined, null, 5]],
  ['intentos[0].correcta', [undefined, null, 1, 'true']],
  ['intentos[0].pasosRetirados', [undefined, null, '2', INFINITO]],
  ['intentos[0].confianza', [null, '0.8', INFINITO]],
  ['cambiosDominado', [undefined, null, {}, 'x']],
  ['cambiosDominado[1]', [null, 'x']],
  ['cambiosDominado[0].fecha', [undefined, 'ayer', 5]],
  ['cambiosDominado[0].objetivo', [undefined, 5]],
  ['cambiosDominado[0].dominado', [undefined, null, 'true']],
  ['cambiosDominado[2].acierto', [undefined, null, '0.9', INFINITO]],
  ['cambiosFase', [undefined, null, {}, 'x']],
  ['cambiosFase[1]', [null, 'x']],
  ['cambiosFase[0].fecha', [undefined, 'ayer', 5]],
  ['cambiosFase[0].anterior', [undefined, 5, 'desconocida', 'toString']],
  ['cambiosFase[1].nueva', [undefined, 5, 'desconocida', 'toString']],
  ['pasosRetirados', [undefined, null, [], 'x', 5]],
  ['pasosRetirados.O1', [null, '3', INFINITO]],
  ['repasos', [undefined, null, [], 'x', 5]],
  ['repasos.horizonte', [null, 5]],
  ['repasos.items', [undefined, null, {}, 'x']],
  ['repasos.items[1]', [null, 'x']],
  ['repasos.items[0].item', [undefined, null, 5]],
  ['repasos.items[1].fecha', [undefined, 'ayer', 5]],
  ['repasos.items[0].sm2', [null, [], 'x', 5]],
  ['repasos.items[1].sm2.repeticiones', [undefined, null, '2', INFINITO]],
  ['repasos.items[1].sm2.intervaloDias', [undefined, null, '6', INFINITO]],
  ['repasos.items[0].sm2.factor', [undefined, null, '2.5', INFINITO]],
];

const CASOS_DEL_DOMINIO = MALOS_DEL_DOMINIO.flatMap(([propiedad, valores]) =>
  valores.map((valor): [string, unknown] => [`${DOMINIO}${propiedad}`, valor]),
);

describe('cargarProgreso: rechaza el fichero que no cumple el formato, nombrando el lugar y sin escribir', () => {
  it.each(CASOS_DEL_DOMINIO)('«%s» con %j', (lugar, valor) => {
    expect(cargarSinEscribir(conValor(lugar, valor))).toStrictEqual({ ok: false, motivo: revisa(lugar) });
  });

  it('en el segundo dominio nombra el segundo dominio', () => {
    const lugar = 'dominios.otro.intentos';
    expect(cargarSinEscribir(conValor(lugar, undefined))).toStrictEqual({ ok: false, motivo: revisa(lugar) });
  });

  it.each([null, [], 'x', 5])('un dominio que vale %j', (valor) => {
    const lugar = 'dominios.ficticio';
    expect(cargarSinEscribir(conValor(lugar, valor))).toStrictEqual({ ok: false, motivo: revisa(lugar) });
  });

  it.each([undefined, 2, 0, '1', null])('la versión %j', (version) => {
    expect(cargarSinEscribir(conValor('version', version))).toStrictEqual({ ok: false, motivo: revisa('version') });
  });

  it.each([undefined, null, [], 'x', 5])('los dominios %j', (dominios) => {
    expect(cargarSinEscribir(conValor('dominios', dominios))).toStrictEqual({ ok: false, motivo: revisa('dominios') });
  });

  it.each([[], null, 5, 'x'])('una raíz que es %j', (raiz) => {
    const bytes = new TextEncoder().encode(JSON.stringify(raiz));
    expect(cargarSinEscribir(bytes)).toStrictEqual({ ok: false, motivo: revisa('la raíz') });
  });
});

describe('cargarProgreso: rechaza el fichero que no es JSON en UTF-8, sin escribir', () => {
  const texto = JSON.stringify(PROGRESO_CON_DE_TODO);

  it.each([
    ['vacío', ''],
    ['texto suelto', 'esto no es un JSON'],
    ['una llave sin cerrar', '{'],
    ['un JSON cortado a la mitad', texto.slice(0, texto.length / 2)],
    ['un JSON con algo detrás', `${texto} y más`],
  ])('%s', (_descripcion, contenido) => {
    const resultado = cargarSinEscribir(new TextEncoder().encode(contenido));
    expect(resultado).toStrictEqual({ ok: false, motivo: NO_ES_JSON });
  });

  it('unos bytes que no son UTF-8, aunque lo demás sea un JSON', () => {
    const bytes = Uint8Array.of(...new TextEncoder().encode('{"version":1,"dominios":{}}'), 0xff);
    expect(cargarSinEscribir(bytes)).toStrictEqual({ ok: false, motivo: NO_ES_JSON });
  });
});

describe('cargarProgreso: lo que no es del formato sigue su camino', () => {
  it('si el disco falla al leer, el error sube tal cual y no se toma por un fichero mal hecho', () => {
    const escribir = vi.fn();
    const ficheros: Ficheros = {
      leer: () => {
        throw new Error('disco roto');
      },
      escribir,
    };
    expect(() => cargarProgreso(ficheros)).toThrow('disco roto');
    expect(escribir).not.toHaveBeenCalled();
  });
});
