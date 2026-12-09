import { describe, expect, it, vi } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-tareas.ts';
import {
  CORRECCION,
  DOMINIO,
  LISTA,
  paginaAceptada,
  peticionDeTarea,
  pruebasDeRechazoPorDominio,
  SIN_CRITERIOS,
} from './tare-tarea-de-prueba.ts';

// Las tareas practicadas de un dominio (TARE-1.6, TARE-1.9, ticket `tare-practica-pantallas`).

const CONSULTA = { dominio: DOMINIO };

describe('/tareas', () => {
  it('la ruta es /tareas, sin acciones, con título y sin pestaña (TARE-1.6)', async () => {
    const casos = {
      consultarTareas: () => aceptar(LISTA),
      consultarCorreccionDeTarea: () => rechazar('Sin entregar.'),
    };

    const pagina = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, casos));

    expect(pantalla.ruta).toBe('/tareas');
    expect(pantalla.acciones).toBeUndefined();
    expect(pagina.titulo).toBe('Tareas de práctica');
    expect(pagina).not.toHaveProperty('pestana');
    expect(pagina.cuerpo).toContain('Has practicado 2 de 3 tareas.');
  });

  it('solo las practicadas con algún criterio son «corregidas»: las otras ofrecen entregar (TARE-1.9)', async () => {
    // T1: con corrección y criterios; T2: la IA no pudo (sin criterios); T3: por practicar, sin consultarla.
    const consultarCorreccionDeTarea = vi.fn(({ tarea }: { tarea: string }) =>
      tarea === 'T1' ? aceptar(CORRECCION) : aceptar(SIN_CRITERIOS),
    );
    const casos = { consultarTareas: () => aceptar(LISTA), consultarCorreccionDeTarea };

    const { cuerpo } = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, casos));

    expect(cuerpo).toContain('/tarea/correccion?dominio=Micro%201&amp;tarea=T1&amp;criterio=1');
    expect(cuerpo).not.toContain('/tarea/correccion?dominio=Micro%201&amp;tarea=T2');
    expect(cuerpo).toContain('Sin entregar');
    expect(consultarCorreccionDeTarea.mock.calls.map(([peticion]) => peticion.tarea)).toEqual(['T1', 'T2']);
  });

  it('una practicada sin corrección (rechaza) tampoco es corregida (TARE-1.9)', async () => {
    const casos = {
      consultarTareas: () => aceptar(LISTA),
      consultarCorreccionDeTarea: () => rechazar('Sin entregar.'),
    };

    const { cuerpo } = await paginaAceptada(pantalla, peticionDeTarea(CONSULTA, casos));

    expect(cuerpo).not.toContain('Ver la corrección');
    expect(cuerpo).toContain('Entregar mi trabajo');
  });

  pruebasDeRechazoPorDominio(pantalla);
});
