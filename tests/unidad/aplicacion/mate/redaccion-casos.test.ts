import { describe, expect, it } from 'vitest';
import { guardarDocumento } from '../../../../src/aplicacion/mate/material-guardado.ts';
import { pedirMasReservados, redactarBorrador } from '../../../../src/aplicacion/mate/material.ts';
import {
  BYTES_DEL_PDF,
  CATALOGO_DE_PRUEBA,
  DOCUMENTO,
  DOMINIO,
  RUTA_DEL_APROBADO,
  RUTA_DEL_BORRADOR,
  URL_TEMA3,
} from './redaccion-fabricas.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import {
  APROBADO_PARA_LA_IA,
  type Externos,
  CASOS,
  entorno,
  FRASE_DE_LA_PAGINA,
  PETICION,
  TEXTO_DEL_PDF,
} from './redaccion-casos-entorno.ts';

describe.each(CASOS)('$nombre: los rechazos, por orden', ({ lanzar }) => {
  it('un dominio que no pasa dominioValido se rechaza antes de llamar a leerIa, y sin leer ni escribir nada (regla que la feature no cubre)', async () => {
    const { externos, leerIa, lecturas, escrituras } = entorno();

    const resultado = await lanzar(externos, { ...PETICION, dominio: '../etc' });

    expect(resultado).toMatchObject({ ok: false, campo: 'dominio' });
    expect(leerIa).not.toHaveBeenCalled();
    expect([lecturas, escrituras]).toStrictEqual([[], []]);
  });

  it('@MATE-2.4 sin IA rechaza con «sin_ia», sin leer ningún fichero ni escribir nada', async () => {
    const { externos, leerIa, lecturas, escrituras } = entorno();
    leerIa.mockReturnValue(undefined);

    const resultado = await lanzar(externos, PETICION);

    expect(resultado).toMatchObject({ ok: false, causa: 'sin_ia' });
    expect(resultado.ok ? '' : resultado.motivo).toContain('Ajustes');
    expect([lecturas, escrituras]).toStrictEqual([[], []]);
  });

  it('una mesa con un id repetido rechaza como leerMesa, antes de mirar el documento, y no llama a la IA (regla que la feature no cubre)', async () => {
    const { base, externos, peticiones, escrituras } = entorno();
    escribirMesa(base.ficheros, mesaDe({ items: [item('I1')] }, { objetivos: [objetivo('O1')], items: [item('I1')] }));

    const resultado = await lanzar(externos, { ...PETICION, documento: 'tema9.pdf' });

    expect(resultado).toMatchObject({ ok: false, causa: 'id_repetido' });
    expect(resultado.ok ? '' : resultado.motivo).toContain('«I1»');
    expect([peticiones, escrituras]).toStrictEqual([[], []]);
  });

  it('un aprobado que no es JSON rechaza como leerMesa y no escribe nada (regla que la feature no cubre)', async () => {
    const { contenidos, externos, peticiones, escrituras } = entorno();
    contenidos.set(RUTA_DEL_APROBADO, new TextEncoder().encode('{'));

    const resultado = await lanzar(externos, PETICION);

    expect(resultado).toStrictEqual({ ok: false, motivo: `No se puede leer ${RUTA_DEL_APROBADO}: no es JSON.` });
    expect([peticiones, escrituras]).toStrictEqual([[], []]);
  });

  it('un documento que no está en el material rechaza con «documento_no_encontrado» y no escribe nada (regla que la feature no cubre)', async () => {
    const { externos, peticiones, escrituras } = entorno();

    const resultado = await lanzar(externos, { ...PETICION, documento: 'tema9.pdf' });

    expect(resultado).toMatchObject({ ok: false, causa: 'documento_no_encontrado' });
    expect([peticiones, escrituras]).toStrictEqual([[], []]);
  });

  it('un documento cuyo PDF ya no está en los ficheros rechaza con «documento_no_encontrado» (regla que la feature no cubre)', async () => {
    const { contenidos, externos, peticiones, escrituras } = entorno();
    contenidos.delete(`material/${DOMINIO}/originales/${DOCUMENTO}`);

    const resultado = await lanzar(externos, PETICION);

    expect(resultado).toMatchObject({ ok: false, causa: 'documento_no_encontrado' });
    expect([peticiones, escrituras]).toStrictEqual([[], []]);
  });

  it('@MATE-2.15 @MATE-2.17 una URL guardada como página web no se rechaza: la IA recibe su texto y ningún PDF', async () => {
    const { base, externos, peticiones, escrituras } = entorno();
    guardarDocumento(base.ficheros, DOMINIO, {
      url: URL_TEMA3,
      copia: BYTES_DEL_PDF,
      formato: 'html',
      paginas: [FRASE_DE_LA_PAGINA],
    });

    const resultado = await lanzar(externos, { ...PETICION, documento: URL_TEMA3 });

    expect(resultado.ok).toBe(true);
    expect(peticiones).toHaveLength(1);
    expect(peticiones[0]).toMatchObject({ documento: URL_TEMA3, texto: FRASE_DE_LA_PAGINA });
    // «ningún PDF»: ni la clave `pdf` en la petición, no solo un valor vacío.
    expect(peticiones[0]).not.toHaveProperty('pdf');
    expect(escrituras).toStrictEqual([RUTA_DEL_BORRADOR]);
  });

  it('@MATE-2.15 una página web cuyo texto ya no está en los ficheros rechaza con «documento_no_encontrado»', async () => {
    const { base, contenidos, externos, peticiones, escrituras } = entorno();
    guardarDocumento(base.ficheros, DOMINIO, { url: URL_TEMA3, copia: BYTES_DEL_PDF, formato: 'html', paginas: ['t'] });
    contenidos.delete(`material/${DOMINIO}/web-1.texto.json`);

    const resultado = await lanzar(externos, { ...PETICION, documento: URL_TEMA3 });

    expect(resultado).toMatchObject({ ok: false, causa: 'documento_no_encontrado' });
    expect([peticiones, escrituras]).toStrictEqual([[], []]);
  });

  it('si la IA rechaza la promesa, el rechazo se propaga y no se escribe nada (regla que la feature no cubre)', async () => {
    const { externos, escrituras, leerIa } = entorno();
    leerIa.mockReturnValue({ redactar: () => Promise.reject(new Error('Sin sesión de Claude Code')) });

    await expect(lanzar(externos, PETICION)).rejects.toThrow('Sin sesión de Claude Code');
    expect(escrituras).toStrictEqual([]);
  });
});

describe('pedirMasReservados: el objetivo', () => {
  const pedir = (externos: Externos, objetivoPedido: string, documento = DOCUMENTO) =>
    pedirMasReservados(externos, { ...PETICION, documento, objetivo: objetivoPedido });

  it('@MATE-2.10 un objetivo que no está ni en lo aprobado ni en el borrador rechaza, antes de leer el documento', async () => {
    const { externos, lecturas, peticiones, escrituras } = entorno();

    // «tema9.pdf» tampoco existe: si se mirase el documento antes, el rechazo sería otro.
    const resultado = await pedir(externos, 'O9', 'tema9.pdf');

    expect(resultado).toMatchObject({ ok: false, causa: 'objetivo_no_encontrado' });
    expect(resultado.ok ? '' : resultado.motivo).toContain('«O9»');
    expect(lecturas.filter((ruta) => ruta.startsWith('material/'))).toStrictEqual([]);
    expect([peticiones, escrituras]).toStrictEqual([[], []]);
  });

  it('@MATE-2.10 un objetivo que solo está en el borrador se encuentra, y sus ítems pendientes van a la IA', async () => {
    const { base, externos, peticiones } = entorno();
    escribirMesa(
      base.ficheros,
      mesaDe({ objetivos: [objetivo('O2')], items: [item('I5', undefined, 'O2')] }, { items: [] }),
    );

    const resultado = await pedir(externos, 'O2');

    expect(resultado.ok).toBe(true);
    expect(peticiones[0]?.reservadosDe).toStrictEqual({ objetivo: 'O2', enunciados: ['Enunciado de I5'] });
  });

  it('redactarBorrador no pide objetivo: con un contenido sin objetivos, la redacción sigue adelante (regla que la feature no cubre)', async () => {
    const { base, externos, peticiones } = entorno();
    escribirMesa(base.ficheros, mesaDe({}, {}));

    expect((await redactarBorrador(externos, PETICION)).ok).toBe(true);
    expect(peticiones).toHaveLength(1);
  });
});

describe('lo que recibe la IA', () => {
  it('@MATE-2.1 con redactarBorrador: el documento, sus bytes y lo aprobado, y sin «reservadosDe»', async () => {
    const { externos, peticiones, leerIa } = entorno();

    await redactarBorrador(externos, PETICION);

    expect(leerIa).toHaveBeenCalledTimes(1);
    expect(peticiones).toStrictEqual([
      {
        documento: DOCUMENTO,
        pdf: BYTES_DEL_PDF,
        texto: TEXTO_DEL_PDF,
        paginas: { desde: 1, hasta: 1 },
        aprobado: APROBADO_PARA_LA_IA,
        catalogoDeIconos: CATALOGO_DE_PRUEBA,
      },
    ]);
    expect(peticiones[0]).not.toHaveProperty('reservadosDe');
  });

  it('@MATE-2.10 con pedirMasReservados: lo mismo y, en «reservadosDe», el objetivo y los enunciados de sus ítems', async () => {
    const { externos, peticiones } = entorno();

    await pedirMasReservados(externos, { ...PETICION, objetivo: 'O1' });

    expect(peticiones).toStrictEqual([
      {
        documento: DOCUMENTO,
        pdf: BYTES_DEL_PDF,
        texto: TEXTO_DEL_PDF,
        paginas: { desde: 1, hasta: 1 },
        aprobado: APROBADO_PARA_LA_IA,
        catalogoDeIconos: CATALOGO_DE_PRUEBA,
        reservadosDe: { objetivo: 'O1', enunciados: ['Enunciado de I1', 'Enunciado de I2'] },
      },
    ]);
  });

  it('@MATE-2.17 con pedirMasReservados de una página web: el texto, ningún PDF y solo ítems reservados de O1', async () => {
    const { base, externos, peticiones } = entorno();
    guardarDocumento(base.ficheros, DOMINIO, {
      url: URL_TEMA3,
      copia: BYTES_DEL_PDF,
      formato: 'html',
      paginas: [FRASE_DE_LA_PAGINA],
    });

    await pedirMasReservados(externos, { ...PETICION, documento: URL_TEMA3, objetivo: 'O1' });

    expect(peticiones).toStrictEqual([
      {
        documento: URL_TEMA3,
        texto: FRASE_DE_LA_PAGINA,
        aprobado: APROBADO_PARA_LA_IA,
        catalogoDeIconos: CATALOGO_DE_PRUEBA,
        reservadosDe: { objetivo: 'O1', enunciados: ['Enunciado de I1', 'Enunciado de I2'] },
      },
    ]);
  });

  it('@MATE-1.5 de una URL que sirve un PDF, el documento es la URL y el PDF es la copia descargada', async () => {
    const { base, externos, peticiones } = entorno();
    const copia = new Uint8Array([7, 7]);
    guardarDocumento(base.ficheros, DOMINIO, { url: URL_TEMA3, copia, formato: 'pdf', paginas: ['t'] });

    await redactarBorrador(externos, { ...PETICION, documento: URL_TEMA3 });

    expect(peticiones[0]).toMatchObject({ documento: URL_TEMA3, pdf: copia });
  });
});
