import { describe, expect, it } from 'vitest';
import { guardarDocumento } from '../../../../src/aplicacion/mate/material-guardado.ts';
import { pedirMasReservados, redactarBorrador } from '../../../../src/aplicacion/mate/material.ts';
import type { RedactorIa } from '../../../../src/aplicacion/comun/puertos.ts';
import { textoDelPdf } from '../../../../src/aplicacion/mate/texto-pdf.ts';
import { pdfDePrueba } from '../../../aceptacion/soporte/pdf.ts';
import { DOMINIO, entregaCon, URL_TEMA3 } from './redaccion-fabricas.ts';
import { item } from '../comun/revision-fabricas.ts';
import { entorno, jsonDe, PETICION, RUTA_DEL_INDICE } from './redaccion-casos-entorno.ts';

// Redactar un trozo de un PDF largo con la IA (MATE-2.19 a 2.36): `redactarBorrador` y `pedirMasReservados` con `desde`
// y `hasta`. El PDF largo es de verdad (Poppler corta sus páginas); el de `entorno`, de 4 bytes, no sirve para cortar.

const LARGO = 'largo.pdf';
const SOBRE_EL_LARGO = { ...PETICION, documento: LARGO };

/** El texto de cada página de un PDF de prueba: distinto en cada una. */
const textosDe = (cuantas: number): string[] =>
  Array.from({ length: cuantas }, (_, n) => `Texto de la página ${String(n + 1)}`);

/** El entorno de los casos con `largo.pdf`, un PDF de 45 páginas, ya en el material. */
function entornoConElLargo(entrega: unknown = {}) {
  const montado = entorno(entrega);
  const textos = textosDe(45);
  guardarDocumento(montado.base.ficheros, DOMINIO, {
    nombre: LARGO,
    bytes: pdfDePrueba(textos.map((texto) => [texto])),
    paginas: textos,
  });
  return montado;
}

interface EntradaDelIndice {
  readonly documento: string;
  readonly redactado?: readonly { desde: number; hasta: number }[];
}

/** Lo redactado de `largo.pdf` según el índice escrito. */
function redactadoDelLargo(contenidos: ReadonlyMap<string, Uint8Array>): EntradaDelIndice['redactado'] {
  const indice = jsonDe(contenidos.get(RUTA_DEL_INDICE)) as EntradaDelIndice[];
  return indice.find(({ documento }) => documento === LARGO)?.redactado;
}

describe('el trozo que se redacta, antes de llamar a la IA', () => {
  it.each([
    { nombre: 'al revés', trozo: { desde: 30, hasta: 21 }, campo: 'desde' },
    { nombre: 'fuera del documento', trozo: { desde: 40, hasta: 50 }, campo: 'hasta' },
    { nombre: 'de 21 páginas', trozo: { desde: 1, hasta: 21 }, campo: 'hasta' },
    { nombre: 'con solo «desde»', trozo: { desde: 5 }, campo: 'hasta' },
  ])('@MATE-2.21 un trozo $nombre se rechaza con el campo $campo, sin IA y sin escribir', async ({ trozo, campo }) => {
    const { externos, peticiones, escrituras } = entornoConElLargo();

    const resultado = await redactarBorrador(externos, { ...SOBRE_EL_LARGO, ...trozo });

    expect(resultado).toMatchObject({ ok: false, campo });
    expect(peticiones).toStrictEqual([]);
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-2.21 sin desde ni hasta, un PDF de 45 páginas se rechaza con el campo desde, sin IA', async () => {
    const { externos, peticiones, escrituras } = entornoConElLargo();

    const resultado = await redactarBorrador(externos, SOBRE_EL_LARGO);

    expect(resultado).toMatchObject({ ok: false, campo: 'desde' });
    expect(peticiones).toStrictEqual([]);
    expect(escrituras).toStrictEqual([]);
  });
});

describe('redactarBorrador de un trozo de un PDF largo', () => {
  it('@MATE-2.20 la IA recibe el PDF cortado, su texto numerado y las páginas, y el índice apunta el trozo', async () => {
    const { contenidos, externos, peticiones } = entornoConElLargo();

    const resultado = await redactarBorrador(externos, { ...SOBRE_EL_LARGO, desde: 1, hasta: 20 });

    expect(resultado.ok).toBe(true);
    const recibida = peticiones[0];
    if (recibida?.pdf === undefined) {
      throw new Error('Se esperaba una petición con PDF');
    }
    expect(peticiones).toHaveLength(1);
    expect(recibida.paginas).toStrictEqual({ desde: 1, hasta: 20 });
    expect(recibida.texto.startsWith('--- Página 1 ---\nTexto de la página 1')).toBe(true);
    expect(recibida.texto.endsWith('--- Página 20 ---\nTexto de la página 20')).toBe(true);
    // El PDF está cortado: solo lleva las 20 páginas del trozo, no las 45 del documento.
    expect(await textoDelPdf(recibida.pdf)).toStrictEqual({ ok: true, valor: textosDe(20) });
    expect(redactadoDelLargo(contenidos)).toStrictEqual([{ desde: 1, hasta: 20 }]);
  });

  it('@MATE-2.26 un trozo separado se apunta aparte, y uno que se toca se junta con el anterior', async () => {
    const { contenidos, externos } = entornoConElLargo();

    await redactarBorrador(externos, { ...SOBRE_EL_LARGO, desde: 1, hasta: 20 });
    await redactarBorrador(externos, { ...SOBRE_EL_LARGO, desde: 41, hasta: 45 });
    expect(redactadoDelLargo(contenidos)).toStrictEqual([
      { desde: 1, hasta: 20 },
      { desde: 41, hasta: 45 },
    ]);

    await redactarBorrador(externos, { ...SOBRE_EL_LARGO, desde: 21, hasta: 30 });
    expect(redactadoDelLargo(contenidos)).toStrictEqual([
      { desde: 1, hasta: 30 },
      { desde: 41, hasta: 45 },
    ]);
  });

  it('@MATE-2.26 un trozo redactado dos veces no se duplica', async () => {
    const { contenidos, externos } = entornoConElLargo();

    await redactarBorrador(externos, { ...SOBRE_EL_LARGO, desde: 1, hasta: 20 });
    await redactarBorrador(externos, { ...SOBRE_EL_LARGO, desde: 1, hasta: 20 });

    expect(redactadoDelLargo(contenidos)).toStrictEqual([{ desde: 1, hasta: 20 }]);
  });

  it('@MATE-2.28 si la IA falla, el fallo se propaga y no se apunta nada', async () => {
    const { externos, contenidos, base, escrituras } = entornoConElLargo();
    const falla: RedactorIa = { redactar: () => Promise.reject(new Error('la IA no responde')) };
    const conIaRota = { ...externos, leerIa: () => falla };
    const indiceAntes = base.contenidos.get(RUTA_DEL_INDICE);

    await expect(redactarBorrador(conIaRota, { ...SOBRE_EL_LARGO, desde: 1, hasta: 20 })).rejects.toThrow(
      'la IA no responde',
    );

    expect(redactadoDelLargo(contenidos)).toBeUndefined();
    expect(contenidos.get(RUTA_DEL_INDICE)).toStrictEqual(indiceAntes);
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-2.35 pedirMasReservados lee el mismo trozo cortado, pero no apunta lo redactado', async () => {
    const { contenidos, externos, peticiones } = entornoConElLargo();

    const resultado = await pedirMasReservados(externos, { ...SOBRE_EL_LARGO, objetivo: 'O1', desde: 1, hasta: 20 });

    expect(resultado.ok).toBe(true);
    const recibida = peticiones[0];
    expect(recibida?.paginas).toStrictEqual({ desde: 1, hasta: 20 });
    expect(recibida?.pdf && (await textoDelPdf(recibida.pdf))).toStrictEqual({ ok: true, valor: textosDe(20) });
    expect(redactadoDelLargo(contenidos)).toBeUndefined();
  });

  it('@MATE-2.25 un borrador con todas las piezas apartadas apunta el trozo igualmente', async () => {
    // Una pieza sin feedback se aparta: la IA entregó, así que el trozo cuenta como redactado.
    const entrega = entregaCon({ items: [{ ...item('I3'), feedback: '' }] });
    const { contenidos, externos } = entornoConElLargo(entrega);

    const resultado = await redactarBorrador(externos, { ...SOBRE_EL_LARGO, desde: 1, hasta: 20 });

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [{ falta: 'feedback' }] } });
    expect(redactadoDelLargo(contenidos)).toStrictEqual([{ desde: 1, hasta: 20 }]);
  });
});

describe('redactarBorrador de una página web con desde y hasta', () => {
  it('@MATE-2.15 desde y hasta absurdos no se rechazan, la IA lee el texto y no se apunta nada', async () => {
    const { base, contenidos, externos, peticiones } = entorno();
    guardarDocumento(base.ficheros, DOMINIO, {
      url: URL_TEMA3,
      copia: new Uint8Array([1]),
      formato: 'html',
      paginas: ['El texto de la página.'],
    });

    const resultado = await redactarBorrador(externos, {
      ...PETICION,
      documento: URL_TEMA3,
      desde: 99,
      hasta: -3,
    });

    expect(resultado.ok).toBe(true);
    expect(peticiones[0]).toMatchObject({ documento: URL_TEMA3, texto: 'El texto de la página.' });
    expect(peticiones[0]?.paginas).toBeUndefined();
    expect(redactadoDelLargo(contenidos)).toBeUndefined();
    const indice = jsonDe(contenidos.get(RUTA_DEL_INDICE)) as EntradaDelIndice[];
    expect(indice.every((entrada) => entrada.redactado === undefined)).toBe(true);
  });
});
