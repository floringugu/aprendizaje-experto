import { describe, expect, it } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import { DOMINIO_VACIO, LUNES, MARTES, RUTA, guardada, recargada } from './persistencia-fabricas.ts';

// La parte `autoexplicaciones` de `progreso.json` (AYUD-6, PANT-2): va dentro de cada dominio, sin ninguna no se
// escribe, y un fichero anterior a ellas carga sin ninguna.

const revisa = (lugar: string): string => `progreso.json no cumple el formato: revisa ${lugar}.`;

const MULTILINEA = '  Primero A.\nLuego B,\tcon «comillas» y "dobles".  \n';

/** Una persona con tres autoexplicaciones en «ficticio», en un orden que no es el de sus fechas, y una en «otro». */
function personaConAutoexplicaciones(): EstadoPersona {
  const persona = new EstadoPersona();
  const { autoexplicaciones } = persona.estadoDe('ficticio');
  autoexplicaciones.registrar({ fecha: MARTES, objetivo: 'O2', texto: 'Escrita la segunda por fecha.' });
  autoexplicaciones.registrar({ fecha: LUNES, objetivo: 'O1', texto: MULTILINEA });
  autoexplicaciones.registrar({ fecha: LUNES, objetivo: 'O1', texto: 'No sé.' });
  persona.estadoDe('otro').autoexplicaciones.registrar({ fecha: MARTES, objetivo: 'P1', texto: 'De otro dominio.' });
  return persona;
}

const todas = (persona: EstadoPersona, dominio: string) => [...persona.estadoDe(dominio).autoexplicaciones.todas];

/** Los dominios del JSON guardado, tal como se leen. */
const dominiosGuardados = (persona: EstadoPersona) =>
  (guardada(persona) as { dominios: Record<string, Record<string, unknown>> }).dominios;

/** El fichero con un solo dominio, «ficticio», con `autoexplicaciones` si se da (`undefined` es no ponerla). */
function fichero(autoexplicaciones?: unknown): Uint8Array {
  const dominio = autoexplicaciones === undefined ? DOMINIO_VACIO : { ...DOMINIO_VACIO, autoexplicaciones };
  return new TextEncoder().encode(JSON.stringify({ version: 1, dominios: { ficticio: dominio } }));
}

/** Una autoexplicación buena del fichero, con lo que se cambie; `undefined` quita la propiedad. */
const escrita = (cambios: Record<string, unknown> = {}) => ({
  fecha: '2026-03-02T09:00:00.000Z',
  objetivo: 'O1',
  texto: 'Porque hace falta A.',
  ...cambios,
});

/** Carga el fichero con esos bytes. */
function cargar(bytes: Uint8Array) {
  const { ficheros, contenidos } = ficherosEnMemoria();
  contenidos.set(RUTA, bytes);
  return cargarProgreso(ficheros);
}

describe('guardar y recargar las autoexplicaciones', () => {
  it('@AYUD-6.3 van y vuelven con su fecha, objetivo, texto tal cual y orden, dominio a dominio', () => {
    const persona = personaConAutoexplicaciones();
    const vuelta = recargada(persona);
    expect(todas(vuelta, 'ficticio')).toStrictEqual(todas(persona, 'ficticio'));
    expect(todas(vuelta, 'otro')).toStrictEqual(todas(persona, 'otro'));
    expect(todas(vuelta, 'ficticio').map((hecha) => hecha.texto)).toStrictEqual([
      'Escrita la segunda por fecha.',
      MULTILINEA,
      'No sé.',
    ]);
  });

  it('PANT-2 la persona recargada lleva en cada dominio un cambio por cada autoexplicación que cargó', () => {
    const vuelta = recargada(personaConAutoexplicaciones());
    expect(vuelta.estadoDe('ficticio').autoexplicaciones.cambios).toBe(3);
    expect(vuelta.estadoDe('otro').autoexplicaciones.cambios).toBe(1);
  });

  it('PANT-2 cada autoexplicación registrada sube en uno los cambios de la persona', () => {
    const persona = new EstadoPersona();
    const antes = persona.cambios;
    persona.estadoDe('ficticio').autoexplicaciones.registrar({ fecha: LUNES, objetivo: 'O1', texto: 'Una.' });
    expect(persona.cambios).toBe(antes + 1);
    persona.estadoDe('otro').autoexplicaciones.registrar({ fecha: LUNES, objetivo: 'P1', texto: 'Otra.' });
    expect(persona.cambios).toBe(antes + 2);
  });

  it('@AYUD-6.3 se guardan en el dominio, con la fecha en texto ISO', () => {
    const { ficticio, otro } = dominiosGuardados(personaConAutoexplicaciones());
    expect(ficticio?.['autoexplicaciones']).toStrictEqual([
      { fecha: '2026-03-03T09:00:00.000Z', objetivo: 'O2', texto: 'Escrita la segunda por fecha.' },
      { fecha: '2026-03-02T09:00:00.000Z', objetivo: 'O1', texto: MULTILINEA },
      { fecha: '2026-03-02T09:00:00.000Z', objetivo: 'O1', texto: 'No sé.' },
    ]);
    expect(otro?.['autoexplicaciones']).toStrictEqual([
      { fecha: '2026-03-03T09:00:00.000Z', objetivo: 'P1', texto: 'De otro dominio.' },
    ]);
  });

  it('el fichero de quien no ha escrito ninguna no lleva la propiedad autoexplicaciones', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio');
    persona.estadoDe('otro').autoexplicaciones.registrar({ fecha: LUNES, objetivo: 'P1', texto: 'Una.' });
    const { ficticio, otro } = dominiosGuardados(persona);
    expect(ficticio).toStrictEqual(DOMINIO_VACIO);
    expect(ficticio).not.toHaveProperty('autoexplicaciones');
    expect(otro).toHaveProperty('autoexplicaciones');
  });
});

describe('cargar un fichero con autoexplicaciones', () => {
  it('un fichero anterior, sin autoexplicaciones, carga sin ninguna', () => {
    const resultado = cargar(fichero());
    expect(resultado.ok && todas(resultado.valor, 'ficticio')).toStrictEqual([]);
  });

  it('una lista vacía carga sin ninguna', () => {
    const resultado = cargar(fichero([]));
    expect(resultado.ok && todas(resultado.valor, 'ficticio')).toStrictEqual([]);
  });

  it('carga las que trae el fichero, con la fecha como Date y el texto sin recortar', () => {
    const resultado = cargar(fichero([escrita({ texto: '  tal cual\n' }), escrita({ objetivo: 'O2' })]));
    expect(resultado.ok && todas(resultado.valor, 'ficticio')).toStrictEqual([
      { fecha: LUNES, objetivo: 'O1', texto: '  tal cual\n' },
      { fecha: LUNES, objetivo: 'O2', texto: 'Porque hace falta A.' },
    ]);
  });

  it('un texto vacío del fichero se carga: lo rechaza el caso de uso al escribir, no el formato', () => {
    const resultado = cargar(fichero([escrita({ texto: '' })]));
    expect(resultado.ok && todas(resultado.valor, 'ficticio')).toHaveLength(1);
  });
});

const LISTA = 'dominios.ficticio.autoexplicaciones';

/** Los valores malos de toda la lista, con el fichero que la lleva. */
const LISTAS_MALAS = [null, {}, 'x', 5].map((valor): [string, unknown, Uint8Array] => [LISTA, valor, fichero(valor)]);

/** Los valores malos de una autoexplicación que ocupa el lugar `posicion` de la lista (la otra es buena). */
function elementosMalos(posicion: number, valores: readonly unknown[]): [string, unknown, Uint8Array][] {
  return valores.map((valor) => {
    const lista = [escrita(), escrita({ objetivo: 'O2' })];
    lista[posicion] = valor as ReturnType<typeof escrita>;
    return [`${LISTA}[${String(posicion)}]`, valor, fichero(lista)];
  });
}

/** Los valores malos de la propiedad `propiedad` de la autoexplicación número `posicion`. */
function propiedadesMalas(posicion: number, propiedad: string, valores: readonly unknown[]) {
  return valores.map((valor): [string, unknown, Uint8Array] => {
    const lista = [escrita(), escrita({ objetivo: 'O2' })];
    lista[posicion] = escrita({ [propiedad]: valor });
    return [`${LISTA}[${String(posicion)}].${propiedad}`, valor, fichero(lista)];
  });
}

const CASOS_MALOS = [
  ...LISTAS_MALAS,
  ...elementosMalos(0, [null, 'x', []]),
  ...elementosMalos(1, [5]),
  ...propiedadesMalas(0, 'texto', [undefined, null, 5]),
  ...propiedadesMalas(1, 'objetivo', [undefined, 5]),
  ...propiedadesMalas(0, 'fecha', [undefined, 'ayer', '']),
  ...propiedadesMalas(1, 'fecha', [5]),
];

describe('cargarProgreso: rechaza las autoexplicaciones que no cumplen el formato, nombrando el lugar', () => {
  it.each(CASOS_MALOS)('«%s» con %j', (lugar, _valor, bytes) => {
    expect(cargar(bytes)).toStrictEqual({ ok: false, motivo: revisa(lugar) });
  });
});
