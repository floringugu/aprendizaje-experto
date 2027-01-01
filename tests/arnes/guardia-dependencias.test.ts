import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { motivoBloqueoBash } from '../../scripts/arnes/comun/guardia.ts';
import type { ContextoGuardia } from '../../scripts/arnes/comun/guardia.ts';
import { directorioTemporal } from './temporal.ts';

// Las órdenes que cambian dependencias: pasan dentro de movil/ (la app del móvil, con su propio node_modules en
// cada carril) y se niegan fuera. Las de la raíz las sigue cubriendo guardia.test.ts.
const padre = directorioTemporal();
const pasos = path.join(padre, 'principal-pasos');
const sinMovil = path.join(padre, 'principal-sin-movil');
const contexto: ContextoGuardia = {
  principal: path.join(padre, 'principal'),
  carriles: [pasos, sinMovil],
  checkout: pasos,
  home: directorioTemporal(),
};
// Un carril con movil/ vacío, antes del primer package.json: «cd movil» no basta, npm subiría al de la raíz.
const contextoSinMovil: ContextoGuardia = { ...contexto, checkout: sinMovil };
mkdirSync(path.join(pasos, 'movil'), { recursive: true });
writeFileSync(path.join(pasos, 'movil', 'package.json'), '{}');
mkdirSync(path.join(sinMovil, 'movil'), { recursive: true });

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
    `cd ${pasos}/movil && npm ci`,
    `cd ${pasos}/movil/ && npm ci`,
    `cd "${pasos}/movil" && npm ci`,
    `cd '${pasos}/movil/' && npm ci 2>&1 | tail -3`,
    `cd ${pasos}/movil && npm install left-pad`,
  ])('deja instalar tras un cd a la ruta absoluta de movil/ del checkout: %s', (comando) => {
    expect(motivoBloqueoBash(comando, contexto)).toBeUndefined();
  });

  it.each([
    `cd ${sinMovil}/movil && npm ci`,
    `cd ${pasos}/movil/../ && npm ci`,
    `cd ${pasos}/movil/.. && npm ci`,
    `cd ${pasos} && npm ci`,
    `cd ${pasos}/movil2 && npm ci`,
    `cd ${path.join(padre, 'principal')}/movil && npm ci`,
    `cd "${pasos}/movil && npm ci`,
    `cd ${pasos}/movil && (npm ci)`,
    `cd ${pasos}/movil && cd .. && npm ci`,
  ])('niega un cd a otra ruta absoluta o con subshell: %s', (comando) => {
    expect(motivoBloqueoBash(comando, contexto)).toMatch(SE_NIEGA);
  });

  it('dice qué órdenes pasan, también con --prefix y con la ruta absoluta', () => {
    const motivo = motivoBloqueoBash('npm install left-pad', contexto);
    expect(motivo).toMatch(/npm ci --prefix movil/);
    expect(motivo).toMatch(/ruta absoluta de movil\//);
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
    // El prefijo o el directorio no se ven en la orden: sustituciones, variables y órdenes dentro de otras.
    'echo --prefix movil $(npm ci)',
    'npm run x --prefix movil $(npm install y)',
    'npm exec --prefix movil -- npm ci',
    'cd movil && npm_config_prefix=.. npm install left-pad',
    'cd movil && export npm_config_prefix=.. && npm ci',
    'cd movil && NPM_CONFIG_PREFIX=.. npm ci',
    // Opciones con valor entre el gestor y la orden, alias y subórdenes que cambian dependencias.
    'npm --omit dev ci',
    'npm --tag x install left-pad',
    'npm --otp 123 install',
    'npm isntall left-pad',
    'npm inst left-pad',
    'npm r left-pad',
    'npm audit fix',
    'npm pkg set dependencies.x=1',
    'npm find-dupes',
    'pnpm import',
    'yarn',
    'yarn --frozen-lockfile',
    'npx -y npm@10 ci',
    'npm install left-pad # --prefix movil',
    'cd movil && npm install -g left-pad',
    'npm install --prefix movil --location=global left-pad',
    'cd movil && npm i -gD left-pad',
    'echo | cd movil && npm ci',
    'echo "; cd movil" && npm ci',
    'echo "&& cd movil" && npm ci',
    'git commit -m "x; cd movil" && npm ci',
    'npm --loglevel info ci',
    'npm --tag test install left-pad',
    'npm --cache list ci',
    'npm --otp 1 --tag x --cache y --loglevel silent ci',
    'cd movil && npm ci --prefi ..',
    'cd movil && npm ci --locati=global',
    'cd movil && npm config set prefix ..',
    'cd movil && builtin cd .. && npm ci',
    'cd movil && command cd .. && npm ci',
    'cd movil && FOO=1 cd .. && npm ci',
    'cd movil && eval cd .. && npm ci',
    'cd movil && env -C .. npm ci',
    "cd movil && bash -c 'cd .. && npm ci'",
    'cd movil && sh -c "cd .. && npm ci"',
    'npm --audit ci',
    'npm --fund install',
    'pnpm audit --fix',
    'make instalar',
    'make -s instalar',
    'cd movil && make instalar',
    'cd movil && echo "$(cd .. && npm ci)"',
    'cd movil && echo "`cd ..` && npm ci"',
    'npm it',
    'npm clean-install-test',
    'npm isntall-clean',
    'pnpm dislink',
    'yarn unplug left-pad',
    '"npm" ci',
  ])('sigue negándolas fuera de movil/: %s', (comando) => {
    expect(motivoBloqueoBash(comando, contexto)).toMatch(SE_NIEGA);
  });

  it.each(['cd movil && npm install left-pad', 'cd movil && npm ci'])(
    'niega «cd movil» mientras movil/ no tiene package.json: %s',
    (comando) => {
      expect(motivoBloqueoBash(comando, contextoSinMovil)).toMatch(SE_NIEGA);
    },
  );

  it('con --prefix movil deja instalar aunque movil/ aún no tenga package.json', () => {
    expect(motivoBloqueoBash('npm install --prefix movil left-pad', contextoSinMovil)).toBeUndefined();
  });

  it('al negarlas, dice que dentro de movil/ sí se instalan', () => {
    expect(motivoBloqueoBash('npm install left-pad', contexto)).toMatch(/Solo dentro de movil\/ se instala/);
  });

  it.each([
    'npm --silent run ci',
    'npm --prefix movil run tipos',
    'cd movil && npm test',
    'npm run lint --prefix movil',
    'npm install --prefix movil left-pad && git commit -m "feat(movil): add left-pad"',
    "cd movil && npm install left-pad && git commit -m 'fix #12, usa -g (x)'",
    'cd movil && npm install left-pad && git commit -m "fix #12, usa -g (x)"',
    'make orquestador-instalar',
    'npm view left-pad install',
    'npm exec --prefix movil -- tsc',
    'npm config get prefix',
    'pnpm dlx create-expo-app install',
    'yarn run tipos',
  ])('deja pasar las órdenes que no tocan dependencias: %s', (comando) => {
    expect(motivoBloqueoBash(comando, contexto)).toBeUndefined();
  });
});
