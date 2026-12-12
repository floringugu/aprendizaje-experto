// Lo que comparten las marchas de los tickets (marcha.ts) y la preparación de sus dudas (dudas.ts)
// mientras el orquestador está en marcha. Va aparte para que esos dos módulos no se importen en ciclo.
import type { ChildProcess } from 'node:child_process';
import { anotarEnElDiario } from '../comun/diario-noche.ts';
import type { Suceso } from '../comun/diario-noche.ts';
import type { Almacen } from './estado.ts';

export interface Contexto {
  readonly principal: string;
  readonly almacen: Almacen;
  /** Las cuentas de los hijos con su token, en orden. */
  readonly tokens: ReadonlyMap<string, string>;
  /** Los «claude» en marcha, para pararlos si la batería se agota. */
  readonly procesos: Set<ChildProcess>;
  /** ¿Pide la batería parar las sesiones? */
  readonly hayQueParar: () => boolean;
  readonly decir: (texto: string) => void;
}

/** Anota el suceso en el diario de la carpeta del orquestador. */
export function anotar(contexto: Contexto, suceso: Suceso): void {
  anotarEnElDiario(contexto.almacen.carpeta, suceso);
}
