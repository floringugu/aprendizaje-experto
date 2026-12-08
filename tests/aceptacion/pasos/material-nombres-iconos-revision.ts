import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { conAridad } from '../soporte/aridad.ts';
import { presente } from '../soporte/comprobar.ts';
import { piezaEnElBorrador, sinPropiedad } from '../soporte/escenario-material.ts';
import type { AmbitoDelCatalogo, CatalogoParaElegir, RevisionDeNombres } from '../soporte/escenario-nombres-iconos.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import {
  catalogoConfigurado,
  comprobarNombreEIcono,
  esperarPedido,
  nombreDeLongitud,
  objetivoConNombre,
} from '../soporte/nombres-iconos.ts';
import { progresoAbierto } from '../soporte/pantalla-abierta.ts';

// Pasos de MATE-10 sobre la revisión «Nombres e iconos», la rejilla de iconos, «Ver todos» y el aviso de Material, y
// sobre el nombre y el icono en la revisión del material. Los de lo que entrega y propone la IA están en
// `material-nombres-iconos.ts` y `material-nombres-iconos-borrador.ts`.

const REVISION = 'Nombres e iconos';
const APROBAR = 'Aprobar los nombres y los iconos';
const VER_TODOS = 'Ver todos';

/** Lo que MATE-10 añade a una pieza de la revisión del material y a una fila de «Progreso»: formato provisional. */
interface ConNombreEIcono {
  readonly nombre?: string;
  readonly icono?: string;
}

/**
 * Lee el nombre y el icono de una pieza o de una fila, tenga o no esos campos en su tipo: así vale antes y después de
 * que el código los añada, sin una aserción de tipo que el lint (`no-unnecessary-type-assertion`) pueda tachar de sobrante.
 */
function nombreEIconoDe(objeto: object): ConNombreEIcono {
  return {
    ...('nombre' in objeto && typeof objeto.nombre === 'string' ? { nombre: objeto.nombre } : {}),
    ...('icono' in objeto && typeof objeto.icono === 'string' ? { icono: objeto.icono } : {}),
  };
}

/** Comprueba que el escenario habla de la revisión que existe y no de otra. */
function esLaRevision(nombre: string): void {
  assert.equal(nombre, REVISION);
}

function abrirLaRevisionDeNombres(actual: Mundo, dominio: string): RevisionDeNombres {
  const revision = aceptado(actual.aplicacion().abrirRevisionDeNombres({ dominio }));
  actual.nombresEIconos.revision = revision;
  return revision;
}

function revisionDeNombres(): RevisionDeNombres {
  return presente(mundo().nombresEIconos.revision, 'la revisión «Nombres e iconos»');
}

function propuestaDe(objetivo: string): RevisionDeNombres['propuestas'][number] {
  const encontrada = revisionDeNombres().propuestas.find((propuesta) => propuesta.objetivo === objetivo);
  return presente(encontrada, `una propuesta de ${objetivo} en la revisión «Nombres e iconos»`);
}

/** La pieza de la revisión del material que ya abrió el escenario, con lo que MATE-10 le añade. */
function piezaDeLaRevision(objetivo: string): ConNombreEIcono {
  const revision = presente(mundo().material.revision, 'la revisión del material');
  const encontrada = revision.grupos.flatMap((grupo) => grupo.piezas).find((pieza) => pieza.id === objetivo);
  return nombreEIconoDe(presente(encontrada, `${objetivo} en la revisión del material`));
}

function corregirNombreEIcono(actual: Mundo, objetivo: string, datos: ConNombreEIcono): void {
  actual.ultimoResultado = actual.aplicacion().corregirNombreEIcono({ dominio: actual.dominio, objetivo, ...datos });
}

// --- MATE-10.11, 10.13, 10.14: la revisión «Nombres e iconos» -------------------------------------------

When('la persona abre la revisión {texto} de {texto}', (nombre: string, dominio: string) => {
  esLaRevision(nombre);
  abrirLaRevisionDeNombres(mundo(), dominio);
});

Then(
  've {objetivo} con el nombre {texto}, el icono {texto} y la marca {texto}',
  conAridad(4, (...[objetivo, nombre, icono, marca]: [string, string, string, string]) => {
    const propuesta = propuestaDe(objetivo);
    comprobarNombreEIcono(propuesta, nombre, icono);
    assert.equal(propuesta.marca, marca);
  }),
);

Then('la revisión no enseña {texto} ni {texto}', (uno: string, otro: string) => {
  // El `objetivo` de cada propuesta es el id interno, que viaja para las acciones y no se enseña (MATE-10.11).
  const enseñado = JSON.stringify(
    revisionDeNombres().propuestas.map((propuesta) => ({ ...propuesta, objetivo: undefined })),
  );
  [uno, otro].forEach((id) => {
    assert.ok(!enseñado.includes(id), `La revisión enseña ${id}`);
  });
});

Then(
  've para {texto} el catálogo entero, por ámbitos, en vez de {int} iconos sugeridos',
  (instruccion: string, sugeridos: number) => {
    const revision = revisionDeNombres();
    assert.equal(revision.catalogoEntero, true, `La revisión enseña ${String(sugeridos)} iconos sugeridos`);
    assert.ok(
      revision.propuestas.some((propuesta) => propuesta.instruccion === instruccion),
      `Ninguna propuesta con la instrucción «${instruccion}»`,
    );
  },
);

When('la persona pulsa {texto} en la revisión {texto} de {texto}', (boton: string, nombre: string, dominio: string) => {
  esLaRevision(nombre);
  assert.equal(boton, APROBAR);
  aceptado(mundo().aplicacion().aprobarNombresEIconos({ dominio }));
});

// Literal y no `pulsa {texto}`: «Deshacer» (MATE-4.9) ya tiene su paso y los dos encajarían.
When('pulsa «Aprobar los nombres y los iconos»', () => {
  const actual = mundo();
  aceptado(actual.aplicacion().aprobarNombresEIconos({ dominio: actual.dominio }));
});

When(
  'la persona escribe para {objetivo} el nombre {texto} y el icono {texto} en la revisión {texto} de {texto}',
  conAridad(5, (...[objetivo, nombre, icono, revision, dominio]: [string, string, string, string, string]) => {
    esLaRevision(revision);
    const actual = mundo();
    assert.equal(dominio, actual.dominio);
    corregirNombreEIcono(actual, objetivo, { nombre, icono });
    aceptado(presente(actual.ultimoResultado, 'ninguna respuesta al escribir'));
  }),
);

// --- MATE-10.12: «Progreso» enseña la propuesta o el cambio de la persona -------------------------------

Given('que la persona no ha cambiado la propuesta', () => undefined);

Given(
  'que la persona ha cambiado en {texto} el nombre de {objetivo} a {texto} y lo ha guardado',
  (revision: string, objetivo: string, nombre: string) => {
    esLaRevision(revision);
    const actual = mundo();
    actual.preparar(() => {
      corregirNombreEIcono(actual, objetivo, { nombre });
    });
  },
);

Given(
  'que la persona ha cambiado en {texto} el icono de {objetivo} a {texto} y lo ha guardado',
  (revision: string, objetivo: string, icono: string) => {
    esLaRevision(revision);
    const actual = mundo();
    actual.preparar(() => {
      corregirNombreEIcono(actual, objetivo, { icono });
    });
  },
);

Then(
  'la parada y la fila de {objetivo} llevan el nombre {texto} y el icono {texto}',
  (objetivo: string, nombre: string, icono: string) => {
    const fila = progresoAbierto(mundo()).objetivos.find((candidato) => candidato.objetivo === objetivo);
    comprobarNombreEIcono(nombreEIconoDe(presente(fila, `${objetivo} en «Progreso»`)), nombre, icono);
  },
);

// --- MATE-10.4 y 10.5: nombre e icono en la revisión del material ---------------------------------------

Then('ve {objetivo} con el nombre {texto} y el icono {texto}', (objetivo: string, nombre: string, icono: string) => {
  comprobarNombreEIcono(piezaDeLaRevision(objetivo), nombre, icono);
});

/** Guarda la corrección de un objetivo del borrador con el nombre y el icono que diga `cambio`. */
function corregirObjetivo(objetivo: string, cambio: (inicial: object) => object): void {
  const actual = mundo();
  const inicial = actual.material.piezaInicial(objetivo);
  actual.ultimoResultado = actual.aplicacion().corregirPieza({
    dominio: actual.dominio,
    pieza: objetivo,
    corregida: cambio(inicial),
  });
}

When(
  'la persona cambia el nombre de {objetivo} a {texto} y el icono a {texto}, y guarda la corrección',
  (objetivo: string, nombre: string, icono: string) => {
    corregirObjetivo(objetivo, (inicial) => ({ ...inicial, nombre, icono }));
  },
);

When('la persona borra el nombre de {objetivo} y guarda la corrección', (objetivo: string) => {
  corregirObjetivo(objetivo, (inicial) => sinPropiedad(inicial, 'nombre'));
});

When(
  'la persona cambia el nombre de {objetivo} por uno de {int} caracteres y guarda la corrección',
  (objetivo: string, caracteres: number) => {
    corregirObjetivo(objetivo, (inicial) => ({ ...inicial, nombre: nombreDeLongitud(caracteres) }));
  },
);

Then(
  '{objetivo} sigue pendiente en contenido\\/borradores\\/ficticio.json, con el nombre {texto} y el icono {texto}',
  (objetivo: string, nombre: string, icono: string) => {
    const pieza = piezaEnElBorrador(mundo(), objetivo);
    comprobarNombreEIcono(nombreEIconoDe(presente(pieza, `${objetivo} en el borrador`)), nombre, icono);
  },
);

/** La corrección que rechazó la aplicación y el campo que señaló. */
function correccionRechazada(): { readonly campo?: string; readonly motivo?: string } {
  const resultado = presente(mundo().ultimoResultado, 'ninguna respuesta a la corrección');
  assert.equal(resultado.ok, false, 'La aplicación guardó la corrección');
  return resultado;
}

Then('la aplicación no guarda la corrección e indica que falta el nombre', () => {
  assert.equal(correccionRechazada().campo, 'nombre');
});

Then('la aplicación no guarda la corrección e indica que el nombre pasa de {int} caracteres', (maximo: number) => {
  const rechazo = correccionRechazada();
  assert.equal(rechazo.campo, 'nombre');
  assert.ok(rechazo.motivo?.includes(String(maximo)), `El motivo no dice ${String(maximo)}: ${rechazo.motivo ?? ''}`);
});

// --- MATE-10.17 a 10.19: la rejilla de iconos y «Ver todos» ---------------------------------------------

Then(
  'la rejilla de iconos de {texto} enseña {int} iconos: {texto}, marcado como elegido, y después {textos}',
  conAridad(4, (...[nombre, cuantos, elegido, sugeridos]: [string, number, string, string[]]) => {
    const actual = mundo();
    const objetivo = objetivoConNombre(actual, nombre);
    const rejilla = aceptado(actual.aplicacion().verRejillaDeIconos({ dominio: actual.dominio, objetivo }));
    actual.nombresEIconos.rejilla = rejilla;
    assert.equal(rejilla.elegido, elegido);
    assert.equal(rejilla.iconos.length, cuantos);
    assert.deepEqual(rejilla.iconos, [elegido, ...sugeridos]);
  }),
);

Then('debajo de la rejilla está el botón {texto}', (boton: string) => {
  assert.equal(boton, VER_TODOS);
  assert.equal(presente(mundo().nombresEIconos.rejilla, 'la rejilla de iconos').verTodos, true);
});

function pulsarVerTodos(boton: string, nombre: string): void {
  assert.equal(boton, VER_TODOS);
  const actual = mundo();
  const objetivo = objetivoConNombre(actual, nombre);
  actual.nombresEIconos.objetivoEnCurso = objetivo;
  actual.nombresEIconos.catalogo = aceptado(
    actual.aplicacion().verTodosLosIconos({ dominio: actual.dominio, objetivo }),
  );
}

When(
  'la persona pulsa {texto} en la rejilla de {texto} de la revisión {texto} de {texto}',
  conAridad(4, (...[boton, nombre, revision]: [string, string, string, string]) => {
    esLaRevision(revision);
    pulsarVerTodos(boton, nombre);
  }),
);

When(
  'la persona pulsa {texto} en la rejilla de {texto} de la revisión del material de {texto}',
  (boton: string, nombre: string, dominio: string) => {
    assert.equal(dominio, mundo().dominio);
    pulsarVerTodos(boton, nombre);
  },
);

function catalogoAbierto(): CatalogoParaElegir {
  return presente(mundo().nombresEIconos.catalogo, 'el catálogo de «Ver todos»');
}

Then('ve los ámbitos {textos}, en ese orden, cada uno con su nombre escrito', (ambitos: string[]) => {
  const abiertos = catalogoAbierto().ambitos.map((ambito) => ambito.ambito);
  assert.deepEqual(abiertos, ambitos);
  abiertos.forEach((ambito) => {
    assert.ok(ambito.trim() !== '', 'Un ámbito sin nombre');
  });
});

Then(
  'cada ámbito enseña sus iconos en el orden del catálogo configurado, con {texto} marcado como elegido',
  (elegido: string) => {
    const catalogo = catalogoAbierto();
    const configurado = catalogoConfigurado(mundo()) as readonly AmbitoDelCatalogo[];
    assert.deepEqual(
      catalogo.ambitos.map((ambito) => ({ ambito: ambito.ambito, iconos: ambito.iconos })),
      configurado.map((ambito) => ({ ambito: ambito.ambito, iconos: ambito.iconos.map((icono) => icono.id) })),
    );
    assert.equal(catalogo.elegido, elegido);
  },
);

When('escoge {texto} y guarda la corrección', (icono: string) => {
  const actual = mundo();
  corregirObjetivo(actual.nombresEIconos.objetivoEnCurso, (inicial) => ({ ...inicial, icono }));
});

// --- MATE-10.9 y 10.13: el aviso de la pantalla «Material» ----------------------------------------------

function apartadosDeMaterial(pantalla: string): readonly { readonly titulo: string; readonly marca: string }[] {
  assert.equal(pantalla, 'Material');
  const actual = mundo();
  return aceptado(actual.aplicacion().apartadosDeMaterial({ dominio: actual.dominio }));
}

Then(
  'la pantalla {texto} enseña {texto} con la marca {texto}',
  async (pantalla: string, titulo: string, marca: string) => {
    await esperarPedido(mundo());
    assert.deepEqual(
      apartadosDeMaterial(pantalla).filter((apartado) => apartado.titulo === titulo),
      [{ titulo, marca }],
    );
  },
);

Then('la pantalla {texto} ya no enseña {texto}', async (pantalla: string, titulo: string) => {
  await esperarPedido(mundo());
  assert.deepEqual(
    apartadosDeMaterial(pantalla).filter((apartado) => apartado.titulo === titulo),
    [],
  );
});
