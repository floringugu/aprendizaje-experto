import assert from 'node:assert/strict';
import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import type { AvisoDeReservados } from '../../../src/aplicacion/mate/avisos-de-reservados.ts';
import type { Marca, Revision } from '../../../src/aplicacion/mate/revision.ts';
import type { DecisionEnElMovil, RevisionEnElMovil } from '../../../src/aplicacion/movil/revisar.ts';
import { presente } from './comprobar.ts';
import type { ItemDePrueba } from './contenido.ts';
import {
  APUNTES,
  PAGINA_CITADA,
  aprobadoEnDisco,
  borradorEnDisco,
  entregaDeLaIa,
  idsDe,
} from './escenario-material.ts';
import { PERSONA_DEL_PC } from './escenario-movil.ts';
import { servicioDe } from './movil-nube.ts';
import { pdfConPeso } from './movil-redactar.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';

// Ayudas de MOVI-10: preparar el borrador que volvió de `redactar` al móvil, adaptar `RevisionEnElMovil` a `Revision` para
// reutilizar los pasos «Entonces» de MATE-3 y MATE-4, y enviar decisiones de revisión por la cola.

const MARCAS_DE_TEXTO: Readonly<Record<string, Marca>> = {
  'No está en tu material': 'sin_fuente',
  'Cita no encontrada': 'cita_no_encontrada',
  'Un solo paso': 'un_solo_paso',
  sin_fuente: 'sin_fuente',
  cita_no_encontrada: 'cita_no_encontrada',
  un_solo_paso: 'un_solo_paso',
};

export interface EstadoRevisarMovil {
  itemsDelBorrador: ItemDePrueba[];
  borradorPreparado: boolean;
  ultimaRevision?: RevisionEnElMovil;
  aprobadoAntes?: ContenidoDominio;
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

function normalizarMarca(marca: string): Marca {
  return presente(MARCAS_DE_TEXTO[marca], `la marca «${marca}»`);
}

function avisosComoEnMate(avisos: RevisionEnElMovil['avisos']): readonly AvisoDeReservados[] {
  return avisos.flatMap((aviso): AvisoDeReservados[] => {
    const coincidencia = /^(C\d+) no tiene ningún problema reservado$/.exec(aviso.texto);
    if (coincidencia?.[1] !== undefined) {
      return [{ tipo: 'categoria_sin_reservado', objetivo: aviso.objetivo, categoria: coincidencia[1] }];
    }
    return [];
  });
}

/** Convierte `RevisionEnElMovil` al `Revision` de MATE para que los «Entonces» de `revision.ts` y `aprobacion.ts` valgan igual. */
export function adaptarRevisionDelMovil(revision: RevisionEnElMovil): Revision {
  const porObjetivo = new Map<string, Revision['grupos'][number]['piezas'][number][]>();
  revision.piezas.forEach((pieza) => {
    const lista = porObjetivo.get(pieza.objetivo) ?? [];
    lista.push({
      id: pieza.id,
      tipo: 'item',
      marcas: pieza.marcas.map(normalizarMarca),
      reservado: false,
    });
    porObjetivo.set(pieza.objetivo, lista);
  });
  const base: Revision = {
    grupos: [...porObjetivo].map(([objetivo, piezas]) => ({ objetivo, piezas })),
    avisos: avisosComoEnMate(revision.avisos),
  };
  return revision.ofreceAprobarEnBloque ? Object.assign({}, base, { aprobablesEnBloque: 1 }) : base;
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
    const yaEstabaEnMarcha = actual.movil.servicio !== undefined;
    const servicio = servicioDe(actual);
    if (!yaEstabaEnMarcha) {
      await servicio.arrancar();
    }
    aceptado(await app.pedirBorradorEnElMovil({ dominio, documento, desde: 1, hasta: PAGINA_CITADA }));
    await servicio.esperarAReposo();
    await app.recogerResultados();
    if (!yaEstabaEnMarcha) {
      await servicio.apagar();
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
  actual.material.revision = adaptarRevisionDelMovil(revision);
  return revision;
}

/** Abre la revisión del móvil y devuelve la pieza de `item`. */
export async function piezaDeLaRevisionDelMovil(actual: Mundo, dominio: string, item: string) {
  const revision = await abrirRevisionDelMovil(actual, dominio);
  return presente(
    revision.piezas.find((candidata) => candidata.id === item),
    `${item} en la revisión`,
  );
}

export async function decidirRevisionEnElMovil(actual: Mundo, decision: DecisionEnElMovil): Promise<void> {
  const app = await actual.listoAsincrono();
  estadoRevisar(actual).aprobadoAntes = structuredClone(aprobadoEnDisco(actual));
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

export { APUNTES, PAGINA_CITADA };
