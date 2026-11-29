// Directorios temporales para los tests del arnés que necesitan ficheros reales.
// Cuelgan todos de un directorio «arnes-test-*» por fichero de tests, que borra borrarDirectoriosTemporales
// al acabar el fichero (borrar-temporales.ts, en setupFiles de vitest.config.ts). Lo que un script cree al
// lado de uno de ellos, como el carril «<principal>-<carril>», cae también dentro y se borra con él.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let padre: string | undefined;

/** Un directorio vacío nuevo, dentro del directorio del fichero de tests en curso. */
export function directorioTemporal(): string {
  padre ??= mkdtempSync(path.join(os.tmpdir(), 'arnes-test-'));
  return mkdtempSync(path.join(padre, 'd-'));
}

/** Borra el directorio del fichero de tests en curso, con todo lo que tiene. El siguiente directorioTemporal crea otro. */
export function borrarDirectoriosTemporales(): void {
  if (padre === undefined) return;
  rmSync(padre, { recursive: true, force: true });
  padre = undefined;
}

/** Crea los ficheros (ruta relativa → contenido) dentro de la raíz, con sus directorios. */
export function escribirFicheros(raiz: string, ficheros: Readonly<Record<string, string>>): void {
  for (const [ruta, contenido] of Object.entries(ficheros)) {
    const absoluta = path.join(raiz, ruta);
    mkdirSync(path.dirname(absoluta), { recursive: true });
    writeFileSync(absoluta, contenido);
  }
}

/** Los ficheros de config/ que cierran las áreas `cerradas` y dejan en rojo los escenarios `enRojo` (comun/alcance.ts). */
export function ficherosDeAlcance(cerradas: readonly string[], enRojo: readonly string[] = []): Record<string, string> {
  const rutas = [...cerradas.map((area) => `config/cerradas/${area}`), ...enRojo.map((id) => `config/en-rojo/${id}`)];
  return Object.fromEntries(rutas.map((ruta) => [ruta, '']));
}

export function gitEn(raiz: string, argumentos: readonly string[]): void {
  // La identidad va en la llamada: la máquina que pasa los tests puede no tener una configurada.
  spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...argumentos], { cwd: raiz });
}

/** Repositorio temporal con un primer commit de esos ficheros (ruta relativa → contenido). */
export function repositorioConCommit(ficheros: Readonly<Record<string, string>>): string {
  const raiz = directorioTemporal();
  gitEn(raiz, ['init', '--quiet']);
  escribirFicheros(raiz, ficheros);
  gitEn(raiz, ['add', '-A']);
  gitEn(raiz, ['commit', '--quiet', '-m', 'inicial']);
  return raiz;
}

/** Repositorio con un worktree en la carpeta `carpeta` (dentro de otro directorio temporal). */
export function repositorioConWorktree(carpeta: (principal: string) => string): {
  principal: string;
  worktree: string;
} {
  const principal = realpathSync(repositorioConCommit({ 'src/a.ts': '' }));
  const worktree = path.join(realpathSync(directorioTemporal()), carpeta(principal));
  gitEn(principal, ['worktree', 'add', '--quiet', '-b', 'carril', worktree]);
  return { principal, worktree };
}
