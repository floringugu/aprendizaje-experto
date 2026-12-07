import { describe, expect, it } from 'vitest';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import { DOMINIO_VACIO, LUNES, MARTES, RUTA, guardada, recargada } from './persistencia-fabricas.ts';
import { cargarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';

// La parte `cambiosAyuda` de `progreso.json` (AYUD-2.1, INST cambios_ayuda.csv): va dentro de cada dominio, sin
// ninguno no se escribe, y un fichero anterior a ellos carga sin ninguno.

const revisa = (lugar: string): string => `progreso.json no cumple el formato: revisa ${lugar}.`;

/** Una persona con tres cambios en «ficticio», en un orden que no es el de sus fechas, y uno en «otro». */
function personaConCambios(): EstadoPersona {
  const persona = new EstadoPersona();
  persona.estadoDe('ficticio').ayuda.registrarCambios([
    { fecha: MARTES, objetivo: 'O2', pasosRetiradosAntes: 3, pasosRetiradosDespues: 1, aciertoSemana: 0.5 },
    { fecha: LUNES, objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2, aciertoSemana: 0.85 },
  ]);
  persona
    .estadoDe('ficticio')
    .ayuda.registrarCambios([
      { fecha: LUNES, objetivo: 'O1', pasosRetiradosAntes: 2, pasosRetiradosDespues: 3, aciertoSemana: 1 },
    ]);
  persona
    .estadoDe('otro')
    .ayuda.registrarCambios([
      { fecha: MARTES, objetivo: 'P1', pasosRetiradosAntes: 1, pasosRetiradosDespues: 0, aciertoSemana: 0 },
    ]);
  return persona;
}

const cambiosDe = (persona: EstadoPersona, dominio: string) => [...persona.estadoDe(dominio).ayuda.cambiosDeAyuda];

/** Los dominios del JSON guardado, tal como se leen. */
const dominiosGuardados = (persona: EstadoPersona) =>
  (guardada(persona) as { dominios: Record<string, Record<string, unknown>> }).dominios;

/** El fichero con un solo dominio, «ficticio», con `cambiosAyuda` si se da (`undefined` es no ponerla). */
function fichero(cambiosAyuda?: unknown): Uint8Array {
  const dominio = cambiosAyuda === undefined ? DOMINIO_VACIO : { ...DOMINIO_VACIO, cambiosAyuda };
  return new TextEncoder().encode(JSON.stringify({ version: 1, dominios: { ficticio: dominio } }));
}

/** Un cambio bueno del fichero, con lo que se cambie; `undefined` quita la propiedad. */
const cambio = (cambios: Record<string, unknown> = {}) => ({
  fecha: '2026-03-02T09:00:00.000Z',
  objetivo: 'O1',
  pasosRetiradosAntes: 0,
  pasosRetiradosDespues: 2,
  aciertoSemana: 0.85,
  ...cambios,
});

/** Carga el fichero con esos bytes. */
function cargar(bytes: Uint8Array) {
  const { ficheros, contenidos } = ficherosEnMemoria();
  contenidos.set(RUTA, bytes);
  return cargarProgreso(ficheros);
}

describe('guardar y recargar los cambios de ayuda', () => {
  it('@AYUD-2.1 van y vuelven con todos sus campos y su orden, dominio a dominio', () => {
    const persona = personaConCambios();
    const vuelta = recargada(persona);
    expect(cambiosDe(vuelta, 'ficticio')).toStrictEqual(cambiosDe(persona, 'ficticio'));
    expect(cambiosDe(vuelta, 'otro')).toStrictEqual(cambiosDe(persona, 'otro'));
    expect(cambiosDe(vuelta, 'ficticio').map((hecho) => hecho.objetivo)).toStrictEqual(['O2', 'O1', 'O1']);
  });

  it('@AYUD-2.1 se guardan en el dominio, con la fecha en texto ISO', () => {
    const { ficticio, otro } = dominiosGuardados(personaConCambios());
    expect(ficticio?.['cambiosAyuda']).toStrictEqual([
      cambio({
        fecha: '2026-03-03T09:00:00.000Z',
        objetivo: 'O2',
        pasosRetiradosAntes: 3,
        pasosRetiradosDespues: 1,
        aciertoSemana: 0.5,
      }),
      cambio(),
      cambio({ pasosRetiradosAntes: 2, pasosRetiradosDespues: 3, aciertoSemana: 1 }),
    ]);
    expect(otro?.['cambiosAyuda']).toStrictEqual([
      cambio({
        fecha: '2026-03-03T09:00:00.000Z',
        objetivo: 'P1',
        pasosRetiradosAntes: 1,
        pasosRetiradosDespues: 0,
        aciertoSemana: 0,
      }),
    ]);
  });

  it('el fichero de quien no ha tenido ningún cambio no lleva la propiedad cambiosAyuda', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio');
    persona
      .estadoDe('otro')
      .ayuda.registrarCambios([
        { fecha: LUNES, objetivo: 'P1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 1, aciertoSemana: 1 },
      ]);
    const { ficticio, otro } = dominiosGuardados(persona);
    expect(ficticio).toStrictEqual(DOMINIO_VACIO);
    expect(ficticio).not.toHaveProperty('cambiosAyuda');
    expect(otro).toHaveProperty('cambiosAyuda');
  });
});

describe('cargar un fichero con cambios de ayuda', () => {
  it('un fichero anterior, sin cambiosAyuda, carga sin ninguno', () => {
    const resultado = cargar(fichero());
    expect(resultado.ok && cambiosDe(resultado.valor, 'ficticio')).toStrictEqual([]);
  });

  it('una lista vacía carga sin ninguno', () => {
    const resultado = cargar(fichero([]));
    expect(resultado.ok && cambiosDe(resultado.valor, 'ficticio')).toStrictEqual([]);
  });

  it('carga los que trae el fichero, con la fecha como Date y los números tal cual', () => {
    const resultado = cargar(fichero([cambio({ aciertoSemana: 0.9 }), cambio({ objetivo: 'O2', aciertoSemana: 1 })]));
    expect(resultado.ok && cambiosDe(resultado.valor, 'ficticio')).toStrictEqual([
      { fecha: LUNES, objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2, aciertoSemana: 0.9 },
      { fecha: LUNES, objetivo: 'O2', pasosRetiradosAntes: 0, pasosRetiradosDespues: 2, aciertoSemana: 1 },
    ]);
  });
});

const LISTA = 'dominios.ficticio.cambiosAyuda';

/** Un caso malo: el lugar que debe nombrar el rechazo, el valor malo (para el título) y el fichero que lo lleva. */
type CasoMalo = [lugar: string, valor: unknown, bytes: Uint8Array];

/** La lista de dos cambios buenos con `malo` en el lugar `posicion`; devuelve el caso con su `lugar` dentro de él. */
function conMaloEn(posicion: number, malo: unknown, propiedad?: string): CasoMalo {
  const lista: unknown[] = [cambio(), cambio({ objetivo: 'O2' })];
  const lugar = `${LISTA}[${String(posicion)}]`;
  lista[posicion] = propiedad === undefined ? malo : cambio({ [propiedad]: malo });
  return [propiedad === undefined ? lugar : `${lugar}.${propiedad}`, malo, fichero(lista)];
}

/** Los valores malos de la propiedad `propiedad` del cambio número `posicion`. */
const propiedadesMalas = (posicion: number, propiedad: string, valores: readonly unknown[]): CasoMalo[] =>
  valores.map((valor) => conMaloEn(posicion, valor, propiedad));

const CASOS_MALOS: CasoMalo[] = [
  // Toda la lista mal.
  ...[null, {}, 'x', 5].map((valor): CasoMalo => [LISTA, valor, fichero(valor)]),
  // Un elemento que no es un objeto.
  ...[null, 'x', []].map((valor) => conMaloEn(0, valor)),
  conMaloEn(1, 5),
  ...propiedadesMalas(0, 'objetivo', [undefined, null, 5]),
  ...propiedadesMalas(1, 'objetivo', [undefined, 5]),
  ...propiedadesMalas(0, 'fecha', [undefined, 'ayer', '']),
  ...propiedadesMalas(1, 'fecha', [5]),
  ...propiedadesMalas(0, 'pasosRetiradosAntes', [undefined, '1', null]),
  ...propiedadesMalas(1, 'pasosRetiradosDespues', [undefined, '1']),
  ...propiedadesMalas(0, 'aciertoSemana', [undefined, '0.5', null]),
  ...propiedadesMalas(1, 'aciertoSemana', [undefined]),
];

describe('cargarProgreso: rechaza los cambios de ayuda que no cumplen el formato, nombrando el lugar', () => {
  it.each(CASOS_MALOS)('«%s» con %j', (lugar, _valor, bytes) => {
    expect(cargar(bytes)).toStrictEqual({ ok: false, motivo: revisa(lugar) });
  });
});
