import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  entradaDeClaude,
  escribeLaConfiguracion,
  esEventoDeAgy,
  EVENTOS_DE_AGY,
  herramientaDeClaude,
  ordenesDeLosHooks,
} from '../../scripts/arnes/agy/traduccion.ts';
import type { Complementos } from '../../scripts/arnes/agy/traduccion.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';

// Lo grabado con agy 1.5.30 (13-12-2026): la entrada real de cada evento de hook.
const GRABADO = path.join(import.meta.dirname, 'agy-grabado');
const ENTRADAS = JSON.parse(readFileSync(path.join(GRABADO, 'entradas-de-hooks.json'), 'utf8')) as Record<
  string,
  Record<string, unknown>
>;
const AJUSTES = JSON.parse(readFileSync(path.join(RAIZ, '.claude', 'settings.json'), 'utf8')) as unknown;

function entradaGrabada(nombre: string): Record<string, unknown> {
  const entrada = ENTRADAS[nombre];
  if (entrada === undefined) throw new Error(`No hay entrada grabada «${nombre}»`);
  return entrada;
}

/** La llamada a la herramienta («toolCall») de una entrada grabada. */
function llamadaGrabada(nombre: string): unknown {
  return entradaGrabada(nombre)['toolCall'];
}

const SESION = '0f7e16a6-5080-4949-bf9f-5b271093f7b9';
const CWD = '/tmp/agy-medida/repo';
const SIN_COMPLEMENTOS: Complementos = { transcript: undefined, ultimoMensaje: undefined };

describe('los eventos de agy', () => {
  it('el adaptador atiende SessionStart, PreToolUse, PostToolUse y Stop, y no PostInvocation', () => {
    const grabados = Object.values(ENTRADAS).map((entrada) => entrada['hookEventName']);
    expect(grabados.filter(esEventoDeAgy)).toHaveLength(Object.keys(ENTRADAS).length - 1);
    expect(esEventoDeAgy('PostInvocation')).toBe(false);
    expect(EVENTOS_DE_AGY.every((evento) => grabados.includes(evento))).toBe(true);
  });

  it('un valor que no es un texto de evento no lo es', () => {
    expect(esEventoDeAgy(undefined)).toBe(false);
    expect(esEventoDeAgy('stop')).toBe(false);
  });
});

describe('herramientaDeClaude: de la llamada de agy a la herramienta de Claude Code', () => {
  it('read_file → Read con file_path', () => {
    expect(herramientaDeClaude(llamadaGrabada('PreToolUse-read_file'))).toEqual({
      nombre: 'Read',
      entrada: { file_path: `${CWD}/a.txt` },
    });
  });

  it('read_file por tramos: StartLine es el offset y EndLine, con StartLine, el límite en líneas', () => {
    const tramo = { name: 'read_file', args: { Path: '/x.md', StartLine: 10, EndLine: 20 } };
    expect(herramientaDeClaude(tramo)?.entrada).toEqual({ file_path: '/x.md', offset: 10, limit: 11 });
  });

  it('read_file solo con EndLine: lee desde la línea 1, con ese límite y sin offset', () => {
    const hastaLaCinco = { name: 'read_file', args: { Path: '/x.md', EndLine: 5 } };
    expect(herramientaDeClaude(hastaLaCinco)?.entrada).toEqual({ file_path: '/x.md', limit: 5 });
  });

  it('write_file → Write con file_path y content', () => {
    expect(herramientaDeClaude(llamadaGrabada('PreToolUse-write_file'))).toEqual({
      nombre: 'Write',
      entrada: { file_path: `${CWD}/b.txt`, content: 'adios' },
    });
  });

  it('edit_file → Edit con file_path, old_string y new_string', () => {
    expect(herramientaDeClaude(llamadaGrabada('PreToolUse-edit_file'))).toEqual({
      nombre: 'Edit',
      entrada: { file_path: `${CWD}/b.txt`, old_string: 'adios', new_string: 'chao' },
    });
  });

  it('run_command → Bash con command', () => {
    expect(herramientaDeClaude(llamadaGrabada('PreToolUse-run_command'))).toEqual({
      nombre: 'Bash',
      entrada: { command: 'ls' },
    });
  });

  it('una herramienta desconocida conserva su nombre y sus argumentos', () => {
    const desconocida = { id: 'call_1', name: 'browser_click_element', args: { Index: 3 } };
    expect(herramientaDeClaude(desconocida)).toEqual({ nombre: 'browser_click_element', entrada: { Index: 3 } });
  });

  it('sin argumentos, la entrada queda vacía', () => {
    expect(herramientaDeClaude({ name: 'list_dir' })).toEqual({ nombre: 'list_dir', entrada: {} });
  });

  it('sin «name» no hay herramienta', () => {
    expect(herramientaDeClaude({ args: { Path: '/x' } })).toBeUndefined();
    expect(herramientaDeClaude({ name: 7 })).toBeUndefined();
    expect(herramientaDeClaude(undefined)).toBeUndefined();
  });
});

describe('entradaDeClaude: de la entrada de agy a la de Claude Code', () => {
  const COMPLEMENTOS: Complementos = { transcript: '/tmp/relevo/transcript.jsonl', ultimoMensaje: 'Listo.' };

  it('PreToolUse: sesión, cwd, evento, transcript y la herramienta traducida', () => {
    const entrada = entradaDeClaude(entradaGrabada('PreToolUse-run_command'), 'PreToolUse', COMPLEMENTOS);
    expect(entrada).toEqual({
      session_id: SESION,
      cwd: CWD,
      hook_event_name: 'PreToolUse',
      transcript_path: '/tmp/relevo/transcript.jsonl',
      tool_name: 'Bash',
      tool_input: { command: 'ls' },
    });
  });

  it('PostToolUse: además, tool_response con el result de agy', () => {
    const entrada = entradaDeClaude(entradaGrabada('PostToolUse-write_file'), 'PostToolUse', COMPLEMENTOS);
    expect(entrada).toMatchObject({
      hook_event_name: 'PostToolUse',
      tool_name: 'Write',
      tool_input: { file_path: `${CWD}/b.txt`, content: 'adios' },
      tool_response: entradaGrabada('PostToolUse-write_file')['result'],
    });
  });

  it('Stop: el último mensaje y stop_hook_active (continuationActive), sin herramienta', () => {
    const entrada = entradaDeClaude(entradaGrabada('Stop'), 'Stop', COMPLEMENTOS);
    expect(entrada).toEqual({
      session_id: SESION,
      cwd: CWD,
      hook_event_name: 'Stop',
      transcript_path: '/tmp/relevo/transcript.jsonl',
      last_assistant_message: 'Listo.',
      stop_hook_active: false,
    });
    const seguida = entradaDeClaude({ ...entradaGrabada('Stop'), continuationActive: true }, 'Stop', COMPLEMENTOS);
    expect(seguida['stop_hook_active']).toBe(true);
  });

  it('SessionStart: solo lo común', () => {
    expect(entradaDeClaude(entradaGrabada('SessionStart'), 'SessionStart', COMPLEMENTOS)).toEqual({
      session_id: SESION,
      cwd: CWD,
      hook_event_name: 'SessionStart',
      transcript_path: '/tmp/relevo/transcript.jsonl',
    });
  });

  it('ConfigChange: el «source» project_settings que espera bloquear-config', () => {
    const entrada = entradaDeClaude(entradaGrabada('PreToolUse-write_file'), 'ConfigChange', COMPLEMENTOS);
    expect(entrada).toMatchObject({ hook_event_name: 'ConfigChange', source: 'project_settings' });
    expect(entrada).not.toHaveProperty('tool_name');
  });

  it('sin complementos, la entrada no trae transcript_path ni last_assistant_message', () => {
    const parada = entradaDeClaude(entradaGrabada('Stop'), 'Stop', SIN_COMPLEMENTOS);
    expect(parada).not.toHaveProperty('transcript_path');
    expect(parada).not.toHaveProperty('last_assistant_message');
    expect(parada['stop_hook_active']).toBe(false);
  });
});

describe('ordenesDeLosHooks: los hooks de .claude/settings.json que tocan', () => {
  /** El nombre de cada hook de las órdenes («node ".../hooks/<nombre>.ts"»), en orden. */
  function hooks(ordenes: readonly string[]): string[] {
    return ordenes.flatMap((orden) => /hooks\/([^/"]+)\.ts/.exec(orden)?.[1] ?? []);
  }

  it('PreToolUse + Bash: proteger-rutas y exigir-check-push, en el orden de los ajustes', () => {
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'PreToolUse', 'Bash'))).toEqual(['proteger-rutas', 'exigir-check-push']);
  });

  it('PreToolUse + Write: proteger-rutas y bloquear-tras-relevo', () => {
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'PreToolUse', 'Write'))).toEqual([
      'proteger-rutas',
      'bloquear-tras-relevo',
    ]);
  });

  it('PreToolUse + Read: solo indice-markdown', () => {
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'PreToolUse', 'Read'))).toEqual(['indice-markdown']);
  });

  it('PostToolUse + Read: solo vigilar-contexto, que es el de matcher «*»', () => {
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'PostToolUse', 'Read'))).toEqual(['vigilar-contexto']);
  });

  it('PostToolUse + Edit: formatear-y-lintear y vigilar-contexto', () => {
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'PostToolUse', 'Edit'))).toEqual([
      'formatear-y-lintear',
      'vigilar-contexto',
    ]);
  });

  it('una herramienta desconocida solo da los hooks de matcher «*»', () => {
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'PreToolUse', 'browser_click_element'))).toEqual([]);
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'PostToolUse', 'browser_click_element'))).toEqual(['vigilar-contexto']);
  });

  it('sin herramienta valen todos los hooks del evento: Stop, SessionStart y ConfigChange', () => {
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'Stop', undefined))).toEqual(['anotar-parada']);
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'SessionStart', undefined))).toEqual(['anunciar-fase']);
    expect(hooks(ordenesDeLosHooks(AJUSTES, 'ConfigChange', undefined))).toEqual(['bloquear-config']);
  });

  it('un evento sin hooks, o unos ajustes que no son los esperados, no dan órdenes', () => {
    expect(ordenesDeLosHooks(AJUSTES, 'PreCompact', undefined)).toEqual([]);
    expect(ordenesDeLosHooks({}, 'Stop', undefined)).toEqual([]);
    expect(ordenesDeLosHooks({ hooks: { Stop: 'no es una lista' } }, 'Stop', undefined)).toEqual([]);
    expect(ordenesDeLosHooks(undefined, 'Stop', undefined)).toEqual([]);
  });

  describe('los matchers, con unos ajustes propios', () => {
    const ajustes = {
      hooks: {
        PreToolUse: [
          { matcher: 'Bash', hooks: [{ type: 'command', command: 'solo-bash' }] },
          { matcher: '', hooks: [{ type: 'command', command: 'vacio' }] },
          { hooks: [{ type: 'command', command: 'sin-matcher' }, { type: 'prompt' }] },
          { matcher: '*', hooks: [{ type: 'command', command: 'todos' }] },
          {
            matcher: 'Edit|Write',
            hooks: [
              { type: 'command', command: 'uno' },
              { type: 'command', command: 'dos' },
            ],
          },
        ],
      },
    };

    it('vacío, ausente y «*» aceptan cualquiera; un nombre se compara entero', () => {
      expect(ordenesDeLosHooks(ajustes, 'PreToolUse', 'BashOutput')).toEqual(['vacio', 'sin-matcher', 'todos']);
      expect(ordenesDeLosHooks(ajustes, 'PreToolUse', 'Bash')).toEqual(['solo-bash', 'vacio', 'sin-matcher', 'todos']);
    });

    it('una lista con «|» acepta cada nombre, con todas las órdenes del grupo y sin las que no son órdenes', () => {
      expect(ordenesDeLosHooks(ajustes, 'PreToolUse', 'Write')).toEqual([
        'vacio',
        'sin-matcher',
        'todos',
        'uno',
        'dos',
      ]);
    });
  });
});

describe('escribeLaConfiguracion: ¿la llamada cambia la configuración de agy?', () => {
  const CASA = '/home/dueno';
  const lugar = { cwd: CWD, casa: CASA };

  function escribe(nombre: string, ruta: string): boolean {
    return escribeLaConfiguracion({ nombre, entrada: { file_path: ruta } }, lugar);
  }

  it('Write y Edit de .agents/hooks.json del checkout: sí, con ruta absoluta o relativa', () => {
    expect(escribe('Write', `${CWD}/.agents/hooks.json`)).toBe(true);
    expect(escribe('Edit', `${CWD}/.agents/hooks.json`)).toBe(true);
    expect(escribe('Write', '.agents/hooks.json')).toBe(true);
  });

  it.each(['.gemini/config/hooks.json', '.gemini/settings.json', '.gemini/antigravity-cli/settings.json'])(
    'Write de ~/%s: sí',
    (fichero) => {
      expect(escribe('Write', `${CASA}/${fichero}`)).toBe(true);
    },
  );

  it('otros ficheros, el .agents/hooks.json de otro sitio y las rutas que se salen con «..»: no', () => {
    expect(escribe('Write', `${CWD}/src/a.ts`)).toBe(false);
    expect(escribe('Write', `${CWD}/.agents/otro.md`)).toBe(false);
    expect(escribe('Write', '/otro/.agents/hooks.json')).toBe(false);
    expect(escribe('Write', `${CWD}/src/../../otro/.agents/hooks.json`)).toBe(false);
  });

  it('una ruta con «..» que acaba en la configuración sí cuenta', () => {
    expect(escribe('Write', `${CWD}/src/../.agents/hooks.json`)).toBe(true);
  });

  it('leerla (Read), ejecutar una orden (Bash) o una llamada sin ruta no la escriben', () => {
    expect(escribe('Read', `${CWD}/.agents/hooks.json`)).toBe(false);
    expect(escribeLaConfiguracion({ nombre: 'Bash', entrada: { command: 'cat .agents/hooks.json' } }, lugar)).toBe(
      false,
    );
    expect(escribeLaConfiguracion({ nombre: 'Write', entrada: {} }, lugar)).toBe(false);
  });
});
