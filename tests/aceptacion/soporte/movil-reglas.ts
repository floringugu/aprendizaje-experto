import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import type { RulesTestContext, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import type { DocumentoDeLaNube } from '../../../src/aplicacion/movil/nube.ts';
import { SUBCOLECCION_DE_TROZOS, UID_DEL_DUENO } from '../../../src/aplicacion/movil/rutas.ts';
import type { Mundo } from './mundo.ts';
import type { VistaDeLaNube } from './vista-de-la-nube.ts';

// Las reglas de seguridad de la nube (MOVI-1), probadas contra el emulador de Firestore con las reglas reales de
// `firebase/firestore.rules`. El escenario cambia la vista de la nube por la del emulador; quien «intenta» algo lo hace con el
// contexto de su cuenta y lo que la nube diga queda en la sesión para el «Entonces». Los preparativos y las comprobaciones
// del escenario (lo que dejó el servicio del PC) van con las reglas apagadas: el servicio del PC no pasa por ellas.

export type Firestore = ReturnType<RulesTestContext['firestore']>;

export const PROYECTO_DEL_EMULADOR = 'demo-movil';
export const UID_DE_OTRA_CUENTA = 'otro';
const RUTA_DE_LAS_REGLAS = new URL('../../../firebase/firestore.rules', import.meta.url);
const ANFITRION_POR_DEFECTO = '127.0.0.1:8080';

/** Con qué cuenta entra la app que intenta algo. */
export type Cuenta = 'dueno' | 'otra' | 'ninguna';

/** Lo que dijo la nube al último intento: `undefined` si lo dejó pasar, o el error con que lo rechazó. */
export interface Rechazo {
  readonly codigo: string;
  readonly mensaje: string;
}

export interface SesionDeLasReglas {
  readonly entorno: RulesTestEnvironment;
  /** `undefined` si aún no se ha intentado nada; `null` si el último intento salió bien. */
  ultimoIntento: Rechazo | null | undefined;
}

const sesiones = new WeakMap<Mundo, SesionDeLasReglas>();

function anfitrionDelEmulador(): { host: string; port: number } {
  const [host = '127.0.0.1', puerto = '8080'] = (process.env['FIRESTORE_EMULATOR_HOST'] ?? ANFITRION_POR_DEFECTO).split(
    ':',
  );
  return { host, port: Number(puerto) };
}

/** Arranca el entorno de pruebas con las reglas del repositorio; falla si el fichero de reglas aún no existe. */
export async function abrirLasReglas(actual: Mundo): Promise<SesionDeLasReglas> {
  const reglas = readFileSync(RUTA_DE_LAS_REGLAS, 'utf8');
  const entorno = await initializeTestEnvironment({
    projectId: PROYECTO_DEL_EMULADOR,
    firestore: { rules: reglas, ...anfitrionDelEmulador() },
  });
  await entorno.clearFirestore();
  const sesion: SesionDeLasReglas = { entorno, ultimoIntento: undefined };
  sesiones.set(actual, sesion);
  return sesion;
}

export function sesionDeLasReglas(actual: Mundo): SesionDeLasReglas {
  const sesion = sesiones.get(actual);
  if (sesion === undefined) {
    throw new Error('El emulador de las reglas no está abierto: falta la etiqueta @MOVI-1');
  }
  return sesion;
}

export async function cerrarLasReglas(actual: Mundo): Promise<void> {
  await sesiones.get(actual)?.entorno.cleanup();
  sesiones.delete(actual);
}

/** La base de datos como la ve una app que entró con esa cuenta (o con ninguna). */
export function baseDeDatosDe(entorno: RulesTestEnvironment, cuenta: Cuenta): Firestore {
  if (cuenta === 'ninguna') {
    return entorno.unauthenticatedContext().firestore();
  }
  return entorno.authenticatedContext(cuenta === 'dueno' ? UID_DEL_DUENO : UID_DE_OTRA_CUENTA).firestore();
}

async function sinReglas<T>(entorno: RulesTestEnvironment, hacer: (db: Firestore) => Promise<T>): Promise<T> {
  const salida: T[] = [];
  await entorno.withSecurityRulesDisabled(async (contexto) => {
    salida.push(await hacer(contexto.firestore()));
  });
  return salida[0] as T;
}

function comoDocumentos(
  documentos: readonly { readonly ref: { readonly path: string }; data(): Record<string, unknown> }[],
): readonly DocumentoDeLaNube[] {
  return documentos.map((documento) => ({ ruta: documento.ref.path, campos: documento.data() }));
}

/** La vista de la nube de los pasos sobre el emulador: sin reglas, como lo ve y lo deja el servicio del PC. */
export function vistaDelEmulador(entorno: RulesTestEnvironment): VistaDeLaNube {
  return {
    leer: (ruta) =>
      sinReglas(entorno, async (db) => {
        const documento = await db.doc(ruta).get();
        return documento.exists ? { ruta, campos: documento.data() ?? {} } : undefined;
      }),
    listar: (coleccion) =>
      sinReglas(entorno, async (db) => comoDocumentos((await db.collection(coleccion).get()).docs)),
    trozos: () =>
      sinReglas(entorno, async (db) => comoDocumentos((await db.collectionGroup(SUBCOLECCION_DE_TROZOS).get()).docs)),
    poner: (ruta, campos) =>
      sinReglas(entorno, async (db) => {
        await db.doc(ruta).set({ ...campos });
      }),
  };
}

/** Si el error es el rechazo de las reglas de seguridad (el que reconoce `assertFails`). */
export function esRechazoDeLasReglas(rechazo: Rechazo): boolean {
  return /permission[-_ ]denied/i.test(`${rechazo.codigo} ${rechazo.mensaje}`);
}

/** Hace el intento y apunta qué dijo la nube; no falla si la nube lo rechaza: el «Entonces» lo comprueba. */
export async function intentar(sesion: SesionDeLasReglas, hacer: () => Promise<unknown>): Promise<void> {
  try {
    await hacer();
    sesion.ultimoIntento = null;
  } catch (error) {
    const fallo = error as { code?: unknown; message?: unknown };
    const codigo = typeof fallo.code === 'string' ? fallo.code : '';
    const mensaje = typeof fallo.message === 'string' ? fallo.message : String(error);
    sesion.ultimoIntento = { codigo, mensaje };
  }
}
