import { describe, expect, it } from 'vitest';
import {
  apuntarRedactado,
  documentoParaRedactar,
  documentosDeLaLista,
  guardarDocumento,
  type DocumentoNuevo,
} from '../../../../src/aplicacion/mate/material-guardado.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { DOMINIO, ficherosQueApuntan, URL_TEMA3 } from './redaccion-fabricas.ts';

// Lo redactado de cada documento en el índice y lo que lee quien redacta un trozo (MATE-2.19 a 2.32): el índice se
// monta con `guardarDocumento`, como lo deja `anadirMaterial`.

const RUTA_DEL_INDICE = `material/${DOMINIO}/indice.json`;
const SOBRE = { dominio: DOMINIO, documento: 'largo.pdf' };

interface EntradaLeida {
  readonly documento: string;
  readonly original: string;
  readonly texto: string;
  readonly pdf?: string;
  readonly redactado?: readonly { desde: number; hasta: number }[];
}

/** Un PDF con tantas páginas de texto como se diga; los bytes son los que se pasen, nadie los lee como PDF. */
function pdf(nombre: string, paginas = 3, bytes = new Uint8Array([1, 2])): DocumentoNuevo {
  return { nombre, bytes, paginas: Array.from({ length: paginas }, (_, n) => `${nombre} p${String(n + 1)}`) };
}

function paginaWeb(url = URL_TEMA3, paginas: readonly string[] = ['texto de la web']): DocumentoNuevo {
  return { url, copia: new Uint8Array([9]), formato: 'html', paginas };
}

/** El índice tal como quedó escrito. */
function indiceDe(contenidos: ReadonlyMap<string, Uint8Array>): EntradaLeida[] {
  const bytes = contenidos.get(RUTA_DEL_INDICE);
  if (bytes === undefined) {
    throw new Error('Falta el índice');
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as EntradaLeida[];
}

describe('apuntarRedactado', () => {
  it('@MATE-2.25 apunta el trozo en la entrada del documento y solo escribe el índice', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf', 45));
    const apuntados = ficherosQueApuntan(ficheros);

    apuntarRedactado(apuntados.ficheros, SOBRE, { desde: 1, hasta: 20 });

    expect(apuntados.escrituras).toStrictEqual([RUTA_DEL_INDICE]);
    expect(indiceDe(contenidos)[0]?.redactado).toStrictEqual([{ desde: 1, hasta: 20 }]);
  });

  it('@MATE-2.26 junta los trozos que se tocan o se solapan y los deja en orden', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf', 60));

    apuntarRedactado(ficheros, SOBRE, { desde: 41, hasta: 50 });
    apuntarRedactado(ficheros, SOBRE, { desde: 21, hasta: 40 });
    apuntarRedactado(ficheros, SOBRE, { desde: 1, hasta: 20 });
    expect(indiceDe(contenidos)[0]?.redactado).toStrictEqual([{ desde: 1, hasta: 50 }]);

    apuntarRedactado(ficheros, SOBRE, { desde: 55, hasta: 60 });
    apuntarRedactado(ficheros, SOBRE, { desde: 45, hasta: 56 });
    expect(indiceDe(contenidos)[0]?.redactado).toStrictEqual([{ desde: 1, hasta: 60 }]);
  });

  it('@MATE-2.26 deja separados los trozos que no se tocan, en orden de páginas', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf', 60));

    apuntarRedactado(ficheros, SOBRE, { desde: 41, hasta: 45 });
    apuntarRedactado(ficheros, SOBRE, { desde: 1, hasta: 20 });

    expect(indiceDe(contenidos)[0]?.redactado).toStrictEqual([
      { desde: 1, hasta: 20 },
      { desde: 41, hasta: 45 },
    ]);
  });

  it('@MATE-2.25 no cambia la posición ni los demás campos de las entradas', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('antes.pdf'));
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf', 45));
    guardarDocumento(ficheros, DOMINIO, paginaWeb());
    const antes = indiceDe(contenidos);

    apuntarRedactado(ficheros, SOBRE, { desde: 1, hasta: 20 });

    const despues = indiceDe(contenidos);
    expect(despues.map(({ documento }) => documento)).toStrictEqual(['antes.pdf', 'largo.pdf', URL_TEMA3]);
    expect(despues[0]).toStrictEqual(antes[0]);
    expect(despues[2]).toStrictEqual(antes[2]);
    expect(despues[1]).toStrictEqual({ ...antes[1], redactado: [{ desde: 1, hasta: 20 }] });
  });

  it('@MATE-2.25 un documento que no está en el índice no escribe nada', () => {
    const { ficheros } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('otro.pdf'));
    const apuntados = ficherosQueApuntan(ficheros);

    apuntarRedactado(apuntados.ficheros, SOBRE, { desde: 1, hasta: 20 });

    expect(apuntados.escrituras).toStrictEqual([]);
  });

  it('@MATE-2.25 un dominio sin índice no escribe nada', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    const apuntados = ficherosQueApuntan(ficheros);

    apuntarRedactado(apuntados.ficheros, SOBRE, { desde: 1, hasta: 20 });

    expect(apuntados.escrituras).toStrictEqual([]);
    expect(contenidos.size).toBe(0);
  });

  it('@MATE-2.29 volver a añadir el documento vacía lo redactado y conserva su sitio en el índice', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf', 45));
    guardarDocumento(ficheros, DOMINIO, pdf('despues.pdf'));
    apuntarRedactado(ficheros, SOBRE, { desde: 1, hasta: 20 });

    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf', 45));

    const indice = indiceDe(contenidos);
    expect(indice.map(({ documento }) => documento)).toStrictEqual(['largo.pdf', 'despues.pdf']);
    expect(indice[0]?.redactado).toBeUndefined();
    expect(documentosDeLaLista(ficheros, DOMINIO)[0]?.redactado).toStrictEqual([]);
  });
});

describe('documentosDeLaLista', () => {
  it('@MATE-2.25 de un PDF da las páginas de su fichero de texto y lo redactado, en el orden del índice', () => {
    const { ficheros } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('b.pdf', 45));
    guardarDocumento(ficheros, DOMINIO, pdf('a.pdf', 3));
    apuntarRedactado(ficheros, { dominio: DOMINIO, documento: 'b.pdf' }, { desde: 1, hasta: 20 });

    expect(documentosDeLaLista(ficheros, DOMINIO)).toStrictEqual([
      { documento: 'b.pdf', paginas: 45, redactado: [{ desde: 1, hasta: 20 }] },
      { documento: 'a.pdf', paginas: 3, redactado: [] },
    ]);
  });

  it('@MATE-2.25 una página web va sin páginas y con redactado vacío', () => {
    const { ficheros } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, paginaWeb());

    const lista = documentosDeLaLista(ficheros, DOMINIO);

    expect(lista).toStrictEqual([{ documento: URL_TEMA3, redactado: [] }]);
    expect('paginas' in (lista[0] ?? {})).toBe(false);
  });

  it('@MATE-2.25 un PDF cuyo fichero de texto ya no está va sin páginas', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('perdido.pdf', 45));
    contenidos.delete(`material/${DOMINIO}/perdido.pdf.texto.json`);

    const lista = documentosDeLaLista(ficheros, DOMINIO);

    expect(lista).toStrictEqual([{ documento: 'perdido.pdf', redactado: [] }]);
    expect('paginas' in (lista[0] ?? {})).toBe(false);
  });

  it('@MATE-2.25 un dominio vacío da una lista vacía', () => {
    const { ficheros } = ficherosEnMemoria();

    expect(documentosDeLaLista(ficheros, DOMINIO)).toStrictEqual([]);
  });
});

describe('documentoParaRedactar', () => {
  it('@MATE-2.20 de un PDF da sus bytes y el texto de cada página', () => {
    const { ficheros } = ficherosEnMemoria();
    const bytes = new Uint8Array([7, 8, 9]);
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf', 2, bytes));

    const resultado = documentoParaRedactar(ficheros, DOMINIO, 'largo.pdf');

    expect(resultado).toStrictEqual({ ok: true, valor: { pdf: bytes, paginas: ['largo.pdf p1', 'largo.pdf p2'] } });
  });

  it('@MATE-2.15 de una página web da su texto, sin pdf', () => {
    const { ficheros } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, paginaWeb(URL_TEMA3, ['uno', 'dos']));

    const resultado = documentoParaRedactar(ficheros, DOMINIO, URL_TEMA3);

    expect(resultado).toStrictEqual({ ok: true, valor: { paginas: ['uno', 'dos'] } });
    expect(resultado.ok && 'pdf' in resultado.valor).toBe(false);
  });

  it('@MATE-2.19 un documento que no está se rechaza con documento_no_encontrado', () => {
    const { ficheros } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf'));

    expect(documentoParaRedactar(ficheros, DOMINIO, 'otro.pdf')).toMatchObject({
      ok: false,
      causa: 'documento_no_encontrado',
      motivo: 'No hay ningún documento «otro.pdf» en el material.',
    });
  });

  it('@MATE-2.19 si falta el fichero de texto, rechaza con documento_no_encontrado y lo dice', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf'));
    contenidos.delete(`material/${DOMINIO}/largo.pdf.texto.json`);

    expect(documentoParaRedactar(ficheros, DOMINIO, 'largo.pdf')).toMatchObject({
      ok: false,
      causa: 'documento_no_encontrado',
      motivo: 'El texto de «largo.pdf» ya no está en el material: vuelve a añadirlo.',
    });
  });

  it('@MATE-2.19 si falta el PDF, rechaza con documento_no_encontrado y lo dice', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf'));
    contenidos.delete(`material/${DOMINIO}/originales/largo.pdf`);

    expect(documentoParaRedactar(ficheros, DOMINIO, 'largo.pdf')).toMatchObject({
      ok: false,
      causa: 'documento_no_encontrado',
      motivo: 'El PDF de «largo.pdf» ya no está en el material: vuelve a añadirlo.',
    });
  });

  it('@MATE-2.19 sin texto y sin PDF reporta el texto', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarDocumento(ficheros, DOMINIO, pdf('largo.pdf'));
    contenidos.delete(`material/${DOMINIO}/largo.pdf.texto.json`);
    contenidos.delete(`material/${DOMINIO}/originales/largo.pdf`);

    expect(documentoParaRedactar(ficheros, DOMINIO, 'largo.pdf')).toMatchObject({
      motivo: 'El texto de «largo.pdf» ya no está en el material: vuelve a añadirlo.',
    });
  });
});
