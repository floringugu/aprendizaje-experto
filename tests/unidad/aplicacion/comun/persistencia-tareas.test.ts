import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import { DOMINIO_VACIO, guardada, recargada } from './persistencia-fabricas.ts';

// Las tareas practicadas en `progreso.json` (TARE-1): la propiedad `tareas` de cada dominio, que se recarga con
// `restaurar` (no cuenta como cambio). Sin ninguna no se escribe, y un fichero anterior carga sin ninguna.

const revisa = (lugar: string): string => `progreso.json no cumple el formato: revisa ${lugar}.`;

/** Una persona con el dominio «ficticio» y dos tareas practicadas. */
function personaConTareas(): EstadoPersona {
  const persona = new EstadoPersona();
  const { tareas } = persona.estadoDe('ficticio');
  tareas.marcar('T2');
  tareas.marcar('T1');
  return persona;
}

/** El fichero con un solo dominio, «ficticio», con `tareas` si se da (aunque sea `null`). */
function fichero(tareas?: unknown): Uint8Array {
  const dominio = tareas === undefined ? DOMINIO_VACIO : { ...DOMINIO_VACIO, tareas };
  return new TextEncoder().encode(JSON.stringify({ version: 1, dominios: { ficticio: dominio } }));
}

/** Lo que da cargar el fichero. Cargar nunca escribe: el `escribir` falso lo vigila el test de más abajo. */
const cargar = (bytes: Uint8Array, escribir = vi.fn()) => cargarProgreso({ leer: () => bytes, escribir });

/** Las tareas del dominio «ficticio» de un fichero que debe cargar bien. */
function tareasCargadas(bytes: Uint8Array) {
  const resultado = cargar(bytes);
  if (resultado.ok) {
    return resultado.valor.estadoDe('ficticio').tareas;
  }
  throw new Error(`Se esperaba cargar el fichero y se rechazó: ${resultado.motivo}`);
}

describe('guardarProgreso: escribe las tareas practicadas de cada dominio', () => {
  it('@TARE-1.1 las tareas van como lista de ids, en el orden en que se practicaron', () => {
    expect(guardada(personaConTareas())).toStrictEqual({
      version: 1,
      dominios: { ficticio: { ...DOMINIO_VACIO, tareas: ['T2', 'T1'] } },
    });
  });

  it('@TARE-1.1 sin tareas practicadas no escribe `tareas`', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio');
    expect(guardada(persona)).toStrictEqual({ version: 1, dominios: { ficticio: DOMINIO_VACIO } });
  });
});

describe('cargarProgreso: recarga las tareas practicadas', () => {
  it('@TARE-1.1 guardar y cargar conserva las practicadas y su orden, sin contar cambios', () => {
    const tareas = recargada(personaConTareas()).estadoDe('ficticio').tareas;
    expect([...tareas.practicadas]).toStrictEqual(['T2', 'T1']);
    expect(tareas.cambios).toBe(0);
  });

  it('@TARE-1.1 cada dominio recupera las suyas', () => {
    const persona = personaConTareas();
    persona.estadoDe('otro').tareas.marcar('P1');
    const recargadas = recargada(persona);
    expect([...recargadas.estadoDe('ficticio').tareas.practicadas]).toStrictEqual(['T2', 'T1']);
    expect([...recargadas.estadoDe('otro').tareas.practicadas]).toStrictEqual(['P1']);
  });

  it('@TARE-1.1 un fichero sin `tareas` carga sin ninguna practicada', () => {
    const tareas = tareasCargadas(fichero());
    expect([...tareas.practicadas]).toStrictEqual([]);
    expect(tareas.cambios).toBe(0);
  });

  it('@TARE-1.1 cargar no escribe el fichero', () => {
    const escribir = vi.fn();
    expect(cargar(fichero(['T1']), escribir).ok).toBe(true);
    expect(escribir).not.toHaveBeenCalled();
  });

  it('@TARE-1.1 una lista vacía carga sin ninguna practicada', () => {
    expect([...tareasCargadas(fichero([])).practicadas]).toStrictEqual([]);
  });

  it('@TARE-1.1 un id que ya no es de ninguna tarea del contenido se conserva', () => {
    expect([...tareasCargadas(fichero(['T-que-ya-no-existe', 'T1'])).practicadas]).toStrictEqual([
      'T-que-ya-no-existe',
      'T1',
    ]);
  });
});

describe('cargarProgreso: rechaza `tareas` que no es una lista de textos', () => {
  it.each([[5], [null], ['T1'], [{}], [true]])('`tareas` con %j nombra `dominios.ficticio.tareas`', (malo) => {
    expect(cargar(fichero(malo))).toStrictEqual({ ok: false, motivo: revisa('dominios.ficticio.tareas') });
  });

  it.each([[5], [null], [['T1']], [{}]])('un elemento %j nombra su posición', (malo) => {
    expect(cargar(fichero(['T1', malo]))).toStrictEqual({ ok: false, motivo: revisa('dominios.ficticio.tareas[1]') });
  });

  it('en el segundo dominio nombra el segundo dominio', () => {
    const bytes = new TextEncoder().encode(
      JSON.stringify({
        version: 1,
        dominios: { ficticio: DOMINIO_VACIO, otro: { ...DOMINIO_VACIO, tareas: 5 } },
      }),
    );
    expect(cargar(bytes)).toStrictEqual({ ok: false, motivo: revisa('dominios.otro.tareas') });
  });
});
