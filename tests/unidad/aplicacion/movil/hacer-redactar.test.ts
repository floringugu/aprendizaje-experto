import { describe, expect, it } from 'vitest';
import type { Fuente } from '../../../../src/aplicacion/comun/contenido.ts';
import type { PeticionDeRedaccion, RedactorIa } from '../../../../src/aplicacion/comun/puertos.ts';
import { documentosDelMaterial } from '../../../../src/aplicacion/mate/material-guardado.ts';
import { estaListaParaRedactar, hacerRedactar } from '../../../../src/aplicacion/movil/hacer-redactar.ts';
import type { ResultadoDeRedactarEnLaNube } from '../../../../src/aplicacion/movil/resultados.ts';
import { huellaDelPdf, rutaDeUnTrozoDeUnaPeticion, UID_DEL_DUENO } from '../../../../src/aplicacion/movil/rutas.ts';
import { paginasConHuecos, pdfDePrueba } from '../../../aceptacion/soporte/pdf.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { entregaCon } from '../mate/redaccion-fabricas.ts';
import { contextoDePrueba, nubeEnMemoria, peticionDe } from './contexto-de-prueba.ts';

// El hacedor de redactar del servicio (MOVI-9): junta los trozos del PDF, lo añade al material del PC, redacta y devuelve el borrador.

const DOMINIO = 'ficticio';
const DOCUMENTO = 'libro.pdf';
const PAGINAS = 3;
const ID = 'p1';

/** Una cita a la página 2 de «libro.pdf», con el texto que el PDF de prueba pone en ella. */
const FUENTE: Fuente = { documento: DOCUMENTO, lugar: 'página 2', fragmento: 'Texto de la página 2.' };

/** Lo que entrega la IA de prueba: el objetivo O5 y el ítem I50 de O1 (que ya está aprobado), los dos con esa cita. */
const ENTREGA = entregaCon({
  objetivos: [{ ...objetivo('O5', [], FUENTE), nombre: 'Nombre de O5', icono: 'i1' }],
  items: [item('I50', FUENTE, 'O1')],
});

/** Un PDF de verdad de `PAGINAS` páginas; las de `sinTexto` no llevan texto. */
const pdfDe = (sinTexto: readonly number[] = [], paginas = PAGINAS): Uint8Array =>
  pdfDePrueba(paginasConHuecos(paginas, sinTexto));

const rutaDelTrozo = (n: number, id = ID): string => rutaDeUnTrozoDeUnaPeticion(UID_DEL_DUENO, id, n);

/** Parte `bytes` en `cuantos` trozos, como los suben los documentos de la nube: `{ruta: {bytes}}`. */
function trozosDe(bytes: Uint8Array, cuantos: number): Record<string, { bytes: Uint8Array }> {
  const largo = Math.ceil(bytes.length / cuantos);
  return Object.fromEntries(
    Array.from({ length: cuantos }, (_, n) => [rutaDelTrozo(n), { bytes: bytes.slice(n * largo, (n + 1) * largo) }]),
  );
}

/** Una IA de prueba que apunta lo que le piden y entrega `entrega`. */
function iaQueEntrega(entrega: unknown) {
  const peticiones: PeticionDeRedaccion[] = [];
  const ia: RedactorIa = {
    redactar: (peticion) => {
      if ('documento' in peticion) {
        peticiones.push(peticion);
      }
      return Promise.resolve(entrega);
    },
  };
  return { ia, peticiones };
}

/** Los ficheros con la mesa del dominio (O1 aprobado, nada pendiente) y la nube con esos documentos. */
function entorno(opciones: { nube?: Record<string, Record<string, unknown>>; redactor?: RedactorIa | null } = {}) {
  const memoria = ficherosEnMemoria();
  escribirMesa(memoria.ficheros, mesaDe({}, { objetivos: [objetivo('O1')] }), DOMINIO);
  const nube = nubeEnMemoria(opciones.nube);
  const { ia, peticiones } = iaQueEntrega(ENTREGA);
  const redactor = opciones.redactor === null ? undefined : (opciones.redactor ?? ia);
  const prueba = contextoDePrueba({
    ficheros: memoria,
    nube: nube.nube,
    ...(redactor === undefined ? {} : { redactor }),
  });
  return { ...prueba, ...nube, peticiones, memoria, ficheros: memoria.ficheros };
}

/** El entorno de un PDF de `trozos` trozos ya subido a la nube. */
function entornoConElPdf(pdf: Uint8Array = pdfDe(), trozos = 2, redactor?: RedactorIa | null) {
  return entorno({ nube: trozosDe(pdf, trozos), ...(redactor === undefined ? {} : { redactor }) });
}

const campos = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  dominio: DOMINIO,
  documento: DOCUMENTO,
  desde: 1,
  hasta: PAGINAS,
  trozos: 2,
  ...extra,
});

const redactar = (id = ID, extra: Record<string, unknown> = {}) => peticionDe(id, 'redactar', campos(extra));

const resultadoDe = (resultado: unknown) => resultado as ResultadoDeRedactarEnLaNube;

/** Las rutas que quedan en la nube, de cualquier petición. */
const quedanEnLaNube = (documentos: ReadonlyMap<string, unknown>): string[] => [...documentos.keys()];

describe('estaListaParaRedactar', () => {
  it('@MOVI-9.6 sin trozos está lista y no toca la nube', async () => {
    const { contexto } = entorno();
    // La nube de este contexto sí funciona, pero con `trozos` ausente o 0 no se le pregunta nada: se prueba con una que falla.
    const { contexto: sinNube } = contextoDePrueba();

    expect(await estaListaParaRedactar(sinNube.nube, redactar(ID, { trozos: 0 }))).toBe(true);
    expect(await estaListaParaRedactar(sinNube.nube, redactar(ID, { trozos: undefined }))).toBe(true);
    expect(await estaListaParaRedactar(contexto.nube, redactar(ID, { trozos: 0 }))).toBe(true);
  });

  it('@MOVI-9.4 con todos los trozos y la huella del PDF entero, está lista', async () => {
    const pdf = pdfDe();
    const { contexto } = entornoConElPdf(pdf);

    const lista = await estaListaParaRedactar(contexto.nube, redactar(ID, { huella: await huellaDelPdf(pdf) }));

    expect(lista).toBe(true);
  });

  it('@MOVI-9.4 con un PDF a medio subir no está lista, aunque la huella sea la del entero', async () => {
    const pdf = pdfDe();
    const subido = trozosDe(pdf, 3);
    const { contexto } = entorno({ nube: { [rutaDelTrozo(0)]: subido[rutaDelTrozo(0)] ?? {} } });

    const lista = await estaListaParaRedactar(
      contexto.nube,
      redactar(ID, { trozos: 3, huella: await huellaDelPdf(pdf) }),
    );

    expect(lista).toBe(false);
  });

  it('@MOVI-9.4 con todos los trozos pero otra huella, no está lista', async () => {
    const { contexto } = entornoConElPdf();

    const lista = await estaListaParaRedactar(contexto.nube, redactar(ID, { huella: await huellaDelPdf(pdfDe([1])) }));

    expect(lista).toBe(false);
  });

  it('@MOVI-9.4 sin huella basta con que estén todos los trozos', async () => {
    const { contexto } = entornoConElPdf();

    expect(await estaListaParaRedactar(contexto.nube, redactar())).toBe(true);
  });

  it('@MOVI-9.4 un trozo sin bytes no cuenta', async () => {
    const { contexto } = entorno({ nube: { [rutaDelTrozo(0)]: { bytes: pdfDe() }, [rutaDelTrozo(1)]: { otro: 1 } } });

    expect(await estaListaParaRedactar(contexto.nube, redactar())).toBe(false);
  });

  it('@MOVI-9.4 junta los trozos en orden aunque la nube los liste en otro, y no mira los de otra petición', async () => {
    const pdf = pdfDe();
    const trozos = trozosDe(pdf, 2);
    // Los del `id` de la petición, al revés, y uno de otra petición que no cuenta.
    const nube = {
      [rutaDelTrozo(1)]: trozos[rutaDelTrozo(1)] ?? {},
      [rutaDelTrozo(0)]: trozos[rutaDelTrozo(0)] ?? {},
      [rutaDelTrozo(0, 'p2')]: { bytes: new Uint8Array([1]) },
    };
    const { contexto } = entorno({ nube });

    expect(await estaListaParaRedactar(contexto.nube, redactar(ID, { huella: await huellaDelPdf(pdf) }))).toBe(true);
  });
});

describe('hacerRedactar con los trozos en la nube', () => {
  it('@MOVI-9.2 junta los trozos, añade el documento al PC, redacta sus páginas y deja la nube sin trozos', async () => {
    const prueba = entornoConElPdf();

    const desenlace = await hacerRedactar(prueba.contexto, redactar());

    expect(desenlace.estado).toBe('hecha');
    expect(documentosDelMaterial(prueba.ficheros, DOMINIO)).toEqual([DOCUMENTO]);
    expect(prueba.peticiones).toHaveLength(1);
    expect(prueba.peticiones[0]?.paginas).toEqual({ desde: 1, hasta: PAGINAS });
    // Un solo lote que borra los dos trozos, y la nube sin ninguno.
    expect(prueba.lotes).toEqual([[{ ruta: rutaDelTrozo(0) }, { ruta: rutaDelTrozo(1) }]]);
    expect(quedanEnLaNube(prueba.documentos)).toEqual([]);
  });

  it('@MOVI-9.3 el resultado trae el borrador con el objetivo y el ítem, con sus ids, y no los aprueba', async () => {
    const prueba = entornoConElPdf();

    const desenlace = await hacerRedactar(prueba.contexto, redactar());

    const resultado = resultadoDe(desenlace.resultado);
    expect(resultado.documento).toBe(DOCUMENTO);
    expect(resultado.documentoEnElPc).toBe(true);
    expect(resultado.paginasSinTexto).toEqual([]);
    expect(resultado.apartadas).toEqual([]);
    // O5 es del borrador; I50 cuelga de O1, que ya está aprobado, y aparece bajo su objetivo.
    expect(resultado.borrador).toEqual([
      { id: 'O5', items: [] },
      { id: 'O1', items: ['I50'] },
    ]);
    expect(resultado.fichas.map(({ id }) => id)).toEqual(['I50']);
    expect(resultado.ofreceDeshacer).toBe(false);
    expect(resultado.revision.grupos.map(({ objetivo }) => objetivo)).toContain('O5');
    // @MOVI-9.2: el resultado serializado lleva los dos ids.
    const serializado = JSON.stringify(desenlace.resultado);
    expect(serializado).toContain('O5');
    expect(serializado).toContain('I50');
  });

  it('@MOVI-10.4 las páginas que citan las piezas vuelven con su texto, una sola vez por documento y lugar', async () => {
    const prueba = entornoConElPdf();

    const resultado = resultadoDe((await hacerRedactar(prueba.contexto, redactar())).resultado);

    // O5 e I50 citan la misma página: sale una sola vez, con el texto entero de la página 2.
    expect(resultado.paginas).toEqual([
      { documento: DOCUMENTO, lugar: 'página 2', texto: 'Página 2.\nTexto de la página 2.' },
    ]);
  });

  it('@MOVI-10.4 una cita de un documento que no está en el material no da página', async () => {
    const otraFuente: Fuente = { documento: 'otro.pdf', lugar: 'página 1', fragmento: 'nada' };
    const { ia } = iaQueEntrega(entregaCon({ items: [item('I51', otraFuente, 'O1'), item('I52', FUENTE, 'O1')] }));
    const prueba = entornoConElPdf(pdfDe(), 2, ia);

    const resultado = resultadoDe((await hacerRedactar(prueba.contexto, redactar())).resultado);

    expect(resultado.paginas.map(({ documento }) => documento)).toEqual([DOCUMENTO]);
  });

  it('@MOVI-9.9 las páginas sin texto vuelven con el resultado', async () => {
    const prueba = entornoConElPdf(pdfDe([2, 3]));

    const resultado = resultadoDe((await hacerRedactar(prueba.contexto, redactar())).resultado);

    expect(resultado.paginasSinTexto).toEqual([2, 3]);
    // Solo las del tramo pedido (el otro PDF de la prueba tiene las mismas páginas vacías).
    const tramo = entornoConElPdf(pdfDe([2, 3]));
    expect(
      resultadoDe((await hacerRedactar(tramo.contexto, redactar(ID, { hasta: 2 }))).resultado).paginasSinTexto,
    ).toEqual([2]);
  });

  it('@MOVI-9.5 si ninguna página tiene texto, error con motivo sin_texto y el texto de MATE-1.6, y la nube sin trozos', async () => {
    const prueba = entornoConElPdf(pdfDe([1, 2, 3]));

    const desenlace = await hacerRedactar(prueba.contexto, redactar());

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado).toMatchObject({ motivo: 'sin_texto', documentoEnElPc: false });
    expect(String(desenlace.resultado['texto'])).toMatch(/im[aá]genes/);
    expect(documentosDelMaterial(prueba.ficheros, DOMINIO)).toEqual([]);
    expect(prueba.peticiones).toEqual([]);
    expect(quedanEnLaNube(prueba.documentos)).toEqual([]);
  });

  it('@MOVI-9.5 si no hay IA configurada, error ia_no_pudo con el texto de MATE; el documento ya está en el PC y no quedan trozos', async () => {
    const prueba = entornoConElPdf(pdfDe(), 2, null);

    const desenlace = await hacerRedactar(prueba.contexto, redactar());

    expect(desenlace).toEqual({
      estado: 'error',
      resultado: {
        motivo: 'ia_no_pudo',
        texto: 'Para redactar borradores hay que configurar una IA en Ajustes.',
        documentoEnElPc: true,
      },
    });
    expect(documentosDelMaterial(prueba.ficheros, DOMINIO)).toEqual([DOCUMENTO]);
    expect(quedanEnLaNube(prueba.documentos)).toEqual([]);
  });

  it('@MOVI-9.5 si la IA rechaza la promesa, no sale ninguna excepción: error ia_no_pudo, y los trozos ya borrados', async () => {
    const ia: RedactorIa = { redactar: () => Promise.reject(new Error('sin red')) };
    const prueba = entornoConElPdf(pdfDe(), 2, ia);

    const desenlace = await hacerRedactar(prueba.contexto, redactar());

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado).toMatchObject({ motivo: 'ia_no_pudo', documentoEnElPc: true });
    expect(quedanEnLaNube(prueba.documentos)).toEqual([]);
  });

  it('@MOVI-9.5 los trozos se borran antes de redactar', async () => {
    const pdf = pdfDe();
    const nube = nubeEnMemoria(trozosDe(pdf, 2));
    const quedabanAlRedactar: string[][] = [];
    const ia: RedactorIa = {
      redactar: () => {
        quedabanAlRedactar.push([...nube.documentos.keys()]);
        return Promise.resolve(ENTREGA);
      },
    };
    const { contexto } = contextoDePrueba({ ficheros: entorno().memoria, nube: nube.nube, redactor: ia });

    await hacerRedactar(contexto, redactar());

    expect(quedabanAlRedactar).toEqual([[]]);
  });

  it('@MATE-2.21 un trozo que pasa del máximo vuelve como error con el campo como motivo, con el documento ya en el PC', async () => {
    // Un PDF de 25 páginas: pedir de la 1 a la 21 pasa del máximo de 20 por borrador, pero cabe en el documento.
    const prueba = entornoConElPdf(pdfDe([], 25));

    const desenlace = await hacerRedactar(prueba.contexto, redactar(ID, { desde: 1, hasta: 21 }));

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado).toMatchObject({ motivo: 'hasta', documentoEnElPc: true });
    expect(String(desenlace.resultado['texto'])).toContain('20');
    expect(prueba.peticiones).toEqual([]);
    expect(quedanEnLaNube(prueba.documentos)).toEqual([]);
  });

  it('@MOVI-9.5 un dominio que no es válido es un error con motivo dominio, sin tocar el documento', async () => {
    const prueba = entornoConElPdf();

    const desenlace = await hacerRedactar(prueba.contexto, redactar(ID, { dominio: '../fuera' }));

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado).toMatchObject({ motivo: 'dominio', documentoEnElPc: false });
    expect(quedanEnLaNube(prueba.documentos)).toEqual([]);
  });

  it('@MOVI-9.4 sin todos los trozos y sin el documento en el PC, error sin_documento, y los trozos que había se borran', async () => {
    const trozos = trozosDe(pdfDe(), 2);
    const prueba = entorno({ nube: { [rutaDelTrozo(0)]: trozos[rutaDelTrozo(0)] ?? {} } });

    const desenlace = await hacerRedactar(prueba.contexto, redactar());

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado).toMatchObject({ motivo: 'sin_documento', documentoEnElPc: false });
    expect(prueba.peticiones).toEqual([]);
    expect(quedanEnLaNube(prueba.documentos)).toEqual([]);
  });
});

describe('hacerRedactar de un documento que el PC ya tiene', () => {
  /** El PC ya añadió «libro.pdf» con una petición anterior (que además falló en la IA si `redactor` es `null`). */
  async function conElDocumentoAnadido(redactor?: RedactorIa | null) {
    const prueba = entornoConElPdf(pdfDe(), 2, redactor);
    const desenlace = await hacerRedactar(prueba.contexto, redactar());
    return { prueba, desenlace };
  }

  it('@MOVI-9.6 sin trozos no vuelve a añadir el PDF, no usa la nube y redacta las páginas pedidas', async () => {
    const { prueba } = await conElDocumentoAnadido();
    const { ia, peticiones } = iaQueEntrega(ENTREGA);
    // El mismo PC (los mismos ficheros), con la nube sin uso: si el hacedor la tocara, el test fallaría.
    const siguiente = contextoDePrueba({ ficheros: prueba.memoria, redactor: ia });

    const desenlace = await hacerRedactar(siguiente.contexto, redactar('p2', { trozos: 0, desde: 2, hasta: 3 }));

    expect(desenlace.estado).toBe('hecha');
    expect(resultadoDe(desenlace.resultado)).toMatchObject({ documentoEnElPc: true, paginasSinTexto: [] });
    expect(peticiones[0]?.paginas).toEqual({ desde: 2, hasta: 3 });
  });

  it('@MOVI-9.9 el reintento sin trozos avisa de las páginas sin texto del tramo pedido, no de las de fuera', async () => {
    const prueba = entornoConElPdf(pdfDe([2, 3]));
    await hacerRedactar(prueba.contexto, redactar());
    const siguiente = () => contextoDePrueba({ ficheros: prueba.memoria, redactor: iaQueEntrega(ENTREGA).ia }).contexto;
    const reintento = async (extra: Record<string, unknown>) =>
      resultadoDe((await hacerRedactar(siguiente(), redactar('p2', { trozos: 0, ...extra }))).resultado)
        .paginasSinTexto;

    expect(await reintento({ desde: 1, hasta: 3 })).toEqual([2, 3]);
    expect(await reintento({ desde: 1, hasta: 1 })).toEqual([]);
    expect(await reintento({ desde: 3, hasta: 3 })).toEqual([3]);
    // Sin límites (`desde` y `hasta` ausentes), cuentan todas.
    expect(await reintento({ desde: undefined, hasta: undefined })).toEqual([2, 3]);
  });

  it('@MOVI-9.6 sin trozos y sin el documento, error sin_documento con documentoEnElPc falso', async () => {
    const { contexto } = contextoDePrueba();

    const desenlace = await hacerRedactar(contexto, redactar(ID, { trozos: 0 }));

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado).toMatchObject({ motivo: 'sin_documento', documentoEnElPc: false });
  });

  it('@MOVI-9.8 tras un fallo de la IA el documento sigue en el PC: el reintento sin trozos redacta sin volver a subirlo', async () => {
    const { prueba, desenlace: fallida } = await conElDocumentoAnadido(null);
    expect(fallida.resultado).toMatchObject({ motivo: 'ia_no_pudo', documentoEnElPc: true });
    const { ia, peticiones } = iaQueEntrega(ENTREGA);
    const reintento = contextoDePrueba({ ficheros: prueba.memoria, redactor: ia });

    const desenlace = await hacerRedactar(reintento.contexto, redactar('p2', { trozos: 0 }));

    expect(desenlace.estado).toBe('hecha');
    expect(peticiones).toHaveLength(1);
  });

  it('@MOVI-9.6 con trozos pero el documento ya en el PC, no lo añade otra vez y borra los trozos', async () => {
    const { prueba } = await conElDocumentoAnadido();
    // Otra petición sube de nuevo los trozos de «libro.pdf», que el PC ya tiene: se sube un PDF distinto para ver que no se lee.
    const nube = nubeEnMemoria(trozosDe(pdfDe([1, 2, 3]), 2));
    const { contexto } = contextoDePrueba({
      ficheros: prueba.memoria,
      nube: nube.nube,
      redactor: iaQueEntrega(ENTREGA).ia,
    });

    const desenlace = await hacerRedactar(contexto, redactar());

    // Si lo hubiera añadido, un PDF sin texto en ninguna página habría dado error.
    expect(desenlace.estado).toBe('hecha');
    expect(resultadoDe(desenlace.resultado).paginasSinTexto).toEqual([]);
    expect(quedanEnLaNube(nube.documentos)).toEqual([]);
  });
});
