import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { motivoBloqueoBash } from '../../scripts/arnes/comun/guardia.ts';
import type { ContextoGuardia } from '../../scripts/arnes/comun/guardia.ts';
import { directorioTemporal } from './temporal.ts';

// Las órdenes que cambian dependencias: pasan dentro de movil/ (la app del móvil, con su propio node_modules en
// cada carril) y se niegan fuera. Las de la raíz las sigue cubriendo guardia.test.ts.
const padre = directorioTemporal();
const pasos = path.join(padre, 'principal-pasos');
const contexto: ContextoGuardia = {
  principal: path.join(padre, 'principal'),
  carriles: [pasos],
  checkout: pasos,
  home: directorioTemporal(),
};

const SE_NIEGA = /comparten el node_modules/;

describe('motivoBloqueoBash: las dependencias de movil/', () => {
  it.each([
    'npm install --save-exact left-pad --prefix movil',
    'npm --prefix movil install left-pad',
    'npm install --prefix=movil left-pad',
    'npm install -D left-pad --prefix ./movil/',
    'npm ci --prefix movil',
    'npm --prefix movil ci --silent',
    'npm uninstall left-pad -C movil',
    'cd movil && npm install left-pad',
    'cd movil && npm ci',
    'cd ./movil/ && npm install --save-exact left-pad',
    'cd "movil" && npm ci 2>&1 | tail -5',
    'cd movil && git status && npm install left-pad',
    'cd movil && npm ci && npm install left-pad',
    'npm install left-pad --prefix movil && npm ci --prefix movil',
  ])('deja instalar dentro de movil/: %s', (comando) => {
    expect(motivoBloqueoBash(comando, contexto)).toBeUndefined();
  });

  it.each([
    'npm install left-pad',
    'npm ci',
    'npm install left-pad --prefix movil2',
    'npm install left-pad --prefix ../movil',
    'npm install left-pad --prefix movil/..',
    'npm install left-pad --prefix .',
    'npm --prefix .. ci',
    'npm install movil',
    'cd movil && npm install left-pad --prefix ..',
    'cd movil && cd .. && npm ci',
    'cd movil && npm ci && cd .. && npm ci',
    'cd movil && npm ci && cd - && npm install left-pad',
    'cd movil; npm ci',
    'cd movil || npm ci',
    'cd movil & npm ci',
    'cd movil && npm ci; npm ci',
    '(cd movil && npm ci); npm ci',
    '(cd movil && npm ci)',
    'cd movil2 && npm ci',
    'cd ../principal-otro/movil && npm ci',
    'cd movil && pushd .. && npm ci',
    'npm install left-pad --prefix movil && npm install right-pad',
    'npm install left-pad --prefix movil --prefix ..',
    'pnpm install --prefix movil',
    'cd movil && yarn add left-pad',
    'cd movil && pnpm dedupe',
  ])('sigue negándolas fuera de movil/: %s', (comando) => {
    expect(motivoBloqueoBash(comando, contexto)).toMatch(SE_NIEGA);
  });

  it('al negarlas, dice que dentro de movil/ sí se instalan', () => {
    expect(motivoBloqueoBash('npm install left-pad', contexto)).toMatch(/Solo dentro de movil\/ se instala/);
  });

  it.each([
    'npm --silent run ci',
    'npm --prefix movil run tipos',
    'cd movil && npm test',
    'npm run lint --prefix movil',
  ])('deja pasar las órdenes que no tocan dependencias: %s', (comando) => {
    expect(motivoBloqueoBash(comando, contexto)).toBeUndefined();
  });
});
