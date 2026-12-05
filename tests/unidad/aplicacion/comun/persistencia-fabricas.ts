// Ayudantes de los tests de `progreso.json` (persistencia*.test.ts): una persona con de todo y el fichero que
// debe dejar. No es un fichero de tests: vitest solo recoge los *.test.ts, así que aquí no se ejecuta nada.
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso, guardarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import type { Intento } from '../../../../src/aplicacion/diag/estado-respuestas.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';

export const RUTA = 'progreso.json';

export const LUNES = new Date('2026-03-02T09:00:00Z');
export const MARTES = new Date('2026-03-03T09:00:00Z');
export const MIERCOLES = new Date('2026-03-04T09:00:00Z');

export const MEMORIA = { repeticiones: 2, intervaloDias: 6, factor: 2.5 };

/** Una tarjeta de FSRS como la deja el adaptador de `ts-fsrs`: JSON con las fechas en texto. */
export const TARJETA = {
  due: '2026-03-09T09:00:00.000Z',
  stability: 3.17,
  difficulty: 5.28,
  elapsed_days: 0,
  scheduled_days: 7,
  learning_steps: 0,
  reps: 1,
  lapses: 0,
  state: 2,
  last_review: '2026-03-02T09:00:00.000Z',
};

/** Un intento acertado de O1, de la práctica, sin ayuda ni confianza salvo que se diga otra cosa. */
export function intento(item: string, otros: Partial<Intento> = {}): Intento {
  return { fecha: LUNES, contexto: 'practica', item, objetivo: 'O1', correcta: true, pasosRetirados: 0, ...otros };
}

/**
 * Una persona con dos dominios. En «ficticio»: tres intentos (uno con confianza 0,8, un reintento sin confianza
 * y uno con confianza 0), dos cambios de fase, O1 dominado y perdido y O2 dominado, los pasos retirados de dos
 * objetivos (fijados en dos veces), el horizonte y dos repasos (I2 programado dos veces). En «otro»: un intento.
 */
export function personaConDeTodo(): EstadoPersona {
  const persona = new EstadoPersona();
  const ficticio = persona.estadoDe('ficticio');
  ficticio.respuestas.registrarIntento(intento('I1', { confianza: 0.8, pasosRetirados: 2 }));
  ficticio.respuestas.registrarIntento(intento('I2', { fecha: MARTES, contexto: 'reintento', correcta: false }));
  ficticio.respuestas.registrarIntento(intento('I3', { fecha: MIERCOLES, confianza: 0 }));
  ficticio.avance.cambiarFase(LUNES, 'novato');
  ficticio.avance.cambiarDominado({ fecha: LUNES, objetivo: 'O1', dominado: true, acierto: 0.9 });
  ficticio.avance.cambiarDominado({ fecha: MARTES, objetivo: 'O2', dominado: true, acierto: 1 });
  ficticio.avance.cambiarDominado({ fecha: MIERCOLES, objetivo: 'O1', dominado: false, acierto: 0.5 });
  ficticio.avance.cambiarFase(MARTES, 'intermedio');
  ficticio.ayuda.fijar(
    new Map([
      ['O2', 1],
      ['O1', 2],
    ]),
  );
  ficticio.ayuda.fijar(new Map([['O1', 3]]));
  ficticio.repasos.elegirHorizonte('1 semana');
  ficticio.repasos.programar('I2', { fecha: MARTES });
  ficticio.repasos.programar('I1', { fecha: LUNES, fsrs: TARJETA, sm2: MEMORIA });
  ficticio.repasos.programar('I2', { fecha: MIERCOLES, sm2: MEMORIA });
  persona.estadoDe('otro').respuestas.registrarIntento(intento('J1', { objetivo: 'P1' }));
  return persona;
}

/** El `progreso.json` que debe dejar `personaConDeTodo`, ya como JSON leído. */
export const PROGRESO_CON_DE_TODO = {
  version: 1,
  dominios: {
    ficticio: {
      intentos: [
        {
          fecha: '2026-03-02T09:00:00.000Z',
          contexto: 'practica',
          item: 'I1',
          objetivo: 'O1',
          correcta: true,
          confianza: 0.8,
          pasosRetirados: 2,
        },
        {
          fecha: '2026-03-03T09:00:00.000Z',
          contexto: 'reintento',
          item: 'I2',
          objetivo: 'O1',
          correcta: false,
          pasosRetirados: 0,
        },
        {
          fecha: '2026-03-04T09:00:00.000Z',
          contexto: 'practica',
          item: 'I3',
          objetivo: 'O1',
          correcta: true,
          confianza: 0,
          pasosRetirados: 0,
        },
      ],
      cambiosDominado: [
        { fecha: '2026-03-02T09:00:00.000Z', objetivo: 'O1', dominado: true, acierto: 0.9 },
        { fecha: '2026-03-03T09:00:00.000Z', objetivo: 'O2', dominado: true, acierto: 1 },
        { fecha: '2026-03-04T09:00:00.000Z', objetivo: 'O1', dominado: false, acierto: 0.5 },
      ],
      cambiosFase: [
        { fecha: '2026-03-02T09:00:00.000Z', anterior: 'diagnostico', nueva: 'novato' },
        { fecha: '2026-03-03T09:00:00.000Z', anterior: 'novato', nueva: 'intermedio' },
      ],
      pasosRetirados: { O2: 1, O1: 3 },
      repasos: {
        horizonte: '1 semana',
        items: [
          { item: 'I2', fecha: '2026-03-04T09:00:00.000Z', sm2: MEMORIA },
          { item: 'I1', fecha: '2026-03-02T09:00:00.000Z', fsrs: TARJETA, sm2: MEMORIA },
        ],
      },
    },
    otro: {
      intentos: [
        {
          fecha: '2026-03-02T09:00:00.000Z',
          contexto: 'practica',
          item: 'J1',
          objetivo: 'P1',
          correcta: true,
          pasosRetirados: 0,
        },
      ],
      cambiosDominado: [],
      cambiosFase: [],
      pasosRetirados: {},
      repasos: { items: [] },
    },
  },
};

/** El JSON de un dominio recién abierto: todo vacío y sin horizonte. */
export const DOMINIO_VACIO = {
  intentos: [],
  cambiosDominado: [],
  cambiosFase: [],
  pasosRetirados: {},
  repasos: { items: [] },
};

/**
 * Lo que `cargarProgreso` debe devolver igual que se guardó: todo lo que sale de las partes, dominio a dominio.
 * Con copias de las listas, porque las partes dan las suyas y un resumen no debe cambiar si ellas cambian.
 */
export function resumen(persona: EstadoPersona) {
  return [...persona.todosLosDominios].map(([nombre, estado]) => ({
    nombre,
    intentos: [...estado.respuestas.intentos],
    cambiosDominado: [...estado.avance.cambiosDominado],
    cambiosFase: [...estado.avance.cambiosFase],
    fase: estado.avance.fase,
    dominados: [...estado.avance.dominados],
    pasosRetirados: [...estado.ayuda.todos],
    horizonte: estado.repasos.horizonte,
    repasos: [...estado.repasos.todos],
  }));
}

/** El `progreso.json` escrito, ya como JSON leído. */
export function escrito(contenidos: ReadonlyMap<string, Uint8Array>): unknown {
  const bytes = contenidos.get(RUTA);
  if (bytes === undefined) {
    throw new Error('No se ha escrito progreso.json');
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}

/** El `progreso.json` que deja `guardarProgreso` con esta persona, ya como JSON leído. */
export function guardada(persona: EstadoPersona): unknown {
  const { ficheros, contenidos } = ficherosEnMemoria();
  guardarProgreso(ficheros, persona);
  return escrito(contenidos);
}

/** La persona que sale de guardar `persona` en `progreso.json` y volver a cargarla. */
export function recargada(persona: EstadoPersona): EstadoPersona {
  const { ficheros } = ficherosEnMemoria();
  guardarProgreso(ficheros, persona);
  const resultado = cargarProgreso(ficheros);
  if (!resultado.ok) {
    throw new Error(`Se esperaba cargar lo guardado y se rechazó: ${resultado.motivo}`);
  }
  return resultado.valor;
}
