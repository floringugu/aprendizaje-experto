// El diario del orquestador (docs/plan.md §6, «El orquestador»): diario.jsonl en su carpeta de estado,
// ~/.local/state/orquestador/ (o $XDG_STATE_HOME/orquestador/), una línea JSON por anotación. Anota
// cuándo arranca y se para, cada sesión que lanza (con la ruta de su stream, el modelo y la cuenta) y
// lo que decide al terminar cada una, y cada preparación de una duda (orquestador/dudas.ts). El parte
// (orquestador/parte.ts) lo lee: el registro de paradas de un carril desaparece cuando el carril se
// retira, así que lo que pasó solo queda aquí y en GitHub.
import { homedir } from 'node:os';
import path from 'node:path';
import type { Accion } from '../orquestador/reglas-de-parada.ts';
import { anotarLinea, leerLineas } from './jsonl.ts';

/** Donde el orquestador deja su estado, el diario, la cola del dueño y los streams de las sesiones. */
export function carpetaDelOrquestador(entorno: NodeJS.ProcessEnv = process.env): string {
  const estado = entorno['XDG_STATE_HOME'];
  const base = estado === undefined || estado === '' ? path.join(homedir(), '.local', 'state') : estado;
  return path.join(base, 'orquestador');
}

interface Momento {
  /** Fecha y hora ISO 8601. */
  readonly fecha: string;
}

/** Lo que el orquestador anota. */
export type Suceso =
  | { readonly tipo: 'inicio' }
  | {
      readonly tipo: 'sesion';
      readonly ticket: string;
      readonly stream: string;
      readonly reanudada: boolean;
      readonly modelo: string;
      readonly cuenta: string;
    }
  | { readonly tipo: 'decision'; readonly ticket: string; readonly accion: Accion }
  /** Un «claude -p» que prepara una duda para la cola; su salida, en `stream`. */
  | { readonly tipo: 'preparacion'; readonly ticket: string; readonly stream: string; readonly cuenta: string }
  /** Algo que el dueño tiene que saber del ticket, como un carril hecho que no se pudo retirar. */
  | { readonly tipo: 'aviso'; readonly ticket: string; readonly texto: string }
  | { readonly tipo: 'fin'; readonly motivo: string };

export type Anotacion = Momento & Suceso;

function rutaDelDiario(carpeta: string): string {
  return path.join(carpeta, 'diario.jsonl');
}

/** Anota el suceso con la fecha y la hora de ahora en el diario de la carpeta del orquestador. */
export function anotarEnElDiario(carpeta: string, suceso: Suceso): void {
  anotarLinea(rutaDelDiario(carpeta), { fecha: new Date().toISOString(), ...suceso });
}

export function leerDiario(carpeta: string): Anotacion[] {
  return leerLineas(rutaDelDiario(carpeta), esAnotacion);
}

function esAnotacion(valor: unknown): valor is Anotacion {
  if (typeof valor !== 'object' || valor === null) return false;
  const { fecha, tipo } = valor as Record<string, unknown>;
  return typeof fecha === 'string' && typeof tipo === 'string';
}
