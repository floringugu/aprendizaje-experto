import assert from 'node:assert/strict';
import type { DecisionEnElMovil, RevisionEnElMovil } from '../../../src/aplicacion/movil/revisar.ts';
import { presente } from './comprobar.ts';
import type { ItemDePrueba } from './contenido.ts';
import { PAGINA_CITADA, borradorEnDisco, entregaDeLaIa, idsDe, marcasEnLaRevision } from './escenario-material.ts';
import { PERSONA_DEL_PC } from './escenario-movil.ts';
import { apagarElServicio, arrancarElServicio, servicioDe } from './movil-nube.ts';
import { pdfConPeso } from './movil-redactar.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';

// Ayudas de MOVI-10: preparar el borrador que volvió de `redactar` al móvil, enseñar `RevisionEnElMovil` (que es una
// `Revision` de MATE, así que valen los «Entonces» de MATE-3 y MATE-4) y enviar decisiones de revisión por la cola.

export interface EstadoRevisarMovil {
  itemsDelBorrador: ItemDePrueba[];
  borradorPreparado: boolean;
  ultimaRevision?: RevisionEnElMovil;
  feedbackInicialDe: Map<string, string>;
}

const estados = new WeakMap<Mundo, EstadoRevisarMovil>();

export function estadoRevisar(actual: Mundo): EstadoRevisarMovil {
  let estado = estados.get(actual);
  if (estado === undefined) {
    estado = { itemsDelBorrador: [], borradorPreparado: false, feedbackInicialDe: new Map() };
    estados.set(actual, estado);
  }
  return estado;
}

/**
 * Deja `apuntes.pdf` añadido en el PC y ejecuta la petición de redactar desde el móvil con el servicio encendido un instante
 * para que tanto el borrador del PC como la revisión del móvil nazcan del contrato real entre el servicio y la app.
 */
export function encolarBorradorDevueltoAlMovil(actual: Mundo, documento: string, dominio: string): void {
  const estado = estadoRevisar(actual);
  if (estado.borradorPreparado) {
    return;
  }
  estado.borradorPreparado = true;
  actual.prepararAsincrono(async () => {
    const pdf = pdfConPeso(actual.material.paginasDeLosApuntes(), 20_000);
    aceptado(await actual.aplicacion(PERSONA_DEL_PC).anadirMaterial({ dominio, nombre: documento, bytes: pdf }));
    const app = actual.aplicacion();
    app.guardarPdfEnElMovil({ nombre: documento, bytes: pdf });
    actual.externos.ia.respuesta = entregaDeLaIa(actual, { items: estado.itemsDelBorrador });
    estado.itemsDelBorrador.forEach((item) => {
      estado.feedbackInicialDe.set(item.id, item.feedback);
    });
    const yaEstabaEnMarcha = actual.movil.servicioEnMarcha;
    const servicio = yaEstabaEnMarcha ? servicioDe(actual) : await arrancarElServicio(actual);
    aceptado(await app.pedirBorradorEnElMovil({ dominio, documento, desde: 1, hasta: PAGINA_CITADA }));
    await servicio.esperarAReposo();
    await app.recogerResultados();
    if (!yaEstabaEnMarcha) {
      await apagarElServicio(actual);
    }
    assert.deepEqual(
      idsDe(borradorEnDisco(actual)),
      estado.itemsDelBorrador.map((item) => item.id),
    );
  });
}

export async function abrirRevisionDelMovil(
  actual: Mundo,
  dominio: string,
  filtro?: string,
): Promise<RevisionEnElMovil> {
  const app = await actual.listoAsincrono();
  await app.recogerResultados();
  const peticion = filtro === undefined ? { dominio } : { dominio, filtro };
  const revision = aceptado(app.abrirRevisionEnElMovil(peticion));
  estadoRevisar(actual).ultimaRevision = revision;
  actual.material.revision = revision;
  return revision;
}

/** Abre la revisión del móvil y devuelve las marcas de la pieza de `item` y su ficha (lo que la pantalla enseña de ella). */
export async function piezaDeLaRevisionDelMovil(actual: Mundo, dominio: string, item: string) {
  const revision = await abrirRevisionDelMovil(actual, dominio);
  return {
    marcas: marcasEnLaRevision(revision, item),
    ficha: presente(
      revision.fichas.find((candidata) => candidata.id === item),
      `la ficha de ${item} en la revisión`,
    ),
  };
}

/** El ítem del borrador tal como volvió de redactar, antes de que la persona lo corrija en el móvil. */
export function itemInicialDelMovil(actual: Mundo, item: string): ItemDePrueba {
  return presente(
    estadoRevisar(actual).itemsDelBorrador.find((candidato) => candidato.id === item),
    `${item} en el borrador que volvió al móvil`,
  );
}

export async function decidirRevisionEnElMovil(actual: Mundo, decision: DecisionEnElMovil): Promise<void> {
  const app = await actual.listoAsincrono();
  const resultado = await app.decidirEnElMovil({ dominio: actual.dominio, ...decision });
  actual.ultimoResultado = resultado;
  aceptado(resultado);
  await actual.movil.servicio?.esperarAReposo();
  if (actual.movil.servicio !== undefined) {
    await app.recogerResultados();
  }
}

export async function sincronizarYComprobarItemEnElMovil(actual: Mundo, item: string): Promise<void> {
  const app = await actual.listoAsincrono();
  await app.sincronizar();
  const dominio = presente(
    app.consultarMaterialDelMovil().find((material) => material.dominio === actual.dominio),
    `el material de «${actual.dominio}» en el móvil`,
  );
  assert.ok(
    dominio.objetivos.some((objetivo) => objetivo.items.includes(item)),
    `el móvil no tiene ${item}`,
  );
}
