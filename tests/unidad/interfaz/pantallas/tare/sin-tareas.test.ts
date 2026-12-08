import { describe, expect, it } from 'vitest';
import { cuerpoDeSinTareas } from '../../../../../src/interfaz/pantallas/tare/sin-tareas.ts';
import { HOSTIL, HOSTIL_ESCAPADO } from '../tare-de-prueba.ts';

// La vista «No quedan tareas por practicar» (TARE-1.6).

describe('cuerpoDeSinTareas', () => {
  it('@TARE-1.6 enseña el aviso con el total, el enlace a las tareas practicadas y la vuelta a Hoy', () => {
    const cuerpo = cuerpoDeSinTareas({ dominio: 'Micro 1', total: 5 });

    expect(cuerpo).toContain('<h1 class="titulo-barra">Tarea de práctica</h1>');
    expect(cuerpo).toContain('aria-label="Volver a Hoy"');
    expect(cuerpo).toContain(
      '<section class="bloque bloque--cielo" role="status" aria-labelledby="titulo-sin-tareas">',
    );
    expect(cuerpo).toContain('<h2 id="titulo-sin-tareas">No quedan tareas por practicar</h2>');
    expect(cuerpo).toContain(
      '<p>Has practicado las 5 tareas de Micro 1. Puedes volver a ver la corrección de las que entregaste.</p>',
    );
    expect(cuerpo).toContain(
      '<a class="boton boton--ancho" href="/tareas?dominio=Micro%201">Ver las tareas practicadas</a>',
    );
    expect(cuerpo).toContain('<a class="boton boton--secundario boton--ancho" href="/">Volver a Hoy</a>');
  });

  it('@TARE-1.6 con una sola tarea dice «la única tarea»', () => {
    const cuerpo = cuerpoDeSinTareas({ dominio: 'Micro 1', total: 1 });

    expect(cuerpo).toContain('<p>Has practicado la única tarea de Micro 1.</p>');
    expect(cuerpo).not.toContain('Has practicado las');
  });

  it('escapa el dominio en el texto y en el enlace', () => {
    const cuerpo = cuerpoDeSinTareas({ dominio: HOSTIL, total: 2 });

    expect(cuerpo).toContain(`tareas de ${HOSTIL_ESCAPADO}.`);
    // El dominio va codificado para la dirección y el atributo queda escapado: nada de comillas sin escapar.
    expect(cuerpo).toContain(`href="/tareas?dominio=${encodeURIComponent(HOSTIL).replaceAll("'", '&#39;')}"`);
    expect(cuerpo).not.toContain(HOSTIL);
  });
});
