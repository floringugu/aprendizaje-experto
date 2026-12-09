import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { CAUSA_FASE_NO_AVANZADA, CAUSA_SIN_TAREAS_POR_PRACTICAR } from '../../../../src/aplicacion/tare/practica.ts';
import { entregaDe, olvidarLasEntregas } from '../../../../src/interfaz/pantallas/tare/entregas.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-tarea.ts';
import { enviarAccion } from './peticion-de-prueba.ts';
import { DOMINIO, peticionDeTarea, TAREA, TAREA_ID } from './tare-tarea-de-prueba.ts';

// Las acciones POST de la tarea de práctica (TARE-1.1 a 1.6, ticket `tare-practica-pantallas`): qué piden a la aplicación y adónde redirigen.

const PEDIR = '/tarea/pedir';
const ENTREGAR = '/tarea/entregar';
const DOMINIO_CODIFICADO = 'Micro%201';
const CONSULTA = { dominio: DOMINIO, tarea: TAREA_ID };
const A_LA_TAREA = `/tarea?dominio=${DOMINIO_CODIFICADO}&tarea=${TAREA_ID}`;
const A_CORRIGIENDO = `/tarea/corrigiendo?dominio=${DOMINIO_CODIFICADO}&tarea=${TAREA_ID}`;

// Las entregas viven en la memoria del módulo: se vacían para que un test no dependa del anterior.
beforeEach(olvidarLasEntregas);
afterEach(olvidarLasEntregas);

/** Una aplicación cuya IA tarda lo que haga falta: la promesa no se resuelve sola, así la acción no la espera. */
function iaPendiente(): Pick<Aplicacion, 'entregarTrabajoDeTarea'> & {
  entregarTrabajoDeTarea: Mock<Aplicacion['entregarTrabajoDeTarea']>;
} {
  return { entregarTrabajoDeTarea: vi.fn<Aplicacion['entregarTrabajoDeTarea']>(() => new Promise(() => undefined)) };
}

describe('/tarea/pedir', () => {
  it('si acepta, redirige a la tarea presentada con el dominio codificado (TARE-1.1)', async () => {
    const pedirTarea = vi.fn(() => aceptar(TAREA));

    const ruta = await enviarAccion(pantalla, PEDIR, peticionDeTarea({ dominio: DOMINIO }, { pedirTarea }));

    expect(ruta).toBe(A_LA_TAREA);
    expect(pedirTarea).toHaveBeenCalledWith({ dominio: DOMINIO });
  });

  it('codifica el id de la tarea con caracteres que rompen la consulta (TARE-1.1)', async () => {
    const pedirTarea = () => aceptar({ ...TAREA, tarea: 'T&1 #' });

    const ruta = await enviarAccion(pantalla, PEDIR, peticionDeTarea({ dominio: 'a&b' }, { pedirTarea }));

    expect(ruta).toBe('/tarea?dominio=a%26b&tarea=T%261%20%23');
  });

  it('si no queda ninguna por practicar, redirige a la pantalla que lo dice (TARE-1.6)', async () => {
    const pedirTarea = () => ({ ...rechazar('Ya las has practicado.'), causa: CAUSA_SIN_TAREAS_POR_PRACTICAR });

    const ruta = await enviarAccion(pantalla, PEDIR, peticionDeTarea({ dominio: DOMINIO }, { pedirTarea }));

    expect(ruta).toBe(`/tarea/sin-tareas?dominio=${DOMINIO_CODIFICADO}`);
  });

  it.each([{ causa: CAUSA_FASE_NO_AVANZADA }, {}])(
    'con cualquier otro rechazo (%j) redirige a Hoy (TARE-1.1)',
    async (causa) => {
      const pedirTarea = () => ({ ...rechazar('No puedes.'), ...causa });

      const ruta = await enviarAccion(pantalla, PEDIR, peticionDeTarea({ dominio: DOMINIO }, { pedirTarea }));

      expect(ruta).toBe('/');
    },
  );

  it('sin dominio redirige a Hoy y no llama a la aplicación (TARE-1.1)', async () => {
    const pedirTarea = vi.fn(() => aceptar(TAREA));

    expect(await enviarAccion(pantalla, PEDIR, peticionDeTarea({}, { pedirTarea }))).toBe('/');
    expect(pedirTarea).not.toHaveBeenCalled();
  });
});

describe('/tarea/entregar', () => {
  it.each([{ dominio: DOMINIO, trabajo: 'x' }, { tarea: TAREA_ID, trabajo: 'x' }, {}])(
    'sin dominio o sin tarea (%j) redirige a Hoy y no entrega nada (TARE-1.2)',
    async (campos) => {
      const casos = iaPendiente();

      expect(await enviarAccion(pantalla, ENTREGAR, peticionDeTarea(campos, casos))).toBe('/');
      expect(casos.entregarTrabajoDeTarea).not.toHaveBeenCalled();
    },
  );

  it.each(['', '   \n\t '])(
    'un trabajo vacío (%j) vuelve a la tarea con error=en_blanco (TARE-1.2)',
    async (trabajo) => {
      const casos = iaPendiente();

      const ruta = await enviarAccion(pantalla, ENTREGAR, peticionDeTarea({ ...CONSULTA, trabajo }, casos));

      expect(ruta).toBe(`${A_LA_TAREA}&error=en_blanco`);
      expect(casos.entregarTrabajoDeTarea).not.toHaveBeenCalled();
      expect(entregaDe(DOMINIO, TAREA_ID)).toBeUndefined();
    },
  );

  it('sin trabajo y sin entrega guardada vuelve a la tarea con error=en_blanco (TARE-1.2)', async () => {
    const casos = iaPendiente();

    const ruta = await enviarAccion(pantalla, ENTREGAR, peticionDeTarea(CONSULTA, casos));

    expect(ruta).toBe(`${A_LA_TAREA}&error=en_blanco`);
    expect(casos.entregarTrabajoDeTarea).not.toHaveBeenCalled();
  });

  it('con trabajo empieza la entrega sin esperar a la IA y redirige a «Corrigiendo» (TARE-1.2)', async () => {
    const casos = iaPendiente();

    const ruta = await enviarAccion(pantalla, ENTREGAR, peticionDeTarea({ ...CONSULTA, trabajo: 'Mi trabajo' }, casos));

    expect(ruta).toBe(A_CORRIGIENDO);
    expect(casos.entregarTrabajoDeTarea).toHaveBeenCalledWith({ ...CONSULTA, trabajo: 'Mi trabajo' });
    expect(entregaDe(DOMINIO, TAREA_ID)).toEqual({ trabajo: 'Mi trabajo', corrigiendo: true });
  });

  it('entrega el trabajo tal como llega, sin recortarlo (TARE-1.2)', async () => {
    const casos = iaPendiente();

    await enviarAccion(pantalla, ENTREGAR, peticionDeTarea({ ...CONSULTA, trabajo: '  Con espacios \n' }, casos));

    expect(casos.entregarTrabajoDeTarea).toHaveBeenCalledWith({ ...CONSULTA, trabajo: '  Con espacios \n' });
  });

  it('«Entregar otra vez» (sin trabajo) entrega el que quedó guardado (TARE-1.2)', async () => {
    const casos = iaPendiente();
    await enviarAccion(pantalla, ENTREGAR, peticionDeTarea({ ...CONSULTA, trabajo: 'El primero' }, casos));

    const ruta = await enviarAccion(pantalla, ENTREGAR, peticionDeTarea(CONSULTA, casos));

    expect(ruta).toBe(A_CORRIGIENDO);
    expect(casos.entregarTrabajoDeTarea).toHaveBeenCalledTimes(2);
    expect(casos.entregarTrabajoDeTarea).toHaveBeenLastCalledWith({ ...CONSULTA, trabajo: 'El primero' });
  });

  it('codifica el dominio y la tarea de la redirección (TARE-1.2)', async () => {
    const casos = iaPendiente();
    const campos = { dominio: 'a&b c', tarea: 'T#1', trabajo: 'x' };

    const ruta = await enviarAccion(pantalla, ENTREGAR, peticionDeTarea(campos, casos));

    expect(ruta).toBe('/tarea/corrigiendo?dominio=a%26b%20c&tarea=T%231');
  });
});
