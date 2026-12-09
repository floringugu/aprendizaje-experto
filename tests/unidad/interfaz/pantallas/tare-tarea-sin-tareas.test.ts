import { describe, expect, it } from 'vitest';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-tarea-sin-tareas.ts';
import { DOMINIO, LISTA, paginaAceptada, peticionDeTarea, pruebasDeRechazoPorDominio } from './tare-tarea-de-prueba.ts';

// «No quedan tareas por practicar» (TARE-1.6, ticket `tare-practica-pantallas`).

const CONSULTA = { dominio: DOMINIO };

describe('/tarea/sin-tareas', () => {
  it('la ruta es /tarea/sin-tareas, sin acciones, con título y sin pestaña (TARE-1.6)', async () => {
    const pagina = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, { consultarTareas: () => aceptar(LISTA) }));

    expect(pantalla.ruta).toBe('/tarea/sin-tareas');
    expect(pantalla.acciones).toBeUndefined();
    expect(pagina.titulo).toBe('Tarea de práctica');
    expect(pagina).not.toHaveProperty('pestana');
  });

  it('dice cuántas tareas tiene el dominio (TARE-1.6)', async () => {
    const { cuerpo } = await paginaAceptada(
      pantalla,
      peticionDeTarea(CONSULTA, { consultarTareas: () => aceptar(LISTA) }),
    );

    expect(cuerpo).toContain('No quedan tareas por practicar');
    expect(cuerpo).toContain('Has practicado las 3 tareas de Micro 1.');
  });

  it('con una sola tarea usa el singular (TARE-1.6)', async () => {
    const casos = { consultarTareas: () => aceptar([{ tarea: 'T1', practicada: true }]) };

    const { cuerpo } = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, casos));

    expect(cuerpo).toContain('Has practicado la única tarea de Micro 1.');
  });

  pruebasDeRechazoPorDominio(pantalla);
});
