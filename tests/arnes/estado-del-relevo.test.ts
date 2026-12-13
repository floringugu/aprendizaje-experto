import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { abrirWorktree, directorioDeWorktree } from '../../scripts/arnes/comun/worktrees.ts';
import {
  estadoTrasElRelevo,
  salidaRecortada,
  textoDelEstado,
} from '../../scripts/arnes/orquestador/estado-del-relevo.ts';
import { PASOS, principal } from './carriles-de-prueba.ts';
import { commit } from './origen.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

describe('tras un relevo, la petición lleva la nota y el estado del carril', () => {
  const pr = { numero: 7, estado: 'abierto', ci: 'rojo', rojas: ['check'], fusionAutomatica: true } as const;

  it('el estado lleva la nota, los commits, el git status --short y el estado del PR', () => {
    const texto = textoDelEstado({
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
    const texto = textoDelEstado({ nota: 'n', commits: '', cambios: '', pr: undefined });
    expect(texto).toContain('(ninguno)');
    expect(texto).toContain('(limpio)');
    expect(texto).toContain('sin PR todavía, o gh no pudo leerlo');
  });

  it.each([
    [{ ...pr, ci: 'verde', rojas: [], fusionAutomatica: false }, '#7, abierto, CI en verde, sin la fusión automática.'],
    [{ ...pr, ci: 'pendiente', rojas: [] }, 'CI sin terminar, con la fusión automática activada.'],
  ] as const)('el PR %# se cuenta según su CI y su fusión', (prDePrueba, esperado) => {
    expect(textoDelEstado({ nota: 'n', commits: '', cambios: '', pr: prDePrueba })).toContain(esperado);
  });

  it('sin nota no hay estado; con nota lleva la nota, los commits, el git status y el PR', () => {
    const raiz = principal();
    expect(abrirWorktree(raiz, PASOS).ok).toBe(true);
    const carril = directorioDeWorktree(raiz, PASOS.nombre);
    commit(carril, 'mi commit del carril', { 'a.txt': 'a\n' });
    expect(estadoTrasElRelevo(carril)).toBeUndefined();
    mkdirSync(`${carril}/reports`, { recursive: true });
    writeFileSync(`${carril}/reports/relevo.md`, '## Hecho\nla nota de prueba\n');
    escribirFicheros(carril, { 'nuevo.txt': 'x\n' });
    const estado = estadoTrasElRelevo(carril) ?? '';
    expect(estado).toContain('la nota de prueba');
    expect(estado).toContain('mi commit del carril');
    expect(estado).toContain('?? nuevo.txt');
    expect(estado).toContain('sin PR todavía, o gh no pudo leerlo');
  });

  it('si git falla lo dice y no lo da por vacío', () => {
    const carril = directorioTemporal();
    mkdirSync(`${carril}/reports`, { recursive: true });
    writeFileSync(`${carril}/reports/relevo.md`, 'nota\n');
    const estado = estadoTrasElRelevo(carril) ?? '';
    expect(estado).toContain('no se pudo leer');
    expect(estado).not.toContain('(limpio)');
  });

  it('recorta lo muy largo', () => {
    const raiz = principal();
    expect(abrirWorktree(raiz, PASOS).ok).toBe(true);
    const carril = directorioDeWorktree(raiz, PASOS.nombre);
    mkdirSync(`${carril}/reports`, { recursive: true });
    writeFileSync(`${carril}/reports/relevo.md`, 'nota\n');
    const ficheros = Array.from({ length: 100 }, (_, i) => [`f${String(i).padStart(3, '0')}.txt`, 'x\n'] as const);
    escribirFicheros(carril, Object.fromEntries(ficheros));
    const estado = estadoTrasElRelevo(carril) ?? '';
    expect(estado).toContain('… y ');
    expect(estado).not.toContain('f099.txt');
  });

  it('el recorte deja pasar 60 líneas y recorta desde 61', () => {
    const lineas = (n: number): string => Array.from({ length: n }, (_, i) => `l${String(i)}`).join('\n') + '\n';
    const git60 = { codigo: 0, salida: lineas(60), errores: '' };
    expect(salidaRecortada(git60)).toBe(git60.salida);
    expect(salidaRecortada({ ...git60, salida: lineas(61) })).toMatch(/l59\n… y 1 más$/);
  });
});
