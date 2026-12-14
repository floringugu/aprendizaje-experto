import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { carpetaDeDatos } from '../../../src/interfaz/dependencias-en-pc.ts';
import { iniciarServicioMovil } from '../../../src/interfaz/servicio-movil.ts';
import { contextoDePrueba, nubeEnMemoria } from '../aplicacion/movil/contexto-de-prueba.ts';

describe('servicio-movil', () => {
  it('resuelve la carpeta de datos desde DATOS, XDG_DATA_HOME o ~/.local/share', () => {
    expect(carpetaDeDatos({ DATOS: '/tmp/datos-movil' })).toBe('/tmp/datos-movil');
    expect(carpetaDeDatos({ XDG_DATA_HOME: '/srv/datos' })).toBe(path.join('/srv/datos', 'aprendizaje-experto'));
    expect(carpetaDeDatos({})).toContain(path.join('.local', 'share', 'aprendizaje-experto'));
  });

  it('no arranca y avisa si falta la clave de la cuenta de servicio', async () => {
    const errores: string[] = [];
    const servicio = await iniciarServicioMovil({
      entorno: { FIREBASE_SERVICIO: '/no/existe/clave.json' },
      existeFichero: () => false,
      escribirError: (linea) => {
        errores.push(linea);
      },
    });

    expect(servicio).toBeUndefined();
    expect(errores[0]).toContain('/no/existe/clave.json');
  });

  it('arranca el servicio con la nube abierta por la clave y lo deja oyendo la cola', async () => {
    const { contexto } = contextoDePrueba();
    const { nube, oyentes } = nubeEnMemoria();
    const salidas: string[] = [];
    const servicio = await iniciarServicioMovil({
      entorno: { FIREBASE_SERVICIO: '/tmp/clave-prueba.json' },
      existeFichero: () => true,
      abrirNube: () => nube,
      crearDependencias: () => Promise.resolve(contexto.dependencias),
      escribirSalida: (linea) => {
        salidas.push(linea);
      },
    });

    expect(servicio).toBeDefined();
    expect(oyentes).toHaveLength(1);
    expect(salidas[0]).toContain('/tmp/clave-prueba.json');
    await servicio?.apagar();
  });
});
