import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { LibreOffice } from '../../aplicacion/comun/puertos.ts';
import { MS_PLAZO_CONVERSION_LIBREOFFICE, MS_PLAZO_VERSION_LIBREOFFICE } from '../../dominio/comun/unidades.ts';

// LibreOffice instalado en el PC, como programa aparte (PANT, «Adaptadores»; MATE-1.2).

export interface OpcionesLibreOffice {
  /** El programa que se lanza; se busca en el `PATH`. Por defecto, `soffice`. */
  readonly ejecutable?: string;
  /** Lo que se espera a una conversión antes de cortarla y rechazar. Por defecto, 120 000 ms. */
  readonly plazoMs?: number;
}

const EJECUTABLE_POR_DEFECTO = 'soffice';
const NOMBRE_POR_DEFECTO = 'documento';

/** Cómo acabó de ejecutarse un programa. Se resuelve siempre: nunca rechaza, para que cada llamador decida. */
type Ejecucion =
  | { readonly tipo: 'salio'; readonly codigo: number | null }
  | { readonly tipo: 'plazo' }
  | { readonly tipo: 'no_lanzado'; readonly causa: Error };

/**
 * `instalado()` lanza `<ejecutable> --version` y da `true` si sale con código 0, y `false` si no se encuentra,
 * sale con otro código o tarda más de 10 s; nunca rechaza.
 *
 * `convertirAPdf(nombre, bytes)` crea una carpeta temporal, escribe ahí los bytes con el nombre base de `nombre`
 * (sin carpetas; si queda vacío, `documento`), y lanza `<ejecutable> --headless --convert-to pdf --outdir
 * <temporal> -env:UserInstallation=file://<temporal>/perfil <fichero>`, con su propio perfil para no chocar
 * con una ventana de LibreOffice que la persona tenga abierta. Devuelve los bytes del PDF que aparece junto al
 * fichero. Rechaza con un `Error` si el programa no está, sale con error, pasa el plazo (lo corta) o no deja
 * ningún PDF. Borra la carpeta temporal en todos los casos.
 */
export function crearLibreOfficeEnPc(opciones: OpcionesLibreOffice = {}): LibreOffice {
  const ejecutable = opciones.ejecutable ?? EJECUTABLE_POR_DEFECTO;
  const plazoMs = opciones.plazoMs ?? MS_PLAZO_CONVERSION_LIBREOFFICE;
  return {
    async instalado() {
      const ejecucion = await ejecutar(ejecutable, ['--version'], MS_PLAZO_VERSION_LIBREOFFICE);
      return ejecucion.tipo === 'salio' && ejecucion.codigo === 0;
    },
    async convertirAPdf(nombre, bytes) {
      const temporal = await mkdtemp(path.join(tmpdir(), 'libreoffice-'));
      try {
        return await convertirEnCarpeta({ ejecutable, plazoMs, temporal, nombre, bytes });
      } finally {
        // Se borra pase lo que pase: el documento de la persona no se queda en el disco.
        await rm(temporal, { recursive: true, force: true });
      }
    },
  };
}

interface Conversion {
  readonly ejecutable: string;
  readonly plazoMs: number;
  readonly temporal: string;
  readonly nombre: string;
  readonly bytes: Uint8Array;
}

/** Escribe el documento en la carpeta temporal, lanza la conversión y lee el PDF que deja al lado. */
async function convertirEnCarpeta(conversion: Conversion): Promise<Uint8Array> {
  const { temporal } = conversion;
  const nombreDelFichero = nombreBase(conversion.nombre);
  const fichero = path.join(temporal, nombreDelFichero);
  await writeFile(fichero, conversion.bytes);
  // Perfil propio dentro de la temporal: si no, LibreOffice reutiliza el de la persona y, con una ventana
  // abierta, el proceso nuevo solo avisa a la que ya está y sale sin convertir nada.
  const perfil = pathToFileURL(path.join(temporal, 'perfil')).href;
  const argumentos = [
    '--headless',
    '--convert-to',
    'pdf',
    '--outdir',
    temporal,
    `-env:UserInstallation=${perfil}`,
    fichero,
  ];
  const ejecucion = await ejecutar(conversion.ejecutable, argumentos, conversion.plazoMs);
  if (ejecucion.tipo === 'no_lanzado') {
    throw new Error('No se pudo lanzar LibreOffice: ¿está instalado?', { cause: ejecucion.causa });
  }
  if (ejecucion.tipo === 'plazo') throw new Error('LibreOffice tardó más del plazo y se cortó.');
  if (ejecucion.codigo !== 0) throw new Error(`LibreOffice terminó con error (código ${String(ejecucion.codigo)}).`);
  return leerPdf(temporal, nombreDelFichero);
}

/**
 * El nombre del fichero sin carpetas (con `/` o con `\`), para que no se pueda escribir fuera de la temporal.
 * Si no queda nada (vacío, `.` o `..`), `documento`.
 */
function nombreBase(nombre: string): string {
  const ultimo = nombre.replaceAll('\0', '').split(/[\\/]/).pop() ?? '';
  return ultimo === '' || ultimo === '.' || ultimo === '..' ? NOMBRE_POR_DEFECTO : ultimo;
}

/**
 * Los bytes del PDF que ha dejado LibreOffice. Se busca por la extensión y no por el nombre exacto, porque
 * LibreOffice decide cómo llamarlo (quita la extensión original). Rechaza si no hay ninguno.
 */
async function leerPdf(carpeta: string, entrada: string): Promise<Uint8Array> {
  const nombres = await readdir(carpeta);
  const pdf = nombres.find((nombre) => nombre !== entrada && nombre.toLowerCase().endsWith('.pdf'));
  if (pdf === undefined) throw new Error('LibreOffice terminó, pero no dejó ningún PDF.');
  return new Uint8Array(await readFile(path.join(carpeta, pdf)));
}

/**
 * Lanza el programa sin shell, sin entrada ni salida (no hacen falta y así no se llena ninguna tubería) y en su
 * propio grupo de procesos, para poder cortar también a los hijos que lance (`soffice` lanza `soffice.bin`).
 * Resuelve cuando el proceso se ha cerrado de verdad, también tras cortarlo por el plazo.
 */
function ejecutar(ejecutable: string, argumentos: readonly string[], plazoMs: number): Promise<Ejecucion> {
  return new Promise((resolver) => {
    const proceso = spawn(ejecutable, argumentos, { stdio: 'ignore', detached: true, windowsHide: true });
    let vencido = false;
    let resuelto = false;
    const resolverUnaVez = (ejecucion: Ejecucion): void => {
      if (resuelto) return;
      resuelto = true;
      clearTimeout(reloj);
      resolver(ejecucion);
    };
    const reloj = setTimeout(() => {
      vencido = true;
      cortar(proceso);
    }, plazoMs);
    proceso.once('error', (causa) => {
      resolverUnaVez({ tipo: 'no_lanzado', causa });
    });
    proceso.once('close', (codigo) => {
      resolverUnaVez(vencido ? { tipo: 'plazo' } : { tipo: 'salio', codigo });
    });
  });
}

/** Mata el grupo de procesos entero; si no se puede (por ejemplo, en Windows), solo al proceso. */
function cortar(proceso: ChildProcess): void {
  try {
    // Un pid negativo señala al grupo entero.
    if (proceso.pid !== undefined) process.kill(-proceso.pid, 'SIGKILL');
  } catch {
    proceso.kill('SIGKILL');
  }
}
