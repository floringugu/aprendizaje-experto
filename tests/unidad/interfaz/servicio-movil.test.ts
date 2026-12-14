import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { rutaDeUnaPeticion, UID_DEL_DUENO } from '../../../src/aplicacion/movil/rutas.ts';
import { carpetaDeDatos, componerDependenciasEnPc } from '../../../src/interfaz/dependencias-en-pc.ts';
import { iniciarServicioMovil } from '../../../src/interfaz/servicio-movil.ts';
import { contextoDePrueba, nubeEnMemoria } from '../aplicacion/movil/contexto-de-prueba.ts';

describe('servicio-movil', () => {
  it('resuelve la carpeta de datos desde DATOS, XDG_DATA_HOME o ~/.local/share', () => {
    expect(carpetaDeDatos({ DATOS: '/tmp/datos-movil' })).toBe('/tmp/datos-movil');
    expect(carpetaDeDatos({ DATOS: '', XDG_DATA_HOME: '/srv/datos' })).toBe('/srv/datos/aprendizaje-experto');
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

  it('el callback alError pasado a abrirNube escribe el aviso en escribirError', async () => {
    const { contexto } = contextoDePrueba();
    const { nube } = nubeEnMemoria();
    const errores: string[] = [];
    let perdidas = 0;
    let alErrorCapturado: ((error: Error) => void) | undefined;

    const servicio = await iniciarServicioMovil({
      entorno: { FIREBASE_SERVICIO: '/tmp/clave-prueba.json' },
      existeFichero: () => true,
      abrirNube: (_rutaClave, alError) => {
        alErrorCapturado = alError;
        return nube;
      },
      crearDependencias: () => Promise.resolve(contexto.dependencias),
      escribirSalida: () => undefined,
      escribirError: (linea) => {
        errores.push(linea);
      },
      alPerderLaCola: () => {
        perdidas += 1;
      },
    });

    alErrorCapturado?.(new Error('fallo de red'));
    expect(errores).toEqual(['Error oyendo Firestore: fallo de red']);
    expect(perdidas).toBe(1);
    await servicio?.apagar();
  });

  it('escribe en escribirError el fallo de la nube que el servicio no pudo atender, sea o no un Error', async () => {
    const { contexto } = contextoDePrueba();
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-1')]: { tipo: 'inventado', estado: 'pendiente', creada: 1, campos: {} },
    });
    const errores: string[] = [];
    const nubeRota = { ...reactiva.nube, reclamar: () => Promise.reject(new Error('sin red')) };
    const servicio = await iniciarServicioMovil({
      entorno: { FIREBASE_SERVICIO: '/tmp/clave-prueba.json' },
      existeFichero: () => true,
      abrirNube: () => nubeRota,
      crearDependencias: () => Promise.resolve(contexto.dependencias),
      escribirSalida: () => undefined,
      escribirError: (linea) => {
        errores.push(linea);
      },
    });
    await servicio?.esperarAReposo();
    expect(errores).toEqual(['Error atendiendo la cola: sin red']);
    await servicio?.apagar();
  });

  it('usa process.stderr.write y process.stdout.write por defecto', async () => {
    const { contexto } = contextoDePrueba();
    const { nube } = nubeEnMemoria();
    const stderrSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try {
      const sinClave = await iniciarServicioMovil({
        entorno: { FIREBASE_SERVICIO: '/no/existe/clave.json' },
        existeFichero: () => false,
      });
      expect(sinClave).toBeUndefined();
      expect(stderrSpy).toHaveBeenCalledWith(
        'No arranco: falta la clave de la cuenta de servicio en /no/existe/clave.json.\n',
      );

      const servicio = await iniciarServicioMovil({
        entorno: { FIREBASE_SERVICIO: '/tmp/clave-prueba.json' },
        existeFichero: () => true,
        abrirNube: () => nube,
        crearDependencias: () => Promise.resolve(contexto.dependencias),
      });
      expect(stdoutSpy).toHaveBeenCalledWith('Servicio del móvil en marcha (clave: /tmp/clave-prueba.json).\n');
      await servicio?.apagar();
    } finally {
      stderrSpy.mockRestore();
      stdoutSpy.mockRestore();
    }
  });

  it('componerDependenciasEnPc expone la dirección y lee parámetros reales de config/parametros', async () => {
    const carpeta = mkdtempSync(path.join(tmpdir(), 'movil-deps-'));
    try {
      const dependencias = await componerDependenciasEnPc({ carpeta, direccion: 'http://127.0.0.1:4321' });
      expect(dependencias.direccion).toBe('http://127.0.0.1:4321');
      const parametros = dependencias.leerParametros();
      expect(parametros['escala_confianza']).toEqual({
        valor: { minimo: 0, maximo: 100, unidad: '%' },
      });
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });
});
