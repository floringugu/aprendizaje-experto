import assert from 'node:assert/strict';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';

const TOLERANCIA = 1e-9;

/** Si dos números decimales coinciden dentro del margen de coma flotante. */
export function esCasiIgual(un: number, otro: number): boolean {
  return Math.abs(un - otro) < TOLERANCIA;
}

/** Compara dos números decimales (fracciones, puntos) sin que los redondeos de coma flotante estorben. */
export function esperarCasiIgual(real: number | undefined, esperado: number, queSeMide: string): void {
  assert.ok(
    real !== undefined && esCasiIgual(real, esperado),
    `${queSeMide}: se esperaba ${String(esperado)} y la aplicación da ${String(real)}`,
  );
}

/** Falla el paso si el valor no existe y, si existe, lo devuelve ya sin `undefined`. */
export function presente<T>(valor: T | undefined, queFalta: string): T {
  assert.ok(valor !== undefined, `La aplicación no ha dado ${queFalta}`);
  return valor;
}

/** Falla el paso si la respuesta del servidor no es un rechazo con esa causa. */
export function rechazadoCon(resultado: Resultado<unknown> | undefined, causa: string): void {
  const rechazo = presente(resultado, 'ninguna respuesta del servidor');
  if (rechazo.ok) {
    assert.fail('El servidor aceptó lo que no debía');
  }
  assert.equal(rechazo.causa, causa);
}
