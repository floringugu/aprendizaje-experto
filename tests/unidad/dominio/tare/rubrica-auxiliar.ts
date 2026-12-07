// Auxiliares de los tests de `correccion-abierta.ts`: la rúbrica de ejemplo de TARE-4 y pasadas escritas a mano.

import type { CriterioACorregir, Pasada } from '../../../../src/dominio/tare/correccion-abierta.ts';

/** El criterio de los antecedentes de TARE-4: «Argumento», con los niveles 0, 1 y 2, y el 2 basta para acertar. */
export const ARGUMENTO: CriterioACorregir = {
  criterio: 'Argumento',
  niveles: [
    { nivel: 0, descriptor: 'no da ningún argumento' },
    { nivel: 1, descriptor: 'da un argumento, pero no lo apoya en la teoría' },
    { nivel: 2, descriptor: 'da un argumento apoyado en la teoría' },
  ],
  nivel_que_basta: 2,
};

export const DESCRIPTOR_DEL_1 = 'da un argumento, pero no lo apoya en la teoría';
export const DESCRIPTOR_DEL_2 = 'da un argumento apoyado en la teoría';

/** Un criterio con los niveles 0 y 1; con `nivelQueBasta`, ese nivel basta para acertar y, sin él, el criterio no decide. */
export function criterioDeDosNiveles(criterio: string, nivelQueBasta?: number): CriterioACorregir {
  const niveles = [
    { nivel: 0, descriptor: `${criterio}: nada` },
    { nivel: 1, descriptor: `${criterio}: bien` },
  ];
  return nivelQueBasta === undefined ? { criterio, niveles } : { criterio, niveles, nivel_que_basta: nivelQueBasta };
}

/** Una pasada con solo la nota de «Argumento»; la justificación, si no se da, cita el nivel. */
export function pasadaDeArgumento(nivel: number, justificacion = `Justificación del nivel ${String(nivel)}`): Pasada {
  return new Map([['Argumento', { nivel, justificacion }]]);
}

/** Las pasadas de «Argumento» con esos niveles, en ese orden. */
export function pasadasDeArgumento(...niveles: number[]): Pasada[] {
  return niveles.map((nivel) => pasadaDeArgumento(nivel));
}
