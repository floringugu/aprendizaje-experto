import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { empezarLaEntrega, olvidarLasEntregas } from '../../../../src/interfaz/pantallas/tare/entregas.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-tarea.ts';
import { HOSTIL, HOSTIL_ESCAPADO } from './tare-de-prueba.ts';
import {
  DOMINIO,
  LISTA,
  motivoDelRechazo,
  paginaAceptada,
  peticionDeTarea,
  TAREA,
  TAREA_ID,
} from './tare-tarea-de-prueba.ts';

// La página `/tarea` (TARE-1.1 a 1.6, ticket `tare-practica-pantallas`): la tarea con su posición y el trabajo que ya se entregó.

const CASOS = { consultarTarea: () => aceptar(TAREA), consultarTareas: () => aceptar(LISTA) };
const CONSULTA = { dominio: DOMINIO, tarea: TAREA_ID };

// Las entregas viven en la memoria del módulo: se vacían para que un test no dependa del anterior.
beforeEach(olvidarLasEntregas);
afterEach(olvidarLasEntregas);

describe('/tarea: la página', () => {
  it('la ruta es /tarea y no tiene pestaña (TARE-1.1)', async () => {
    const pagina = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, CASOS));

    expect(pantalla.ruta).toBe('/tarea');
    expect(pagina.titulo).toBe('Tarea de práctica');
    expect(pagina).not.toHaveProperty('pestana');
  });

  it('enseña la tarea con su posición en la lista y el total (TARE-1.1)', async () => {
    const { cuerpo } = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, CASOS));

    expect(cuerpo).toContain('tarea 2 de 3');
    expect(cuerpo).toContain('Escribe una recomendación breve.');
    expect(cuerpo).not.toContain('Escribe tu trabajo antes de entregarlo.');
  });

  it.each([{ dominio: DOMINIO }, { tarea: TAREA_ID }, {}])(
    'sin dominio o sin tarea (%j) rechaza sin llamar a la aplicación (TARE-1.1)',
    async (campos) => {
      const llamadas: string[] = [];
      const casos = {
        consultarTarea: () => {
          llamadas.push('consultarTarea');
          return aceptar(TAREA);
        },
      };

      expect(await motivoDelRechazo(pantalla, peticionDeTarea(campos, casos))).toBe('Falta el dominio o la tarea.');
      expect(llamadas).toEqual([]);
    },
  );

  it('si consultarTarea rechaza, rechaza con su motivo (TARE-1.1)', async () => {
    const casos = { ...CASOS, consultarTarea: () => rechazar('Esa tarea aún no se ha practicado.') };

    expect(await motivoDelRechazo(pantalla, peticionDeTarea(CONSULTA, casos))).toBe(
      'Esa tarea aún no se ha practicado.',
    );
  });

  it('si consultarTareas rechaza, rechaza con su motivo (TARE-1.1)', async () => {
    const casos = { ...CASOS, consultarTareas: () => rechazar('Ese dominio no existe.') };

    expect(await motivoDelRechazo(pantalla, peticionDeTarea(CONSULTA, casos))).toBe('Ese dominio no existe.');
  });

  it('una tarea que no está en la lista del dominio rechaza (TARE-1.1)', async () => {
    const casos = { ...CASOS, consultarTareas: () => aceptar([{ tarea: 'T9', practicada: true }]) };

    expect(await motivoDelRechazo(pantalla, peticionDeTarea(CONSULTA, casos))).toBe('Esa tarea no es del dominio.');
  });

  it('con error=en_blanco enseña el error del campo; con otro valor, no (TARE-1.2)', async () => {
    const enBlanco = await paginaAceptada(pantalla, peticionDeTarea({ ...CONSULTA, error: 'en_blanco' }, CASOS));
    const otro = await paginaAceptada(pantalla, peticionDeTarea({ ...CONSULTA, error: 'otro' }, CASOS));

    expect(enBlanco.cuerpo).toContain('Escribe tu trabajo antes de entregarlo.');
    expect(otro.cuerpo).not.toContain('Escribe tu trabajo antes de entregarlo.');
  });

  it('pone en el campo el trabajo que se entregó antes, escapado (TARE-1.2)', async () => {
    const aplicacion = { entregarTrabajoDeTarea: () => Promise.resolve(rechazar('No hay IA.')) };
    const peticion = peticionDeTarea(CONSULTA, { ...CASOS, ...aplicacion });
    empezarLaEntrega(peticion.aplicacion, { ...CONSULTA, trabajo: HOSTIL });

    const { cuerpo } = await paginaAceptada(pantalla, peticion);

    expect(cuerpo).toContain(HOSTIL_ESCAPADO);
    expect(cuerpo).not.toContain(HOSTIL);
  });

  it('el trabajo de otra tarea del mismo dominio no se mezcla (TARE-1.2)', async () => {
    const aplicacion = { entregarTrabajoDeTarea: () => Promise.resolve(rechazar('No hay IA.')) };
    const peticion = peticionDeTarea(CONSULTA, { ...CASOS, ...aplicacion });
    empezarLaEntrega(peticion.aplicacion, { dominio: DOMINIO, tarea: 'T1', trabajo: 'Trabajo de T1' });

    const { cuerpo } = await paginaAceptada(pantalla, peticion);

    expect(cuerpo).not.toContain('Trabajo de T1');
  });
});
