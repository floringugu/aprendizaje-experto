// Los partes que guarda la orden «parte» (ordenes.ts), uno por fichero en partes/<sello>.json, dentro
// de la carpeta del orquestador: el último dice desde cuándo mira el siguiente y qué tickets estaban
// ya listos.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { selloDeFecha } from './estado.ts';

/** Un parte guardado en partes/<sello>.json. */
interface ParteGuardado {
  readonly fecha: string;
  /** Los tickets listos cuando se hizo, para saber cuáles han quedado listos después. */
  readonly listos: readonly string[];
  readonly texto: string;
}

function carpetaDePartes(carpeta: string): string {
  return path.join(carpeta, 'partes');
}

/** El último parte guardado; undefined si no hay ninguno o no se lee. */
export function ultimoParte(carpeta: string): ParteGuardado | undefined {
  const partes = carpetaDePartes(carpeta);
  if (!existsSync(partes)) return undefined;
  const [ultimo] = readdirSync(partes)
    .filter((nombre) => nombre.endsWith('.json'))
    .toSorted()
    .toReversed();
  if (ultimo === undefined) return undefined;
  try {
    return JSON.parse(readFileSync(path.join(partes, ultimo), 'utf8')) as ParteGuardado;
  } catch {
    return undefined;
  }
}

/** Guarda el parte en partes/, con el sello de su fecha. */
export function guardarElParte(carpeta: string, parte: ParteGuardado): void {
  const partes = carpetaDePartes(carpeta);
  mkdirSync(partes, { recursive: true });
  writeFileSync(
    path.join(partes, `${selloDeFecha(new Date(parte.fecha))}.json`),
    `${JSON.stringify(parte, undefined, 2)}\n`,
  );
}
