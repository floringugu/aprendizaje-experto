import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';
import {
  argumentosDelRevisor,
  desdeDondeRevisar,
  GRUPOS_DE_AGY,
  informeDelRevisor,
  MODELOS_DE_AGY,
  peticionDelRevisor,
} from '../../scripts/arnes/orquestador/agy.ts';
import type { RevisionDeAgy } from '../../scripts/arnes/orquestador/agy.ts';
import { faltasDeLaRevision, revisoresSinRevisar, sinHallazgos } from '../../scripts/arnes/orquestador/revision.ts';
import type { CambiosDelPr, LlamadaARevisor, Revisor } from '../../scripts/arnes/orquestador/revision.ts';

describe('desdeDondeRevisar: el diff de corrección de revisor-codigo', () => {
  function revision(revisor: Revisor, commit: string, veredicto: string | undefined): RevisionDeAgy {
    return { revisor, fecha: '2026-12-13T10:00:00.000Z', commit, veredicto, informe: `revisiones/${commit}.md` };
  }

  const HALLAZGOS = 'Hallazgos:';
  const estaEnLaRama = (): boolean => true;

  it('sin revisiones previas, el PR entero', () => {
    expect(desdeDondeRevisar('revisor-codigo', [], estaEnLaRama)).toBeUndefined();
  });

  it('si la última trajo hallazgos y su commit está en la rama, desde ese commit', () => {
    const previas = [revision('revisor-codigo', 'abc123', HALLAZGOS)];
    expect(desdeDondeRevisar('revisor-codigo', previas, estaEnLaRama)).toBe('abc123');
  });

  it('pregunta por el commit de la última revisión', () => {
    const preguntados: string[] = [];
    const previas = [revision('revisor-codigo', 'primero', HALLAZGOS), revision('revisor-codigo', 'ultimo', HALLAZGOS)];
    const desde = desdeDondeRevisar('revisor-codigo', previas, (commit) => preguntados.push(commit) > 0);
    expect(desde).toBe('ultimo');
    expect(preguntados).toEqual(['ultimo']);
  });

  it('si el commit ya no está en la rama (un rebase), el PR entero', () => {
    const previas = [revision('revisor-codigo', 'abc123', HALLAZGOS)];
    expect(desdeDondeRevisar('revisor-codigo', previas, () => false)).toBeUndefined();
  });

  it('si la última no trajo hallazgos, el PR entero, aunque una anterior sí los trajera', () => {
    const previas = [revision('revisor-codigo', 'uno', HALLAZGOS), revision('revisor-codigo', 'dos', 'Sin hallazgos.')];
    expect(desdeDondeRevisar('revisor-codigo', previas, estaEnLaRama)).toBeUndefined();
  });

  it('si la sesión no devolvió nada (sin veredicto), el PR entero', () => {
    const previas = [revision('revisor-codigo', 'abc123', undefined)];
    expect(desdeDondeRevisar('revisor-codigo', previas, estaEnLaRama)).toBeUndefined();
  });

  it('solo cuentan las revisiones del mismo revisor', () => {
    const previas = [
      revision('revisor-codigo', 'del-codigo', HALLAZGOS),
      revision('revisor-evidencia', 'de-la-evidencia', 'Sin hallazgos.'),
    ];
    expect(desdeDondeRevisar('revisor-codigo', previas, estaEnLaRama)).toBe('del-codigo');
  });

  it('revisor-evidencia siempre revisa el PR entero', () => {
    const previas = [revision('revisor-evidencia', 'abc123', HALLAZGOS)];
    expect(desdeDondeRevisar('revisor-evidencia', previas, estaEnLaRama)).toBeUndefined();
  });
});

describe('peticionDelRevisor', () => {
  const DIFF = 'diff --git a/src/a.ts b/src/a.ts\n+const unidad = 1;\n';
  const CUERPO = 'Eres un revisor de prueba.\n\n---\n\nBusca duplicación.';
  const DEFINICION = `---\nname: revisor-codigo\ndescription: Revisor de prueba\ntools: Read, Grep\nmodel: sonnet\n---\n\n${CUERPO}\n`;

  it('lleva el texto de la definición sin la cabecera YAML, y conserva sus «---» interiores', () => {
    const peticion = peticionDelRevisor('revisor-codigo', { definicion: DEFINICION, diff: DIFF, desde: undefined });
    expect(peticion).toContain(CUERPO);
    expect(peticion).not.toContain('name: revisor-codigo');
    expect(peticion).not.toContain('tools: Read, Grep');
    expect(peticion.startsWith('Eres un revisor de prueba.')).toBe(true);
  });

  it('con el .claude/agents/revisor-codigo.md real: su texto, sin los campos de la cabecera', () => {
    const definicion = readFileSync(path.join(RAIZ, '.claude', 'agents', 'revisor-codigo.md'), 'utf8');
    const peticion = peticionDelRevisor('revisor-codigo', { definicion, diff: DIFF, desde: undefined });
    expect(peticion).toContain('Eres un revisor de código independiente.');
    expect(peticion).not.toContain('name: revisor-codigo');
    expect(peticion).not.toContain('effort: high');
  });

  it('una definición sin cabecera va entera', () => {
    const peticion = peticionDelRevisor('revisor-codigo', { definicion: CUERPO, diff: DIFF, desde: undefined });
    expect(peticion.startsWith(CUERPO)).toBe(true);
  });

  it('lleva el diff entero, el PR entero, que no ejecute órdenes y cómo ha de empezar el informe', () => {
    const peticion = peticionDelRevisor('revisor-codigo', { definicion: DEFINICION, diff: DIFF, desde: undefined });
    expect(peticion).toContain(DIFF);
    expect(peticion).toContain('PR entero');
    expect(peticion).not.toContain('corrección');
    expect(peticion).toMatch(/No ejecutes órdenes/i);
    expect(peticion).toContain('«Sin hallazgos»');
    expect(peticion).toContain('«Hallazgos:»');
  });

  it('si es un diff de corrección, lo dice y da el commit desde el que sale', () => {
    const peticion = peticionDelRevisor('revisor-codigo', { definicion: DEFINICION, diff: DIFF, desde: 'abc123' });
    expect(peticion).toContain(DIFF);
    expect(peticion).toContain('diff de corrección');
    expect(peticion).toContain('abc123');
    expect(peticion).not.toContain('PR entero');
  });

  it('nombra al revisor que lanza', () => {
    const peticion = peticionDelRevisor('revisor-evidencia', { definicion: DEFINICION, diff: DIFF, desde: undefined });
    expect(peticion).toContain('revisor-evidencia');
  });
});

describe('argumentosDelRevisor', () => {
  it.each(GRUPOS_DE_AGY)('en %s: -p con la petición, el modelo ligero del grupo, el stream y --mode plan', (grupo) => {
    expect(argumentosDelRevisor('Revisa esto.', grupo)).toEqual([
      '-p',
      'Revisa esto.',
      '--model',
      MODELOS_DE_AGY[grupo].ligero,
      '--output-format',
      'stream-json',
      '--mode',
      'plan',
    ]);
  });
});

describe('informeDelRevisor', () => {
  const REVISOR = readFileSync(path.join(import.meta.dirname, 'agy-grabado', 'stream-revisor.jsonl'), 'utf8');

  function resultadoCon(campos: Record<string, unknown>): string {
    return JSON.stringify({ event: 'result', result: { conversation_id: 'c', status: 'SUCCESS', ...campos } });
  }

  it('la «response» del «result» del stream grabado de un revisor en --mode plan', () => {
    const informe = informeDelRevisor(REVISOR);
    expect(informe).toMatch(/^Hallazgos:\n- /);
    expect(informe).toContain('b.txt');
    expect(sinHallazgos(informe ?? '')).toBe(false);
  });

  it('con la hora delante de cada línea, la misma', () => {
    const conHora = REVISOR.split('\n')
      .filter((linea) => linea !== '')
      .map((linea) => `2026-12-13T21:39:32.000Z\t${linea}`)
      .join('\n');
    expect(informeDelRevisor(conHora)).toBe(informeDelRevisor(REVISOR));
  });

  it('un informe que dice «Sin hallazgos» lo es para sinHallazgos', () => {
    expect(sinHallazgos(informeDelRevisor(resultadoCon({ response: 'Sin hallazgos.' })) ?? '')).toBe(true);
  });

  it('sin «response», con una vacía o solo con espacios, o sin «result», undefined', () => {
    expect(informeDelRevisor(resultadoCon({}))).toBeUndefined();
    expect(informeDelRevisor(resultadoCon({ response: '' }))).toBeUndefined();
    expect(informeDelRevisor(resultadoCon({ response: ' \n ' }))).toBeUndefined();
    expect(informeDelRevisor(REVISOR.split('\n').slice(0, 2).join('\n'))).toBeUndefined();
    expect(informeDelRevisor('')).toBeUndefined();
  });
});

describe('re-revisión acotada y revisoresSinRevisar', () => {
  const hora = (hh: string): Date => new Date(`2026-12-13T${hh}:00Z`);
  const cambios = (...commits: { fecha: Date; ficheros: string[] }[]): CambiosDelPr => ({
    ficheros: [...new Set(commits.flatMap(({ ficheros }) => ficheros))],
    commits,
  });
  const llamada = (
    revisor: Revisor,
    hh: string,
    { veredicto = 'Sin hallazgos.', informe }: { readonly veredicto?: string; readonly informe?: string } = {},
  ): LlamadaARevisor => ({ revisor, fecha: hora(hh), veredicto, informe });

  it('un arreglo en src/ fuera de interfaz solo caduca revisor-codigo y omite revisor-evidencia', () => {
    const arreglo = cambios(
      { fecha: hora('10:00'), ficheros: ['src/dominio/x.ts'] },
      { fecha: hora('10:20'), ficheros: ['src/dominio/x.ts'] },
    );
    const previas = {
      llamadas: [llamada('revisor-codigo', '10:05'), llamada('revisor-evidencia', '10:05')],
      capturas: [],
    };
    expect(revisoresSinRevisar(arreglo, previas)).toEqual(['revisor-codigo']);
    expect(faltasDeLaRevision(arreglo, previas)).toEqual([
      'vuelve a llamar a revisor-codigo: su última llamada es anterior al último commit que toca src/, tests/',
    ]);
  });

  it('un arreglo en src/interfaz/, features/, parámetros o peticion-ia sí vuelve a pedir revisor-evidencia', () => {
    for (const ruta of [
      'src/interfaz/cliente/a.ts',
      'features/x.feature',
      'config/parametros/x.yaml',
      'config/peticion-ia.md',
    ]) {
      const conEvidencia = cambios(
        { fecha: hora('10:00'), ficheros: ['src/dominio/x.ts'] },
        { fecha: hora('10:20'), ficheros: [ruta] },
      );
      const previas = {
        llamadas: [llamada('revisor-codigo', '10:30'), llamada('revisor-evidencia', '10:05')],
        capturas: [],
      };
      expect(revisoresSinRevisar(conEvidencia, previas)).toEqual(['revisor-evidencia']);
      expect(faltasDeLaRevision(conEvidencia, previas)[0]).toContain('vuelve a llamar a revisor-evidencia');
    }
  });

  it('una llamada a revisor-evidencia anterior al primer commit que toca sus rutas no vale', () => {
    const src = cambios({ fecha: hora('10:00'), ficheros: ['src/dominio/x.ts'] });
    const temprana = {
      llamadas: [llamada('revisor-codigo', '10:05'), llamada('revisor-evidencia', '09:50')],
      capturas: [],
    };
    expect(revisoresSinRevisar(src, temprana)).toEqual(['revisor-evidencia']);
    expect(faltasDeLaRevision(src, temprana)[0]).toContain('anterior al primer commit');
  });

  it('omite un revisor vigente con hallazgos (los arregla el hijo) y cita su informe entero en la falta', () => {
    const src = cambios({ fecha: hora('10:00'), ficheros: ['src/dominio/x.ts'] });
    const conHallazgo = llamada('revisor-codigo', '10:05', {
      veredicto: 'Hallazgos:',
      informe: '/tmp/revisiones/t-revisor-codigo.md',
    });
    expect(revisoresSinRevisar(src, { llamadas: [conHallazgo], capturas: [] })).toEqual(['revisor-evidencia']);
    expect(
      faltasDeLaRevision(src, { llamadas: [conHallazgo, llamada('revisor-evidencia', '10:05')], capturas: [] }),
    ).toEqual([
      'revisor-codigo trae hallazgos («Hallazgos:»; informe entero en /tmp/revisiones/t-revisor-codigo.md): arréglalos, commitea y vuelve a llamarlo',
    ]);
  });
});
