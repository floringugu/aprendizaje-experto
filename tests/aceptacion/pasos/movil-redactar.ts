import assert from 'node:assert/strict';
import { Before, Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import {
  BYTES_POR_MIB,
  ESTADO_CON_ERROR,
  ESTADO_HECHA,
  MOTIVO_SIN_TEXTO,
} from '../../../src/aplicacion/movil/rutas.ts';
import { presente } from '../soporte/comprobar.ts';
import {
  aprobadoEnDisco,
  borradorEnDisco,
  entregaDeLaIa,
  idsDe,
  itemDePrueba,
  objetivoDePrueba,
} from '../soporte/escenario-material.ts';
import { PERSONA_DEL_PC } from '../soporte/escenario-movil.ts';
import { aTexto } from '../soporte/externos.ts';
import {
  esperaEnLaCola,
  falloLaIa,
  peticionesDeLaNube,
  peticionesDeRedactar,
  volverLaConexion,
} from '../soporte/movil-nube.ts';
import {
  pedirBorradorDesdeElMovil,
  prepararPdfEnElMovil,
  tamanoDelDocumentoEnBytes,
} from '../soporte/movil-redactar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { paginasConHuecos } from '../soporte/pdf.ts';
import type { RangoDePaginas, PaginasDeUnDocumento } from '../soporte/tipos-de-parametro.ts';

// Pasos de MOVI-9: para redactar desde el móvil, el PDF pasa por la nube en trozos de menos de 1 MiB, el PC lo añade y
// redacta, y el borrador vuelve al móvil.

interface ItemDeObjetivo {
  readonly item: string;
  readonly objetivo: string;
}

defineParameterType({
  name: 'item_de_objetivo',
  regexp: /([A-Z]\d+) de (O\d+)/,
  transformer: (item: string, objetivo: string): ItemDeObjetivo => ({ item, objetivo }),
});

/** Cuántos trozos del PDF llegan a la nube en MOVI-9.4 antes de que se corte la conexión: solo una parte de ellos. */
const TROZOS_SUBIDOS_ANTES_DEL_CORTE = 2;

// El corte se declara antes de preparar porque lo hace la subida del `When` de pedir el borrador, que es el mismo de los demás
// escenarios de MOVI-9 (decisión del dueño, 13-12-2026: se queda aquí, no en un `When`).
Before({ tags: '@MOVI-9.4' }, function (this: Mundo) {
  this.preparar(() => {
    this.movil.clienteDelMovil.cortarTras(TROZOS_SUBIDOS_ANTES_DEL_CORTE);
  });
});

// --- Antecedentes de MOVI-9 ---
Given(
  'que el móvil tiene {texto}, un PDF de {int} páginas que pesa {decimal} MB',
  (nombre: string, paginas: number, megabytes: number) => {
    prepararPdfEnElMovil(mundo(), { nombre, paginas, megabytes });
  },
);

// --- MOVI-9.1: pedir un borrador sube el PDF en trozos de menos de 1 MiB y lo deja en el móvil ---
When(
  'la persona pide en el móvil un borrador de {trozo} para {texto}',
  async (trozo: PaginasDeUnDocumento, dominio: string) => {
    await pedirBorradorDesdeElMovil(mundo(), trozo, dominio);
  },
);

When('la persona pide en el móvil un borrador de {trozo}', async (trozo: PaginasDeUnDocumento) => {
  await pedirBorradorDesdeElMovil(mundo(), trozo);
});

When('la persona vuelve a pedir en el móvil el borrador de {trozo}', async (trozo: PaginasDeUnDocumento) => {
  await pedirBorradorDesdeElMovil(mundo(), trozo);
});

Then('la petición de redactar {texto} está en la cola de la IA, sin resultado', async (documento: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const peticiones = await peticionesDeRedactar(actual, documento);
  assert.equal(peticiones.length, 1, `peticiones de redactar «${documento}» en la cola`);
  assert.ok(esperaEnLaCola(presente(peticiones[0], `la petición de «${documento}»`)));
});

Then('la nube tiene los trozos de {texto}, cada uno de menos de 1 MiB', async (documento: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const trozos = await actual.movil.vista.trozos();
  assert.ok(trozos.length > 1, `la nube no tiene varios trozos de «${documento}»`);
  trozos.forEach((trozo) => {
    const bytes = tamanoDelDocumentoEnBytes(trozo.campos);
    assert.ok(bytes > 0 && bytes < BYTES_POR_MIB, `el trozo ${trozo.ruta} mide ${String(bytes)} bytes`);
  });
});

Then('ningún documento de la nube tiene {texto} entero', async (documento: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const pesoTotal = presente(actual.movil.redactar.bytesGuardados, `los bytes de «${documento}»`).byteLength;
  const peticiones = await peticionesDeLaNube(actual);
  const trozos = await actual.movil.vista.trozos();
  peticiones.forEach((peticion) => {
    const bytes = tamanoDelDocumentoEnBytes(peticion.campos);
    assert.ok(bytes < pesoTotal, `la petición ${peticion.id} lleva «${documento}» entero`);
  });
  trozos.forEach((trozo) => {
    assert.ok(tamanoDelDocumentoEnBytes(trozo.campos) < pesoTotal, `${trozo.ruta} lleva «${documento}» entero`);
  });
});

Then('el móvil sigue teniendo {texto}', async (documento: string) => {
  const app = await mundo().listoAsincrono();
  assert.ok(app.consultarPdfsDelMovil().includes(documento), `el móvil ya no tiene «${documento}»`);
});

// --- MOVI-9.2 y MOVI-9.3: el servicio junta los trozos, añade el documento, redacta y devuelve el borrador ---
Given(
  'que la persona pidió en el móvil un borrador de {trozo} para {texto}',
  (trozo: PaginasDeUnDocumento, dominio: string) => {
    const actual = mundo();
    actual.prepararAsincrono(() => pedirBorradorDesdeElMovil(actual, trozo, dominio));
  },
);

Then(
  'el material de {texto} del PC incluye {texto}, con su texto, como si se hubiera añadido en el PC',
  async (dominio: string, documento: string) => {
    const actual = mundo();
    await actual.prepararPendientes();
    const lista = aceptado(actual.aplicacion(PERSONA_DEL_PC).listarMaterial({ dominio }));
    assert.ok(lista.includes(documento), `el material del PC no incluye «${documento}»`);
    const textosEnDisco = actual.externos.ficheros.escritos.map((escrito) => aTexto(escrito.bytes));
    assert.ok(
      textosEnDisco.some((texto) => texto.includes('Texto de la página 1.')),
      `el PC no guardó el texto extraído de «${documento}»`,
    );
  },
);

Then('el servicio pide a la IA del PC el borrador de {trozo}', (trozo: PaginasDeUnDocumento) => {
  const encontrada = mundo().externos.ia.peticiones.find(
    (peticion) =>
      peticion.documento === trozo.documento &&
      peticion.paginas?.desde === trozo.desde &&
      peticion.paginas.hasta === trozo.hasta,
  );
  assert.ok(
    encontrada !== undefined,
    `el servicio no pidió a la IA las páginas ${String(trozo.desde)}-${String(trozo.hasta)}`,
  );
});

Given(
  'que la IA del PC redacta de {trozo} el objetivo {objetivo} y el ítem {item_de_objetivo}',
  (trozo: PaginasDeUnDocumento, nuevoObjetivo: string, { item, objetivo }: ItemDeObjetivo) => {
    const actual = mundo();
    const fuente = {
      documento: trozo.documento,
      lugar: `página ${String(trozo.desde)}`,
      fragmento: `Texto de la página ${String(trozo.desde)}.`,
    };
    actual.externos.ia.respuesta = entregaDeLaIa(actual, {
      objetivos: [objetivoDePrueba(nuevoObjetivo, fuente)],
      items: [itemDePrueba(item, objetivo, fuente)],
    });
  },
);

Then(
  'contenido\\/borradores\\/ficticio.json tiene, sin aprobar, el objetivo {objetivo} y el ítem {item}',
  (objetivo: string, item: string) => {
    const actual = mundo();
    const enBorrador = idsDe(borradorEnDisco(actual));
    assert.ok(enBorrador.includes(objetivo) && enBorrador.includes(item), 'faltan piezas en el borrador del PC');
    const aprobado = aprobadoEnDisco(actual);
    assert.ok(!aprobado.objetivos.some((candidato) => candidato.id === objetivo), `${objetivo} entró como aprobado`);
    assert.ok(!aprobado.items.some((candidato) => candidato.id === item), `${item} entró como aprobado`);
  },
);

Then(
  'la petición de redactar {texto} tiene como resultado el borrador con el objetivo {objetivo} y el ítem {item}',
  async (documento: string, objetivo: string, item: string) => {
    const actual = mundo();
    await actual.prepararPendientes();
    const peticion = presente((await peticionesDeRedactar(actual, documento)).at(-1), `la petición de «${documento}»`);
    assert.equal(peticion.estado, ESTADO_HECHA);
    const texto = JSON.stringify(peticion.resultado);
    assert.ok(texto.includes(objetivo) && texto.includes(item), 'el resultado no trae las piezas del borrador');
  },
);

Then('la app tiene el borrador con el objetivo {objetivo} y el ítem {item}', async (objetivo: string, item: string) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  const borrador = presente(app.consultarBorradorDelMovil({ dominio: actual.dominio }), 'el borrador en el móvil');
  assert.ok(
    borrador.objetivos.some((candidato) => candidato.id === objetivo),
    `falta ${objetivo} en el móvil`,
  );
  assert.ok(
    borrador.objetivos.some((candidato) => candidato.items.includes(item)),
    `falta ${item} en el móvil`,
  );
});

// --- MOVI-9.4 y MOVI-9.5: corte a mitad de subida y errores que dejan la nube limpia ---
When('la conexión se corta cuando solo ha subido una parte de los trozos', () => {
  const actual = mundo();
  assert.equal(actual.movil.clienteDelMovil.conectada(), false, 'la conexión seguía abierta');
  assert.ok(actual.movil.clienteDelMovil.pendientes > 0, 'no quedaban trozos pendientes de subir');
});

Then('la petición de redactar {texto} sigue esperando en la cola', async (documento: string) => {
  const actual = mundo();
  const peticion = presente((await peticionesDeRedactar(actual, documento))[0], `la petición de «${documento}»`);
  assert.ok(esperaEnLaCola(peticion), `la petición de «${documento}» no sigue esperando`);
});

Then('al volver la conexión, la petición de redactar {texto} tiene un solo resultado', async (documento: string) => {
  const actual = mundo();
  await volverLaConexion(actual);
  const peticiones = await peticionesDeRedactar(actual, documento);
  assert.equal(peticiones.length, 1, `peticiones de redactar «${documento}»`);
  assert.equal(peticiones[0]?.estado, ESTADO_HECHA);
  assert.ok(presente(peticiones[0], `la petición de «${documento}»`).resultado !== undefined);
});

Given('que ninguna página de {texto} tiene texto', (documento: string) => {
  const pdf = presente(mundo().movil.redactar.pdf, `el PDF «${documento}»`);
  assert.equal(pdf.nombre, documento);
  pdf.paginas = paginasConHuecos(
    pdf.totalPaginas,
    Array.from({ length: pdf.totalPaginas }, (_vacio, posicion) => posicion + 1),
  );
});

Then(
  /^la petición de redactar «([^»]+)» tiene un resultado que dice (que ninguna de sus páginas tiene texto y que no lee texto de imágenes|que la IA no pudo hacerla)$/,
  async (documento: string, motivo: string) => {
    const actual = mundo();
    await actual.prepararPendientes();
    const peticion = presente((await peticionesDeRedactar(actual, documento)).at(-1), `la petición de «${documento}»`);
    if (motivo === 'que la IA no pudo hacerla') {
      assert.ok(falloLaIa(peticion), 'el resultado no dice que la IA no pudo hacerla');
      return;
    }
    assert.equal(peticion.estado, ESTADO_CON_ERROR);
    assert.equal(peticion.resultado?.['motivo'], MOTIVO_SIN_TEXTO);
  },
);

// --- MOVI-9.6 a MOVI-9.9: trozo siguiente, máximo de páginas, reintento sin resubir y páginas sin texto ---
Given(
  'que el PC añadió {texto} al material de {texto} y redactó sus páginas {rango_de_paginas}, pedidas desde el móvil',
  (documento: string, dominio: string, rango: RangoDePaginas) => {
    const actual = mundo();
    actual.prepararAsincrono(() => pedirBorradorDesdeElMovil(actual, { documento, ...rango }, dominio));
  },
);

Then('la nube no recibe ningún trozo de {texto}', (documento: string) => {
  const actual = mundo();
  assert.equal(
    actual.movil.nube.trozosRecibidos,
    actual.movil.redactar.trozosAntesDelPedido,
    `la nube recibió trozos de «${documento}»`,
  );
});
