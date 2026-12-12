import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

/** Los scripts del package.json de movil/ que pasa make check. */
export const SCRIPTS_DE_MOVIL = ['tipos', 'test'] as const;
export type ScriptDeMovil = (typeof SCRIPTS_DE_MOVIL)[number];

export interface ResultadoEnMovil {
  /** 0 si el paso pasa o se salta; si no, el código con que acabó. */
  readonly codigo: number;
  /** Qué decir al dueño o a la conversación; vacío si el script de movil/ ya lo dijo todo. */
  readonly mensaje: string;
}

/**
 * Los pasos de make check para la app del móvil: ejecuta en movil/ su script de package.json, «tipos» o «test».
 * movil/ tiene su propio package.json y su propio node_modules en cada carril, así que el paso se salta si movil/
 * no tiene package.json (aún no hay app) y falla, diciendo cómo, si tiene package.json pero no node_modules. Si
 * el package.json no tiene el script, también se salta.
 */
export function ejecutarEnMovil(raiz: string, script: ScriptDeMovil): ResultadoEnMovil {
  const movil = path.join(raiz, 'movil');
  if (!existsSync(path.join(movil, 'package.json'))) return { codigo: 0, mensaje: 'Sin movil/package.json: se salta.' };
  if (!existsSync(path.join(movil, 'node_modules'))) {
    return {
      codigo: 1,
      mensaje:
        'movil/ no tiene node_modules: cada carril instala el suyo, con npm ci --prefix movil ' +
        '(la guardia solo deja instalar dentro de movil/).',
    };
  }
  const resultado = spawnSync('npm', ['--prefix', movil, 'run', '--silent', '--if-present', script], {
    stdio: 'inherit',
  });
  return { codigo: resultado.status ?? 1, mensaje: '' };
}
