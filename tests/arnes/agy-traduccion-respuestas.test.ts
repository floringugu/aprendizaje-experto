import { describe, expect, it } from 'vitest';
import { respuestaDeFallo, respuestaParaAgy } from '../../scripts/arnes/agy/traduccion.ts';
import type { SalidaDeHook } from '../../scripts/arnes/agy/traduccion.ts';
import { avisoParaClaude, MOTIVO_EDICION_TRAS_RELEVO } from '../../scripts/arnes/comun/relevo.ts';

const CWD = '/tmp/agy-medida/repo';

describe('respuestaParaAgy: de lo que dicen los hooks de Claude Code a lo que agy entiende', () => {
  const NADA: SalidaDeHook = { codigo: 0, stdout: '', stderr: '' };

  /** La salida de un hook que termina bien y responde `respuesta` en JSON. */
  function responde(respuesta: Record<string, unknown>): SalidaDeHook {
    return { codigo: 0, stdout: JSON.stringify(respuesta), stderr: '' };
  }

  function niega(motivo: string): SalidaDeHook {
    return responde({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: motivo },
    });
  }

  function conContexto(evento: string, texto: string): SalidaDeHook {
    return responde({ hookSpecificOutput: { hookEventName: evento, additionalContext: texto } });
  }

  const SIN_RESULTADO = { resultado: undefined };

  describe('PreToolUse', () => {
    const MOTIVO_DE_RUTAS = 'Escribes en otro carril: dilo y para.';

    it('sin hooks, o con hooks que no dicen nada, deja pasar', () => {
      expect(respuestaParaAgy('PreToolUse', [], SIN_RESULTADO)).toEqual({ decision: 'allow' });
      expect(respuestaParaAgy('PreToolUse', [NADA, NADA], SIN_RESULTADO)).toEqual({ decision: 'allow' });
    });

    it('permissionDecision deny (proteger-rutas): niega con su motivo', () => {
      expect(respuestaParaAgy('PreToolUse', [NADA, niega(MOTIVO_DE_RUTAS)], SIN_RESULTADO)).toEqual({
        decision: 'deny',
        reason: MOTIVO_DE_RUTAS,
      });
    });

    it('el motivo de bloquear-tras-relevo llega entero', () => {
      const respuesta = respuestaParaAgy('PreToolUse', [niega(MOTIVO_EDICION_TRAS_RELEVO)], SIN_RESULTADO);
      expect(respuesta).toEqual({ decision: 'deny', reason: MOTIVO_EDICION_TRAS_RELEVO });
    });

    it('un permissionDecision allow (enrutar-modelo) no niega', () => {
      const permite = responde({ hookSpecificOutput: { permissionDecision: 'allow', permissionDecisionReason: 'ok' } });
      expect(respuestaParaAgy('PreToolUse', [permite], SIN_RESULTADO)).toEqual({ decision: 'allow' });
    });

    it('el código 2 con stderr (un hook que falla) niega con el stderr', () => {
      const falla: SalidaDeHook = { codigo: 2, stdout: '', stderr: 'proteger-rutas ha fallado: boom\n' };
      expect(respuestaParaAgy('PreToolUse', [falla], SIN_RESULTADO)).toEqual({
        decision: 'deny',
        reason: 'proteger-rutas ha fallado: boom',
      });
    });

    it('cualquier código distinto de 0 niega, también el 1, y el null de un hook matado', () => {
      const unoSinTexto: SalidaDeHook = { codigo: 1, stdout: '', stderr: '' };
      const matado: SalidaDeHook = { codigo: null, stdout: '', stderr: '' };
      expect(respuestaParaAgy('PreToolUse', [unoSinTexto], SIN_RESULTADO)).toMatchObject({ decision: 'deny' });
      expect(respuestaParaAgy('PreToolUse', [matado], SIN_RESULTADO)).toMatchObject({ decision: 'deny' });
    });

    it('decision block también niega, con su reason', () => {
      const bloquea = responde({ decision: 'block', reason: 'No se toca la configuración.' });
      expect(respuestaParaAgy('PreToolUse', [bloquea], SIN_RESULTADO)).toEqual({
        decision: 'deny',
        reason: 'No se toca la configuración.',
      });
    });

    it('si niegan varios, los motivos van juntos y en orden', () => {
      const respuesta = respuestaParaAgy('PreToolUse', [niega('Primero.'), NADA, niega('Segundo.')], SIN_RESULTADO);
      expect(respuesta).toEqual({ decision: 'deny', reason: 'Primero.\nSegundo.' });
    });

    it('una salida que no es JSON, con código 0, no niega', () => {
      const texto: SalidaDeHook = { codigo: 0, stdout: 'hecho', stderr: '' };
      expect(respuestaParaAgy('PreToolUse', [texto], SIN_RESULTADO)).toEqual({ decision: 'allow' });
    });
  });

  describe('PostToolUse', () => {
    const RESULTADO = 'Showing lines 1-1 of 1\n1: hola';

    it('si los hooks no dicen nada, no cambia el resultado', () => {
      expect(respuestaParaAgy('PostToolUse', [NADA], { resultado: RESULTADO })).toEqual({});
      expect(respuestaParaAgy('PostToolUse', [], { resultado: RESULTADO })).toEqual({});
    });

    it('additionalContext (vigilar-contexto) va detrás del resultado en overwriteResult', () => {
      const aviso = avisoParaClaude(150_000, CWD);
      const respuesta = respuestaParaAgy('PostToolUse', [conContexto('PostToolUse', aviso)], { resultado: RESULTADO });
      expect(respuesta).toEqual({ overwriteResult: `${RESULTADO}\n\n${aviso}` });
    });

    it('el reason de un decision block (formatear-y-lintear) también va detrás del resultado', () => {
      const reason = 'ESLint ha encontrado problemas en b.txt:\n1:1 error';
      const respuesta = respuestaParaAgy('PostToolUse', [responde({ decision: 'block', reason })], {
        resultado: RESULTADO,
      });
      expect(respuesta).toEqual({ overwriteResult: `${RESULTADO}\n\n${reason}` });
    });

    it('con varios hooks, lo que dicen va en orden', () => {
      const salidas = [responde({ decision: 'block', reason: 'Uno.' }), conContexto('PostToolUse', 'Dos.')];
      expect(respuestaParaAgy('PostToolUse', salidas, { resultado: RESULTADO })).toEqual({
        overwriteResult: `${RESULTADO}\n\nUno.\n\nDos.`,
      });
    });

    it('sin resultado, solo lo que dicen los hooks', () => {
      const respuesta = respuestaParaAgy('PostToolUse', [conContexto('PostToolUse', 'Aviso.')], SIN_RESULTADO);
      expect(respuesta).toEqual({ overwriteResult: 'Aviso.' });
    });
  });

  describe('SessionStart', () => {
    it('un systemMessage por cada additionalContext (anunciar-fase)', () => {
      const salidas = [
        conContexto('SessionStart', 'Fase impl, área ARNES.'),
        NADA,
        conContexto('SessionStart', 'Otro.'),
      ];
      expect(respuestaParaAgy('SessionStart', salidas, SIN_RESULTADO)).toEqual({
        injectSteps: [
          { systemMessage: { systemMessage: 'Fase impl, área ARNES.' } },
          { systemMessage: { systemMessage: 'Otro.' } },
        ],
      });
    });

    it('sin additionalContext, o con uno vacío, no inyecta nada', () => {
      expect(respuestaParaAgy('SessionStart', [NADA], SIN_RESULTADO)).toEqual({});
      expect(respuestaParaAgy('SessionStart', [conContexto('SessionStart', '')], SIN_RESULTADO)).toEqual({});
    });
  });

  describe('Stop', () => {
    it('decision block (anotar-parada): agy sigue con continue y el reason', () => {
      const bloquea = responde({ decision: 'block', reason: 'Falta la nota de relevo.' });
      expect(respuestaParaAgy('Stop', [bloquea], SIN_RESULTADO)).toEqual({
        decision: 'continue',
        reason: 'Falta la nota de relevo.',
      });
    });

    it('el código 2 con stderr también sigue, con el stderr como motivo', () => {
      const falla: SalidaDeHook = { codigo: 2, stdout: '', stderr: 'anotar-parada ha fallado\n' };
      expect(respuestaParaAgy('Stop', [falla], SIN_RESULTADO)).toEqual({
        decision: 'continue',
        reason: 'anotar-parada ha fallado',
      });
    });

    it('vale el reason del primer hook que bloquea', () => {
      const salidas = [
        NADA,
        responde({ decision: 'block', reason: 'Uno.' }),
        responde({ decision: 'block', reason: 'Dos.' }),
      ];
      expect(respuestaParaAgy('Stop', salidas, SIN_RESULTADO)).toEqual({ decision: 'continue', reason: 'Uno.' });
    });

    it('si ninguno bloquea, la parada sigue: {}. Un código 1 no bloquea', () => {
      expect(respuestaParaAgy('Stop', [NADA], SIN_RESULTADO)).toEqual({});
      expect(respuestaParaAgy('Stop', [{ codigo: 1, stdout: '', stderr: 'aviso' }], SIN_RESULTADO)).toEqual({});
      expect(respuestaParaAgy('Stop', [], SIN_RESULTADO)).toEqual({});
    });
  });
});

describe('respuestaDeFallo: cuando falla el propio adaptador', () => {
  it('en PreToolUse niega, con la causa: falla cerrado, porque agy dejaría pasar la herramienta', () => {
    const respuesta = respuestaDeFallo('PreToolUse', new Error('settings.json ilegible'));
    expect(respuesta['decision']).toBe('deny');
    expect(respuesta['reason']).toEqual(expect.stringContaining('settings.json ilegible'));
  });

  it('también con una causa que no es un Error', () => {
    expect(respuestaDeFallo('PreToolUse', 'se cayó')['reason']).toEqual(expect.stringContaining('se cayó'));
  });

  it.each(['SessionStart', 'PostToolUse', 'Stop'] as const)('en %s no bloquea: {}', (evento) => {
    expect(respuestaDeFallo(evento, new Error('boom'))).toEqual({});
  });
});
