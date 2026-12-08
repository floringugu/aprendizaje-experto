import { describe, expect, it, vi } from 'vitest';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { pedirNombresAlAbrir } from '../../../../src/interfaz/render/pedir-nombres.ts';

// Al abrir una pantalla del dominio se piden a la IA el nombre y el icono de los objetivos que no los tienen (MATE-10.7).

/** La parte de la aplicación que usa `pedirNombresAlAbrir`, con la respuesta que se le diga. */
const aplicacionCon = (pedir: () => Promise<unknown>) =>
  ({ pedirNombresEIconos: vi.fn(pedir) }) as unknown as Pick<Aplicacion, 'pedirNombresEIconos'>;

describe('pedirNombresAlAbrir', () => {
  it('@MATE-10.7 pide los nombres del dominio y no espera la respuesta de la IA', () => {
    const aplicacion = aplicacionCon(() => new Promise(() => undefined));

    const devuelto = pedirNombresAlAbrir(aplicacion, 'ficticio');

    expect(devuelto).toBeUndefined();
    expect(aplicacion.pedirNombresEIconos).toHaveBeenCalledExactlyOnceWith({ dominio: 'ficticio' });
  });

  it('@MATE-10.10 un rechazo de la aplicación no se propaga a la página', async () => {
    const aplicacion = aplicacionCon(() => Promise.resolve(rechazar('no se pudo')));

    pedirNombresAlAbrir(aplicacion, 'ficticio');
    await Promise.resolve();

    expect(aplicacion.pedirNombresEIconos).toHaveBeenCalledOnce();
  });

  it('@MATE-10.10 una promesa que se rompe tampoco tumba el servidor', async () => {
    const aplicacion = aplicacionCon(() => Promise.reject(new Error('IA caída')));
    const noControlada = vi.fn();
    process.on('unhandledRejection', noControlada);

    pedirNombresAlAbrir(aplicacion, 'ficticio');
    await new Promise((resolver) => setImmediate(resolver));
    process.off('unhandledRejection', noControlada);

    expect(noControlada).not.toHaveBeenCalled();
  });
});
