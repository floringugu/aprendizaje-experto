import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { empezarLaEntrega, olvidarLasEntregas } from '../../../../src/interfaz/pantallas/tare/entregas.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-tarea-correccion.ts';
import {
  CORRECCION,
  CRITERIO,
  DOMINIO,
  motivoDelRechazo,
  paginaAceptada,
  peticionDeTarea,
  SIN_CRITERIOS,
  TAREA,
  TAREA_ID,
} from './tare-tarea-de-prueba.ts';

// La corrección de una tarea, un criterio por ficha (TARE-1.7 a TARE-1.9, ticket `tare-practica-pantallas`).

const CONSULTA = { dominio: DOMINIO, tarea: TAREA_ID };
const CASOS = { consultarCorreccionDeTarea: () => aceptar(CORRECCION), consultarTarea: () => aceptar(TAREA) };

// Las entregas viven en la memoria del módulo: se vacían para que un test no dependa del anterior.
beforeEach(olvidarLasEntregas);
afterEach(olvidarLasEntregas);

describe('/tarea/correccion', () => {
  it('la ruta es /tarea/correccion, sin acciones, con título y sin pestaña (TARE-1.7)', async () => {
    const pagina = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, CASOS));

    expect(pantalla.ruta).toBe('/tarea/correccion');
    expect(pantalla.acciones).toBeUndefined();
    expect(pagina.titulo).toBe('Tarea de práctica');
    expect(pagina).not.toHaveProperty('pestana');
    expect(pagina.cuerpo).toContain('Planteamiento');
  });

  it.each([{ dominio: DOMINIO }, { tarea: TAREA_ID }, {}])(
    'sin dominio o sin tarea (%j) rechaza (TARE-1.7)',
    async (campos) => {
      expect(await motivoDelRechazo(pantalla, peticionDeTarea(campos, CASOS))).toBe('Falta el dominio o la tarea.');
    },
  );

  it('rechaza con el motivo de consultarCorreccionDeTarea si rechaza (TARE-1.9)', async () => {
    const casos = { ...CASOS, consultarCorreccionDeTarea: () => rechazar('Aún no has entregado.') };

    expect(await motivoDelRechazo(pantalla, peticionDeTarea(CONSULTA, casos))).toBe('Aún no has entregado.');
  });

  it('rechaza con el motivo de consultarTarea si rechaza (TARE-1.1)', async () => {
    const casos = { ...CASOS, consultarTarea: () => rechazar('Esa tarea no existe.') };

    expect(await motivoDelRechazo(pantalla, peticionDeTarea(CONSULTA, casos))).toBe('Esa tarea no existe.');
  });

  it('una corrección sin criterios rechaza: la IA no pudo (TARE-1.9)', async () => {
    const casos = { ...CASOS, consultarCorreccionDeTarea: () => aceptar(SIN_CRITERIOS) };

    expect(await motivoDelRechazo(pantalla, peticionDeTarea(CONSULTA, casos))).toBe(
      'La IA no pudo corregir ese trabajo. Entrégalo otra vez.',
    );
  });

  it('enseña el trabajo entregado si el servidor lo recuerda, y no «Tu trabajo» si no (TARE-1.7)', async () => {
    const peticion = peticionDeTarea(CONSULTA, {
      ...CASOS,
      entregarTrabajoDeTarea: () => Promise.resolve(aceptar(CORRECCION)),
    });
    const sin = await paginaAceptada(pantalla, peticion);
    empezarLaEntrega(peticion.aplicacion, { ...CONSULTA, trabajo: 'Mi trabajo entregado' });
    const con = await paginaAceptada(pantalla, peticion);

    expect(sin.cuerpo).not.toContain('Tu trabajo');
    expect(con.cuerpo).toContain('Mi trabajo entregado');
  });

  it('el criterio de la consulta elige la ficha; sin él, la primera (TARE-1.9)', async () => {
    const dos = {
      ...CORRECCION,
      criterios: [CRITERIO, { ...CRITERIO, criterio: 'Segundo criterio' }],
    };
    const casos = { ...CASOS, consultarCorreccionDeTarea: () => aceptar(dos) };
    const segunda = await paginaAceptada(pantalla, peticionDeTarea({ ...CONSULTA, criterio: '2' }, casos));
    const sin = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, casos));
    const raro = await paginaAceptada(pantalla, peticionDeTarea({ ...CONSULTA, criterio: '1.5' }, casos));

    expect(segunda.cuerpo).toContain('Segundo criterio');
    expect(sin.cuerpo).not.toContain('Segundo criterio</h2>');
    expect(raro.cuerpo).toBe(sin.cuerpo);
  });
});
