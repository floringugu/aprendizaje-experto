import { spawnSync } from 'node:child_process';
import path from 'node:path';

/** El proyecto con que se abre el emulador: el que usan los pasos de MOVI-1 (tests/aceptacion/soporte/movil-reglas.ts). */
const PROYECTO_DEL_EMULADOR = 'demo-movil';

/** Las órdenes que lanza ejecutarConEmulador; los tests ponen órdenes falsas. */
export interface OrdenesDelEmulador {
  /** La orden que dice la versión de Java. */
  readonly java: string;
  /** La orden de firebase-tools; por defecto, la de node_modules/.bin del checkout. */
  readonly firebase: string;
}

export interface ResultadoConEmulador {
  /** 0 si el paso pasa; si no, el código con que acabó. */
  readonly codigo: number;
  /** Qué decir al dueño o a la conversación; vacío si el paso ya lo dijo todo. */
  readonly mensaje: string;
}

const MENSAJE_SIN_JAVA =
  'Falta Java: el emulador de Firestore lo necesita para los escenarios de las reglas de seguridad (MOVI-1). ' +
  'Instala Java 21 o posterior (lo pide firebase-tools) y que `java -version` funcione; en la CI lo instala actions/setup-java.';

function hayJava(java: string): boolean {
  const version = spawnSync(java, ['-version'], { stdio: 'ignore' });
  return version.error === undefined && version.status === 0;
}

/**
 * Los pasos de make check que usan el emulador de Firestore (aceptacion, aceptacion-area y estado-aceptacion): ejecuta
 * en `raiz` el script `paso` del package.json dentro de `firebase emulators:exec --only firestore`, que fija
 * FIRESTORE_EMULATOR_HOST para el paso y apaga el emulador al acabar. Sin Java, dice qué falta en vez de colgarse.
 */
export function ejecutarConEmulador(
  raiz: string,
  paso: string,
  ordenes: Partial<OrdenesDelEmulador> = {},
): ResultadoConEmulador {
  const { java = 'java', firebase = path.join(raiz, 'node_modules', '.bin', 'firebase') } = ordenes;
  if (!hayJava(java)) return { codigo: 1, mensaje: MENSAJE_SIN_JAVA };
  const argumentos = [
    'emulators:exec',
    '--only',
    'firestore',
    '--project',
    PROYECTO_DEL_EMULADOR,
    `npm run --silent ${paso}`,
  ];
  const ejecucion = spawnSync(firebase, argumentos, { cwd: raiz, stdio: 'inherit' });
  if (ejecucion.error !== undefined) {
    return { codigo: 1, mensaje: `No se pudo lanzar firebase-tools (${firebase}): ${ejecucion.error.message}` };
  }
  return { codigo: ejecucion.status ?? 1, mensaje: '' };
}
