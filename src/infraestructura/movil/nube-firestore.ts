import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore, type DocumentSnapshot, type Firestore } from 'firebase-admin/firestore';
import type { CambioEnLaNube, DocumentoDeLaNube, Nube } from '../../aplicacion/movil/nube.ts';

// Adaptador de Firestore con `firebase-admin` para el servicio del PC (MOVI-2): abre la conexión saliente con la cuenta de
// servicio, sin escuchar en ningún puerto, y traduce el puerto `Nube` a lecturas, lotes atómicos, transacciones y `onSnapshot`.

/** Subconjunto mínimo de un documento de Firestore que usa el adaptador (facilita probarlo sin red). */
export interface InstantaneaDeDocumento {
  readonly id: string;
  readonly existe: boolean;
  leerCampos(): Record<string, unknown> | undefined;
}

export interface InstantaneaDeColeccion {
  readonly docs: readonly InstantaneaDeDocumento[];
}

export interface ReferenciaDeDocumento {
  get(): Promise<InstantaneaDeDocumento>;
}

interface ReferenciaDeColeccion {
  get(): Promise<InstantaneaDeColeccion>;
  onSnapshot(alCambiar: (instantanea: InstantaneaDeColeccion) => void, alFallar?: (error: Error) => void): () => void;
}

interface LoteDeFirestore {
  set(referencia: ReferenciaDeDocumento, campos: Record<string, unknown>): unknown;
  delete(referencia: ReferenciaDeDocumento): unknown;
  commit(): Promise<unknown>;
}

interface TransaccionDeFirestore {
  get(referencia: ReferenciaDeDocumento): Promise<InstantaneaDeDocumento>;
  update(referencia: ReferenciaDeDocumento, campos: Record<string, unknown>): unknown;
}

export interface ClienteFirestoreAdmin {
  doc(ruta: string): ReferenciaDeDocumento;
  collection(ruta: string): ReferenciaDeColeccion;
  batch(): LoteDeFirestore;
  runTransaction<T>(operacion: (transaccion: TransaccionDeFirestore) => Promise<T>): Promise<T>;
}

/**
 * Ruta de la clave de la cuenta de servicio: `FIREBASE_SERVICIO`, o `$XDG_CONFIG_HOME/aprendizaje-experto/firebase-servicio.json`,
 * o `~/.config/aprendizaje-experto/firebase-servicio.json`. Vive siempre fuera del repositorio.
 */
export function rutaClaveDeServicio(entorno: NodeJS.ProcessEnv): string {
  const indicada = entorno['FIREBASE_SERVICIO'];
  if (indicada !== undefined && indicada !== '') {
    return path.resolve(indicada);
  }
  const base = entorno['XDG_CONFIG_HOME'] ?? path.join(homedir(), '.config');
  return path.join(base, 'aprendizaje-experto', 'firebase-servicio.json');
}

/** Convierte los valores para Firestore: `Uint8Array` pasa a `Buffer` (el tipo binario nativo del SDK de Admin). */
function prepararValor(valor: unknown): unknown {
  if (valor instanceof Uint8Array && !Buffer.isBuffer(valor)) {
    return Buffer.from(valor);
  }
  if (Array.isArray(valor)) {
    return valor.map(prepararValor);
  }
  if (valor !== null && typeof valor === 'object') {
    return prepararCampos(valor as Readonly<Record<string, unknown>>);
  }
  return valor;
}

function prepararCampos(campos: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const salida: Record<string, unknown> = {};
  for (const [clave, valor] of Object.entries(campos)) {
    if (valor !== undefined) {
      salida[clave] = prepararValor(valor);
    }
  }
  return salida;
}

function documentosDe(coleccion: string, instantanea: InstantaneaDeColeccion): readonly DocumentoDeLaNube[] {
  return instantanea.docs.map((doc) => ({
    ruta: `${coleccion}/${doc.id}`,
    campos: doc.leerCampos() ?? {},
  }));
}

async function escribirLote(db: ClienteFirestoreAdmin, cambios: readonly CambioEnLaNube[]): Promise<'confirmado'> {
  if (cambios.length === 0) {
    return 'confirmado';
  }
  const lote = db.batch();
  for (const cambio of cambios) {
    const referencia = db.doc(cambio.ruta);
    if (cambio.campos === undefined) {
      lote.delete(referencia);
    } else {
      lote.set(referencia, prepararCampos(cambio.campos));
    }
  }
  await lote.commit();
  return 'confirmado';
}

async function reclamarDocumento(
  db: ClienteFirestoreAdmin,
  ruta: string,
  estado: { readonly de: string; readonly a: string },
): Promise<boolean> {
  return await db.runTransaction(async (transaccion) => {
    const referencia = db.doc(ruta);
    const instantanea = await transaccion.get(referencia);
    if (!instantanea.existe || instantanea.leerCampos()?.['estado'] !== estado.de) {
      return false;
    }
    transaccion.update(referencia, { estado: estado.a });
    return true;
  });
}

/** Construye el puerto `Nube` sobre una instancia de Firestore Admin. */
export function crearNubeSobreFirestore(
  db: ClienteFirestoreAdmin,
  alErrorDeSuscripcion?: (error: Error) => void,
): Nube {
  return {
    conectada: () => true,
    async leer(ruta) {
      const instantanea = await db.doc(ruta).get();
      return instantanea.existe ? { ruta, campos: instantanea.leerCampos() ?? {} } : undefined;
    },
    async listar(coleccion) {
      return documentosDe(coleccion, await db.collection(coleccion).get());
    },
    escribir: (cambios) => escribirLote(db, cambios),
    reclamar: (ruta, estado) => reclamarDocumento(db, ruta, estado),
    oir(coleccion, oyente) {
      return db.collection(coleccion).onSnapshot(
        (instantanea) => {
          oyente(documentosDe(coleccion, instantanea));
        },
        (error) => {
          alErrorDeSuscripcion?.(error);
        },
      );
    },
  };
}

function envolverInstantanea(snap: DocumentSnapshot): InstantaneaDeDocumento {
  return { id: snap.id, existe: snap.exists, leerCampos: () => snap.data() };
}

function envolverFirestore(firestore: Firestore): ClienteFirestoreAdmin {
  const referencias = new WeakMap<ReferenciaDeDocumento, ReturnType<Firestore['doc']>>();
  const refReal = (referencia: ReferenciaDeDocumento): ReturnType<Firestore['doc']> => {
    const real = referencias.get(referencia);
    if (real === undefined) {
      throw new Error('Referencia de Firestore desconocida');
    }
    return real;
  };
  return {
    doc(ruta) {
      const real = firestore.doc(ruta);
      const envuelta: ReferenciaDeDocumento = { get: async () => envolverInstantanea(await real.get()) };
      referencias.set(envuelta, real);
      return envuelta;
    },
    collection: (ruta) => ({
      get: async () => ({ docs: (await firestore.collection(ruta).get()).docs.map(envolverInstantanea) }),
      onSnapshot: (alCambiar, alFallar) =>
        firestore.collection(ruta).onSnapshot((snap) => {
          alCambiar({ docs: snap.docs.map(envolverInstantanea) });
        }, alFallar),
    }),
    batch() {
      const real = firestore.batch();
      return {
        set: (referencia, campos) => real.set(refReal(referencia), campos),
        delete: (referencia) => real.delete(refReal(referencia)),
        commit: () => real.commit(),
      };
    },
    runTransaction: (operacion) =>
      firestore.runTransaction((tx) =>
        operacion({
          get: async (referencia) => envolverInstantanea(await tx.get(refReal(referencia))),
          update: (referencia, campos) => tx.update(refReal(referencia), campos),
        }),
      ),
  };
}

/** Abre la conexión con Firestore usando la clave JSON de la cuenta de servicio. */
export function abrirNubeDeFirestore(rutaClave: string, alErrorDeSuscripcion?: (error: Error) => void): Nube {
  const cuenta = JSON.parse(readFileSync(rutaClave, 'utf8')) as ServiceAccount;
  const nombreApp = `servicio-movil:${rutaClave}`;
  const existente = getApps().find((app) => app.name === nombreApp);
  const app = existente ?? initializeApp({ credential: cert(cuenta) }, nombreApp);
  return crearNubeSobreFirestore(envolverFirestore(getFirestore(app)), alErrorDeSuscripcion);
}
