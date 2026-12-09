import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { CorreccionDeTarea } from '../../../../src/aplicacion/tare/tareas.ts';
import { empezarLaEntrega, olvidarLasEntregas } from '../../../../src/interfaz/pantallas/tare/entregas.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-tarea-corrigiendo.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import {
  CORRECCION,
  DOMINIO,
  motivoDelRechazo,
  paginaAceptada,
  peticionDeTarea,
  SIN_CRITERIOS,
  TAREA_ID,
} from './tare-tarea-de-prueba.ts';

// La entrega de un trabajo (TARE-1.2, TARE-1.7, ticket `tare-practica-pantallas`): corrigiendo, lista o sin corrección.

const CONSULTA = { dominio: DOMINIO, tarea: TAREA_ID };

// Las entregas viven en la memoria del módulo: se vacían para que un test no dependa del anterior.
beforeEach(olvidarLasEntregas);
afterEach(olvidarLasEntregas);

/** Una entrega ya acabada: la IA contestó con `correccion` (que `consultarCorreccionDeTarea` devuelve después). */
async function entregaAcabada(correccion: Resultado<CorreccionDeTarea>): Promise<PeticionDePantalla> {
  const peticion = peticionDeTarea(CONSULTA, {
    entregarTrabajoDeTarea: () => Promise.resolve(correccion),
    consultarCorreccionDeTarea: () => correccion,
  });
  empezarLaEntrega(peticion.aplicacion, { ...CONSULTA, trabajo: 'Mi trabajo' });
  // Deja correr los microtareas para que el final de la entrega se anote.
  await Promise.resolve();
  await Promise.resolve();
  return peticion;
}

describe('/tarea/corrigiendo', () => {
  it('la ruta es /tarea/corrigiendo, sin acciones y con el título de la tarea y sin pestaña (TARE-1.2)', async () => {
    const peticion = await entregaAcabada(aceptar(CORRECCION));

    const pagina = await paginaAceptada(pantalla, peticion);

    expect(pantalla.ruta).toBe('/tarea/corrigiendo');
    expect(pantalla.acciones).toBeUndefined();
    expect(pagina.titulo).toBe('Tarea de práctica');
    expect(pagina).not.toHaveProperty('pestana');
  });

  it.each([{ dominio: DOMINIO }, { tarea: TAREA_ID }, {}])(
    'sin dominio o sin tarea (%j) rechaza (TARE-1.2)',
    async (campos) => {
      expect(await motivoDelRechazo(pantalla, peticionDeTarea(campos))).toBe('Falta el dominio o la tarea.');
    },
  );

  it('sin entrega recordada rechaza (TARE-1.2)', async () => {
    expect(await motivoDelRechazo(pantalla, peticionDeTarea(CONSULTA))).toBe('No has entregado trabajo de esa tarea.');
  });

  it('con la IA corrigiendo enseña «Corrigiendo tu trabajo» y el trabajo (TARE-1.2)', async () => {
    const peticion = peticionDeTarea(CONSULTA, {
      entregarTrabajoDeTarea: () => new Promise<never>(() => undefined),
      consultarCorreccionDeTarea: () => rechazar('Aún no hay corrección.'),
    });
    empezarLaEntrega(peticion.aplicacion, { ...CONSULTA, trabajo: 'Mi trabajo' });

    const { cuerpo } = await paginaAceptada(pantalla, peticion);

    expect(cuerpo).toContain('Corrigiendo tu trabajo');
    expect(cuerpo).toContain('Mi trabajo');
  });

  it('acabada la corrección con criterios enseña «Tu corrección está lista» (TARE-1.7)', async () => {
    const peticion = await entregaAcabada(aceptar(CORRECCION));

    const { cuerpo } = await paginaAceptada(pantalla, peticion);

    expect(cuerpo).toContain('Tu corrección está lista');
  });

  it('acabada la corrección sin criterios enseña que la IA no pudo y «Entregar otra vez» (TARE-1.2)', async () => {
    const peticion = await entregaAcabada(aceptar(SIN_CRITERIOS));

    const { cuerpo } = await paginaAceptada(pantalla, peticion);

    expect(cuerpo).toContain('La IA no pudo corregir tu trabajo ahora.');
  });

  it('acabada la entrega sin corrección en la aplicación también enseña que la IA no pudo (TARE-1.2)', async () => {
    const peticion = await entregaAcabada(rechazar('No hay corrección.'));

    const { cuerpo } = await paginaAceptada(pantalla, peticion);

    expect(cuerpo).toContain('La IA no pudo corregir tu trabajo ahora.');
  });
});
