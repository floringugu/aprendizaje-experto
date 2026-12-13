import { describe, expect, it } from 'vitest';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { desenlaceDeUnRechazo } from '../../../../src/aplicacion/movil/hacedores.ts';

/** Un rechazo, que es el `Resultado` con `ok: false` y los campos que cada caso necesite. */
const rechazo = (motivo: string, resto: { campo?: string; causa?: string } = {}) =>
  ({ ok: false, motivo, ...resto }) as const satisfies Resultado<never>;

// El desenlace `error` que comparten los hacedores del servicio (MOVI-9.5, MOVI-10.9).

describe('desenlaceDeUnRechazo @MOVI-10.9', () => {
  it('el `motivo` es la `causa` del rechazo y el `texto`, su frase', () => {
    const rechazado = rechazo('El id «I1» lo usan varias piezas.', { causa: 'id_repetido' });
    expect(desenlaceDeUnRechazo(rechazado)).toStrictEqual({
      estado: 'error',
      resultado: { motivo: 'id_repetido', texto: 'El id «I1» lo usan varias piezas.' },
    });
  });

  it('sin `causa`, el `motivo` es el `campo`', () => {
    expect(desenlaceDeUnRechazo(rechazo('Solo caben 20 páginas.', { campo: 'hasta' }))).toStrictEqual({
      estado: 'error',
      resultado: { motivo: 'hasta', texto: 'Solo caben 20 páginas.' },
    });
  });

  it('la `causa` gana al `campo`', () => {
    const rechazado = rechazo('Texto.', { campo: 'hasta', causa: 'otra' });
    expect(desenlaceDeUnRechazo(rechazado).resultado['motivo']).toBe('otra');
  });

  it('sin `causa` ni `campo`, lleva un código por defecto', () => {
    expect(desenlaceDeUnRechazo(rechazo('No existe el dominio «x».'))).toStrictEqual({
      estado: 'error',
      resultado: { motivo: 'rechazada', texto: 'No existe el dominio «x».' },
    });
  });

  it('añade el `extra` al resultado', () => {
    const desenlace = desenlaceDeUnRechazo(rechazo('Texto.', { campo: 'desde' }), { documentoEnElPc: true });
    expect(desenlace.resultado).toStrictEqual({ motivo: 'desde', texto: 'Texto.', documentoEnElPc: true });
  });
});
