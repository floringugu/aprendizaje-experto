import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AVISO_DE_VUELTA_DE_CLAUDE,
  tokensDeAgy,
  transcriptDeClaude,
  ultimoMensajeDeAgy,
} from '../../scripts/arnes/agy/traduccion.ts';
import { avisoParaClaude, puedePasarElRelevo, tokensDelTranscript } from '../../scripts/arnes/comun/relevo.ts';
import { directorioTemporal } from './temporal.ts';

// El transcript de la sesión grabada con agy 1.5.30 (13-12-2026).
const TRANSCRIPT = readFileSync(path.join(import.meta.dirname, 'agy-grabado', 'transcript.jsonl'), 'utf8');
const CWD = '/tmp/agy-medida/repo';

describe('el transcript de agy', () => {
  /** Una línea «PLANNER_RESPONSE» del transcript de agy. */
  function respuestaDelModelo(campos: Record<string, unknown>): string {
    return JSON.stringify({ step_index: 9, type: 'PLANNER_RESPONSE', ...campos });
  }

  describe('tokensDeAgy', () => {
    it('el transcript grabado: input_tokens más cache_read_tokens del último PLANNER_RESPONSE', () => {
      expect(tokensDeAgy(TRANSCRIPT)).toBe(2249 + 8135);
    });

    it('sin cache_read_tokens, solo los de entrada', () => {
      expect(tokensDeAgy(respuestaDelModelo({ input_tokens: 500, cache_read_tokens: null }))).toBe(500);
    });

    it('un PLANNER_RESPONSE sin tokens no cuenta: vale el anterior que los trae', () => {
      const texto = [TRANSCRIPT, respuestaDelModelo({ input_tokens: null, cache_read_tokens: null })].join('\n');
      expect(tokensDeAgy(texto)).toBe(2249 + 8135);
    });

    it('una línea cortada al final no impide leer las demás', () => {
      expect(tokensDeAgy(`${TRANSCRIPT}\n{"type":"PLANNER_RESPONSE","input_to`)).toBe(2249 + 8135);
    });

    it('sin ningún PLANNER_RESPONSE, undefined', () => {
      expect(tokensDeAgy('')).toBeUndefined();
      expect(tokensDeAgy(TRANSCRIPT.split('\n').slice(0, 1).join('\n'))).toBeUndefined();
    });
  });

  describe('ultimoMensajeDeAgy', () => {
    it('el content del último PLANNER_RESPONSE del transcript grabado', () => {
      const mensaje = ultimoMensajeDeAgy(TRANSCRIPT);
      expect(mensaje).toMatch(/^Listo:/);
      expect(mensaje).toContain('creado con `adios` y actualizado a `chao`');
    });

    it('si el último no trae content, el del anterior que lo trae', () => {
      const texto = [
        respuestaDelModelo({ content: 'Primero.' }),
        respuestaDelModelo({ content: 'Segundo.' }),
        respuestaDelModelo({ content: null, input_tokens: 10 }),
      ].join('\n');
      expect(ultimoMensajeDeAgy(texto)).toBe('Segundo.');
    });

    it('sin ningún content, undefined', () => {
      expect(ultimoMensajeDeAgy('')).toBeUndefined();
      expect(ultimoMensajeDeAgy(respuestaDelModelo({ content: null }))).toBeUndefined();
    });
  });
});

describe('transcriptDeClaude: el aviso de relevo a los 145 k con agy', () => {
  /** Escribe el transcript de Claude en un temporal y lee de él los tokens, como hace vigilar-contexto. */
  function tokensLeidos(transcript: string): number | undefined {
    const ruta = path.join(directorioTemporal(), 'transcript.jsonl');
    writeFileSync(ruta, transcript);
    return tokensDelTranscript(ruta);
  }

  it('sin tokens, el transcript va vacío y no se lee nada', () => {
    expect(transcriptDeClaude(undefined)).toBe('');
    expect(tokensLeidos(transcriptDeClaude(undefined))).toBeUndefined();
  });

  it('una sola línea assistant con message.usage.input_tokens', () => {
    const lineas = transcriptDeClaude(150_000).trim().split('\n');
    expect(lineas).toHaveLength(1);
    expect(JSON.parse(lineas[0] ?? '')).toEqual({
      type: 'assistant',
      message: { usage: { input_tokens: 150_000 } },
    });
  });

  it('tokensDelTranscript, de comun/relevo.ts, lee los tokens que se escribieron', () => {
    expect(tokensLeidos(transcriptDeClaude(10_384))).toBe(10_384);
  });

  it('el transcript grabado de agy (10 k) no llega al umbral de relevo', () => {
    const tokens = tokensLeidos(transcriptDeClaude(tokensDeAgy(TRANSCRIPT)));
    expect(tokens).toBe(10_384);
    expect(puedePasarElRelevo(tokens ?? 0)).toBe(false);
  });

  it('una llamada de agy con 150 k de contexto sí: puede pasar el relevo y el aviso lo dice', () => {
    const lineaDeAgy = JSON.stringify({
      type: 'PLANNER_RESPONSE',
      input_tokens: 2_000,
      cache_read_tokens: 148_000,
      content: 'Sigo con el siguiente paso.',
    });
    const tokens = tokensLeidos(transcriptDeClaude(tokensDeAgy(lineaDeAgy)));
    expect(tokens).toBe(150_000);
    expect(puedePasarElRelevo(tokens ?? 0)).toBe(true);
    expect(avisoParaClaude(tokens ?? 0, CWD)).toContain('150 k');
  });
});

describe('AVISO_DE_VUELTA_DE_CLAUDE', () => {
  it('pide acabar el paso, commitear y escribir reports/relevo.md', () => {
    expect(AVISO_DE_VUELTA_DE_CLAUDE).toContain('reports/relevo.md');
    expect(AVISO_DE_VUELTA_DE_CLAUDE).toContain('commitea');
  });
});
