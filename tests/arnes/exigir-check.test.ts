import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  avisoDePushDeTickets,
  motivoDeBloqueo,
  motivoDeBloqueoDelImplementador,
  motivoDeBloqueoDeTickets,
  pasoQueFalla,
  pushDeTickets,
  subeAGitHub,
} from '../../scripts/arnes/comun/exigir-check.ts';
import type { Fallo } from '../../scripts/arnes/comun/exigir-check.ts';
import { RAMA_DE_ORIGEN, siguienteRama } from '../../scripts/arnes/comun/ramas.ts';
import { abrirWorktree, directorioDeWorktree } from '../../scripts/arnes/comun/worktrees.ts';
import { conTickets, PASOS, principal } from './carriles-de-prueba.ts';
import { commit, fusionarComoGitHub, gitBien } from './origen.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';
import { texto } from './tickets-de-prueba.ts';

const SALIDA_UNIDAD =
  'FAIL tests/unidad/a.test.ts\n✗ Falla el paso «unidad».\nmake: *** [Makefile:40: check] Error 1\n';

function fallo(cambios: Partial<Fallo> = {}): Fallo {
  return { objetivo: 'check', paso: 'unidad', salida: SALIDA_UNIDAD, ...cambios };
}

describe('subeAGitHub', () => {
  it.each([
    'git push -u origin HEAD',
    'git push',
    'git add -A && git commit -m x && git push',
    'gh pr create --fill',
    'gh  pr\tcreate --title x',
    // La puerta es textual: también comprueba si el comando solo nombra el push.
    'echo "git push"',
  ])('reconoce un comando que sube a GitHub: %s', (comando) => {
    expect(subeAGitHub(comando)).toBe(true);
  });

  it.each([
    'git status',
    'git commit -m "push the change"',
    'gh pr view',
    'gh pr checks --watch',
    'gh pr merge --auto --rebase',
    'git pushd',
    'npm run push',
    // Limitación conocida: con opciones entre git y push, se escapa (docs/plan.md §11).
    'git -C ../otro push',
  ])('deja pasar sin comprobar lo que no sube a GitHub: %s', (comando) => {
    expect(subeAGitHub(comando)).toBe(false);
  });
});

describe('pasoQueFalla', () => {
  it('lee el paso de la línea que imprime el Makefile', () => {
    expect(pasoQueFalla(SALIDA_UNIDAD)).toBe('unidad');
    expect(pasoQueFalla('…\n✗ Falla el paso «codigo-muerto».\n')).toBe('codigo-muerto');
  });

  it('devuelve «desconocido» si make falla antes de llegar a un paso', () => {
    expect(pasoQueFalla('make: *** No rule to make target')).toBe('desconocido');
  });
});

describe('motivoDeBloqueo', () => {
  it('dice que no puede subir a GitHub, pide arreglar la causa y añade la salida de make', () => {
    const motivo = motivoDeBloqueo(fallo());
    expect(motivo).toMatch(/^make check falla en el paso «unidad»: no puedes hacer git push ni gh pr create/);
    expect(motivo).toMatch(/Arregla la causa, no la comprobación/);
    expect(motivo).toContain('[DECISIÓN PENDIENTE]');
    expect(motivo).toMatch(/Últimas líneas de make check:\n\nFAIL tests\/unidad\/a\.test\.ts/);
  });

  it('recorta la salida de make a sus últimas 150 líneas', () => {
    const salida = Array.from({ length: 400 }, (_, indice) => `línea ${String(indice + 1)}`).join('\n');
    const motivo = motivoDeBloqueo(fallo({ salida }));
    expect(motivo).toMatch(/línea 251\n/);
    expect(motivo).not.toMatch(/línea 250\n/);
    expect(motivo.endsWith('línea 400')).toBe(true);
  });
});

describe('motivoDeBloqueoDelImplementador', () => {
  it('pide arreglar la causa en los ficheros del encargo y añade la salida de make', () => {
    const motivo = motivoDeBloqueoDelImplementador({ paso: 'unidad', salida: SALIDA_UNIDAD });
    expect(motivo).toMatch(/^make check-implementador falla en el paso «unidad»/);
    expect(motivo).toMatch(/Arregla la causa en los ficheros de tu encargo/);
    expect(motivo).toMatch(/Últimas líneas de make check-implementador:\n\nFAIL tests\/unidad\/a\.test\.ts/);
  });

  it('avisa de que es el único intento y pide el mecanismo del fallo antes de devolverlo en rojo', () => {
    const motivo = motivoDeBloqueoDelImplementador({ paso: 'unidad', salida: SALIDA_UNIDAD });
    expect(motivo).toMatch(/Es tu único intento/);
    expect(motivo).toMatch(/en una sola frase el mecanismo/);
    expect(motivo).toMatch(/devuelve el encargo en ROJO/);
  });
});

const RAMA_DEL_TICKET = 'impl/ARNES/pasos-2';

/**
 * La receta del PR de un ticket nuevo (CLAUDE.md, «Ticket nuevo»): la rama `rama` del carril, desde
 * origin/main y con los `ficheros` de su árbol de trabajo, sin tocar su rama ni su índice.
 */
function ramaDeTickets(carril: string, rama: string, ficheros: readonly string[]): void {
  const indice = path.join(directorioTemporal(), 'indice');
  const conIndice = (argumentos: readonly string[]): string =>
    execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...argumentos], {
      cwd: carril,
      encoding: 'utf8',
      env: { ...process.env, GIT_INDEX_FILE: indice },
    }).trim();
  gitBien(carril, ['fetch', '--quiet', 'origin', 'main']);
  conIndice(['read-tree', RAMA_DE_ORIGEN]);
  conIndice(['add', ...ficheros]);
  const nuevo = conIndice(['commit-tree', conIndice(['write-tree']), '-p', RAMA_DE_ORIGEN, '-m', 'docs: add a ticket']);
  gitBien(carril, ['branch', '-f', rama, nuevo]);
}

/**
 * El carril «pasos», abierto desde `raiz`, con trabajo a medias: un commit y un cambio sin commitear
 * en src/, y los `ficheros` escritos sin commitear.
 */
function carrilAMedias(raiz: string, ficheros: Readonly<Record<string, string>>): string {
  expect(abrirWorktree(raiz, PASOS).ok).toBe(true);
  const carril = directorioDeWorktree(raiz, PASOS.nombre);
  commit(carril, 'mitad', { 'src/b.ts': 'export const b = 1;\n' });
  escribirFicheros(carril, { 'src/b.ts': 'export const b = 2;\n', ...ficheros });
  return carril;
}

/** El carril a medias con la rama del PR del ticket nuevo «nuevo», hecha con la receta. */
function carrilConRamaDelTicket(): string {
  const carril = carrilAMedias(principal(), { 'docs/tickets/nuevo.md': texto() });
  ramaDeTickets(carril, RAMA_DEL_TICKET, ['docs/tickets/nuevo.md']);
  return carril;
}

describe('pushDeTickets', () => {
  // Uno para los it.each, que solo leen.
  let carril = '';
  beforeAll(() => {
    carril = carrilConRamaDelTicket();
  });

  it.each([
    `git push origin ${RAMA_DEL_TICKET}`,
    `git push -u origin ${RAMA_DEL_TICKET}`,
    `git  push --set-upstream\torigin ${RAMA_DEL_TICKET}`,
    `gh pr create --head ${RAMA_DEL_TICKET} --fill`,
    `gh pr create --fill -H ${RAMA_DEL_TICKET}`,
    `gh pr create --head=${RAMA_DEL_TICKET} --fill`,
  ])('deja subir el PR de un ticket nuevo hecho con la receta: %s', (comando) => {
    expect(pushDeTickets(carril, comando)).toEqual({ rama: RAMA_DEL_TICKET, problemas: [] });
  });

  it.each([
    // El carril, con su trabajo a medias.
    'git push -u origin HEAD',
    'gh pr create --fill',
    'git push origin impl/MATE/pasos',
    // Algo más que una sola orden de la receta, aunque nombre la rama del ticket.
    'git push',
    `git push upstream ${RAMA_DEL_TICKET}`,
    `git push origin ${RAMA_DEL_TICKET} impl/MATE/pasos`,
    `git push --force origin ${RAMA_DEL_TICKET}`,
    `git push origin ${RAMA_DEL_TICKET} --force`,
    'git push origin --all',
    `git push origin HEAD:refs/heads/${RAMA_DEL_TICKET}`,
    'git push origin $RAMA',
    `git push origin ${RAMA_DEL_TICKET} && git push -u origin HEAD`,
    `git push origin ${RAMA_DEL_TICKET}; git push -u origin HEAD`,
    `gh pr create --head ${RAMA_DEL_TICKET}\ngit push -u origin HEAD`,
    'gh pr create --head',
    'gh pr create --head --fill',
    `gh pr create --head ${RAMA_DEL_TICKET} --head impl/MATE/pasos`,
    `gh pr create --head ${RAMA_DEL_TICKET} --title "docs: add a ticket"`,
    `echo "git push origin ${RAMA_DEL_TICKET}"`,
    // Una rama que no existe.
    'git push origin impl/ARNES/no-existe',
  ])('lo demás pasa por la comprobación de la fase: %s', (comando) => {
    expect(pushDeTickets(carril, comando)).toBeUndefined();
  });

  it('la rama de la receta solo lleva el ticket, no el trabajo a medias del carril', () => {
    expect(gitBien(carril, ['diff', '--name-only', `${RAMA_DE_ORIGEN}...${RAMA_DEL_TICKET}`])).toBe(
      'docs/tickets/nuevo.md\n',
    );
    expect(gitBien(carril, ['status', '--porcelain'])).toBe(' M src/b.ts\n?? docs/\n');
  });

  it('una rama que además toca otra cosa, cambia un ticket que ya existe o no añade nada no es el PR de un ticket nuevo', () => {
    const conViejo = carrilAMedias(conTickets({ viejo: {} }), {
      'docs/tickets/nuevo.md': texto(),
      'docs/tickets/viejo.md': texto({ estado: 'hecho' }),
    });
    const push = `git push origin ${RAMA_DEL_TICKET}`;
    ramaDeTickets(conViejo, RAMA_DEL_TICKET, ['docs/tickets/nuevo.md', 'src/b.ts']);
    expect(pushDeTickets(conViejo, push)).toBeUndefined();
    ramaDeTickets(conViejo, RAMA_DEL_TICKET, ['docs/tickets/viejo.md']);
    expect(pushDeTickets(conViejo, push)).toBeUndefined();
    gitBien(conViejo, ['branch', '-f', RAMA_DEL_TICKET, RAMA_DE_ORIGEN]);
    expect(pushDeTickets(conViejo, push)).toBeUndefined();
  });

  it('da los problemas de los tickets de la rama, con las áreas cerradas de su config/alcance.json', () => {
    const tickets = {
      'docs/tickets/nuevo.md': texto({ depende: '[inexistente]' }),
      // Con DIAG abierta, mate-tras-diag depende de diag-cambio, que depende de mate-tras-diag: un ciclo.
      'docs/tickets/mate-tras-diag.md': texto({ depende: '[DIAG]' }),
      'docs/tickets/diag-cambio.md': texto({ fase: 'specs', area: 'DIAG', depende: '[mate-tras-diag]' }),
    };
    // DIAG está cerrada en origin/main y en la rama, aunque el carril la haya reabierto a medias.
    const aMedias = carrilAMedias(principal(), {
      ...tickets,
      'config/alcance.json': JSON.stringify({ areas_cerradas: [] }),
    });
    ramaDeTickets(aMedias, RAMA_DEL_TICKET, Object.keys(tickets));

    expect(pushDeTickets(aMedias, `git push origin ${RAMA_DEL_TICKET}`)?.problemas).toEqual([
      'docs/tickets/nuevo.md: depende de «inexistente», que no es un ticket de docs/tickets/.',
    ]);
  });

  it('cuando GitHub lo fusiona, make abrir abre el carril del ticket nuevo, sin el trabajo a medias en main', () => {
    const aMedias = carrilConRamaDelTicket();
    const raiz = gitBien(aMedias, ['rev-parse', '--path-format=absolute', '--git-common-dir']).trim();
    fusionarComoGitHub(aMedias, RAMA_DEL_TICKET);

    expect(abrirWorktree(path.dirname(raiz), { nombre: 'nuevo', fase: undefined, area: undefined }).ok).toBe(true);
    expect(gitBien(aMedias, ['ls-tree', '-r', '--name-only', RAMA_DE_ORIGEN])).not.toMatch(/src\/b\.ts/);
    // La rama siguiente del carril que lo escribió salta la del ticket: no chocan en origin.
    expect(siguienteRama(aMedias, { fase: 'impl', area: 'MATE', carril: PASOS.nombre })).toBe('impl/MATE/pasos-3');
  });
});

describe('avisoDePushDeTickets y motivoDeBloqueoDeTickets', () => {
  it('el aviso dice que sube sin la comprobación de la fase', () => {
    expect(avisoDePushDeTickets(RAMA_DEL_TICKET)).toBe(
      'impl/ARNES/pasos-2 solo añade tickets a origin/main, y están bien escritos: sube sin la comprobación ' +
        'de la fase (docs/plan.md §6, «El PR de un ticket nuevo»).',
    );
  });

  it('el motivo niega el push, remite a la receta y lista los problemas', () => {
    const motivo = motivoDeBloqueoDeTickets({ rama: RAMA_DEL_TICKET, problemas: ['Uno.', 'Dos.'] });
    expect(motivo).toMatch(/^impl\/ARNES\/pasos-2 solo añade tickets a origin\/main, pero no están bien escritos/);
    expect(motivo).toMatch(/no puedes hacer git push ni gh pr create hasta que lo estén/);
    expect(motivo).toMatch(/vuelve a crear la rama con la receta \(CLAUDE\.md, «Ticket nuevo»\)/);
    expect(motivo.endsWith('\n\nUno.\nDos.')).toBe(true);
  });
});
