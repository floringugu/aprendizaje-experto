import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  crearNubeSobreFirestore,
  rutaClaveDeServicio,
  type ClienteFirestoreAdmin,
  type InstantaneaDeColeccion,
  type InstantaneaDeDocumento,
  type ReferenciaDeDocumento,
} from '../../../../src/infraestructura/movil/nube-firestore.ts';

interface RegistroDeDocumento extends ReferenciaDeDocumento {
  readonly ruta: string;
}

/** Doble mínimo de `ClienteFirestoreAdmin` para verificar la traducción del puerto `Nube` sin red. */
function firestoreDePrueba(inicial: Readonly<Record<string, Record<string, unknown>>> = {}) {
  const almacen = new Map<string, Record<string, unknown>>(Object.entries(inicial));
  let alCambiarGuardado: ((instantanea: InstantaneaDeColeccion) => void) | undefined;
  let alFallarGuardado: ((error: Error) => void) | undefined;
  const desuscribir = vi.fn();

  const leerInstantanea = (ruta: string): InstantaneaDeDocumento => {
    const campos = almacen.get(ruta);
    const id = ruta.slice(ruta.lastIndexOf('/') + 1);
    return { id, existe: campos !== undefined, leerCampos: () => (campos === undefined ? undefined : { ...campos }) };
  };

  const docsDe = (coleccion: string): InstantaneaDeColeccion => ({
    docs: [...almacen.keys()]
      .filter((ruta) => ruta.startsWith(`${coleccion}/`) && !ruta.slice(coleccion.length + 1).includes('/'))
      .map(leerInstantanea),
  });

  const db: ClienteFirestoreAdmin = {
    doc: (ruta): RegistroDeDocumento => ({ ruta, get: () => Promise.resolve(leerInstantanea(ruta)) }),
    collection: (coleccion) => ({
      get: () => Promise.resolve(docsDe(coleccion)),
      onSnapshot: (alCambiar, alFallar) => {
        alCambiarGuardado = alCambiar;
        alFallarGuardado = alFallar;
        return desuscribir;
      },
    }),
    batch: () => {
      const pendientes: (() => void)[] = [];
      return {
        set: (referencia, campos) => {
          const { ruta } = referencia as RegistroDeDocumento;
          pendientes.push(() => {
            almacen.set(ruta, campos);
          });
        },
        delete: (referencia) => {
          const { ruta } = referencia as RegistroDeDocumento;
          pendientes.push(() => {
            almacen.delete(ruta);
          });
        },
        commit: () => {
          for (const aplicar of pendientes) {
            aplicar();
          }
          return Promise.resolve();
        },
      };
    },
    runTransaction: (operacion) =>
      operacion({
        get: (referencia) => referencia.get(),
        update: (referencia, campos) => {
          const { ruta } = referencia as RegistroDeDocumento;
          const actual = almacen.get(ruta) ?? {};
          almacen.set(ruta, { ...actual, ...campos });
        },
      }),
  };

  return {
    db,
    almacen,
    desuscribir,
    emitirColeccion: (coleccion: string) => alCambiarGuardado?.(docsDe(coleccion)),
    emitirError: (error: Error) => alFallarGuardado?.(error),
  };
}

describe('rutaClaveDeServicio', () => {
  it('usa FIREBASE_SERVICIO si está definida, si no XDG_CONFIG_HOME y por defecto ~/.config', () => {
    expect(rutaClaveDeServicio({ FIREBASE_SERVICIO: '/tmp/clave.json' })).toBe('/tmp/clave.json');
    expect(rutaClaveDeServicio({ XDG_CONFIG_HOME: '/srv/config' })).toBe(
      path.join('/srv/config', 'aprendizaje-experto', 'firebase-servicio.json'),
    );
    expect(rutaClaveDeServicio({})).toContain(path.join('.config', 'aprendizaje-experto', 'firebase-servicio.json'));
  });
});

describe('crearNubeSobreFirestore', () => {
  it('lee, lista, escribe lotes con conversión de Uint8Array a Buffer y borra documentos', async () => {
    const doble = firestoreDePrueba({ 'usuarios/u/peticiones/p1': { estado: 'pendiente' } });
    const nube = crearNubeSobreFirestore(doble.db);

    expect(nube.conectada()).toBe(true);
    expect(await nube.leer('usuarios/u/peticiones/no-existe')).toBeUndefined();
    expect(await nube.leer('usuarios/u/peticiones/p1')).toEqual({
      ruta: 'usuarios/u/peticiones/p1',
      campos: { estado: 'pendiente' },
    });
    expect(await nube.listar('usuarios/u/peticiones')).toHaveLength(1);

    const bytes = new Uint8Array([1, 2, 3]);
    expect(await nube.escribir([])).toBe('confirmado');
    expect(
      await nube.escribir([
        { ruta: 'usuarios/u/peticiones/p1/trozos/0', campos: { bytes, ignorar: undefined } },
        { ruta: 'usuarios/u/peticiones/p1' },
      ]),
    ).toBe('confirmado');

    expect(doble.almacen.has('usuarios/u/peticiones/p1')).toBe(false);
    const trozo = doble.almacen.get('usuarios/u/peticiones/p1/trozos/0');
    expect(Buffer.isBuffer(trozo?.['bytes'])).toBe(true);
    expect('ignorar' in (trozo ?? {})).toBe(false);
  });

  it('reclama solo si el documento existe y está en el estado esperado', async () => {
    const doble = firestoreDePrueba({ 'usuarios/u/peticiones/p1': { estado: 'pendiente' } });
    const nube = crearNubeSobreFirestore(doble.db);

    expect(await nube.reclamar('usuarios/u/peticiones/otra', { de: 'pendiente', a: 'en_curso' })).toBe(false);
    expect(await nube.reclamar('usuarios/u/peticiones/p1', { de: 'en_curso', a: 'hecha' })).toBe(false);
    expect(await nube.reclamar('usuarios/u/peticiones/p1', { de: 'pendiente', a: 'en_curso' })).toBe(true);
    expect(doble.almacen.get('usuarios/u/peticiones/p1')?.['estado']).toBe('en_curso');
  });

  it('oye una colección con onSnapshot, reenvía errores y devuelve la función que cancela', () => {
    const doble = firestoreDePrueba({ 'usuarios/u/peticiones/p1': { estado: 'pendiente' } });
    const errores: Error[] = [];
    const nube = crearNubeSobreFirestore(doble.db, (error) => {
      errores.push(error);
    });
    const recibidos: unknown[] = [];

    const cancelar = nube.oir('usuarios/u/peticiones', (docs) => {
      recibidos.push(docs);
    });
    doble.emitirColeccion('usuarios/u/peticiones');
    doble.emitirError(new Error('red caída'));
    cancelar();

    expect(recibidos).toEqual([[{ ruta: 'usuarios/u/peticiones/p1', campos: { estado: 'pendiente' } }]]);
    expect(errores.map((e) => e.message)).toEqual(['red caída']);
    expect(doble.desuscribir).toHaveBeenCalledTimes(1);
  });
});
