import assert from 'node:assert/strict';
import type {
  EstadoDeTarjetaDelResultado,
  Mitad,
  PilaDelResultado,
  ResultadoDelExperimento,
} from '../../../src/aplicacion/cali/experimento.ts';
import { presente } from './comprobar.ts';
import { respuestaPara } from './contenido.ts';
import type { Mundo } from './mundo.ts';
import { ETIQUETAS } from './tarjetas.ts';

// Soporte de lo que enseña el resultado del experimento (CALI-11): sus pilas, sus tarjetas y sus textos.

const ETIQUETA_ACERTADA = 'acertada';
/** Cómo llama el resultado a cada pila (CALI-11.6). */
const TITULOS: Readonly<Record<Mitad, string>> = { releida: 'releídas', recuperada: 'recuperadas' };

const ESTADOS = new Map<string, EstadoDeTarjetaDelResultado>([
  [ETIQUETA_ACERTADA, 'acertada'],
  [ETIQUETAS.fallada_en_la_prueba, 'fallada_en_la_prueba'],
]);

/** El estado de una tarjeta del resultado por la etiqueta con que la nombra un escenario. */
export function estadoDeLaEtiqueta(etiqueta: string): EstadoDeTarjetaDelResultado {
  return presente(ESTADOS.get(etiqueta), `la etiqueta de tarjeta «${etiqueta}»`);
}

/** La pila que el resultado llama así. */
export function pilaDe(resultado: ResultadoDelExperimento, titulo: string): PilaDelResultado {
  const pila = presente(
    resultado.pilas.find((candidata) => candidata.titulo === titulo),
    `la pila «${titulo}»`,
  );
  assert.equal(TITULOS[pila.mitad], titulo, `La pila «${titulo}» no es la de la mitad que dice su nombre`);
  return pila;
}

/** Cuántas tarjetas «acertada» y cuántas «fallada en la prueba» tiene la pila. */
export function cuentaDeTarjetas(pila: PilaDelResultado): readonly [number, number] {
  const con = (estado: EstadoDeTarjetaDelResultado): number =>
    pila.tarjetas.filter((tarjeta) => tarjeta.estado === estado).length;
  return [con('acertada'), con('fallada_en_la_prueba')];
}

/**
 * Los textos que son datos y plantillas del resultado: el tiempo, el plazo, los dos avisos, las etiquetas de
 * las tarjetas y, de cada pila, su título, su recuento, los dos juntos y su frase. Ninguno habla de cómo estudiar.
 */
export function textosPermitidosDelResultado(resultado: ResultadoDelExperimento): ReadonlySet<string> {
  const textos = new Set<string>([
    resultado.tiempoDeEstudio,
    resultado.plazo,
    resultado.aviso,
    resultado.alcance,
    ETIQUETA_ACERTADA,
    ETIQUETAS.fallada_en_la_prueba,
  ]);
  for (const pila of resultado.pilas) {
    [pila.titulo, pila.recuento, `${pila.recuento} ${pila.titulo}`, pila.frase].forEach((texto) => textos.add(texto));
  }
  return textos;
}

/** Todo lo que el resultado enseña: sus textos y los que salen de unir sus datos. */
export function textosDelResultado(resultado: ResultadoDelExperimento): ReadonlySet<string> {
  return new Set([...resultado.textos, ...textosPermitidosDelResultado(resultado)]);
}

const CLAVES_DEL_ITEM_PRESENTADO = ['id', 'enunciado', 'opciones', 'entrada', 'objetivo', 'categoria', 'acciones'];

/** El ítem presentado solo trae lo que ve la persona: ninguna clave de más que delate la respuesta o el feedback. */
export function comprobarSinDatosDeMas(visto: object): void {
  assert.deepEqual(
    Object.keys(visto).filter((clave) => !CLAVES_DEL_ITEM_PRESENTADO.includes(clave)),
    [],
    'El ítem presentado trae datos de más',
  );
}

/** Abrir una tarjeta devuelve su enunciado, su respuesta correcta y la confianza que se declaró. */
export function comprobarTarjetaAbierta(actual: Mundo, item: string, confianza: number): void {
  const abierta = presente(actual.ultimoResultado, 'el resultado de abrir la tarjeta');
  assert.ok(abierta.ok, 'La aplicación no deja abrir la tarjeta');
  const contenido = actual.contenido().item(item);
  assert.deepEqual(abierta.valor, {
    item,
    enunciado: contenido.enunciado,
    respuestaCorrecta: respuestaPara(contenido, true),
    confianza,
  });
}
