import { realpathSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RUTA_AJUSTES_LOCALES } from '../../scripts/arnes/comun/ajustes-locales.ts';
import {
  carpetaPrincipal,
  carrilesConRama,
  checkoutDeLaEntrada,
  checkoutDelRepositorio,
  checkoutsDelRepositorio,
  esArea,
  esNombreDeCarril,
  faseYAreaDelCheckout,
  leerNombreDeRama,
  nombreDeRama,
  nombreDelCarril,
  raizDelCheckout,
  rutaDeLaEntrada,
} from '../../scripts/arnes/comun/checkout.ts';
import {
  directorioTemporal,
  escribirFicheros,
  gitEn,
  repositorioConCommit,
  repositorioConWorktree,
} from './temporal.ts';

function conAjustes(env: Record<string, unknown>): string {
  const raiz = directorioTemporal();
  escribirFicheros(raiz, { [RUTA_AJUSTES_LOCALES]: JSON.stringify({ env }) });
  return raiz;
}

describe('esArea', () => {
  it('acepta prefijos de 2 a 6 mayúsculas y nada más', () => {
    expect(['MA', 'MATE', 'ABCDEF'].map(esArea)).toEqual([true, true, true]);
    expect(['', 'M', 'mate', 'ABCDEFG', 'MATE-1'].map(esArea)).toEqual([false, false, false, false, false]);
  });
});

describe('raizDelCheckout', () => {
  it('da la raíz desde un directorio, un fichero o una ruta que aún no existe', () => {
    const raiz = realpathSync(repositorioConCommit({ 'src/a.ts': '' }));
    expect(raizDelCheckout(raiz)).toBe(raiz);
    expect(raizDelCheckout(path.join(raiz, 'src/a.ts'))).toBe(raiz);
    expect(raizDelCheckout(path.join(raiz, 'src/nuevo/b.ts'))).toBe(raiz);
  });

  it('da undefined fuera de un repositorio', () => {
    expect(raizDelCheckout(directorioTemporal())).toBeUndefined();
  });
});

describe('checkoutDelRepositorio', () => {
  it('da el checkout de la ruta si es del mismo repositorio, también un worktree', () => {
    const { principal, worktree } = repositorioConWorktree(() => 'otro');
    expect(checkoutDelRepositorio(principal, path.join(principal, 'src'))).toBe(principal);
    expect(checkoutDelRepositorio(principal, path.join(worktree, 'src/a.ts'))).toBe(worktree);
    expect(checkoutDelRepositorio(worktree, principal)).toBe(principal);
  });

  it('da undefined en otro repositorio, como un clon del scratchpad, o fuera de uno', () => {
    const raiz = repositorioConCommit({ 'src/a.ts': '' });
    expect(checkoutDelRepositorio(raiz, repositorioConCommit({ 'src/a.ts': '' }))).toBeUndefined();
    expect(checkoutDelRepositorio(raiz, directorioTemporal())).toBeUndefined();
  });
});

describe('checkoutDeLaEntrada', () => {
  it('da el checkout del cwd de la entrada si es del repositorio y, si no, la raíz', () => {
    const { principal, worktree } = repositorioConWorktree(() => 'otro');
    expect(checkoutDeLaEntrada(principal, { cwd: path.join(worktree, 'src') })).toBe(worktree);
    expect(checkoutDeLaEntrada(principal, { cwd: repositorioConCommit({ 'src/a.ts': '' }) })).toBe(principal);
    expect(checkoutDeLaEntrada(principal, {})).toBe(principal);
  });
});

describe('rutaDeLaEntrada', () => {
  it('resuelve una ruta relativa contra el cwd de la entrada y, sin cwd, contra la raíz', () => {
    expect(rutaDeLaEntrada('/repo', { cwd: '/repo-pasos/src' }, 'a.ts')).toBe('/repo-pasos/src/a.ts');
    expect(rutaDeLaEntrada('/repo', {}, 'src/a.ts')).toBe('/repo/src/a.ts');
  });

  it('deja como está una ruta absoluta', () => {
    expect(rutaDeLaEntrada('/repo', { cwd: '/repo-pasos' }, '/otra/b.ts')).toBe('/otra/b.ts');
  });
});

describe('faseYAreaDelCheckout', () => {
  it('sin ajustes, la fase es impl y no hay área en curso', () => {
    expect(faseYAreaDelCheckout(directorioTemporal())).toEqual({ fase: 'impl', area: undefined });
  });

  it('lee la fase y el área de los ajustes locales del checkout', () => {
    expect(faseYAreaDelCheckout(conAjustes({ ARNES_FASE: 'aceptacion', ARNES_AREA: 'MATE' }))).toEqual({
      fase: 'aceptacion',
      area: 'MATE',
    });
    expect(faseYAreaDelCheckout(conAjustes({ ARNES_FASE: 'specs', ARNES_AREA: '' }))).toEqual({
      fase: 'specs',
      area: undefined,
    });
  });

  it('en un carril, la fase y el área salen del nombre de la rama, aunque los ajustes digan otra cosa', () => {
    const { principal, worktree } = repositorioConWorktree(() => 'pasos');
    gitEn(worktree, ['switch', '--quiet', '-c', 'aceptacion/MATE/pasos']);
    for (const raiz of [principal, worktree]) {
      escribirFicheros(raiz, {
        [RUTA_AJUSTES_LOCALES]: JSON.stringify({ env: { ARNES_FASE: 'specs', ARNES_AREA: 'DIAG' } }),
      });
    }
    expect(faseYAreaDelCheckout(worktree)).toEqual({ fase: 'aceptacion', area: 'MATE' });
    expect(faseYAreaDelCheckout(principal)).toEqual({ fase: 'specs', area: 'DIAG' });
  });

  it('en una rama que no sigue el formato, o con HEAD suelto, la fase y el área salen de los ajustes', () => {
    const { worktree } = repositorioConWorktree(() => 'pasos');
    escribirFicheros(worktree, {
      [RUTA_AJUSTES_LOCALES]: JSON.stringify({ env: { ARNES_FASE: 'specs', ARNES_AREA: 'DIAG' } }),
    });
    expect(faseYAreaDelCheckout(worktree)).toEqual({ fase: 'specs', area: 'DIAG' });
    gitEn(worktree, ['switch', '--quiet', '--detach']);
    expect(faseYAreaDelCheckout(worktree)).toEqual({ fase: 'specs', area: 'DIAG' });
  });

  it('se niega a una fase o un área no válidas', () => {
    expect(() => faseYAreaDelCheckout(conAjustes({ ARNES_FASE: 'libre' }))).toThrow(/ARNES_FASE="libre" no es válida/);
    expect(() => faseYAreaDelCheckout(conAjustes({ ARNES_FASE: 3 }))).toThrow(/no es válida/);
    expect(() => faseYAreaDelCheckout(conAjustes({ ARNES_AREA: 'mate' }))).toThrow(
      /ARNES_AREA="mate" no es un prefijo de área/,
    );
  });
});

describe('esNombreDeCarril', () => {
  it('acepta minúsculas, números y guiones, con cada tramo empezando por una letra, hasta 31', () => {
    expect(['pasos', 'mate-pasos', 'p2', 'a-b2-c', 'a'.repeat(31)].filter(esNombreDeCarril)).toHaveLength(5);
  });

  it('rechaza mayúsculas, tramos que empiezan por un número, guiones de más y nombres más largos', () => {
    const malos = ['', 'Pasos', 'pasos-2', '2pasos', '-pasos', 'pasos-', 'a--b', 'pa_sos', 'pa/sos', 'a'.repeat(32)];
    expect(malos.filter(esNombreDeCarril)).toEqual([]);
  });
});

describe('nombreDeRama y leerNombreDeRama', () => {
  it('la primera rama del carril no lleva número; las siguientes, «-2», «-3»…', () => {
    expect(nombreDeRama({ fase: 'impl', area: 'MATE', carril: 'pasos', numero: 1 })).toBe('impl/MATE/pasos');
    expect(nombreDeRama({ fase: 'specs', area: 'DIAG', carril: 'mate-pasos', numero: 12 })).toBe(
      'specs/DIAG/mate-pasos-12',
    );
  });

  it('leerNombreDeRama deshace nombreDeRama: el número del final no se confunde con el carril', () => {
    expect(leerNombreDeRama('impl/MATE/pasos')).toEqual({ fase: 'impl', area: 'MATE', carril: 'pasos', numero: 1 });
    expect(leerNombreDeRama('aceptacion/DIAG/mate-pasos-2')).toEqual({
      fase: 'aceptacion',
      area: 'DIAG',
      carril: 'mate-pasos',
      numero: 2,
    });
    expect(leerNombreDeRama('impl/MATE/pasos-10')?.numero).toBe(10);
  });

  it('da undefined si el nombre no sigue el formato', () => {
    const otros = [
      'main',
      'pasos',
      'impl/MATE',
      'otra/MATE/pasos',
      'impl/mate/pasos',
      'impl/MATEMAT/pasos',
      'impl/MATE/Pasos',
      'impl/MATE/pasos-1',
      'impl/MATE/pasos-02',
      'x/impl/MATE/pasos',
      'impl/MATE/pasos/x',
      `impl/MATE/${'a'.repeat(32)}`,
    ];
    expect(otros.filter((nombre) => leerNombreDeRama(nombre) !== undefined)).toEqual([]);
  });
});

describe('carpetaPrincipal', () => {
  it('da el directorio principal desde él mismo y desde un worktree', () => {
    const { principal, worktree } = repositorioConWorktree(() => 'otro');
    expect(carpetaPrincipal(principal)).toBe(principal);
    expect(carpetaPrincipal(worktree)).toBe(principal);
  });
});

describe('checkoutsDelRepositorio', () => {
  it('da la carpeta principal y los carriles, igual desde la carpeta principal que desde un carril', () => {
    const { principal, worktree } = repositorioConWorktree(() => 'otro');
    expect(checkoutsDelRepositorio(principal)).toEqual({ principal, carriles: [worktree] });
    expect(checkoutsDelRepositorio(worktree)).toEqual({ principal, carriles: [worktree] });
  });

  it('sin carriles, la lista de carriles está vacía', () => {
    const principal = realpathSync(repositorioConCommit({ 'src/a.ts': '' }));
    expect(checkoutsDelRepositorio(principal)).toEqual({ principal, carriles: [] });
  });

  it('lanza fuera de un repositorio', () => {
    expect(() => checkoutsDelRepositorio(directorioTemporal())).toThrow(/git worktree list ha fallado/);
  });
});

describe('carrilesConRama', () => {
  it('da cada carril con su rama, sin la carpeta principal', () => {
    const { principal, worktree } = repositorioConWorktree(() => 'otro');
    expect(carrilesConRama(principal)).toEqual([{ ruta: worktree, rama: 'carril' }]);
  });

  it('un carril en un HEAD suelto no tiene rama', () => {
    const { principal, worktree } = repositorioConWorktree(() => 'otro');
    gitEn(worktree, ['switch', '--quiet', '--detach']);
    expect(carrilesConRama(principal)).toEqual([{ ruta: worktree, rama: undefined }]);
  });
});

describe('nombreDelCarril', () => {
  it('no hay carril en el directorio principal', () => {
    const { principal } = repositorioConWorktree(() => 'otro');
    expect(nombreDelCarril(principal)).toBeUndefined();
  });

  it('en un worktree, es el nombre de su carpeta sin el prefijo del directorio principal', () => {
    const { worktree } = repositorioConWorktree((principal) => `${path.basename(principal)}-mate-pasos`);
    expect(nombreDelCarril(worktree)).toBe('mate-pasos');
  });

  it('sin el prefijo, es el nombre entero de la carpeta', () => {
    const { worktree } = repositorioConWorktree(() => 'otro');
    expect(nombreDelCarril(worktree)).toBe('otro');
  });
});
