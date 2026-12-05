import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { EventoInicioSesion, PeticionDeRedaccion } from '../../../../src/aplicacion/comun/puertos.ts';
import { crearClaudeCodeEnPc, type ClaudeCodeEnPc } from '../../../../src/infraestructura/mate/claude-code-en-pc.ts';

// El adaptador de `ClaudeCode` (PANT, «Adaptadores»; MATE-8 y MATE-2): se prueba con programas de pega, scripts de
// `sh` reales que imitan a `claude`, sin dobles de `child_process`. Contra la CLI real no hay prueba: se contrasta
// a mano al cerrar el área.

let carpeta: string;

beforeEach(() => {
  carpeta = mkdtempSync(path.join(tmpdir(), 'claude-code-prueba-'));
});

afterEach(() => {
  rmSync(carpeta, { recursive: true, force: true });
});

const bytesATexto = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));
/** Una ruta dentro de la carpeta de la prueba, donde la pega deja sus registros. */
const enCarpeta = (nombre: string) => path.join(carpeta, nombre);
const leer = (nombre: string) => readFileSync(enCarpeta(nombre), 'utf8');
const argumentosRegistrados = () => leer('args.txt').split('\n').slice(0, -1);
const noExiste = () => enCarpeta('no-existe');

/**
 * Escribe una pega ejecutable. Antes de nada apunta sus argumentos (uno por línea) en `args.txt` y su directorio
 * de trabajo en `cwd.txt`; después hace lo que diga `cuerpo`.
 */
function crearPega(cuerpo: readonly string[]): string {
  const registro = [`printf '%s\\n' "$@" > '${enCarpeta('args.txt')}'`, `pwd > '${enCarpeta('cwd.txt')}'`];
  const ruta = enCarpeta('claude-pega.sh');
  writeFileSync(ruta, ['#!/bin/sh', ...registro, ...cuerpo, ''].join('\n'));
  chmodSync(ruta, 0o755);
  return ruta;
}

const PETICION_DE_PRUEBA = '# Petición de prueba\n\nRedacta piezas del documento.\n';

function crear(ejecutable: string, plazoRedaccionMs?: number): ClaudeCodeEnPc {
  writeFileSync(enCarpeta('peticion.md'), PETICION_DE_PRUEBA);
  const rutaPeticion = enCarpeta('peticion.md');
  const plazo = plazoRedaccionMs === undefined ? {} : { plazoRedaccionMs };
  return crearClaudeCodeEnPc({ rutaPeticion, ejecutable, ...plazo });
}

describe('estado', () => {
  /** Una pega que contesta con lo que haya en `respuesta.json` y sale con `codigo`. */
  const pegaDeEstado = (codigo = 0) => crearPega([`cat '${enCarpeta('respuesta.json')}'`, `exit ${String(codigo)}`]);
  const responder = (json: string) => {
    writeFileSync(enCarpeta('respuesta.json'), json);
  };

  it('lanza `auth status --json`; con loggedIn verdadero da iniciada y no devuelve la cuenta', async () => {
    responder('{"loggedIn":true,"email":"alguien@ejemplo.com"}');
    const resultado = await crear(pegaDeEstado()).estado();
    expect(argumentosRegistrados()).toEqual(['auth', 'status', '--json']);
    expect(resultado).toEqual({ iniciada: true });
    expect(Object.keys(resultado)).toEqual(['iniciada']);
  });

  it('con loggedIn falso y código de salida 1 da no iniciada, y con verdadero y código 1 da iniciada', async () => {
    responder('{"loggedIn":false}');
    expect(await crear(pegaDeEstado(1)).estado()).toEqual({ iniciada: false });
    responder('{"loggedIn":true}');
    expect(await crear(pegaDeEstado(1)).estado()).toEqual({ iniciada: true });
  });

  it.each([
    ['una salida que no es JSON', 'esto no es json'],
    ['una salida vacía', ''],
    ['un JSON sin loggedIn', '{"email":"a@b.c"}'],
    ['un loggedIn que no es booleano', '{"loggedIn":"true"}'],
    ['un JSON que no es un objeto', '[true]'],
  ])('con %s da no iniciada, sin rechazar', async (_descripcion, salida) => {
    responder(salida);
    expect(await crear(pegaDeEstado()).estado()).toEqual({ iniciada: false });
  });

  it('con el programa inexistente da no iniciada, sin rechazar', async () => {
    expect(await crear(noExiste()).estado()).toEqual({ iniciada: false });
  });

  it('haySesion empieza en false y sigue al último estado: sube con uno verdadero y baja con uno falso', async () => {
    const claude = crear(pegaDeEstado());
    expect(claude.haySesion()).toBe(false);
    responder('{"loggedIn":true}');
    await claude.estado();
    expect(claude.haySesion()).toBe(true);
    responder('{"loggedIn":false}');
    await claude.estado();
    expect(claude.haySesion()).toBe(false);
  });
});

describe('iniciarSesion', () => {
  /** Lanza el inicio de sesión con una pega, recogiendo los eventos y si había sesión al llegar `terminado`. */
  function iniciar(cuerpo: readonly string[], ejecutable = crearPega(cuerpo)) {
    const claude = crear(ejecutable);
    const eventos: EventoInicioSesion[] = [];
    const sesionAlTerminar: boolean[] = [];
    const proceso = claude.iniciarSesion((evento) => {
      eventos.push(evento);
      if (evento.tipo === 'terminado') sesionAlTerminar.push(claude.haySesion());
    });
    return { claude, eventos, sesionAlTerminar, proceso };
  }

  const terminados = (eventos: readonly EventoInicioSesion[]) => eventos.filter((e) => e.tipo === 'terminado');
  const tipos = (eventos: readonly EventoInicioSesion[]) => eventos.map((e) => e.tipo);

  async function esperarTerminado(eventos: readonly EventoInicioSesion[]): Promise<void> {
    const limite = Date.now() + 2000;
    while (terminados(eventos).length === 0 && Date.now() < limite) await esperar(20);
    // Se espera un poco más: si `terminado` llegara dos veces, se vería aquí.
    await esperar(100);
    expect(terminados(eventos)).toHaveLength(1);
  }

  it('lanza `auth login --claudeai` y da la salida de stdout y stderr como eventos `salida`, en orden', async () => {
    const { eventos } = iniciar(['echo uno', 'sleep 0.2', 'echo dos >&2', 'sleep 0.2', 'echo tres']);
    await esperarTerminado(eventos);
    expect(argumentosRegistrados()).toEqual(['auth', 'login', '--claudeai']);
    expect(eventos.flatMap((e) => (e.tipo === 'salida' ? [e.texto] : []))).toEqual(['uno\n', 'dos\n', 'tres\n']);
  });

  it('da `pide_codigo` una sola vez, aunque la salida lo pida dos veces', async () => {
    const { eventos } = iniciar(['echo "Paste code here"', 'sleep 0.2', 'echo "Paste the code"']);
    await esperarTerminado(eventos);
    expect(tipos(eventos)).toEqual(['salida', 'pide_codigo', 'salida', 'terminado']);
  });

  it('da `pide_codigo` si la frase llega partida en dos trozos, y no lo da si la salida no lo pide', async () => {
    const partida = iniciar(["printf 'Paste the co'", 'sleep 0.3', "printf 'de here: \\n'"]);
    await esperarTerminado(partida.eventos);
    expect(tipos(partida.eventos)).toEqual(['salida', 'salida', 'pide_codigo', 'terminado']);
    const sinPedir = iniciar(['echo "Abre este enlace: https://claude.ai/x"']);
    await esperarTerminado(sinPedir.eventos);
    expect(tipos(sinPedir.eventos)).toEqual(['salida', 'terminado']);
  });

  it('`enviar` escribe el código y un salto de línea en la entrada del programa', async () => {
    const { eventos, proceso } = iniciar([`head -n 1 > '${enCarpeta('stdin.txt')}'`]);
    proceso.enviar('abc');
    await esperarTerminado(eventos);
    expect(leer('stdin.txt')).toBe('abc\n');
  });

  it.each([
    [0, true],
    [1, false],
  ])(
    'al salir con %i da `terminado` con exito %s, y haySesion ya vale eso al llegar el evento',
    async (codigo, exito) => {
      const { claude, eventos, sesionAlTerminar } = iniciar([`exit ${String(codigo)}`]);
      await esperarTerminado(eventos);
      expect(terminados(eventos)).toEqual([{ tipo: 'terminado', exito }]);
      expect(sesionAlTerminar).toEqual([exito]);
      expect(claude.haySesion()).toBe(exito);
    },
  );

  it('`cortar` termina un proceso que espera, da `terminado` sin éxito, y repetirlo o enviar después no falla', async () => {
    const { eventos, proceso } = iniciar(['sleep 30']);
    await esperar(150);
    proceso.cortar();
    await esperarTerminado(eventos);
    expect(terminados(eventos)).toEqual([{ tipo: 'terminado', exito: false }]);
    expect(() => {
      proceso.cortar();
      proceso.enviar('tarde');
    }).not.toThrow();
  });

  it('con el programa inexistente da `terminado` sin éxito y no lanza, ni antes ni después, al usar el proceso', async () => {
    const { eventos, proceso } = iniciar([], noExiste());
    const usar = () => {
      proceso.enviar('abc');
      proceso.cortar();
    };
    expect(usar).not.toThrow();
    await esperarTerminado(eventos);
    expect(terminados(eventos)).toEqual([{ tipo: 'terminado', exito: false }]);
    expect(usar).not.toThrow();
  });

  it('escribir en la entrada de un programa que la cerró no lanza ninguna excepción', async () => {
    const { eventos, proceso } = iniciar(['exec 0<&-', 'sleep 0.5']);
    await esperar(150);
    expect(() => {
      proceso.enviar('abc');
      proceso.enviar('def');
    }).not.toThrow();
    await esperarTerminado(eventos);
  });
});

describe('redactor.redactar', () => {
  const SECRETO = 'SECRETO-DE-LA-SALIDA-9137';
  const DOCUMENTO_SECRETO = 'TEXTO-DEL-DOCUMENTO-4482';
  const ENTREGA = { objetivos: [{ id: 'o1' }], items: [] };
  const RESPUESTA_BUENA = JSON.stringify({ is_error: false, structured_output: ENTREGA });
  const aprobado = { objetivos: [{ id: 'obj-1', instruccion: 'Resolver sumas' }], categorias: [], tareas: [] };
  const BYTES_PDF = Uint8Array.from([37, 80, 68, 70, 0, 255, 10, 13]);
  const peticionPdf: PeticionDeRedaccion = { pdf: BYTES_PDF, documento: 'apuntes.pdf', aprobado };
  const peticionTexto: PeticionDeRedaccion = {
    texto: `Una página web. ${DOCUMENTO_SECRETO}`,
    documento: 'https://ejemplo.org/pagina',
    aprobado,
  };

  /** La pega que hace lo que Claude Code: lee la petición, mira la carpeta y entrega `salida`. */
  function pegaDeRedaccion(salida: string): string {
    return crearPega([
      `cat > '${enCarpeta('stdin.txt')}'`,
      `ls > '${enCarpeta('listado.txt')}'`,
      `cp documento.pdf '${enCarpeta('copia-pdf.bin')}' 2>/dev/null`,
      `cp documento.txt '${enCarpeta('copia-txt.bin')}' 2>/dev/null`,
      `printf '%s' '${salida}'`,
    ]);
  }

  /** Las carpetas temporales que ha creado el adaptador (no las de las pruebas). */
  const temporalesDelAdaptador = () =>
    readdirSync(tmpdir())
      .filter((nombre) => nombre.startsWith('claude-code-') && !nombre.startsWith('claude-code-prueba-'))
      .sort();

  /** El error con el que rechaza `redactar` (las pegas escriben un secreto en la salida); falla si no rechaza. */
  async function rechazo(claude: ClaudeCodeEnPc): Promise<Error> {
    const error = await claude.redactor.redactar(peticionTexto).catch((causa: unknown) => causa);
    expect(error).toBeInstanceOf(Error);
    return error as Error;
  }

  it('lanza el programa con los argumentos del contrato y un esquema con las cinco listas', async () => {
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionPdf);
    const argumentos = argumentosRegistrados();
    const despuesDe = (opcion: string) => argumentos[argumentos.indexOf(opcion) + 1];
    expect(argumentos).toContain('-p');
    expect(argumentos).toContain('--no-session-persistence');
    expect(['--tools', '--allowedTools', '--output-format'].map(despuesDe)).toEqual(['Read', 'Read', 'json']);
    const esquema = JSON.parse(despuesDe('--json-schema') ?? '') as { type: string; properties: object };
    const lista = { type: 'array', items: { type: 'object' } };
    const listas = { objetivos: lista, ejemplos_resueltos: lista, items: lista, categorias: lista, tareas: lista };
    expect(esquema).toEqual({ type: 'object', properties: listas });
  });

  it('con un PDF, devuelve el structured_output y trabaja en una carpeta temporal con `documento.pdf`, que borra', async () => {
    expect(await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionPdf)).toEqual(ENTREGA);
    const cwd = leer('cwd.txt').trim();
    expect(cwd.startsWith(tmpdir())).toBe(true);
    expect(leer('listado.txt').trim()).toBe('documento.pdf');
    expect(Array.from(readFileSync(enCarpeta('copia-pdf.bin')))).toEqual(Array.from(BYTES_PDF));
    expect(existsSync(cwd)).toBe(false);
  });

  /** El bloque JSON que sigue al texto de la petición, una línea en blanco después. */
  function bloqueDeLaEntrada(): Record<string, unknown> {
    const entrada = leer('stdin.txt');
    expect(entrada.startsWith(`${PETICION_DE_PRUEBA}\n{`)).toBe(true);
    return JSON.parse(entrada.slice(PETICION_DE_PRUEBA.length + 1)) as Record<string, unknown>;
  }

  it('la entrada es la petición, una línea en blanco y el JSON con documento, fichero y aprobado', async () => {
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionPdf);
    expect(bloqueDeLaEntrada()).toEqual({ documento: 'apuntes.pdf', fichero: 'documento.pdf', aprobado });
  });

  it('con texto escribe `documento.txt`, lo nombra en el JSON, añade reservadosDe y borra la carpeta temporal', async () => {
    const reservadosDe = { objetivo: 'obj-1', enunciados: ['¿2 + 2?'] };
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar({ ...peticionTexto, reservadosDe });
    expect(leer('listado.txt').trim()).toBe('documento.txt');
    expect(bytesATexto(readFileSync(enCarpeta('copia-txt.bin')))).toBe(peticionTexto.texto);
    const documento = peticionTexto.documento;
    expect(bloqueDeLaEntrada()).toEqual({ documento, fichero: 'documento.txt', aprobado, reservadosDe });
    expect(existsSync(leer('cwd.txt').trim())).toBe(false);
  });

  it('lee la petición en cada redacción, y deja una línea en blanco aunque no acabe en salto de línea', async () => {
    const claude = crear(pegaDeRedaccion(RESPUESTA_BUENA));
    writeFileSync(enCarpeta('peticion.md'), 'Sin salto final');
    await claude.redactor.redactar(peticionPdf);
    expect(leer('stdin.txt').startsWith('Sin salto final\n\n{')).toBe(true);
  });

  it('con la petición real de config/ la entrada empieza por su contenido', async () => {
    const real = path.resolve(import.meta.dirname, '../../../../config/peticion-ia.md');
    const claude = crearClaudeCodeEnPc({ rutaPeticion: real, ejecutable: pegaDeRedaccion(RESPUESTA_BUENA) });
    await claude.redactor.redactar(peticionPdf);
    expect(leer('stdin.txt').startsWith(readFileSync(real, 'utf8'))).toBe(true);
  });

  it('rechaza si no se puede leer el texto de la petición, y no deja carpeta temporal', async () => {
    const previos = temporalesDelAdaptador();
    const claude = crearClaudeCodeEnPc({ rutaPeticion: noExiste(), ejecutable: pegaDeRedaccion(RESPUESTA_BUENA) });
    await expect(claude.redactor.redactar(peticionPdf)).rejects.toThrow();
    expect(temporalesDelAdaptador()).toEqual(previos);
  });

  const casosDeRechazo: [string, string[], RegExp][] = [
    ['sale con un código distinto de 0', [`echo ${SECRETO} >&2`, `echo ${SECRETO}`, 'exit 3'], /código 3/],
    ['dice is_error', [`echo '{"is_error":true,"result":"${SECRETO}"}'`], /error/],
    ['no trae structured_output', [`echo '{"is_error":false,"result":"${SECRETO}"}'`], /structured_output/],
    ['trae un structured_output nulo', [`echo '{"structured_output":null}'`], /structured_output/],
    ['saca algo que no es JSON', [`echo "${SECRETO} ${DOCUMENTO_SECRETO}"`], /JSON/],
    ['saca un JSON que no es un objeto', [`echo '["${SECRETO}"]'`], /JSON/],
  ];

  it.each(casosDeRechazo)(
    'rechaza, sin la salida ni el documento en el mensaje, si %s',
    async (_caso, cuerpo, patron) => {
      const previos = temporalesDelAdaptador();
      const error = await rechazo(crear(crearPega(cuerpo)));
      expect(error.message).toMatch(patron);
      expect(error.message).not.toContain(SECRETO);
      expect(error.message).not.toContain(DOCUMENTO_SECRETO);
      expect(existsSync(leer('cwd.txt').trim())).toBe(false);
      expect(temporalesDelAdaptador()).toEqual(previos);
    },
  );

  it('rechaza, y no deja carpeta temporal, si el programa no existe', async () => {
    const previos = temporalesDelAdaptador();
    const error = await rechazo(crear(noExiste()));
    expect(error.message).toMatch(/lanzar Claude Code/);
    expect(error.message).not.toContain(DOCUMENTO_SECRETO);
    expect(temporalesDelAdaptador()).toEqual(previos);
  });

  it('al pasar el plazo corta al programa y a su hijo, rechaza y borra la carpeta temporal', async () => {
    const pids = [enCarpeta('pid-padre'), enCarpeta('pid-hijo')];
    const claude = crear(
      crearPega([`echo $$ > '${pids[0] ?? ''}'`, 'sleep 30 &', `echo $! > '${pids[1] ?? ''}'`, 'wait']),
      400,
    );
    const previos = temporalesDelAdaptador();
    expect((await rechazo(claude)).message).toMatch(/plazo/);
    const vivo = (ruta: string): boolean => {
      try {
        process.kill(Number(readFileSync(ruta, 'utf8').trim()), 0);
        return true;
      } catch {
        return false;
      }
    };
    // El sistema tarda un instante en retirar a los procesos muertos: se reintenta un poco.
    const limite = Date.now() + 1500;
    while (pids.some(vivo) && Date.now() < limite) await esperar(50);
    expect(pids.map(vivo)).toEqual([false, false]);
    expect(temporalesDelAdaptador()).toEqual(previos);
  });
});
