import { afterEach, describe, expect, it } from 'vitest';
import type { Aplicacion } from '../../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar, rechazarPorCausa } from '../../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../../src/aplicacion/comun/resultado.ts';
import type { CorreccionDeTarea, PeticionDeTrabajo } from '../../../../../src/aplicacion/tare/tareas.ts';
import {
  empezarLaEntrega,
  entregaDe,
  olvidarLasEntregas,
} from '../../../../../src/interfaz/pantallas/tare/entregas.ts';

// La memoria de entregas de la pantalla de tareas de práctica: el trabajo entregado y si la IA sigue corrigiéndolo (TARE-1.2).

type Corrector = (peticion: PeticionDeTrabajo) => Promise<Resultado<CorreccionDeTarea>>;

interface Pendiente {
  readonly peticion: PeticionDeTrabajo;
  readonly resolver: () => void;
  readonly rechazar: () => void;
}

const CORRECCION: CorreccionDeTarea = {
  tarea: 'T1',
  criterios: [],
  respuestaDeReferencia: 'Referencia',
  avisos: [],
};

// Una aplicación de mentira: cada entrega queda pendiente hasta que el test la resuelva o la rechace.
function aplicacionDeMentira(): { aplicacion: Aplicacion; pendientes: Pendiente[] } {
  const pendientes: Pendiente[] = [];
  const entregar: Corrector = (peticion) =>
    new Promise((resolver, rechazar) => {
      pendientes.push({
        peticion,
        resolver: () => {
          resolver(aceptar(CORRECCION));
        },
        rechazar: () => {
          rechazar(new Error('la IA no responde'));
        },
      });
    });
  return { aplicacion: { entregarTrabajoDeTarea: entregar } as unknown as Aplicacion, pendientes };
}

// Deja pasar las microtareas pendientes: lo que sigue a un `then` ya se ha ejecutado.
async function dejarPasar(): Promise<void> {
  await new Promise((resolver) => setTimeout(resolver, 0));
}

afterEach(() => {
  olvidarLasEntregas();
});

describe('entregas de las tareas de práctica', () => {
  it('sin entrega, entregaDe devuelve undefined', () => {
    expect(entregaDe('Micro 1', 'T1')).toBeUndefined();
  });

  it('empezar la entrega la guarda corrigiendo y lanza la aplicación sin esperarla', () => {
    const { aplicacion, pendientes } = aplicacionDeMentira();

    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Mi trabajo' });

    expect(entregaDe('Micro 1', 'T1')).toEqual({ trabajo: 'Mi trabajo', corrigiendo: true });
    expect(pendientes.map((p) => p.peticion)).toEqual([{ dominio: 'Micro 1', tarea: 'T1', trabajo: 'Mi trabajo' }]);
  });

  it('al aceptar la aplicación, la entrega deja de corregirse y conserva el trabajo', async () => {
    const { aplicacion, pendientes } = aplicacionDeMentira();
    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Mi trabajo' });

    pendientes[0]?.resolver();
    await dejarPasar();

    expect(entregaDe('Micro 1', 'T1')).toEqual({ trabajo: 'Mi trabajo', corrigiendo: false });
  });

  it('al rechazar la aplicación, la entrega deja de corregirse y el rechazo no escapa', async () => {
    const { aplicacion, pendientes } = aplicacionDeMentira();
    const sinGestionar: unknown[] = [];
    const registrar = (motivo: unknown): void => {
      sinGestionar.push(motivo);
    };
    process.on('unhandledRejection', registrar);
    try {
      empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Mi trabajo' });

      pendientes[0]?.rechazar();
      await dejarPasar();
    } finally {
      process.off('unhandledRejection', registrar);
    }

    expect(entregaDe('Micro 1', 'T1')).toEqual({ trabajo: 'Mi trabajo', corrigiendo: false });
    expect(sinGestionar).toEqual([]);
  });

  it('una respuesta con rechazo de negocio también cierra la entrega', async () => {
    const aplicacion = {
      entregarTrabajoDeTarea: () => Promise.resolve(rechazarPorCausa('sin_corregir', 'No se pudo corregir.')),
    } as unknown as Aplicacion;

    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Mi trabajo' });
    await dejarPasar();

    expect(entregaDe('Micro 1', 'T1')).toEqual({ trabajo: 'Mi trabajo', corrigiendo: false });
  });

  it('una entrega nueva sustituye a la anterior y el final de la vieja no la pisa', async () => {
    const { aplicacion, pendientes } = aplicacionDeMentira();
    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Primero' });
    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Segundo' });

    expect(entregaDe('Micro 1', 'T1')).toEqual({ trabajo: 'Segundo', corrigiendo: true });

    // Acaba antes la vieja: la nueva sigue corrigiéndose.
    pendientes[0]?.resolver();
    await dejarPasar();
    expect(entregaDe('Micro 1', 'T1')).toEqual({ trabajo: 'Segundo', corrigiendo: true });

    pendientes[1]?.resolver();
    await dejarPasar();
    expect(entregaDe('Micro 1', 'T1')).toEqual({ trabajo: 'Segundo', corrigiendo: false });
  });

  it('si la vieja rechaza después de la nueva, tampoco la pisa', async () => {
    const { aplicacion, pendientes } = aplicacionDeMentira();
    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Primero' });
    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Segundo' });

    pendientes[1]?.resolver();
    await dejarPasar();
    pendientes[0]?.rechazar();
    await dejarPasar();

    expect(entregaDe('Micro 1', 'T1')).toEqual({ trabajo: 'Segundo', corrigiendo: false });
  });

  it('cada tarea y cada dominio tienen su entrega', () => {
    const { aplicacion } = aplicacionDeMentira();

    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Uno' });
    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T2', trabajo: 'Dos' });
    empezarLaEntrega(aplicacion, { dominio: 'Macro', tarea: 'T1', trabajo: 'Tres' });

    expect(entregaDe('Micro 1', 'T1')?.trabajo).toBe('Uno');
    expect(entregaDe('Micro 1', 'T2')?.trabajo).toBe('Dos');
    expect(entregaDe('Macro', 'T1')?.trabajo).toBe('Tres');
  });

  it('la clave no confunde dominio y tarea que suman el mismo texto', () => {
    const { aplicacion } = aplicacionDeMentira();

    empezarLaEntrega(aplicacion, { dominio: 'a', tarea: 'bc', trabajo: 'Uno' });

    expect(entregaDe('ab', 'c')).toBeUndefined();
    expect(entregaDe('a', 'bc')?.trabajo).toBe('Uno');
  });

  it('olvidarLasEntregas las vacía y el final de una entrega en marcha no la devuelve', async () => {
    const { aplicacion, pendientes } = aplicacionDeMentira();
    empezarLaEntrega(aplicacion, { dominio: 'Micro 1', tarea: 'T1', trabajo: 'Mi trabajo' });

    olvidarLasEntregas();
    expect(entregaDe('Micro 1', 'T1')).toBeUndefined();

    pendientes[0]?.resolver();
    await dejarPasar();
    expect(entregaDe('Micro 1', 'T1')).toBeUndefined();
  });
});
