import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { abrirWorktree, directorioDeWorktree } from '../../scripts/arnes/comun/worktrees.ts';
import { abrirAlmacen } from '../../scripts/arnes/orquestador/estado.ts';
import { peticionConElEstado } from '../../scripts/arnes/orquestador/estado-del-relevo.ts';
import type { Contexto } from '../../scripts/arnes/orquestador/contexto.ts';
import { aplicar, argumentosDeLaSesion, PETICION } from '../../scripts/arnes/orquestador/marcha.ts';
import { PASOS, principal } from './carriles-de-prueba.ts';
import { propio } from './orquestador-de-prueba.ts';
import { commit } from './origen.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

const OPCIONES = ['--effort', 'high', '--permission-mode', 'auto'];

function contextoCon(principalDeLaPrueba: string): Contexto {
  const almacen = abrirAlmacen(directorioTemporal(), true);
  almacen.cambiar((estado) => ({ ...estado, tickets: [propio('pasos')] }));
  return {
    principal: principalDeLaPrueba,
    almacen,
    tokens: new Map(),
    procesos: new Set(),
    hayQueParar: () => false,
    decir: () => undefined,
  };
}

describe('tras un relevo, la petición lleva la nota y el estado del carril', () => {
  const pr = { numero: 7, estado: 'abierto', ci: 'rojo', rojas: ['check'], fusionAutomatica: true } as const;

  it('el estado lleva la nota, los commits, el git status --short y el estado del PR', () => {
    const texto = peticionConElEstado({
      nota: '## Hecho\nlo A\n',
      commits: 'abc123 feat: A\n',
      cambios: ' M x.ts\n',
      pr,
    });
    for (const parte of [
      '## Hecho\nlo A',
      'abc123 feat: A',
      ' M x.ts',
      '#7, abierto, CI en rojo (check), con la fusión automática',
    ])
      expect(texto).toContain(parte);
  });

  it('sin commits, sin cambios y sin PR lo dice', () => {
    const texto = peticionConElEstado({ nota: 'n', commits: '', cambios: '', pr: undefined });
    expect(texto).toContain('(ninguno)');
    expect(texto).toContain('(limpio)');
    expect(texto).toContain('sin PR todavía');
  });

  it('una nueva con estado añade el estado a la petición de siempre', () => {
    const [, peticion] = argumentosDeLaSesion({ tipo: 'nueva', estado: 'EL ESTADO' }, undefined, 'sonnet');
    expect(peticion).toBe(`${PETICION}\n\nEL ESTADO`);
  });

  it('«sesion-nueva» con nota en el carril lleva la nota y los commits; sin nota, la petición es la de siempre', async () => {
    const raiz = principal();
    expect(abrirWorktree(raiz, PASOS).ok).toBe(true);
    const carril = directorioDeWorktree(raiz, PASOS.nombre);
    commit(carril, 'mi commit del carril', { 'a.txt': 'a\n' });
    const contexto = contextoCon(raiz);
    const accion = { tipo: 'sesion-nueva' } as const;
    const sin = await aplicar(contexto, { id: 'pasos', cuenta: 'oauth-token', accion, avanzo: true });
    expect(sin).toEqual({ tipo: 'nueva', estado: undefined });
    mkdirSync(`${carril}/reports`, { recursive: true });
    writeFileSync(`${carril}/reports/relevo.md`, '## Hecho\nla nota de prueba\n');
    escribirFicheros(carril, { 'nuevo.txt': 'x\n' });
    const con = await aplicar(contexto, { id: 'pasos', cuenta: 'oauth-token', accion, avanzo: true });
    const estado = con?.tipo === 'nueva' ? (con.estado ?? '') : '';
    expect(estado).toContain('la nota de prueba');
    expect(estado).toContain('mi commit del carril');
    expect(estado).toContain('?? nuevo.txt');
    expect(estado).toContain('PR');
  });

  it('reanudar por una respuesta del dueño no cambia', () => {
    const frase = 'El dueño ha respondido';
    expect(argumentosDeLaSesion({ tipo: 'reanudar', frase }, 'abc', 'sonnet')).toEqual([
      '-p',
      frase,
      '--resume',
      'abc',
      '--model',
      'sonnet',
      ...OPCIONES,
    ]);
  });
});
