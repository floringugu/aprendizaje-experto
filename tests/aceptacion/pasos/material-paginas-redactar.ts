import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import {
  comprobarPaginasDelPdf,
  paginasNumeradas,
  prepararDocumento,
  anadirDocumento,
} from '../soporte/documentos-de-prueba.ts';
import {
  borradorEnDisco,
  entregaDeLaIa,
  idsDe,
  itemDePrueba,
  listaDeMaterial,
  redactar,
} from '../soporte/escenario-material.ts';
import type { PeticionALaIa } from '../soporte/externos.ts';
import type { PaginasDeUnDocumento } from '../soporte/tipos-de-parametro.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';

// Pasos de elegir las páginas al redactar un PDF y de lo que Material dice de lo redactado (MATE-2.19 a 2.36).

/** El PDF que el escenario puso en el material, con sus páginas, para el «Dado» «un PDF de N páginas». */
Given(
  'que el material de {texto} incluye {texto}, un PDF de {int} páginas',
  (dominio: string, documento: string, total: number) => {
    assert.equal(dominio, mundo().dominio);
    prepararDocumento(mundo(), documento, paginasNumeradas(total));
  },
);

Given('que la página {int} de {texto} dice {texto}', (pagina: number, documento: string, frase: string) => {
  const actual = mundo();
  const { material } = actual;
  const paginas = material.paginasDe.get(documento);
  if (paginas === undefined) {
    // Los apuntes de los antecedentes: se arman cuando se añaden, con la frase de la página citada (MATE-2.23).
    assert.equal(pagina, 12);
    material.frase = frase;
    material.lineasDeLaFrase = [frase];
    return;
  }
  material.paginasDe.set(
    documento,
    paginas.map((lineas, posicion) => (posicion + 1 === pagina ? [`Página ${String(pagina)}.`, frase] : lineas)),
  );
});

// --- Lo que le llega a la IA ------------------------------------------------------------------------

function peticionALaIa(): PeticionALaIa {
  return presente(mundo().externos.ia.peticiones.at(-1), 'ninguna petición a la IA');
}

Then('la petición a la IA lleva un PDF con las {int} páginas de {texto}', (total: number, documento: string) => {
  assert.equal(peticionALaIa().documento, documento);
  comprobarPaginasDelPdf(peticionALaIa().pdf, 1, total);
});

Then('la petición a la IA lleva un PDF con solo {trozo}', ({ desde, hasta, documento }: PaginasDeUnDocumento) => {
  assert.equal(peticionALaIa().documento, documento);
  comprobarPaginasDelPdf(peticionALaIa().pdf, desde, hasta);
});

Then('la petición lleva el texto de esas páginas y no el de las demás', () => {
  const actual = mundo();
  const { documento, desde, hasta } = presente(actual.material.trozoPedido, 'el trozo que pidió la persona');
  const texto = presente(peticionALaIa().texto, 'el texto en la petición a la IA');
  const total = presente(actual.material.paginasDe.get(documento), `las páginas de ${documento}`).length;
  for (let pagina = 1; pagina <= total; pagina++) {
    const pedida = pagina >= desde && pagina <= hasta;
    const numero = String(pagina);
    assert.equal(texto.includes(`Texto de la página ${numero}.`), pedida, `El texto de la página ${numero}`);
    assert.equal(texto.includes(`--- Página ${numero} ---`), pedida, `La marca de la página ${numero}`);
  }
});

Then('la petición dice que son {trozo}', ({ desde, hasta, documento }: PaginasDeUnDocumento) => {
  const peticion = peticionALaIa();
  assert.equal(peticion.documento, documento);
  assert.deepEqual(peticion.paginas, { desde, hasta });
});

Then('la petición a la IA lleva un PDF y el texto {texto}, con {texto} delante', (frase: string, marca: string) => {
  const peticion = peticionALaIa();
  assert.ok(peticion.pdf !== undefined, 'La petición a la IA no lleva ningún PDF');
  const texto = presente(peticion.texto, 'el texto en la petición a la IA');
  const inicio = texto.indexOf(marca);
  assert.ok(inicio >= 0, `El texto de la petición no lleva «${marca}»`);
  const siguiente = /--- Página \d+ ---/.exec(texto.slice(inicio + marca.length));
  const pagina = texto.slice(inicio, siguiente === null ? undefined : inicio + marca.length + siguiente.index);
  assert.ok(pagina.replace(/\s+/g, ' ').includes(frase), `«${frase}» no está tras «${marca}»`);
});

// --- Pedir el borrador de un trozo ----------------------------------------------------------------------

/** Pide el borrador de las páginas `desde` a `hasta` de un documento y deja lo que responde la aplicación. */
async function redactarTrozo(actual: Mundo, { documento, desde, hasta }: PaginasDeUnDocumento): Promise<void> {
  actual.material.trozoPedido = { documento, desde, hasta };
  // Una variable y no un literal, para que valga antes y después de que la petición declare `desde` y `hasta`.
  const peticion = { dominio: actual.dominio, documento, desde, hasta };
  actual.material.redaccion = await actual.aplicacion().redactarBorrador(peticion);
}

When('la persona pide un borrador a partir de {trozo}', async (trozo: PaginasDeUnDocumento) => {
  await redactarTrozo(mundo(), trozo);
});

When(
  'escribe en {texto} «Desde» {int} y «Hasta» {int} y pulsa su «Redactar un borrador»',
  async (documento: string, desde: number, hasta: number) => {
    // Sin JavaScript, los dos campos viajan en el formulario del propio documento: la aplicación recibe lo mismo.
    await redactarTrozo(mundo(), { documento, desde, hasta });
  },
);

Given('que el navegador no ejecuta JavaScript', () => {
  mundo().material.sinJavaScript = true;
});

When(
  'la persona pide más problemas reservados de {objetivo} a partir de {trozo}',
  async (objetivo: string, trozo: PaginasDeUnDocumento) => {
    const actual = mundo();
    const { documento, desde, hasta } = trozo;
    actual.material.trozoPedido = trozo;
    actual.externos.ia.respuesta = entregaDeLaIa(actual, {});
    const peticion = { dominio: actual.dominio, objetivo, documento, desde, hasta };
    actual.material.redaccion = await actual.aplicacion().pedirMasReservados(peticion);
  },
);

/** Lo que dice la persona al rechazarse un trozo: el máximo, el orden de «desde» y «hasta» o el final del documento. */
const MOTIVO_DEL_TROZO =
  /^(el máximo es de \d+ páginas por borrador|«desde» es mayor que «hasta»|el documento va de la página \d+ a la \d+)$/;

function comprobarTrozoRechazado(motivo: string): void {
  assert.match(motivo, MOTIVO_DEL_TROZO);
  const resultado = presente(mundo().material.redaccion, 'ninguna respuesta de la aplicación');
  assert.ok(!resultado.ok, 'La aplicación aceptó el trozo');
  assert.ok(
    resultado.motivo.toLowerCase().includes(motivo.toLowerCase()),
    `El motivo «${resultado.motivo}» no dice que ${motivo}`,
  );
}

Then(
  /^la aplicación no redacta ningún borrador e indica que (el máximo.+|«desde».+|el documento va.+)$/,
  comprobarTrozoRechazado,
);

Then(
  /^la aplicación no pide ningún reservado e indica que (el máximo.+|«desde».+|el documento va.+)$/,
  comprobarTrozoRechazado,
);

Then('la aplicación no hace ninguna petición a la IA', () => {
  assert.deepEqual(mundo().externos.ia.peticiones, []);
});

// --- Lo que entrega la IA ---------------------------------------------------------------------------------

/** La IA entrega un borrador con un ítem de O1 que cita la primera página del trozo, y la persona pide ese trozo. */
async function redactarEntregando(actual: Mundo, trozo: PaginasDeUnDocumento): Promise<void> {
  const { documento, desde } = trozo;
  const id = `I${String(100 + actual.externos.ia.peticiones.length)}`;
  const fuente = { documento, lugar: `página ${String(desde)}`, fragmento: `Texto de la página ${String(desde)}.` };
  actual.externos.ia.respuesta = entregaDeLaIa(actual, { items: [itemDePrueba(id, 'O1', fuente)] });
  actual.material.itemRedactado = id;
  await redactarTrozo(actual, trozo);
}

/** Los trozos que dice un «Dado»: «1 a 20 y 21 a 40» → [1, 20] y [21, 40]. */
function trozosDe(texto: string): readonly (readonly [number, number])[] {
  return [...texto.matchAll(/(\d+) a (\d+)/g)].map(([, desde = '', hasta = '']) => [Number(desde), Number(hasta)]);
}

Given(/^que la IA configurada ha redactado de «([^»]+)» las páginas (.+)$/, (documento: string, trozos: string) => {
  const actual = mundo();
  actual.prepararAsincrono(async () => {
    for (const [desde = 0, hasta = 0] of trozosDe(trozos)) {
      await redactarEntregando(actual, { documento, desde, hasta });
      aceptado(presente(actual.material.redaccion, 'ninguna respuesta al redactar'));
    }
  });
});

When(
  'la IA configurada redacta de {texto} las páginas {int} a {int} un borrador con un ítem de O1',
  async (documento: string, desde: number, hasta: number) => {
    await redactarEntregando(mundo(), { documento, desde, hasta });
  },
);

When('la persona descarta todas las piezas de ese borrador', () => {
  const actual = mundo();
  const piezas = idsDe(borradorEnDisco(actual));
  assert.notEqual(piezas.length, 0, 'El borrador no tiene ninguna pieza');
  piezas.forEach((pieza) => {
    aceptado(actual.aplicacion().descartarPieza({ dominio: actual.dominio, pieza }));
  });
});

Given(/^que la IA configurada (falla|no entrega nada en 10 minutos)$/, (fallo: string) => {
  // En los dos casos la IA no entrega ningún borrador: a los 10 minutos el adaptador corta la espera y rechaza.
  mundo().externos.ia.respuestaSegun = () =>
    Promise.reject(new Error(fallo === 'falla' ? 'La IA falla' : 'La IA no entregó nada en 10 minutos'));
});

When(
  'la IA configurada redacta a partir de {trozo} un borrador con un ítem de O1, que cita la página {int}',
  async (trozo: PaginasDeUnDocumento, pagina: number) => {
    const actual = mundo();
    const { documento } = trozo;
    const lineas = presente(actual.material.paginasDe.get(documento)?.[pagina - 1], `la página ${String(pagina)}`);
    const fuente = { documento, lugar: `página ${String(pagina)}`, fragmento: presente(lineas[1], 'su frase') };
    actual.externos.ia.respuesta = entregaDeLaIa(actual, { items: [itemDePrueba('I7', 'O1', fuente)] });
    actual.material.itemRedactado = 'I7';
    await redactarTrozo(actual, trozo);
  },
);

/** Lo que la IA copia de la línea del texto que recibe donde está la frase, o la frase «aplanada» si no recibió texto. */
function copiaDelTexto(texto: string | undefined, frase: string): string {
  const igual = (linea: string) => linea.normalize('NFKC').includes(frase.normalize('NFKC'));
  return texto?.split('\n').find(igual)?.trim() ?? frase.normalize('NFKC');
}

When(
  'la IA configurada redacta a partir de {texto} un borrador con un ítem de O1, que cita esa frase tal como está en el texto que recibe',
  async (documento: string) => {
    const actual = mundo();
    const frase = actual.material.frase;
    // Como la IA copia lo que lee: de un PDF solo, lo que ve («final»); del texto que recibe, lo que dice («ﬁnal»).
    actual.externos.ia.respuestaSegun = (peticion) => {
      const fuente = { documento, lugar: 'página 12', fragmento: copiaDelTexto(peticion.texto, frase) };
      return entregaDeLaIa(actual, { items: [itemDePrueba('I7', 'O1', fuente)] });
    };
    actual.material.itemRedactado = 'I7';
    await redactar(actual, documento);
  },
);

// --- Volver a añadir ---------------------------------------------------------------------------------------

When('la persona vuelve a añadir {texto} al material de {texto}', async (documento: string, dominio: string) => {
  const actual = mundo();
  assert.equal(dominio, actual.dominio);
  await anadirDocumento(actual, documento);
});

// --- Material: lo redactado, lo propuesto y los campos ---------------------------------------------------

/** Una fila de Material: un documento, con lo que se ve de él (MATE-2.25 a 2.32). */
interface FilaDeMaterial {
  readonly documento: string;
  /** Cuántas páginas tiene, solo si es un PDF de más páginas que el máximo. */
  readonly paginas: number | undefined;
  /** Lo redactado, con los trozos juntos y escrito como «1–20, 41–50»; `undefined` si no se ha redactado nada. */
  readonly redactado: string | undefined;
  /** Los números de los campos «Desde» y «Hasta», solo si el documento los lleva. */
  readonly propuesto: { readonly desde: number; readonly hasta: number } | undefined;
}

function numeroOpcional(valor: unknown, campo: string): number | undefined {
  assert.ok(valor === undefined || typeof valor === 'number', `«${campo}» tiene que ser un número`);
  return valor;
}

/** Los campos «Desde» y «Hasta» que propone una fila, o `undefined` si el documento no los lleva. */
function propuestoDe(propuesto: unknown): FilaDeMaterial['propuesto'] {
  if (propuesto === undefined) return undefined;
  assert.ok(typeof propuesto === 'object' && propuesto !== null, '«propuesto» tiene que ser un objeto');
  const desde = numeroOpcional('desde' in propuesto ? propuesto.desde : undefined, 'desde');
  const hasta = numeroOpcional('hasta' in propuesto ? propuesto.hasta : undefined, 'hasta');
  assert.ok(desde !== undefined && hasta !== undefined, '«propuesto» tiene que llevar «desde» y «hasta»');
  return { desde, hasta };
}

function filaDeMaterial(fila: unknown): FilaDeMaterial {
  assert.ok(typeof fila === 'object' && fila !== null, 'Cada documento de Material tiene que ser un objeto');
  const documento = 'documento' in fila ? fila.documento : undefined;
  assert.ok(typeof documento === 'string', 'Cada documento de Material tiene que llevar su nombre');
  const redactado = 'redactado' in fila ? fila.redactado : undefined;
  assert.ok(redactado === undefined || typeof redactado === 'string', '«redactado» tiene que ser un texto');
  return {
    documento,
    paginas: numeroOpcional('paginas' in fila ? fila.paginas : undefined, 'paginas'),
    redactado,
    propuesto: propuestoDe('propuesto' in fila ? fila.propuesto : undefined),
  };
}

/**
 * Las filas de la pantalla Material del dominio. `documentosDeMaterial({ dominio })` es el modelo que `mate-paginas-redactar`
 * ha de dar: un `Resultado` con una fila por documento, en el orden de `listarMaterial`. Mientras no exista, el paso falla
 * «Sin implementar»; la búsqueda por nombre vale antes y después de que el tipo de `Aplicacion` lo declare.
 */
function filasDeMaterial(actual: Mundo): readonly FilaDeMaterial[] {
  const aplicacion = actual.aplicacion();
  const caso: unknown = Reflect.get(aplicacion, 'documentosDeMaterial');
  if (typeof caso !== 'function') {
    throw new Error('Sin implementar: la aplicación no da documentosDeMaterial({ dominio }) para la pantalla Material');
  }
  const resultado: unknown = Reflect.apply(caso, aplicacion, [{ dominio: actual.dominio }]);
  assert.ok(typeof resultado === 'object' && resultado !== null && 'ok' in resultado, 'No es un resultado');
  assert.ok(resultado.ok === true && 'valor' in resultado, 'La aplicación rechazó documentosDeMaterial');
  assert.ok(Array.isArray(resultado.valor), 'documentosDeMaterial tiene que dar una lista');
  return (resultado.valor as unknown[]).map(filaDeMaterial);
}

function filaDe(documento: string): FilaDeMaterial {
  const filas = filasDeMaterial(mundo()).filter((fila) => fila.documento === documento);
  assert.equal(filas.length, 1, `Material tiene que llevar una sola fila de ${documento}`);
  return presente(filas[0], `la fila de ${documento}`);
}

Then('Material enseña de {texto}: {texto}', (documento: string, texto: string) => {
  assert.equal(`Redactado: págs. ${presente(filaDe(documento).redactado, 'lo redactado')}`, texto);
});

Then('Material propone de {texto} las páginas {int} a {int}', (documento: string, desde: number, hasta: number) => {
  assert.deepEqual(filaDe(documento).propuesto, { desde, hasta });
});

Then('Material no enseña ninguna página redactada de {texto}', (documento: string) => {
  assert.equal(filaDe(documento).redactado, undefined);
});

Then('cada documento de la lista de material lleva su «Redactar un borrador»', () => {
  const actual = mundo();
  assert.deepEqual(
    filasDeMaterial(actual).map((fila) => fila.documento),
    listaDeMaterial(actual),
  );
});

Then('Material no enseña ningún desplegable para elegir el documento', () => {
  // La pantalla es la de estas filas, cada una con su botón: no queda nada que elija el documento aparte de ellas.
  const documentos = filasDeMaterial(mundo()).map((fila) => fila.documento);
  assert.equal(new Set(documentos).size, documentos.length);
});

Then('{texto} enseña que tiene {int} páginas y {texto}', (documento: string, paginas: number, texto: string) => {
  const fila = filaDe(documento);
  assert.equal(fila.paginas, paginas);
  assert.equal(`Redactado: págs. ${presente(fila.redactado, 'lo redactado')}`, texto);
});

Then(
  '{texto} enseña los campos «Desde» con {int} y «Hasta» con {int}, junto a su «Redactar un borrador»',
  (documento: string, desde: number, hasta: number) => {
    assert.deepEqual(filaDe(documento).propuesto, { desde, hasta });
  },
);

Then('{texto} lleva su «Redactar un borrador» y no lleva los campos «Desde» y «Hasta»', (documento: string) => {
  const fila = filaDe(documento);
  assert.equal(fila.propuesto, undefined);
  assert.equal(fila.paginas, undefined);
});
