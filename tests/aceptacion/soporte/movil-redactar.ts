import assert from 'node:assert/strict';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';
import type { ResultadoDePedirBorrador } from '../../../src/aplicacion/movil/redactar.ts';
import { BYTES_POR_MIB } from '../../../src/dominio/comun/unidades.ts';
import { presente } from './comprobar.ts';
import { paginasNumeradas } from './documentos-de-prueba.ts';
import { entregaDeLaIa, fuenteDeLosApuntes, itemDePrueba } from './escenario-material.ts';
import { aBytes, aTexto } from './externos.ts';
import type { Mundo } from './mundo.ts';
import { pdfDePrueba } from './pdf.ts';
import type { Trozo } from './tipos-de-parametro.ts';

// Ayudas de MOVI-9: armar un PDF válido del peso pedido (5,4 MB) que Poppler lee en milisegundos, guardarlo en el móvil y
// pedir un borrador por la cola.

const BYTES_POR_MB_DECIMAL = 1_000_000;

interface PdfPreparado {
  readonly nombre: string;
  readonly totalPaginas: number;
  readonly bytesObjetivo: number;
  paginas: readonly (readonly string[])[];
}

export interface EstadoRedactarMovil {
  pdf?: PdfPreparado;
  bytesGuardados?: Uint8Array;
  ultimoPedido?: Resultado<ResultadoDePedirBorrador>;
  trozosAntesDelPedido: number;
}

const estados = new WeakMap<Mundo, EstadoRedactarMovil>();

export function estadoRedactar(actual: Mundo): EstadoRedactarMovil {
  let estado = estados.get(actual);
  if (estado === undefined) {
    estado = { trozosAntesDelPedido: 0 };
    estados.set(actual, estado);
  }
  return estado;
}

/**
 * Engorda un PDF de `pdfDePrueba` hasta `bytesObjetivo` insertando un comentario antes de `xref`: ningún objeto cambia de
 * posición y `startxref` sigue al final, así que `pdftotext` lee las páginas de verdad sin recorrer el relleno.
 */
export function pdfConPeso(paginas: readonly (readonly string[])[], bytesObjetivo: number): Uint8Array {
  const base = aTexto(pdfDePrueba(paginas));
  if (base.length >= bytesObjetivo) {
    return aBytes(base);
  }
  const indiceXref = base.lastIndexOf('\nxref\n');
  assert.ok(indiceXref >= 0, 'el PDF base no tiene tabla xref');
  const faltan = bytesObjetivo - base.length;
  const comentario = faltan <= 2 ? '%'.repeat(faltan) : `\n%${'A'.repeat(faltan - 2)}`;
  const antes = base.slice(0, indiceXref);
  const desdeXref = base.slice(indiceXref).replace(/startxref\n(\d+)\n/, (_todo, posicion: string) => {
    return `startxref\n${String(Number(posicion) + comentario.length)}\n`;
  });
  return aBytes(`${antes}${comentario}${desdeXref}`);
}

/** Declara el PDF de los antecedentes de MOVI-9 y deja una entrega por defecto en la IA del PC. */
export function prepararPdfEnElMovil(
  actual: Mundo,
  datos: { readonly nombre: string; readonly paginas: number; readonly megabytes: number },
): void {
  const estado = estadoRedactar(actual);
  estado.pdf = {
    nombre: datos.nombre,
    totalPaginas: datos.paginas,
    bytesObjetivo: Math.round(datos.megabytes * BYTES_POR_MB_DECIMAL),
    paginas: paginasNumeradas(datos.paginas),
  };
  if (Object.keys(actual.externos.ia.respuesta as object).length === 0) {
    actual.externos.ia.respuesta = entregaDeLaIa(actual, {
      items: [itemDePrueba('I70', 'O1', fuenteDeLosApuntes('Texto de la página 1.'))],
    });
  }
  actual.preparar(() => {
    const pdf = presente(estado.pdf, 'el PDF del móvil');
    const bytes = pdfConPeso(pdf.paginas, pdf.bytesObjetivo);
    estado.bytesGuardados = bytes;
    actual.aplicacion().guardarPdfEnElMovil({ nombre: pdf.nombre, bytes });
  });
}

/** Pide en el móvil el borrador de un trozo, espera al servicio si está en marcha y recoge los resultados si hay conexión. */
export async function pedirBorradorDesdeElMovil(actual: Mundo, trozo: Trozo, dominio = actual.dominio): Promise<void> {
  const app = await actual.listoAsincrono();
  const estado = estadoRedactar(actual);
  estado.trozosAntesDelPedido = actual.movil.nube.trozosRecibidos;
  estado.ultimoPedido = await app.pedirBorradorEnElMovil({
    dominio,
    documento: trozo.documento,
    desde: trozo.desde,
    hasta: trozo.hasta,
  });
  await actual.movil.servicio?.esperarAReposo();
  if (actual.movil.clienteDelMovil.conectada() && actual.movil.servicio !== undefined) {
    await app.recogerResultados();
  }
}

/** Cuántos bytes ocupa un documento de la nube, contando binarios y cadenas. */
export function tamanoDelDocumentoEnBytes(campos: Readonly<Record<string, unknown>>): number {
  let total = 0;
  for (const valor of Object.values(campos)) {
    if (valor instanceof Uint8Array) {
      total += valor.byteLength;
    } else if (typeof valor === 'string') {
      total += Buffer.byteLength(valor, 'utf8');
    } else {
      total += Buffer.byteLength(JSON.stringify(valor) ?? '', 'utf8');
    }
  }
  return total;
}

export { BYTES_POR_MIB };
