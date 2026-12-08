import { describe, expect, it } from 'vitest';
import type { Entorno, EstadoDominio } from '../../../../src/aplicacion/comun/estado.ts';
import { CAUSA_SIN_NADA_APROBADO, EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import type { Fuente } from '../../../../src/aplicacion/comun/contenido.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { crearCasosDeTareas } from '../../../../src/aplicacion/tare/casos-de-tareas.ts';
import { CAUSA_FASE_NO_AVANZADA, CAUSA_SIN_TAREAS_POR_PRACTICAR } from '../../../../src/aplicacion/tare/practica.ts';
import type { CasosDeTareas, TareaPresentada } from '../../../../src/aplicacion/tare/tareas.ts';
import { dependenciasDePrueba, AHORA } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo, tarea } from '../comun/revision-fabricas.ts';

// Practicar tareas (TARE-1.1, 1.4, 1.5, 1.6): `pedirTarea` presenta la siguiente tarea aprobada que la persona no ha
// practicado y la marca; `consultarTareas` las lista sin cambiar nada.

const DOMINIO = 'ficticio';
const FUENTE_DE_T3: Fuente = { documento: 'informe-2025.pdf', lugar: 'página 3', fragmento: 'un texto' };

/** Un entorno con el contenido de prueba: objetivo O1 y tareas aprobadas T1 a T4 (T3 con fuente) y T9 solo en el borrador. */
function preparar(): { entorno: Entorno; casos: CasosDeTareas; estado: EstadoDominio } {
  const { ficheros } = ficherosEnMemoria();
  const tareas = [tarea('T1'), tarea('T2'), tarea('T3', FUENTE_DE_T3), tarea('T4')];
  escribirMesa(ficheros, mesaDe({ tareas: [tarea('T9')] }, { objetivos: [objetivo('O1')], tareas }), DOMINIO);
  const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
  return { entorno, casos: crearCasosDeTareas(entorno), estado: entorno.persona.estadoDe(DOMINIO) };
}

/** Lo mismo, con la persona ya en la fase `avanzado_experto`. */
function prepararAvanzado(): ReturnType<typeof preparar> {
  const preparado = preparar();
  preparado.estado.avance.cambiarFase(AHORA, 'avanzado_experto');
  return preparado;
}

/** La tarea presentada, o un error claro si se rechazó. */
function presentada(resultado: Resultado<TareaPresentada>): TareaPresentada {
  if (resultado.ok) {
    return resultado.valor;
  }
  throw new Error(`Se esperaba una tarea y se rechazó: ${resultado.motivo}`);
}

/** El rechazo, o un error claro si se presentó una tarea. */
function rechazo(resultado: Resultado<TareaPresentada>): Extract<Resultado<TareaPresentada>, { ok: false }> {
  if (resultado.ok) {
    throw new Error(`Se esperaba un rechazo y se presentó ${resultado.valor.tarea}`);
  }
  return resultado;
}

describe('pedirTarea: presenta la siguiente tarea por practicar', () => {
  it('@TARE-1.1 presenta T1 con su enunciado y su rúbrica, sin pedir autoevaluación, y la marca practicada', () => {
    const { casos, estado } = prepararAvanzado();
    const valor = presentada(casos.pedirTarea({ dominio: DOMINIO }));
    const { enunciado, rubrica } = tarea('T1');
    expect(valor).toStrictEqual({ tarea: 'T1', enunciado, rubrica, pideAutoevaluacion: false });
    expect([...estado.tareas.practicadas]).toStrictEqual(['T1']);
  });

  it('@TARE-1.4 tras practicar T1 y T2, la siguiente es T3', () => {
    const { casos, estado } = prepararAvanzado();
    estado.tareas.marcar('T1');
    estado.tareas.marcar('T2');
    expect(presentada(casos.pedirTarea({ dominio: DOMINIO })).tarea).toBe('T3');
  });

  it('@TARE-1.4 pedir dos veces seguidas da tareas distintas, en el orden del contenido', () => {
    const { casos } = prepararAvanzado();
    const pedidas = [1, 2, 3].map(() => presentada(casos.pedirTarea({ dominio: DOMINIO })).tarea);
    expect(pedidas).toStrictEqual(['T1', 'T2', 'T3']);
  });

  it('@TARE-1.5 una tarea con fuente la presenta con ella', () => {
    const { casos, estado } = prepararAvanzado();
    estado.tareas.marcar('T1');
    estado.tareas.marcar('T2');
    expect(presentada(casos.pedirTarea({ dominio: DOMINIO })).fuente).toStrictEqual(FUENTE_DE_T3);
  });

  it('@TARE-1.5 una tarea sin fuente se presenta sin la propiedad `fuente`', () => {
    const { casos } = prepararAvanzado();
    expect('fuente' in presentada(casos.pedirTarea({ dominio: DOMINIO }))).toBe(false);
  });
});

describe('pedirTarea: solo las tareas aprobadas', () => {
  it('@TARE-1.6 una tarea solo del borrador (T9) no sale nunca, y al acabar las aprobadas se rechaza', () => {
    const { casos } = prepararAvanzado();
    const pedidas = ['T1', 'T2', 'T3', 'T4'].map(() => presentada(casos.pedirTarea({ dominio: DOMINIO })).tarea);
    expect(pedidas).toStrictEqual(['T1', 'T2', 'T3', 'T4']);
    expect(rechazo(casos.pedirTarea({ dominio: DOMINIO })).causa).toBe(CAUSA_SIN_TAREAS_POR_PRACTICAR);
  });

  it('@TARE-1.6 el rechazo por no quedar tareas explica el motivo y no marca nada', () => {
    const { casos, estado } = prepararAvanzado();
    ['T1', 'T2', 'T3', 'T4'].forEach((id) => {
      estado.tareas.marcar(id);
    });
    const cambiosAntes = estado.tareas.cambios;
    const fallo = rechazo(casos.pedirTarea({ dominio: DOMINIO }));
    expect(fallo.motivo.trim()).not.toBe('');
    expect(estado.tareas.cambios).toBe(cambiosAntes);
    expect([...estado.tareas.practicadas]).toStrictEqual(['T1', 'T2', 'T3', 'T4']);
  });
});

describe('pedirTarea: rechazos', () => {
  it('@TARE-1.1 fuera de la fase avanzado_experto se rechaza y no marca nada', () => {
    const { casos, estado } = preparar();
    const fallo = rechazo(casos.pedirTarea({ dominio: DOMINIO }));
    expect(fallo.causa).toBe(CAUSA_FASE_NO_AVANZADA);
    expect(fallo.motivo.trim()).not.toBe('');
    expect(estado.tareas.cambios).toBe(0);
    expect(estado.tareas.practicadas.size).toBe(0);
  });

  it('@TARE-1.1 un dominio sin contenido aprobado se rechaza', () => {
    const { casos } = prepararAvanzado();
    expect(rechazo(casos.pedirTarea({ dominio: 'sin-contenido' })).causa).toBe(CAUSA_SIN_NADA_APROBADO);
  });
});

describe('consultarTareas', () => {
  it('@TARE-1.1 lista todas las tareas aprobadas en su orden, con si están practicadas', () => {
    const { casos, estado } = prepararAvanzado();
    estado.tareas.marcar('T2');
    expect(casos.consultarTareas({ dominio: DOMINIO })).toStrictEqual({
      ok: true,
      valor: [
        { tarea: 'T1', practicada: false },
        { tarea: 'T2', practicada: true },
        { tarea: 'T3', practicada: false },
        { tarea: 'T4', practicada: false },
      ],
    });
  });

  it('@TARE-1.1 no exige la fase ni cambia el estado', () => {
    const { casos, estado } = preparar();
    const resultado = casos.consultarTareas({ dominio: DOMINIO });
    expect(resultado.ok && resultado.valor.length).toBe(4);
    expect(estado.tareas.cambios).toBe(0);
    expect(estado.avance.fase).toBe('diagnostico');
  });

  it('@TARE-1.1 un dominio sin contenido aprobado se rechaza', () => {
    const { casos } = preparar();
    const resultado = casos.consultarTareas({ dominio: 'sin-contenido' });
    expect(resultado.ok).toBe(false);
  });
});

describe('lo practicado', () => {
  it('@TARE-1.4 sobrevive a una nueva instancia de los casos con el mismo entorno', () => {
    const { entorno, casos } = prepararAvanzado();
    expect(presentada(casos.pedirTarea({ dominio: DOMINIO })).tarea).toBe('T1');
    const otrosCasos = crearCasosDeTareas(entorno);
    expect(presentada(otrosCasos.pedirTarea({ dominio: DOMINIO })).tarea).toBe('T2');
  });
});
