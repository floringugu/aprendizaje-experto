import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso, guardarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import { PASOS_DEL_BUCLE } from '../../../../src/dominio/bucl/pasos.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import { DOMINIO_VACIO, LUNES, guardada, recargada } from './persistencia-fabricas.ts';

// La parte `bucle` de `progreso.json` (BUCL): se guarda dentro de cada dominio y se recarga con `restaurar`,
// que no cuenta como cambio. Un bucle vacío no se escribe, y un fichero anterior al bucle carga con el vacío.

const AJUSTES = [
  { objetivo: 'O1', pasosRetiradosAntes: 3, pasosRetiradosDespues: 2 },
  { objetivo: 'O2', pasosRetiradosAntes: 0, pasosRetiradosDespues: 1 },
];

const ANTERIOR = new Date('2026-02-23T09:00:00Z');

const revisa = (lugar: string): string => `progreso.json no cumple el formato: revisa ${lugar}.`;

/** Una persona con el dominio «ficticio» y un bucle en curso en el paso 3, con ajustes y con una intención anterior. */
function personaConBucleEnCurso(): EstadoPersona {
  const persona = new EstadoPersona();
  const { bucle } = persona.estadoDe('ficticio');
  bucle.restaurar(
    { inicio: LUNES, desde: 2, hasta: 7, paso: 'ajuste_ayuda', ajustes: AJUSTES, tarjetasEnsenadas: [] },
    'si me atasco, entonces pido ayuda',
  );
  return persona;
}

/** El fichero con un solo dominio, «ficticio», con `bucle` si se da. */
function fichero(bucle?: unknown): Uint8Array {
  const dominio = bucle === undefined ? DOMINIO_VACIO : { ...DOMINIO_VACIO, bucle };
  return new TextEncoder().encode(JSON.stringify({ version: 1, dominios: { ficticio: dominio } }));
}

/** Un `ultimo` bueno, con lo que se cambie. */
const ultimo = (cambios: object = {}) => ({
  inicio: '2026-03-02T09:00:00.000Z',
  desde: 2,
  hasta: 7,
  paso: 'ajuste_ayuda',
  ajustes: AJUSTES,
  tarjetasEnsenadas: [],
  ...cambios,
});

/** Carga el fichero y devuelve el resultado, comprobando que quien carga no escribe nada. */
function cargar(bytes: Uint8Array) {
  const escribir = vi.fn();
  const resultado = cargarProgreso({ leer: () => bytes, escribir });
  expect(escribir).not.toHaveBeenCalled();
  return resultado;
}

function bucleCargado(bytes: Uint8Array) {
  const resultado = cargar(bytes);
  if (!resultado.ok) {
    throw new Error(`Se esperaba cargar el fichero y se rechazó: ${resultado.motivo}`);
  }
  return resultado.valor.estadoDe('ficticio').bucle;
}

describe('guardarProgreso: escribe el bucle de cada dominio', () => {
  it('un bucle en curso va con su inicio en ISO, el paso, los ajustes y la intención', () => {
    expect(guardada(personaConBucleEnCurso())).toStrictEqual({
      version: 1,
      dominios: {
        ficticio: { ...DOMINIO_VACIO, bucle: { ultimo: ultimo(), intencion: 'si me atasco, entonces pido ayuda' } },
      },
    });
  });

  it('un bucle terminado no lleva `paso`', () => {
    const persona = personaConBucleEnCurso();
    persona.estadoDe('ficticio').bucle.terminar('si X, entonces Y');
    const { paso, ...sinPaso } = ultimo();
    expect(paso).toBe('ajuste_ayuda');
    expect(guardada(persona)).toStrictEqual({
      version: 1,
      dominios: { ficticio: { ...DOMINIO_VACIO, bucle: { ultimo: sinPaso, intencion: 'si X, entonces Y' } } },
    });
  });

  it('un bucle en curso sin intención no lleva `intencion`', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').bucle.empezar({ inicio: LUNES, desde: 0, hasta: 3, ajustes: [] });
    expect(guardada(persona)).toStrictEqual({
      version: 1,
      dominios: {
        ficticio: {
          ...DOMINIO_VACIO,
          bucle: {
            ultimo: {
              inicio: '2026-03-02T09:00:00.000Z',
              desde: 0,
              hasta: 3,
              paso: 'resultados',
              ajustes: [],
              tarjetasEnsenadas: [],
            },
          },
        },
      },
    });
  });

  it('un bucle con `anterior` lo guarda en ISO, y sin él no escribe la propiedad', () => {
    const persona = new EstadoPersona();
    const { bucle } = persona.estadoDe('ficticio');
    bucle.empezar({ inicio: ANTERIOR, desde: 0, hasta: 3, ajustes: [] });
    const primero = { inicio: ANTERIOR.toISOString(), desde: 0, hasta: 3, paso: 'resultados', ajustes: [] };
    expect(guardada(persona)).toMatchObject({ dominios: { ficticio: { bucle: { ultimo: primero } } } });
    expect(JSON.stringify(guardada(persona))).not.toContain('anterior');
    bucle.empezar({ inicio: LUNES, desde: 3, hasta: 6, ajustes: [] });
    const segundo = { inicio: LUNES.toISOString(), anterior: ANTERIOR.toISOString(), desde: 3, hasta: 6 };
    expect(guardada(persona)).toMatchObject({ dominios: { ficticio: { bucle: { ultimo: segundo } } } });
  });

  it('una intención sin bucle va sola, sin `ultimo`', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').bucle.restaurar(undefined, 'si X, entonces Y');
    expect(guardada(persona)).toStrictEqual({
      version: 1,
      dominios: { ficticio: { ...DOMINIO_VACIO, bucle: { intencion: 'si X, entonces Y' } } },
    });
  });

  it('sin bucle ni intención no escribe `bucle`', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio');
    expect(guardada(persona)).toStrictEqual({ version: 1, dominios: { ficticio: DOMINIO_VACIO } });
  });

  it('cada dominio lleva su bucle', () => {
    const persona = personaConBucleEnCurso();
    persona.estadoDe('otro');
    expect(guardada(persona)).toStrictEqual({
      version: 1,
      dominios: {
        ficticio: { ...DOMINIO_VACIO, bucle: { ultimo: ultimo(), intencion: 'si me atasco, entonces pido ayuda' } },
        otro: DOMINIO_VACIO,
      },
    });
  });

  it('guardar no cuenta como un cambio', () => {
    const persona = personaConBucleEnCurso();
    const antes = persona.cambios;
    const { ficheros } = ficherosEnMemoria();
    guardarProgreso(ficheros, persona);
    expect(persona.cambios).toBe(antes);
  });
});

describe('cargarProgreso: recarga el bucle', () => {
  it('ida y vuelta de un bucle en curso con ajustes y con intención', () => {
    const { ultimo: cargado, intencion } = recargada(personaConBucleEnCurso()).estadoDe('ficticio').bucle;
    expect(cargado).toStrictEqual({
      inicio: LUNES,
      desde: 2,
      hasta: 7,
      paso: 'ajuste_ayuda',
      ajustes: AJUSTES,
      tarjetasEnsenadas: [],
    });
    expect(cargado?.inicio).toBeInstanceOf(Date);
    expect(intencion).toBe('si me atasco, entonces pido ayuda');
  });

  it('ida y vuelta de un bucle terminado: sin paso y con la intención', () => {
    const persona = personaConBucleEnCurso();
    persona.estadoDe('ficticio').bucle.terminar('si X, entonces Y');
    const bucle = recargada(persona).estadoDe('ficticio').bucle;
    expect(bucle.ultimo).toStrictEqual({
      inicio: LUNES,
      desde: 2,
      hasta: 7,
      paso: undefined,
      ajustes: AJUSTES,
      tarjetasEnsenadas: [],
    });
    expect(bucle.enCurso).toBeUndefined();
    expect(bucle.intencion).toBe('si X, entonces Y');
  });

  it('ida y vuelta de un bucle sin ajustes ni intención', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').bucle.empezar({ inicio: LUNES, desde: 0, hasta: 3, ajustes: [] });
    const bucle = recargada(persona).estadoDe('ficticio').bucle;
    expect(bucle.ultimo).toStrictEqual({
      inicio: LUNES,
      desde: 0,
      hasta: 3,
      paso: 'resultados',
      ajustes: [],
      tarjetasEnsenadas: [],
    });
    expect(bucle.intencion).toBeUndefined();
  });

  it('ida y vuelta de `anterior`: vuelve la misma fecha, como Date', () => {
    const persona = new EstadoPersona();
    const { bucle } = persona.estadoDe('ficticio');
    bucle.empezar({ inicio: ANTERIOR, desde: 0, hasta: 3, ajustes: [] });
    bucle.empezar({ inicio: LUNES, desde: 3, hasta: 6, ajustes: [] });
    const cargado = recargada(persona).estadoDe('ficticio').bucle.ultimo;
    expect(cargado?.anterior).toStrictEqual(ANTERIOR);
    expect(cargado?.anterior).toBeInstanceOf(Date);
    expect(cargado?.inicio).toStrictEqual(LUNES);
  });

  it('un fichero con un bucle sin `anterior` carga igual, sin fecha anterior', () => {
    const cargado = bucleCargado(fichero({ ultimo: ultimo() })).ultimo;
    expect(cargado).toBeDefined();
    expect(cargado).not.toHaveProperty('anterior');
  });

  it('ida y vuelta de una intención sin bucle', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').bucle.restaurar(undefined, 'si X, entonces Y');
    const bucle = recargada(persona).estadoDe('ficticio').bucle;
    expect(bucle.ultimo).toBeUndefined();
    expect(bucle.intencion).toBe('si X, entonces Y');
  });

  it('ida y vuelta de un dominio sin bucle: queda vacío', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio');
    const bucle = recargada(persona).estadoDe('ficticio').bucle;
    expect(bucle.ultimo).toBeUndefined();
    expect(bucle.intencion).toBeUndefined();
  });

  it('un fichero anterior, sin `bucle`, carga con el bucle vacío', () => {
    const bucle = bucleCargado(fichero());
    expect(bucle.ultimo).toBeUndefined();
    expect(bucle.intencion).toBeUndefined();
  });

  it('un `bucle` vacío carga con el bucle vacío', () => {
    const bucle = bucleCargado(fichero({}));
    expect(bucle.ultimo).toBeUndefined();
    expect(bucle.intencion).toBeUndefined();
  });

  it.each(PASOS_DEL_BUCLE)('acepta el paso «%s»', (paso) => {
    expect(bucleCargado(fichero({ ultimo: ultimo({ paso }) })).enCurso?.paso).toBe(paso);
  });

  it('cargar el bucle no cuenta como un cambio: la persona suma lo mismo con bucle que sin él', () => {
    // Las otras partes sí cuentan al cargar (`fijar`): se compara con el mismo fichero sin bucle.
    const conBucle = cargarProgreso(guardadoEnMemoria(personaConBucleEnCurso()));
    const sinBucle = cargarProgreso(guardadoEnMemoria(personaSinBucle()));
    expect(conBucle.ok && conBucle.valor.cambios).toBe(sinBucle.ok && sinBucle.valor.cambios);
    expect(conBucle.ok && conBucle.valor.estadoDe('ficticio').bucle.cambios).toBe(0);
  });
});

/** Los ficheros en memoria con el progreso de `persona` ya guardado. */
function guardadoEnMemoria(persona: EstadoPersona) {
  const { ficheros } = ficherosEnMemoria();
  guardarProgreso(ficheros, persona);
  return ficheros;
}

function personaSinBucle(): EstadoPersona {
  const persona = new EstadoPersona();
  persona.estadoDe('ficticio');
  return persona;
}

describe('cargarProgreso: rechaza un bucle mal formado, nombrando el lugar y sin escribir', () => {
  const BUCLE = 'dominios.ficticio.bucle';
  const ULTIMO = `${BUCLE}.ultimo`;

  /** Los valores malos de cada propiedad, con el fichero que los lleva. */
  const CASOS: readonly (readonly [string, (malo: unknown) => unknown, readonly unknown[]])[] = [
    [BUCLE, (malo) => malo, [null, [], 'x', 5]],
    [ULTIMO, (malo) => ({ ultimo: malo }), [null, [], 'x', 5]],
    [`${ULTIMO}.inicio`, (malo) => ({ ultimo: ultimo({ inicio: malo }) }), ['ayer', '', 5, null]],
    [`${ULTIMO}.anterior`, (malo) => ({ ultimo: ultimo({ anterior: malo }) }), ['ayer', '', 5, null]],
    [`${ULTIMO}.desde`, (malo) => ({ ultimo: ultimo({ desde: malo }) }), ['2', null, 'x', true]],
    [`${ULTIMO}.hasta`, (malo) => ({ ultimo: ultimo({ hasta: malo }) }), ['7', null, [], true]],
    [`${ULTIMO}.paso`, (malo) => ({ ultimo: ultimo({ paso: malo }) }), ['desconocido', 'toString', '', 5, null]],
    [`${ULTIMO}.ajustes`, (malo) => ({ ultimo: ultimo({ ajustes: malo }) }), [null, {}, 'x', 5]],
    [`${ULTIMO}.ajustes[1]`, (malo) => ({ ultimo: ultimo({ ajustes: [AJUSTES[0], malo] }) }), [null, [], 'x', 5]],
    [
      `${ULTIMO}.ajustes[0].objetivo`,
      (malo) => ({ ultimo: ultimo({ ajustes: [{ ...AJUSTES[0], objetivo: malo }] }) }),
      [5, null],
    ],
    [
      `${ULTIMO}.ajustes[0].pasosRetiradosAntes`,
      (malo) => ({ ultimo: ultimo({ ajustes: [{ ...AJUSTES[0], pasosRetiradosAntes: malo }] }) }),
      ['3', null],
    ],
    [
      `${ULTIMO}.ajustes[0].pasosRetiradosDespues`,
      (malo) => ({ ultimo: ultimo({ ajustes: [{ ...AJUSTES[0], pasosRetiradosDespues: malo }] }) }),
      ['2', null],
    ],
    [`${BUCLE}.intencion`, (malo) => ({ intencion: malo }), [5, null, [], {}, true]],
  ];

  it.each(CASOS.flatMap(([lugar, bucleCon, malos]) => malos.map((malo): [string, unknown] => [lugar, bucleCon(malo)])))(
    '«%s» con %j',
    (lugar, bucle) => {
      expect(cargar(fichero(bucle))).toStrictEqual({ ok: false, motivo: revisa(lugar) });
    },
  );

  it('faltan propiedades obligatorias de `ultimo`', () => {
    for (const propiedad of ['inicio', 'desde', 'hasta', 'ajustes']) {
      expect(cargar(fichero({ ultimo: ultimo({ [propiedad]: undefined }) }))).toStrictEqual({
        ok: false,
        motivo: revisa(`${ULTIMO}.${propiedad}`),
      });
    }
  });

  it('faltan propiedades obligatorias de un ajuste', () => {
    for (const propiedad of ['objetivo', 'pasosRetiradosAntes', 'pasosRetiradosDespues']) {
      const ajuste = { ...AJUSTES[0], [propiedad]: undefined };
      expect(cargar(fichero({ ultimo: ultimo({ ajustes: [ajuste] }) }))).toStrictEqual({
        ok: false,
        motivo: revisa(`${ULTIMO}.ajustes[0].${propiedad}`),
      });
    }
  });

  it('en el segundo dominio nombra el segundo dominio', () => {
    const bytes = new TextEncoder().encode(
      JSON.stringify({
        version: 1,
        dominios: { ficticio: DOMINIO_VACIO, otro: { ...DOMINIO_VACIO, bucle: { intencion: 5 } } },
      }),
    );
    expect(cargar(bytes)).toStrictEqual({ ok: false, motivo: revisa('dominios.otro.bucle.intencion') });
  });
});
