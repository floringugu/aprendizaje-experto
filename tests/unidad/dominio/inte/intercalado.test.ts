import { describe, expect, it } from 'vitest';
import {
  problemasDeLaMezcla,
  type EntradaDeLaMezcla,
  type ProblemaDeLaMezcla,
} from '../../../../src/dominio/inte/intercalado.ts';

/**
 * Un problema con los valores de uso corriente: no reservado, del contenido aprobado y ya intercalado una vez.
 * `lugar` es «categoría/objetivo», p. ej. «C1/O1».
 */
function problema(id: string, lugar: string, cambios: Partial<ProblemaDeLaMezcla> = {}) {
  const [categoria = '', objetivo = ''] = lugar.split('/');
  return {
    id,
    categoria,
    objetivo,
    reservado: false,
    borrador: false,
    intentoIntercalado: true,
    respondido: true,
    ...cambios,
  } satisfies ProblemaDeLaMezcla;
}

/** Los antecedentes de la feature: C1 y C2 en G1, C3 y C4 en G2, C5 sin grupo; O1 y O2 dominados, O4 nuevo. */
function entrada(cambios: Partial<EntradaDeLaMezcla> = {}): EntradaDeLaMezcla {
  return {
    fase: 'intermedio',
    faseIntercalado: 'intermedio',
    grupo: 'G1',
    categorias: [
      { id: 'C1', grupo: 'G1' },
      { id: 'C2', grupo: 'G1' },
      { id: 'C3', grupo: 'G2' },
      { id: 'C4', grupo: 'G2' },
      { id: 'C5' },
    ],
    objetivos: [
      { id: 'O1', dominado: true },
      { id: 'O2', dominado: true },
      { id: 'O4', dominado: false },
    ],
    problemas: [problema('I1', 'C1/O1'), problema('I2', 'C2/O2')],
    ...cambios,
  };
}

/** Un problema por cada categoría de la feature, todos de O1. */
const unoPorCategoria = [
  problema('I1', 'C1/O1'),
  problema('I2', 'C2/O1'),
  problema('I3', 'C3/O1'),
  problema('I4', 'C4/O1'),
  problema('I5', 'C5/O1'),
];

describe('problemasDeLaMezcla', () => {
  describe('la fase', () => {
    it.each([
      { fase: 'novato', intercala: false },
      { fase: 'intermedio', intercala: true },
      { fase: 'avanzado_experto', intercala: false },
    ] as const)('@INTE-1.1 en la fase $fase intercala: $intercala', ({ fase, intercala }) => {
      expect(problemasDeLaMezcla(entrada({ fase }))).toEqual(intercala ? ['I1', 'I2'] : []);
    });

    it('@INTE-1.2 con fase_intercalado avanzado_experto y la persona en intermedio no intercala', () => {
      expect(problemasDeLaMezcla(entrada({ faseIntercalado: 'avanzado_experto' }))).toEqual([]);
    });

    it('@INTE-1.2 con fase_intercalado avanzado_experto y la persona en esa fase sí intercala', () => {
      const resultado = problemasDeLaMezcla(entrada({ fase: 'avanzado_experto', faseIntercalado: 'avanzado_experto' }));
      expect(resultado).toEqual(['I1', 'I2']);
    });
  });

  describe('el grupo de parecidas', () => {
    it('@INTE-2.1 mezcla solo C1 y C2 del grupo G1, sin nada de C3, C4 ni C5', () => {
      expect(problemasDeLaMezcla(entrada({ problemas: unoPorCategoria }))).toEqual(['I1', 'I2']);
    });

    it('@INTE-2.1 el grupo G2 mezcla solo C3 y C4', () => {
      expect(problemasDeLaMezcla(entrada({ grupo: 'G2', problemas: unoPorCategoria }))).toEqual(['I3', 'I4']);
    });

    it('@INTE-2.1 alterna las categorías por turnos y sigue el orden del contenido dentro de cada una', () => {
      const problemas = [
        problema('A1', 'C1/O1'),
        problema('A2', 'C1/O1'),
        problema('A3', 'C1/O1'),
        problema('B1', 'C2/O1'),
        problema('B2', 'C2/O1'),
      ];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['A1', 'B1', 'A2', 'B2', 'A3']);
    });

    it('@INTE-2.1 con una categoría más corta, las que sobran de la otra van seguidas al final', () => {
      const problemas = [problema('A1', 'C1/O1'), problema('A2', 'C1/O1'), problema('B1', 'C2/O1')];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['A1', 'B1', 'A2']);
    });

    it('@INTE-2.1 empieza por la categoría que aparece antes en el contenido', () => {
      const problemas = [problema('B1', 'C2/O1'), problema('A1', 'C1/O1'), problema('A2', 'C1/O1')];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['B1', 'A1', 'A2']);
    });

    it('@INTE-2.2 una categoría sin grupo no se intercala, ni con un grupo vacío ni con otro', () => {
      const problemas = [problema('I5', 'C5/O1')];
      expect(problemasDeLaMezcla(entrada({ grupo: 'G1', problemas }))).toEqual([]);
      expect(problemasDeLaMezcla(entrada({ grupo: 'G9', problemas }))).toEqual([]);
    });

    it('@INTE-2.2 un grupo que ninguna categoría tiene da una mezcla vacía', () => {
      expect(problemasDeLaMezcla(entrada({ grupo: 'G9', problemas: unoPorCategoria }))).toEqual([]);
    });

    it('@INTE-2.2 un problema de una categoría que no está en la lista no entra', () => {
      expect(problemasDeLaMezcla(entrada({ problemas: [problema('I9', 'C9/O1')] }))).toEqual([]);
    });
  });

  it('@INTE-3 devuelve solo ids de texto: no lleva categoría ni objetivo que mostrar', () => {
    const resultado = problemasDeLaMezcla(entrada());
    expect(resultado.every((id) => typeof id === 'string')).toBe(true);
    expect(resultado).not.toContain('C1');
    expect(resultado).not.toContain('O1');
  });

  describe('los objetivos nuevos', () => {
    const conO4 = [
      problema('I1', 'C1/O1'),
      problema('I2', 'C2/O2'),
      problema('N1', 'C1/O4', { intentoIntercalado: false }),
      problema('N2', 'C2/O4', { intentoIntercalado: false }),
    ];

    it('@INTE-4.1 un objetivo no dominado no entra en la mezcla', () => {
      expect(problemasDeLaMezcla(entrada({ problemas: conO4 }))).toEqual(['I1', 'I2']);
    });

    it('@INTE-4.3 al dominar O4 entran sus problemas de C1 y de C2', () => {
      const objetivos = [
        { id: 'O1', dominado: true },
        { id: 'O2', dominado: true },
        { id: 'O4', dominado: true },
      ];
      const resultado = problemasDeLaMezcla(entrada({ objetivos, problemas: conO4 }));
      expect(resultado).toEqual(['I1', 'I2', 'N1', 'N2']);
    });

    it('@INTE-4.1 un objetivo desconocido no entra', () => {
      expect(problemasDeLaMezcla(entrada({ problemas: [problema('X1', 'C1/O9')] }))).toEqual([]);
    });
  });

  describe('los reservados', () => {
    const reservado = problema('I15', 'C1/O1', { reservado: true, intentoIntercalado: false, respondido: false });

    it('@INTE-5.1 no entra mientras un no reservado de C2 no tenga intento intercalado', () => {
      const problemas = [
        problema('I1', 'C1/O1'),
        problema('I2', 'C2/O1', { intentoIntercalado: false, respondido: false }),
        reservado,
      ];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['I1', 'I2']);
    });

    it('@INTE-5.2 con todos los no reservados intercalados, entra al final', () => {
      const problemas = [reservado, problema('I1', 'C1/O1'), problema('I2', 'C2/O1')];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['I1', 'I2', 'I15']);
    });

    it('@INTE-5.2 varios reservados entran al final en el orden del contenido', () => {
      const otro = { ...reservado, id: 'I16', categoria: 'C2' };
      const problemas = [otro, reservado, problema('I1', 'C1/O1')];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['I1', 'I16', 'I15']);
    });

    it('@INTE-5.2 los no reservados no se repiten al añadir los reservados', () => {
      const sinMarcar = problema('I1', 'C1/O1', { respondido: false });
      expect(problemasDeLaMezcla(entrada({ problemas: [sinMarcar, reservado] }))).toEqual(['I1', 'I15']);
    });

    it('@INTE-5.2 sin ningún no reservado, el reservado entra', () => {
      expect(problemasDeLaMezcla(entrada({ problemas: [reservado] }))).toEqual(['I15']);
    });

    it('@INTE-5.3 un reservado respondido no vuelve', () => {
      const respondido = { ...reservado, respondido: true };
      const problemas = [problema('I1', 'C1/O1'), respondido];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['I1']);
    });

    it('@INTE-5.3 solo se quita el reservado respondido, no los otros', () => {
      const respondido = { ...reservado, respondido: true };
      const nuevo = { ...reservado, id: 'I16' };
      const problemas = [problema('I1', 'C1/O1'), respondido, nuevo];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['I1', 'I16']);
    });

    it('@INTE-5.1 un reservado de un objetivo no dominado no entra', () => {
      const deO4 = { ...reservado, objetivo: 'O4' };
      expect(problemasDeLaMezcla(entrada({ problemas: [problema('I1', 'C1/O1'), deO4] }))).toEqual(['I1']);
    });
  });

  describe('el borrador', () => {
    it('@INTE-6.1 un problema del borrador no entra', () => {
      const problemas = [problema('I1', 'C1/O1'), problema('I9', 'C2/O1', { borrador: true })];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['I1']);
    });

    it('@INTE-6.1 un borrador sin intento intercalado no retiene a los reservados', () => {
      const problemas = [
        problema('I1', 'C1/O1'),
        problema('I9', 'C2/O1', { borrador: true, intentoIntercalado: false }),
        problema('I15', 'C1/O1', { reservado: true, respondido: false }),
      ];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['I1', 'I15']);
    });

    it('@INTE-6.1 un reservado del borrador no entra', () => {
      const problemas = [
        problema('I1', 'C1/O1'),
        problema('I15', 'C1/O1', { reservado: true, borrador: true, respondido: false }),
      ];
      expect(problemasDeLaMezcla(entrada({ problemas }))).toEqual(['I1']);
    });
  });
});
