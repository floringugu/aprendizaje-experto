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
import { sinHallazgos } from '../../scripts/arnes/orquestador/revision.ts';
import type { Revisor } from '../../scripts/arnes/orquestador/revision.ts';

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
