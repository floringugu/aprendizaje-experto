import { describe, expect, it } from 'vitest';
import { MARCA_DE_LA_IA } from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
import { ICONO_DE_RESPALDO } from '../../../../src/dominio/mate/nombre-e-icono.ts';
import { mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import {
  nombrado,
  propuesta,
  MESA,
  iaQueContesta,
  entorno,
  borradorDe,
  aprobadoDe,
  PETICION,
} from './nombres-e-iconos-fabricas.ts';
import { DOMINIO, RUTA_DEL_BORRADOR, SUGERIDOS_DE_PRUEBA } from './redaccion-fabricas.ts';

// Los casos de uso del nombre y el icono de los objetivos ya aprobados (MATE-10.11 a 10.14), con ficheros en memoria y
// una IA falsa: los rechazos comunes, la revisión, la corrección, la aprobación y la respuesta única. Lo que se pide a
// la IA está en `nombres-e-iconos-pedir.test.ts`; la lógica pura de la mesa, en `propuestas-de-nombre*.test.ts`.

describe('los rechazos comunes, por orden', () => {
  const CASOS_SINCRONOS = [
    [
      'abrirRevisionDeNombres',
      (c: ReturnType<typeof entorno>['casos'], dominio: string) => c.abrirRevisionDeNombres({ dominio }),
    ],
    [
      'corregirNombreEIcono',
      (c: ReturnType<typeof entorno>['casos'], dominio: string) =>
        c.corregirNombreEIcono({ dominio, objetivo: 'O1', nombre: 'Hola' }),
    ],
    [
      'aprobarNombresEIconos',
      (c: ReturnType<typeof entorno>['casos'], dominio: string) => c.aprobarNombresEIconos({ dominio }),
    ],
    [
      'nombresDeLosObjetivos',
      (c: ReturnType<typeof entorno>['casos'], dominio: string) => c.nombresDeLosObjetivos({ dominio }),
    ],
  ] as const;

  it.each(CASOS_SINCRONOS)(
    '%s: un dominio que no pasa dominioValido se rechaza sin leer ni escribir nada (regla que la feature no cubre)',
    (_nombre, lanzar) => {
      const { casos, lecturas, escrituras } = entorno();

      expect(lanzar(casos, '../etc')).toMatchObject({ ok: false, campo: 'dominio' });
      expect([lecturas, escrituras]).toStrictEqual([[], []]);
    },
  );

  it.each(CASOS_SINCRONOS)(
    '%s: un aprobado que no cumple el formato rechaza como leerMesa y no escribe nada (regla que la feature no cubre)',
    (_nombre, lanzar) => {
      const { casos, base, escrituras } = entorno();
      base.ficheros.escribir('contenido/otro.json', new TextEncoder().encode('{"objetivos": 1}'));
      escrituras.length = 0;

      const resultado = lanzar(casos, 'otro');

      expect(resultado).toMatchObject({
        ok: false,
        motivo: expect.stringContaining('no cumple el formato') as unknown,
      });
      expect(escrituras).toStrictEqual([]);
    },
  );

  it('pedirNombresEIconos: un dominio que no pasa dominioValido se rechaza antes de llamar a leerIa ni leer nada (regla que la feature no cubre)', async () => {
    const { ia } = iaQueContesta({});
    const { casos, leerIa, lecturas, escrituras } = entorno(ia);

    const resultado = await casos.pedirNombresEIconos({ dominio: '../etc' });

    expect(leerIa).not.toHaveBeenCalled();
    expect([lecturas, escrituras]).toStrictEqual([[], []]);
    expect(resultado).toMatchObject({ ok: false, campo: 'dominio' });
  });
});

describe('abrirRevisionDeNombres', () => {
  it('@MATE-10.11 da una fila por objetivo sin nombre o con propuesta, y con sugeridos no pide el catálogo entero', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1', { iconos_sugeridos: SUGERIDOS_DE_PRUEBA })] },
      { objetivos: [objetivo('O1'), nombrado('O3')] },
    );
    const { casos, escrituras } = entorno(undefined, mesa);

    const resultado = casos.abrirRevisionDeNombres(PETICION);

    expect(resultado).toStrictEqual({
      ok: true,
      valor: {
        propuestas: [
          {
            objetivo: 'O1',
            instruccion: '',
            marca: MARCA_DE_LA_IA,
            nombre: 'Propuesta de O1',
            icono: 'i1',
            rejilla: ['i1', ...SUGERIDOS_DE_PRUEBA],
          },
        ],
        catalogoEntero: false,
        longitudMaximaDelNombre: 30,
      },
    });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-10.14 sin propuestas de la IA las filas no llevan rejilla y se enseña el catálogo entero', () => {
    const { casos } = entorno();

    const resultado = casos.abrirRevisionDeNombres(PETICION);

    expect(resultado.ok && resultado.valor.catalogoEntero).toBe(true);
    expect(resultado.ok && resultado.valor.propuestas).toMatchObject([
      { objetivo: 'O1', marca: '', nombre: '', icono: ICONO_DE_RESPALDO, rejilla: [] },
      { objetivo: 'O2', marca: '', nombre: '', icono: ICONO_DE_RESPALDO, rejilla: [] },
    ]);
  });

  it('@MATE-10.14 sin ningún objetivo que revisar no hay filas ni pide el catálogo entero', () => {
    const { casos } = entorno(undefined, mesaDe({}, { objetivos: [nombrado('O3')] }));

    expect(casos.abrirRevisionDeNombres(PETICION)).toStrictEqual({
      ok: true,
      valor: { propuestas: [], catalogoEntero: false, longitudMaximaDelNombre: 30 },
    });
  });
});

describe('corregirNombreEIcono', () => {
  it('@MATE-10.12 guarda el cambio en la propuesta del borrador, escrita por la persona, y no toca el aprobado', () => {
    const { casos, contenidos, escrituras } = entorno();
    const aprobadoAntes = aprobadoDe(contenidos);

    const resultado = casos.corregirNombreEIcono({
      dominio: DOMINIO,
      objetivo: 'O1',
      nombre: ' Fracciones ',
      icono: 'b2',
    });

    expect(resultado).toStrictEqual({ ok: true, valor: null });
    expect(borradorDe(contenidos)['propuestas_de_nombre']).toStrictEqual([
      { objetivo: 'O1', nombre: 'Fracciones', icono: 'b2', escrita_por_la_persona: true },
    ]);
    expect(escrituras).toStrictEqual([RUTA_DEL_BORRADOR]);
    expect(aprobadoDe(contenidos)).toStrictEqual(aprobadoAntes);
  });

  it('@MATE-10.12 cambiar solo el nombre conserva el icono de la propuesta que había', () => {
    const mesa = mesaDe({ propuestas_de_nombre: [propuesta('O1')] }, MESA.aprobado);
    const { casos, contenidos } = entorno(undefined, mesa);

    casos.corregirNombreEIcono({ dominio: DOMINIO, objetivo: 'O1', nombre: 'Otro' });

    expect(borradorDe(contenidos)['propuestas_de_nombre']).toStrictEqual([
      { objetivo: 'O1', nombre: 'Otro', icono: 'i1', escrita_por_la_persona: true },
    ]);
  });

  it('@MATE-10.12 un objetivo que no está en el aprobado rechaza con «objetivo_no_encontrado» y no escribe nada', () => {
    const { casos, escrituras } = entorno();

    const resultado = casos.corregirNombreEIcono({ dominio: DOMINIO, objetivo: 'O9', nombre: 'Hola' });

    expect(resultado).toMatchObject({ ok: false, causa: 'objetivo_no_encontrado' });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-10.2 un nombre que no vale rechaza con el campo «nombre» y no escribe nada', () => {
    const { casos, escrituras } = entorno();

    const resultado = casos.corregirNombreEIcono({ dominio: DOMINIO, objetivo: 'O1', nombre: '   ' });

    expect(resultado).toMatchObject({ ok: false, campo: 'nombre' });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-10.2 un icono fuera del catálogo rechaza con el campo «icono» y no escribe nada', () => {
    const { casos, escrituras } = entorno();

    const resultado = casos.corregirNombreEIcono({ dominio: DOMINIO, objetivo: 'O1', nombre: 'Hola', icono: 'zz' });

    expect(resultado).toMatchObject({ ok: false, campo: 'icono' });
    expect(escrituras).toStrictEqual([]);
  });
});

describe('aprobarNombresEIconos', () => {
  it('@MATE-10.13 pasa las propuestas al aprobado sin los sugeridos y el borrador pierde `propuestas_de_nombre`', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1', { iconos_sugeridos: SUGERIDOS_DE_PRUEBA }), propuesta('O2')] },
      MESA.aprobado,
    );
    const { casos, contenidos } = entorno(undefined, mesa);

    const resultado = casos.aprobarNombresEIconos(PETICION);

    expect(resultado).toStrictEqual({ ok: true, valor: null });
    expect(aprobadoDe(contenidos)['objetivos']).toMatchObject([
      { id: 'O1', nombre: 'Propuesta de O1', icono: 'i1' },
      { id: 'O2', nombre: 'Propuesta de O2', icono: 'i1' },
      { id: 'O3', nombre: 'Nombre de O3', icono: 'b1' },
    ]);
    expect(aprobadoDe(contenidos)['objetivos']).not.toContainEqual(expect.objectContaining({ iconos_sugeridos: [] }));
    expect(JSON.stringify(aprobadoDe(contenidos))).not.toContain('iconos_sugeridos');
    expect(borradorDe(contenidos)).not.toHaveProperty('propuestas_de_nombre');
  });

  it('@MATE-10.13 sin ninguna propuesta acepta y los dos ficheros quedan igual', () => {
    const { casos, contenidos } = entorno();
    const antes = [borradorDe(contenidos), aprobadoDe(contenidos)];

    const resultado = casos.aprobarNombresEIconos(PETICION);

    expect(resultado).toStrictEqual({ ok: true, valor: null });
    expect([borradorDe(contenidos), aprobadoDe(contenidos)]).toStrictEqual(antes);
  });
});

describe('nombresDeLosObjetivos', () => {
  it('@MATE-10.12 la propuesta manda sobre lo aprobado, y éste sobre el nombre de respaldo con «tema-general»', () => {
    const mesa = mesaDe(
      { propuestas_de_nombre: [propuesta('O1', { nombre: 'Propuesto', icono: 'i2' })] },
      { objetivos: [{ ...nombrado('O1'), nombre: 'Aprobado' }, nombrado('O2'), objetivo('O3')] },
    );
    const { casos, escrituras } = entorno(undefined, mesa);

    const resultado = casos.nombresDeLosObjetivos(PETICION);

    expect(resultado).toStrictEqual({
      ok: true,
      valor: [
        { objetivo: 'O1', nombre: 'Propuesto', icono: 'i2' },
        { objetivo: 'O2', nombre: 'Nombre de O2', icono: 'b1' },
        { objetivo: 'O3', nombre: 'Instrucción de O3', icono: ICONO_DE_RESPALDO },
      ],
    });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-10.12 el nombre de respaldo se recorta al máximo de `longitud_maxima_nombre_objetivo`', () => {
    const larga = { ...objetivo('O1'), instruccion: 'Calcula el área de un triángulo conociendo su base y su altura' };
    const { casos } = entorno(undefined, mesaDe({}, { objetivos: [larga] }));

    const resultado = casos.nombresDeLosObjetivos(PETICION);

    expect(resultado.ok && resultado.valor[0]?.nombre.length).toBeLessThanOrEqual(30);
    expect(resultado.ok && resultado.valor[0]?.nombre).not.toBe(larga.instruccion);
  });
});
