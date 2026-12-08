import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { RedactorIa } from '../../../../src/aplicacion/comun/puertos.ts';
import { abrirDominio } from '../../../../src/aplicacion/diag/diagnostico.ts';
import { leerDominios } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { redactarBorrador } from '../../../../src/aplicacion/mate/material.ts';
import { leerMesa } from '../../../../src/aplicacion/mate/mesa-guardada.ts';
import { crearRevisionDelMaterial } from '../../../../src/aplicacion/mate/revision-del-material.ts';
import { modeloDeHoy } from '../../../../src/aplicacion/pant/pantalla-hoy.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { codificar, externosDe, item, objetivo } from '../comun/revision-fabricas.ts';
import {
  conPdfEnElMaterial,
  DOCUMENTO,
  DOMINIO,
  entregaCon,
  objetivoEntregado,
  PARAMETROS_DE_NOMBRE,
  RUTA_DEL_APROBADO,
  RUTA_DEL_BORRADOR,
} from './redaccion-fabricas.ts';

// Un dominio con material y sin nada aprobado (MATE-2.1, ticket mate-dominio-nuevo): el aprobado que falta cuenta
// como vacío en la mesa, y el dominio solo entra en el índice, y sale en Hoy, con un objetivo aprobado.

const VACIO = { dominio: DOMINIO, objetivos: [], categorias: [], items: [], tareas: [] };
const SIN_NADA_APROBADO = {
  ok: false,
  causa: 'sin_nada_aprobado',
  motivo: `El dominio «${DOMINIO}» aún no tiene nada aprobado: revisa su borrador en Material.`,
};

/** Un dominio con el borrador dado y sin `contenido/<dominio>.json`: ni siquiera existe el aprobado. */
function sinAprobado(borrador: Record<string, unknown> = {}) {
  const memoria = ficherosEnMemoria();
  memoria.ficheros.escribir(RUTA_DEL_BORRADOR, codificar({ ...VACIO, ...borrador }));
  return memoria;
}

const jsonDe = (bytes: Uint8Array | undefined): unknown => JSON.parse(new TextDecoder().decode(bytes));

const idsDe = (grupos: readonly { readonly piezas: readonly { readonly id: string }[] }[]): string[] =>
  grupos.flatMap(({ piezas }) => piezas.map(({ id }) => id));

function entornoSobre(ficheros: ReturnType<typeof ficherosEnMemoria>['ficheros']): Entorno {
  return { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
}

describe('redactar el primer borrador de un dominio sin aprobado', () => {
  it('se redacta y se guarda solo el borrador, sin crear el aprobado ni apuntar el dominio', async () => {
    const memoria = ficherosEnMemoria();
    conPdfEnElMaterial(memoria.ficheros);
    const ia: RedactorIa = {
      redactar: () => Promise.resolve(entregaCon({ objetivos: [objetivoEntregado('O1')], items: [item('I1')] })),
    };
    const externos = {
      ficheros: memoria.ficheros,
      leerIa: vi.fn((): RedactorIa | undefined => ia),
      leerParametros: () => PARAMETROS_DE_NOMBRE,
    };

    const resultado = await redactarBorrador(externos, { dominio: DOMINIO, documento: DOCUMENTO });

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [] } });
    const borrador = jsonDe(memoria.contenidos.get(RUTA_DEL_BORRADOR)) as { items: { id: string }[] };
    expect(borrador.items.map(({ id }) => id)).toStrictEqual(['I1']);
    expect(memoria.contenidos.has(RUTA_DEL_APROBADO)).toBe(false);
    expect(leerDominios(memoria.ficheros)).toStrictEqual([]);
  });
});

describe('revisar un dominio sin aprobado', () => {
  it('la revisión abre el borrador con el aprobado vacío', () => {
    const { ficheros } = sinAprobado({ objetivos: [objetivo('O1')], items: [item('I1')] });
    const casos = crearRevisionDelMaterial(externosDe(ficheros));

    const abierta = casos.abrirRevision({ dominio: DOMINIO, filtro: 'pendientes' });

    expect(abierta.ok && idsDe(abierta.valor.grupos)).toStrictEqual(['O1', 'I1']);
  });

  it('la mesa leída lleva el aprobado vacío, con los bytes de ese vacío', () => {
    const { ficheros } = sinAprobado();
    const lectura = leerMesa(ficheros, DOMINIO);
    expect(lectura.ok && lectura.valor.mesa.aprobado).toStrictEqual(VACIO);
    expect(lectura.ok && lectura.valor.bytes.aprobado).toStrictEqual(codificar(VACIO));
  });

  it('descartar una pieza no apunta el dominio en el índice', () => {
    const { ficheros } = sinAprobado({ items: [item('I1')] });
    const casos = crearRevisionDelMaterial(externosDe(ficheros));

    expect(casos.descartarPieza({ dominio: DOMINIO, pieza: 'I1' })).toStrictEqual({ ok: true, valor: null });

    expect(leerDominios(ficheros)).toStrictEqual([]);
  });

  it('aprobar el primer objetivo escribe el aprobado y apunta el dominio', () => {
    const { ficheros, contenidos } = sinAprobado({ objetivos: [objetivoEntregado('O1')] });
    const casos = crearRevisionDelMaterial(externosDe(ficheros));

    expect(casos.aprobarPieza({ dominio: DOMINIO, pieza: 'O1' })).toStrictEqual({ ok: true, valor: null });

    const aprobado = jsonDe(contenidos.get(RUTA_DEL_APROBADO)) as { objetivos: { id: string }[] };
    expect(aprobado.objetivos.map(({ id }) => id)).toStrictEqual(['O1']);
    expect(leerDominios(ficheros)).toStrictEqual([DOMINIO]);
  });

  it('deshacer la primera aprobación deja el aprobado sin objetivos y el dominio sigue en el índice', () => {
    const { ficheros, contenidos } = sinAprobado({ objetivos: [objetivoEntregado('O1')] });
    const casos = crearRevisionDelMaterial(externosDe(ficheros));
    casos.aprobarPieza({ dominio: DOMINIO, pieza: 'O1' });

    expect(casos.deshacer({ dominio: DOMINIO })).toStrictEqual({ ok: true, valor: null });

    expect(jsonDe(contenidos.get(RUTA_DEL_APROBADO))).toStrictEqual(VACIO);
    expect(leerDominios(ficheros)).toStrictEqual([DOMINIO]);
  });

  it('un aprobado que existe y no cumple el formato sigue rechazando (D16)', () => {
    const { ficheros } = sinAprobado();
    ficheros.escribir(RUTA_DEL_APROBADO, codificar({ ...VACIO, objetivos: 'no es una lista' }));
    const casos = crearRevisionDelMaterial(externosDe(ficheros));

    const abierta = casos.abrirRevision({ dominio: DOMINIO, filtro: 'pendientes' });

    expect(abierta).toMatchObject({ ok: false, motivo: expect.stringContaining('no cumple el formato') as unknown });
  });

  it('un aprobado que no es JSON sigue rechazando', () => {
    const { ficheros } = sinAprobado();
    ficheros.escribir(RUTA_DEL_APROBADO, new TextEncoder().encode('{'));
    expect(leerMesa(ficheros, DOMINIO)).toStrictEqual({
      ok: false,
      motivo: `No se puede leer ${RUTA_DEL_APROBADO}: no es JSON.`,
    });
  });
});

describe('un dominio sin objetivos aprobados en Hoy y al estudiarlo', () => {
  it.each([
    ['sin fichero aprobado', undefined],
    ['con el aprobado vacío, como tras deshacer la primera aprobación', codificar(VACIO)],
  ])('Hoy no enseña un dominio del índice %s', (_caso, aprobado) => {
    const { ficheros } = sinAprobado();
    ficheros.escribir('dominios.json', codificar([DOMINIO]));
    if (aprobado !== undefined) ficheros.escribir(RUTA_DEL_APROBADO, aprobado);

    expect(modeloDeHoy(entornoSobre(ficheros)).dominios).toStrictEqual([]);
  });

  it.each([
    ['sin fichero aprobado', undefined],
    ['con el aprobado vacío', codificar(VACIO)],
  ])('abrir para estudiar un dominio %s rechaza con el motivo nuevo', (_caso, aprobado) => {
    const { ficheros } = sinAprobado();
    if (aprobado !== undefined) ficheros.escribir(RUTA_DEL_APROBADO, aprobado);

    expect(abrirDominio(entornoSobre(ficheros), { dominio: DOMINIO })).toStrictEqual(SIN_NADA_APROBADO);
  });

  it('un aprobado que no cumple el formato sigue saliendo en Hoy como no se puede abrir', () => {
    const { ficheros } = sinAprobado();
    ficheros.escribir('dominios.json', codificar([DOMINIO]));
    ficheros.escribir(RUTA_DEL_APROBADO, codificar({ ...VACIO, objetivos: 'no es una lista' }));

    expect(modeloDeHoy(entornoSobre(ficheros)).dominios).toMatchObject([
      { dominio: DOMINIO, estado: 'no_se_puede_abrir' },
    ]);
  });
});
