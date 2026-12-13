import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';
import { abrirWorktree, directorioDeWorktree } from '../../scripts/arnes/comun/worktrees.ts';
import { ANEXO_DE_AGY, MARCA_DE_VUELTA, MODELOS_DE_AGY } from '../../scripts/arnes/orquestador/agy.ts';
import type { RevisionDeAgy } from '../../scripts/arnes/orquestador/agy.ts';
import type { Contexto } from '../../scripts/arnes/orquestador/contexto.ts';
import { abrirAlmacen } from '../../scripts/arnes/orquestador/estado.ts';
import {
  aplicar,
  argumentosDeLaSesionDeAgy,
  PETICION,
  TRAS_EL_LIMITE,
} from '../../scripts/arnes/orquestador/marcha.ts';
import {
  capturasDelTicket,
  entornoDeAgy,
  leerRevisiones,
  llamadasDeLasRevisiones,
  revisarPendientesDeAgy,
  rutaDeLasRevisiones,
  sesionDelCarril,
  vigilarVueltaDeClaude,
} from '../../scripts/arnes/orquestador/motor-agy.ts';
import type { EncargoDeRevision } from '../../scripts/arnes/orquestador/motor-agy.ts';
import { PASOS, principal } from './carriles-de-prueba.ts';
import { propio } from './orquestador-de-prueba.ts';
import { commit } from './origen.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

describe('entornoDeAgy', () => {
  it('quita las variables CLAUDE* y conserva GH_TOKEN y el resto', () => {
    const entorno = entornoDeAgy({
      PATH: '/usr/bin',
      GH_TOKEN: 'ghp_hijos',
      CLAUDECODE: '1',
      CLAUDE_CODE_OAUTH_TOKEN: 'sk-claude',
    });
    expect(entorno).toEqual({ PATH: '/usr/bin', GH_TOKEN: 'ghp_hijos' });
  });
});

describe('revisiones y capturas guardadas de agy', () => {
  const revision = (campos: Partial<RevisionDeAgy>): RevisionDeAgy => ({
    revisor: 'revisor-codigo',
    fecha: '2026-12-13T10:00:00.000Z',
    commit: 'abc123',
    veredicto: 'Sin hallazgos.',
    informe: '/tmp/informe.md',
    ...campos,
  });

  it('leerRevisiones lee las válidas, salta las rotas y convierte a llamadas con llamadasDeLasRevisiones', () => {
    const carpeta = directorioTemporal();
    const ruta = rutaDeLasRevisiones(carpeta, 'mi-ticket');
    mkdirSync(path.dirname(ruta), { recursive: true });
    writeFileSync(
      ruta,
      [
        JSON.stringify(revision({})),
        'no-es-json',
        JSON.stringify({ revisor: 'otro', fecha: 'x', commit: 'y', informe: 'z' }),
        JSON.stringify(revision({ revisor: 'revisor-evidencia', veredicto: undefined })),
      ].join('\n'),
    );
    const leidas = leerRevisiones(carpeta, 'mi-ticket');
    expect(leidas).toHaveLength(2);
    expect(llamadasDeLasRevisiones(leidas)).toEqual([
      {
        revisor: 'revisor-codigo',
        fecha: new Date('2026-12-13T10:00:00.000Z'),
        veredicto: 'Sin hallazgos.',
        informe: '/tmp/informe.md',
      },
      {
        revisor: 'revisor-evidencia',
        fecha: new Date('2026-12-13T10:00:00.000Z'),
        veredicto: undefined,
        informe: '/tmp/informe.md',
      },
    ]);
    expect(leerRevisiones(carpeta, 'no-existe')).toEqual([]);
  });

  it('capturasDelTicket lee solo los streams del ticket exacto (no los de otro que comparte prefijo)', () => {
    const carpeta = directorioTemporal();
    const evento = (hora: string, orden: string): string =>
      `${hora}\t${JSON.stringify({
        event: 'step_update',
        step_update: {
          conversation_id: 'c1',
          step_index: 1,
          tool_name: 'run_command',
          tool_info: { parameters: { CommandLine: orden } },
        },
      })}\n`;
    escribirFicheros(carpeta, {
      'streams/arnes-motor-20261213T100000.tsv': evento(
        '2026-12-13T10:00:00.000Z',
        'agent-browser --session s screenshot a.png',
      ),
      'streams/arnes-motor-agy-20261213T110000.tsv': evento(
        '2026-12-13T11:00:00.000Z',
        'agent-browser --session s screenshot b.png',
      ),
    });
    expect(capturasDelTicket(carpeta, 'arnes-motor')).toEqual([new Date('2026-12-13T10:00:00.000Z')]);
    expect(capturasDelTicket(carpeta, 'arnes-motor-agy')).toEqual([new Date('2026-12-13T11:00:00.000Z')]);
    expect(sesionDelCarril(carpeta, 'arnes-motor', directorioTemporal()).capturas).toEqual([
      new Date('2026-12-13T10:00:00.000Z'),
    ]);
  });
});

describe('vigilarVueltaDeClaude', () => {
  it('borra una marca vieja al empezar, crea MARCA_DE_VUELTA cuando vuelve Claude y la borra al parar', async () => {
    const carril = directorioTemporal();
    const marca = path.join(carril, MARCA_DE_VUELTA);
    escribirFicheros(carril, { [MARCA_DE_VUELTA]: 'vieja\n' });
    let intentos = 0;
    const parar = vigilarVueltaDeClaude(
      carril,
      async () => {
        intentos += 1;
        return await Promise.resolve(intentos >= 2);
      },
      10,
    );
    expect(existsSync(marca)).toBe(false);
    await esperar(80);
    expect(existsSync(marca)).toBe(true);
    expect(intentos).toBe(2);
    parar();
    expect(existsSync(marca)).toBe(false);
  });
});

describe('revisarPendientesDeAgy', () => {
  it('lanza los revisores pendientes del PR y en segunda pasada omite revisor-evidencia si el arreglo no tocó interfaz', async () => {
    const raiz = principal();
    expect(abrirWorktree(raiz, PASOS).ok).toBe(true);
    const carril = directorioDeWorktree(raiz, PASOS.nombre);
    commit(carril, 'primer cambio', { 'src/dominio/x.ts': 'export const a = 1;\n' });
    const carpeta = directorioTemporal();
    const lanzados: EncargoDeRevision[] = [];
    const dichos: string[] = [];
    const lanzar = async (encargo: EncargoDeRevision): Promise<RevisionDeAgy> => {
      lanzados.push(encargo);
      const futura = new Date(Date.now() + 60_000).toISOString();
      const rev: RevisionDeAgy = {
        revisor: encargo.revisor,
        fecha: futura,
        commit: 'head',
        veredicto: 'Sin hallazgos.',
        informe: '/tmp/informe.md',
      };
      const ruta = rutaDeLasRevisiones(carpeta, encargo.ticket);
      mkdirSync(path.dirname(ruta), { recursive: true });
      writeFileSync(ruta, `${JSON.stringify(rev)}\n`, { flag: 'a' });
      return await Promise.resolve(rev);
    };

    await revisarPendientesDeAgy({
      carpeta,
      ticket: PASOS.nombre,
      directorio: carril,
      procesos: new Set(),
      hayQueParar: () => false,
      decir: (texto) => dichos.push(texto),
      elegirGrupo: () => 'gemini',
      lanzar,
    });
    expect(lanzados.map((encargo) => encargo.revisor)).toEqual(['revisor-codigo', 'revisor-evidencia']);
    expect(dichos[0]).toContain('gemini-4-carbon-medium');

    // Arreglo en src/dominio/ posterior a la revisión previa: solo caduca revisor-codigo.
    lanzados.length = 0;
    const ruta = rutaDeLasRevisiones(carpeta, PASOS.nombre);
    const pasada = new Date(Date.now() - 60_000).toISOString();
    writeFileSync(
      ruta,
      [
        JSON.stringify({
          revisor: 'revisor-codigo',
          fecha: pasada,
          commit: 'c1',
          veredicto: 'Hallazgos:',
          informe: '/tmp/c.md',
        }),
        JSON.stringify({
          revisor: 'revisor-evidencia',
          fecha: new Date(Date.now() + 1000).toISOString(),
          commit: 'c1',
          veredicto: 'Sin hallazgos.',
          informe: '/tmp/e.md',
        }),
      ].join('\n'),
    );
    commit(carril, 'arregla dominio', { 'src/dominio/x.ts': 'export const a = 2;\n' });
    await revisarPendientesDeAgy({
      carpeta,
      ticket: PASOS.nombre,
      directorio: carril,
      procesos: new Set(),
      hayQueParar: () => false,
      decir: (texto) => dichos.push(texto),
      elegirGrupo: () => 'terceros',
      lanzar,
    });
    expect(lanzados.map((encargo) => [encargo.revisor, encargo.grupo])).toEqual([['revisor-codigo', 'terceros']]);
  });

  it('sin cuota de agy no lanza el revisor y lo avisa', async () => {
    const raiz = principal();
    expect(abrirWorktree(raiz, PASOS).ok).toBe(true);
    const carril = directorioDeWorktree(raiz, PASOS.nombre);
    commit(carril, 'cambio', { 'tests/unidad/x.test.ts': 'export {};\n' });
    const dichos: string[] = [];
    const lanzados: string[] = [];
    await revisarPendientesDeAgy({
      carpeta: directorioTemporal(),
      ticket: PASOS.nombre,
      directorio: carril,
      procesos: new Set(),
      hayQueParar: () => false,
      decir: (texto) => dichos.push(texto),
      elegirGrupo: () => undefined,
      lanzar: async (encargo) => {
        lanzados.push(encargo.revisor);
        return await Promise.resolve({
          revisor: encargo.revisor,
          fecha: new Date().toISOString(),
          commit: 'c',
          veredicto: 'Sin hallazgos.',
          informe: '/tmp/i.md',
        });
      },
    });
    expect(lanzados).toEqual([]);
    expect(dichos).toEqual([`${PASOS.nombre}: sin cuota en agy para lanzar revisor-codigo.`]);
  });
});

describe('marcha con agy: argumentos y cuentas sin marcar', () => {
  it('argumentosDeLaSesionDeAgy lleva PETICION y ANEXO_DE_AGY en sesión nueva, y --conversation al reanudar', () => {
    const nueva = argumentosDeLaSesionDeAgy({ tipo: 'nueva', anexo: 'EL RELEVO' }, 'conv-vieja', {
      grupo: 'gemini',
      modelo: 'sonnet',
    });
    expect(nueva[1]).toBe(`${PETICION}\n\n${ANEXO_DE_AGY}\n\nEL RELEVO`);
    expect(nueva).toContain(MODELOS_DE_AGY.gemini.ligero);
    expect(nueva).not.toContain('--conversation');

    const reanudada = argumentosDeLaSesionDeAgy({ tipo: 'reanudar', frase: 'arregla esto' }, 'conv-1', {
      grupo: 'terceros',
      modelo: 'opus',
    });
    expect(reanudada[1]).toBe('arregla esto');
    expect(reanudada).toContain(MODELOS_DE_AGY.terceros.alto);
    expect(reanudada.slice(-2)).toEqual(['--conversation', 'conv-1']);

    const cambioDeMotor = argumentosDeLaSesionDeAgy({ tipo: 'reanudar', frase: TRAS_EL_LIMITE }, undefined, {
      grupo: 'gemini',
      modelo: 'sonnet',
    });
    expect(cambioDeMotor[1]).toBe(`${PETICION}\n\n${ANEXO_DE_AGY}\n\n${TRAS_EL_LIMITE}`);
    expect(cambioDeMotor).not.toContain('--conversation');
  });

  it('«limite» en una cuenta de agy no la apunta en estado.cuentas; en Claude sí', async () => {
    const contextoCon = (): Contexto => {
      const almacen = abrirAlmacen(directorioTemporal(), true);
      almacen.cambiar((estado) => ({ ...estado, tickets: [propio('pasos', { sesion: 'abc' })] }));
      return {
        principal: directorioTemporal(),
        almacen,
        tokens: new Map(),
        procesos: new Set(),
        hayQueParar: () => false,
        decir: () => undefined,
      };
    };
    const conAgy = contextoCon();
    expect(
      await aplicar(conAgy, {
        id: 'pasos',
        cuenta: 'agy:gemini',
        accion: { tipo: 'limite', reinicio: undefined },
        avanzo: false,
      }),
    ).toEqual({ tipo: 'reanudar', frase: TRAS_EL_LIMITE });
    expect(conAgy.almacen.leer().cuentas).toEqual({});

    const conClaude = contextoCon();
    await aplicar(conClaude, {
      id: 'pasos',
      cuenta: 'oauth-token',
      accion: { tipo: 'limite', reinicio: undefined },
      avanzo: false,
    });
    expect(conClaude.almacen.leer().cuentas['oauth-token']?.agotadaHasta).toBeDefined();
  });
});
