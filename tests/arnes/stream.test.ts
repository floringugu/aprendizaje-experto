import { describe, expect, it } from 'vitest';
import { eventoDeLaLinea, leerStream, sesionDe } from '../../scripts/arnes/orquestador/stream.ts';

type Evento = Record<string, unknown>;

/** Una línea del stream guardado: la hora, un tabulador y el evento. */
function linea(evento: Evento): string {
  return `2026-12-11T02:00:00.000Z\t${JSON.stringify({ session_id: 'sesion-1', ...evento })}`;
}

const INICIO = linea({ type: 'system', subtype: 'init' });

function resultado(cambios: Evento): string {
  return linea({ type: 'result', subtype: 'success', is_error: true, ...cambios });
}

/** Un «rate_limit_event» con la información de la ventana de la sesión (`info`) y, si se dan, las de «unifiedWindows». */
function limite(info: Evento, ventanas?: Record<string, Evento>): string {
  const unifiedWindows = ventanas === undefined ? {} : { unifiedWindows: ventanas };
  return linea({ type: 'rate_limit_event', rate_limit_info: { ...info, ...unifiedWindows } });
}

function stream(...lineas: string[]): string {
  return [INICIO, ...lineas].join('\n');
}

const AGOTADO = { status: 'rejected', resetsAt: 1794700800 };
const TEXTO_DEL_LIMITE = "You've hit your 5-hour limit · resets 10pm (Europe/Madrid)";

describe('leerStream: el session_id', () => {
  it('una sesión que termina bien: su id y ningún fallo', () => {
    const texto = stream(limite({ status: 'allowed', resetsAt: 1794700800 }), resultado({ is_error: false }));
    expect(leerStream(texto)).toEqual({ sesion: 'sesion-1', fallo: undefined });
  });

  it('lee las líneas con la hora delante y las que traen solo el evento', () => {
    const sinHora = JSON.stringify({ type: 'result', subtype: 'success', is_error: true, result: TEXTO_DEL_LIMITE });
    const texto = [INICIO, sinHora].join('\n');
    expect(leerStream(texto)).toEqual({ sesion: 'sesion-1', fallo: { tipo: 'limite', reinicio: undefined } });
  });

  it('el id es el del primer evento que lo trae', () => {
    const otra = linea({ type: 'assistant', session_id: 'sesion-2' });
    const sinId = JSON.stringify({ type: 'system' });
    expect(leerStream([sinId, INICIO, otra].join('\n')).sesion).toBe('sesion-1');
  });

  it('un stream vacío, o sin ningún evento, no tiene sesión ni fallo', () => {
    expect(leerStream('')).toEqual({ sesion: undefined, fallo: undefined });
    expect(leerStream('no es un evento\n\n')).toEqual({ sesion: undefined, fallo: undefined });
  });

  it('una línea cortada, o que no es JSON, no impide leer las demás', () => {
    const texto = stream('basura {', resultado({ result: TEXTO_DEL_LIMITE }), 'línea cortada {"type":');
    expect(leerStream(texto)).toMatchObject({ sesion: 'sesion-1', fallo: { tipo: 'limite' } });
  });

  it('sin «result» (la sesión murió a medias) hay sesión, pero no fallo', () => {
    const texto = stream(linea({ type: 'assistant', error: 'rate_limit' }));
    expect(leerStream(texto)).toEqual({ sesion: 'sesion-1', fallo: undefined });
  });

  it('con varios «result» vale el último', () => {
    const texto = stream(resultado({ result: TEXTO_DEL_LIMITE }), resultado({ is_error: false }));
    expect(leerStream(texto).fallo).toBeUndefined();
  });
});

describe('leerStream: el corte por límite', () => {
  it('el «result» con is_error y «hit your 5-hour limit» es un fallo de límite, sin reinicio si el stream no lo dice', () => {
    const texto = stream(resultado({ result: TEXTO_DEL_LIMITE }));
    expect(leerStream(texto).fallo).toEqual({ tipo: 'limite', reinicio: undefined });
  });

  it('también «limit reached» y «rate limit»', () => {
    for (const frase of ['Claude AI usage limit reached|1794700800', 'API Error: rate limit exceeded']) {
      expect(leerStream(stream(resultado({ result: frase }))).fallo).toEqual({ tipo: 'limite', reinicio: undefined });
    }
  });

  it('el «assistant» con «error»: «rate_limit» basta, aunque el «result» no traiga texto', () => {
    const texto = stream(linea({ type: 'assistant', error: 'rate_limit' }), resultado({}));
    expect(leerStream(texto).fallo).toEqual({ tipo: 'limite', reinicio: undefined });
  });

  it('el «rate_limit_event» rechazado da su «resetsAt», en segundos desde la época, como reinicio', () => {
    const texto = stream(limite(AGOTADO), resultado({ result: TEXTO_DEL_LIMITE }));
    expect(leerStream(texto).fallo).toEqual({ tipo: 'limite', reinicio: new Date(1794700800 * 1000) });
  });

  it('con un «rate_limit_event» rechazado, el fallo es de límite aunque el texto no lo diga', () => {
    const texto = stream(limite(AGOTADO), resultado({ result: 'API Error: 500' }));
    expect(leerStream(texto).fallo).toEqual({ tipo: 'limite', reinicio: new Date(1794700800 * 1000) });
  });

  it('con varios «rate_limit_event» vale el último', () => {
    const antes = limite({ status: 'rejected', resetsAt: 1794000000 });
    const texto = stream(antes, limite(AGOTADO), resultado({ result: TEXTO_DEL_LIMITE }));
    expect(leerStream(texto).fallo).toEqual({ tipo: 'limite', reinicio: new Date(1794700800 * 1000) });
  });

  it('con «unifiedWindows», el reinicio es el de la ventana rechazada más tardía; las permitidas no cuentan', () => {
    const ventanas = {
      five_hour: { status: 'rejected', resetsAt: 1794700800 },
      seven_day: { status: 'rejected', resetsAt: 1795064400 },
      overage: { status: 'allowed', resetsAt: 1799999999 },
    };
    const texto = stream(limite({ status: 'allowed' }, ventanas), resultado({ result: TEXTO_DEL_LIMITE }));
    expect(leerStream(texto).fallo).toEqual({ tipo: 'limite', reinicio: new Date(1795064400 * 1000) });
  });

  it('un «rate_limit_event» permitido no es un límite: con otro error, el fallo es un error', () => {
    const permitido = limite({ status: 'allowed_warning', resetsAt: 1794700800 });
    const texto = stream(permitido, resultado({ result: 'API Error: 500 internal' }));
    expect(leerStream(texto).fallo).toEqual({ tipo: 'error', texto: 'API Error: 500 internal' });
  });

  it('un 429 pasajero («not your usage limit») no es el límite de la cuenta', () => {
    const texto = stream(resultado({ result: 'API Error: 429 Server is busy, not your usage limit' }));
    expect(leerStream(texto).fallo).toMatchObject({ tipo: 'error' });
  });

  it('un «result» sin is_error no es un fallo aunque el stream traiga un límite rechazado', () => {
    const texto = stream(limite(AGOTADO), resultado({ is_error: false }));
    expect(leerStream(texto).fallo).toBeUndefined();
  });
});

describe('leerStream: los demás fallos', () => {
  it('una cuenta que la organización ha cortado es un fallo de cuenta, con el texto del «result»', () => {
    const texto = 'Your organization has disabled Claude subscription access for Claude Code';
    expect(leerStream(stream(resultado({ result: texto }))).fallo).toEqual({ tipo: 'cuenta', texto });
  });

  it('un corte de red: sin texto en el «result», lo dice el «api_error» del «assistant»', () => {
    const caida = linea({ type: 'assistant', error: 'server_error', api_error: 'connection_failed' });
    expect(leerStream(stream(caida, resultado({}))).fallo).toEqual({ tipo: 'error', texto: 'connection_failed' });
  });

  it('sin texto ni «api_error», el texto del error es «is_error»', () => {
    expect(leerStream(stream(resultado({ result: '' }))).fallo).toEqual({ tipo: 'error', texto: 'is_error' });
  });
});

describe('eventoDeLaLinea y sesionDe', () => {
  it('eventoDeLaLinea lee el objeto JSON de la línea, con la hora delante o sin ella', () => {
    expect(eventoDeLaLinea('2026-12-11T02:00:00.000Z\t{"type":"system"}')).toEqual([{ type: 'system' }]);
    expect(eventoDeLaLinea('{"type":"system"}')).toEqual([{ type: 'system' }]);
  });

  it('eventoDeLaLinea no da nada para una línea sin objeto, vacía o cortada', () => {
    expect(eventoDeLaLinea('')).toEqual([]);
    expect(eventoDeLaLinea('sin json')).toEqual([]);
    expect(eventoDeLaLinea('{"type":')).toEqual([]);
  });

  it('sesionDe da el primer session_id que sea un texto', () => {
    expect(sesionDe([{ type: 'x' }, { session_id: 7 }, { session_id: 'a' }, { session_id: 'b' }])).toBe('a');
    expect(sesionDe([{ type: 'x' }])).toBeUndefined();
    expect(sesionDe([])).toBeUndefined();
  });
});
