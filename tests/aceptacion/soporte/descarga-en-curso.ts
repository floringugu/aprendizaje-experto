import assert from 'node:assert/strict';
import type { DocumentoParaLeer, PreguntaParaLeer, TarjetaDeAnki } from '../../../src/aplicacion/mate/descarga.ts';
import { presente } from './comprobar.ts';
import type { Descarga, FormaDeDescarga } from './descarga.ts';
import { aceptado, mundo } from './mundo.ts';

// Lo que descargó la persona en el escenario en curso y las comprobaciones que comparten los pasos de leer
// y de Anki (MATE-9).

/** La persona pide la descarga y la aplicación la acepte o no, queda anotada en el mundo. */
export function pedirDescarga(dominio: string, forma: FormaDeDescarga): Descarga {
  const app = mundo().listo();
  const descarga: Descarga =
    forma === 'leer'
      ? { forma, resultado: app.descargarParaLeer({ dominio }) }
      : { forma, resultado: app.descargarParaAnki({ dominio }) };
  mundo().material.descarga = descarga;
  return descarga;
}

function lo(descarga: Descarga | undefined): Descarga {
  return presente(descarga, 'ninguna descarga: la persona no ha descargado nada');
}

/** Lo que descargó la persona, ya aceptado, como el JSON que lo describe. */
export function textoDescargado(): string {
  const descarga = lo(mundo().material.descarga);
  const { resultado } = descarga;
  assert.ok(resultado.ok, resultado.ok ? '' : `La aplicación rechazó la descarga: ${resultado.motivo}`);
  return JSON.stringify(resultado.valor);
}

export function documentoDescargado(): DocumentoParaLeer {
  const descarga = lo(mundo().material.descarga);
  assert.equal(descarga.forma, 'leer', 'La persona descargó para Anki y no para leer');
  return aceptado(descarga.resultado);
}

export function tarjetasDescargadas(): readonly TarjetaDeAnki[] {
  const descarga = lo(mundo().material.descarga);
  assert.equal(descarga.forma, 'anki', 'La persona descargó para leer y no para Anki');
  return aceptado(descarga.resultado).tarjetas;
}

export function tarjetaDe(item: string): TarjetaDeAnki {
  return presente(
    tarjetasDescargadas().find((tarjeta) => tarjeta.item === item),
    `la tarjeta de ${item}`,
  );
}

/** Todos los ítems del documento, en su orden. */
export function preguntasDelDocumento(
  documento: DocumentoParaLeer = documentoDescargado(),
): readonly PreguntaParaLeer[] {
  return documento.objetivos.flatMap((objetivo) => objetivo.preguntas);
}

/** Falla si el texto aparece en lo descargado. */
export function comprobarQueNoLleva(textos: readonly string[], queEs: string): void {
  const descargado = textoDescargado();
  for (const texto of textos) {
    assert.ok(!descargado.includes(texto), `${queEs} lleva «${texto}»`);
  }
}
