import assert from 'node:assert/strict';
import type { DataTable } from '@cucumber/cucumber';
import { Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import type { ItemContenido } from '../../../src/aplicacion/comun/contenido.ts';
import { ESTADO_HECHA, MOTIVO_PIEZA_YA_NO_ESTA, TIPO_REVISAR } from '../../../src/aplicacion/movil/rutas.ts';
import { presente } from '../soporte/comprobar.ts';
import {
  APUNTES,
  PAGINA_CITADA,
  idsDeLaRevision,
  itemDePrueba,
  piezaEnElBorrador,
  sinPropiedad,
} from '../soporte/escenario-material.ts';
import { PERSONA_DEL_PC } from '../soporte/escenario-movil.ts';
import { aMarca } from '../soporte/marcas-de-revision.ts';
import { esperaEnLaCola, materialDeLaNube, peticionesDe, peticionesDeRevisar } from '../soporte/movil-nube.ts';
import {
  abrirRevisionDelMovil,
  piezaDeLaRevisionDelMovil,
  decidirRevisionEnElMovil,
  encolarBorradorDevueltoAlMovil,
  itemInicialDelMovil,
  sincronizarYComprobarItemEnElMovil,
} from '../soporte/movil-revisar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { leerFuente } from '../soporte/tipos-de-parametro.ts';

// Pasos de MOVI-10: revisar en el móvil los borradores que volvieron por la cola, con cada decisión enviada como una
// petición de tipo `revisar` que el servicio del PC aplica sin la IA.

interface DocumentoEnDominio {
  readonly documento: string;
  readonly dominio: string;
}

defineParameterType({
  name: 'documento_en_dominio',
  regexp: /«([^»]+)» al material de «([^»]+)»/,
  transformer: (documento: string, dominio: string): DocumentoEnDominio => ({ documento, dominio }),
});

defineParameterType({
  name: 'documento_para_dominio',
  regexp: /«([^»]+)» para «([^»]+)»/,
  transformer: (documento: string, dominio: string): DocumentoEnDominio => ({ documento, dominio }),
});

// --- Antecedentes de MOVI-10 ---
Given(
  'que el PC añadió {documento_en_dominio}, pedido desde el móvil, y su página {int} dice {texto}',
  ({ documento, dominio }: DocumentoEnDominio, pagina: number, frase: string) => {
    const actual = mundo();
    assert.equal(documento, APUNTES);
    assert.equal(pagina, PAGINA_CITADA);
    assert.equal(dominio, actual.dominio);
    actual.material.frase = frase;
    actual.material.lineasDeLaFrase = [frase];
  },
);

Given(
  'que la petición de redactar {documento_para_dominio} devolvió al móvil estos ítems pendientes de {objetivo}:',
  ({ documento, dominio }: DocumentoEnDominio, objetivo: string, tabla: DataTable) => {
    const actual = mundo();
    const estado = actual.movil.revisar;
    estado.itemsDelBorrador = tabla.hashes().map((fila) => {
      const id = presente(fila['ítem'], 'la columna «ítem»');
      return itemDePrueba(id, objetivo, leerFuente(fila['fuente'] ?? ''));
    });
    encolarBorradorDevueltoAlMovil(actual, documento, dominio);
  },
);

Given(
  'que contenido\\/borradores\\/ficticio.json tiene esos mismos ítems pendientes de {objetivo}',
  (objetivo: string) => {
    const estado = mundo().movil.revisar;
    assert.ok(
      estado.itemsDelBorrador.every((item) => item.objetivo === objetivo),
      `los ítems del borrador no son de ${objetivo}`,
    );
  },
);

// --- MOVI-10.1, 10.2 y 10.10: abrir la revisión, «Ver fuente» sin el PC y los filtros ---
When('la persona abre en el móvil la revisión del borrador de {texto}', async (dominio: string) => {
  await abrirRevisionDelMovil(mundo(), dominio);
});

When(
  'la persona elige el filtro {texto} en la revisión del borrador de {texto} en el móvil',
  async (filtro: string, dominio: string) => {
    await abrirRevisionDelMovil(mundo(), dominio, filtro);
  },
);

When('la persona abre en el móvil «Ver fuente» de {item}', async (item: string) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  const fuente = aceptado(app.verFuenteEnElMovil({ dominio: actual.dominio, item }));
  actual.material.fuenteAbierta = {
    documento: fuente.documento,
    lugar: `página ${String(fuente.pagina)}`,
    fragmento: fuente.fragmento,
    texto: fuente.textoDeLaPagina,
  };
});

// --- MOVI-10.3 a 10.6 y 10.11: aprobar, descartar y corregir en el móvil ---
When('la persona aprueba {item} en el móvil', async (item: string) => {
  await decidirRevisionEnElMovil(mundo(), { tipo: 'aprobar', pieza: item });
});

When('la persona descarta {item} en el móvil', async (item: string) => {
  await decidirRevisionEnElMovil(mundo(), { tipo: 'descartar', pieza: item });
});

When('la persona corrige el enunciado de {item} y guarda la corrección en el móvil', async (item: string) => {
  const actual = mundo();
  await decidirRevisionEnElMovil(actual, {
    tipo: 'corregir',
    pieza: item,
    corregida: { ...itemInicialDelMovil(actual, item), enunciado: `Enunciado corregido de ${item}` },
  });
});

When(
  'la persona corrige en el móvil el fragmento de {item} a {texto} y guarda la corrección',
  async (item: string, fragmento: string) => {
    const actual = mundo();
    const inicial = itemInicialDelMovil(actual, item);
    const fuente = { ...presente(inicial.fuente, `la fuente de ${item}`), fragmento };
    await decidirRevisionEnElMovil(actual, { tipo: 'corregir', pieza: item, corregida: { ...inicial, fuente } });
  },
);

Given('que la persona aprobó {item} en el móvil', (item: string) => {
  const actual = mundo();
  actual.prepararAsincrono(() => decidirRevisionEnElMovil(actual, { tipo: 'aprobar', pieza: item }));
});

Then('la petición de revisar que aprueba {item} está en la cola de la IA, sin resultado', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const peticiones = await peticionesDeRevisar(actual, item, 'aprobar');
  assert.equal(peticiones.length, 1, `peticiones de aprobar ${item} en la cola`);
  assert.ok(esperaEnLaCola(presente(peticiones[0], `la petición de aprobar ${item}`)));
});

async function comprobarPeticionDeAprobarHecha(item: string, nombrado: string): Promise<void> {
  assert.equal(item, nombrado);
  const actual = mundo();
  await actual.prepararPendientes();
  const peticiones = await peticionesDeRevisar(actual, item, 'aprobar');
  assert.equal(peticiones.length, 1, `peticiones de aprobar ${item}`);
  const peticion = presente(peticiones[0], `la petición de aprobar ${item}`);
  assert.equal(peticion.estado, ESTADO_HECHA);
  assert.ok(peticion.resultado !== undefined, `la petición de aprobar ${item} no tiene resultado`);
}

Then(
  'la petición de revisar que aprueba {item} tiene un resultado que dice que {item} quedó aprobada',
  comprobarPeticionDeAprobarHecha,
);

Then(
  'la petición de revisar que aprueba {item} tiene un solo resultado, que dice que {item} quedó aprobada',
  comprobarPeticionDeAprobarHecha,
);

Then('el material de la nube tiene el ítem {item}', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const material = presente(await materialDeLaNube(actual), 'el material publicado en la nube');
  assert.ok(
    material.items.some((candidato) => candidato.id === item),
    `el material de la nube no tiene ${item}`,
  );
});

Then('la revisión del borrador de {texto} en el móvil ya no tiene {item}', async (dominio: string, item: string) => {
  const revision = await abrirRevisionDelMovil(mundo(), dominio);
  assert.ok(!idsDeLaRevision(revision).includes(item), `${item} sigue en la revisión del móvil`);
});

Then('tras sincronizar, el material del móvil tiene el ítem {item}', async (item: string) => {
  await sincronizarYComprobarItemEnElMovil(mundo(), item);
});

Then(
  'la revisión del borrador de {texto} en el móvil tiene {item} pendiente, con el enunciado corregido',
  async (dominio: string, item: string) => {
    const { ficha } = await piezaDeLaRevisionDelMovil(mundo(), dominio, item);
    assert.equal(ficha.enunciado, `Enunciado corregido de ${item}`);
  },
);

Then('{item} sigue pendiente en contenido\\/borradores\\/ficticio.json, con el fragmento corregido', (item: string) => {
  const pendiente = presente(piezaEnElBorrador(mundo(), item), `${item} en el borrador del PC`) as ItemContenido;
  assert.equal(pendiente.fuente?.fragmento, mundo().material.frase);
});

Then(
  'en la revisión del borrador de {texto} en el móvil, {item} ya no tiene la marca {texto}',
  async (dominio: string, item: string, marca: string) => {
    const { marcas } = await piezaDeLaRevisionDelMovil(mundo(), dominio, item);
    assert.ok(!marcas.includes(aMarca(marca)), `${item} sigue con la marca «${marca}»`);
  },
);

// --- MOVI-10.7: una corrección sin el formato del contenido no sale del móvil ---
When('la persona borra en el móvil el feedback de {item} y guarda la corrección', async (item: string) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  actual.ultimoResultado = await app.decidirEnElMovil({
    dominio: actual.dominio,
    tipo: 'corregir',
    pieza: item,
    corregida: sinPropiedad(itemInicialDelMovil(actual, item), 'feedback'),
  });
});

Then('la app no guarda la corrección e indica que falta {falta}', (falta: string) => {
  const resultado = presente(mundo().ultimoResultado, 'la respuesta al guardar la corrección en el móvil');
  assert.ok(!resultado.ok, 'la app guardó una corrección incompleta');
  assert.ok(
    resultado.campo === falta || resultado.motivo.toLowerCase().includes(falta.toLowerCase()),
    `el rechazo no indica que falta ${falta}`,
  );
});

Then('la cola de la IA no tiene ninguna petición de revisar', async () => {
  const actual = mundo();
  await actual.prepararPendientes();
  const deRevisar = await peticionesDe(actual, TIPO_REVISAR);
  assert.deepEqual(deRevisar, []);
});

Then(
  'la revisión del borrador de {texto} en el móvil tiene {item} sin cambios',
  async (dominio: string, item: string) => {
    const actual = mundo();
    const revision = await abrirRevisionDelMovil(actual, dominio);
    const ficha = presente(
      revision.fichas.find((candidata) => candidata.id === item),
      `${item} en la revisión`,
    );
    assert.equal(ficha.feedback, actual.movil.revisar.feedbackInicialDe.get(item));
  },
);

// --- MOVI-10.8 y 10.9: «Deshacer» por la cola y pieza ya revisada en el PC ---
Given('que la persona descartó {item} y después aprobó {item} en el móvil', (descartado: string, aprobado: string) => {
  const actual = mundo();
  actual.prepararAsincrono(async () => {
    await decidirRevisionEnElMovil(actual, { tipo: 'descartar', pieza: descartado });
    await decidirRevisionEnElMovil(actual, { tipo: 'aprobar', pieza: aprobado });
  });
});

When('la persona pulsa «Deshacer» en el móvil', async () => {
  await decidirRevisionEnElMovil(mundo(), { tipo: 'deshacer' });
});

Given('que después descartó {item} en la web del PC', (item: string) => {
  const actual = mundo();
  actual.preparar(() => {
    aceptado(actual.aplicacion(PERSONA_DEL_PC).descartarPieza({ dominio: actual.dominio, pieza: item }));
  });
});

Then(
  'la petición de revisar que aprueba {item} tiene un resultado que dice que {item} ya no está en el borrador del PC',
  async (item: string, nombrado: string) => {
    assert.equal(item, nombrado);
    const actual = mundo();
    await actual.prepararPendientes();
    const peticion = presente((await peticionesDeRevisar(actual, item, 'aprobar'))[0], `la petición de ${item}`);
    assert.equal(peticion.resultado?.['motivo'], MOTIVO_PIEZA_YA_NO_ESTA);
  },
);
