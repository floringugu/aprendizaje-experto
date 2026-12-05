import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { crearLibreOfficeEnPc } from '../../../../src/infraestructura/mate/libreoffice-en-pc.ts';

// El adaptador de `LibreOffice` (PANT, «Adaptadores»; MATE-1.2): se prueba con programas de pega, scripts de `sh`
// reales que imitan a `soffice`, sin dobles de `child_process`.

let carpeta: string;

beforeEach(() => {
  carpeta = mkdtempSync(path.join(tmpdir(), 'libreoffice-prueba-'));
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(carpeta, { recursive: true, force: true });
});

const textoABytes = (texto: string) => new TextEncoder().encode(texto);
const bytesATexto = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/** Escribe un script ejecutable en `directorio` y devuelve su ruta absoluta. */
function escribirScript(directorio: string, nombre: string, lineas: readonly string[]): string {
  const ruta = path.join(directorio, nombre);
  writeFileSync(ruta, ['#!/bin/sh', ...lineas, ''].join('\n'));
  chmodSync(ruta, 0o755);
  return ruta;
}

/**
 * Lo que hace la pega cuando no le piden `--version`: apunta sus argumentos (uno por línea) en `registro`, y ejecuta
 * `despues` (por defecto, escribe el PDF `<dir>/<base sin extensión>.pdf` con `%PDF-pega` y el contenido de entrada).
 */
function cuerpoDeConversion(registro: string, despues: readonly string[]): string[] {
  return [
    'if [ "$1" = "--version" ]; then echo "LibreOffice 99.0"; exit 0; fi',
    `printf '%s\\n' "$@" > '${registro}'`,
    'salida=""',
    'anterior=""',
    'for a in "$@"; do',
    '  if [ "$anterior" = "--outdir" ]; then salida="$a"; fi',
    '  anterior="$a"',
    '  ultimo="$a"',
    'done',
    ...despues,
  ];
}

const ESCRIBIR_PDF = [
  'base=$(basename "$ultimo")',
  'base="${base%.*}"',
  `{ printf '%s' '%PDF-pega'; cat "$ultimo"; } > "$salida/$base.pdf"`,
];

interface Pega {
  readonly ejecutable: string;
  readonly registro: string;
}

/** Una pega con su fichero de registro; `despues` es lo que hace tras apuntar los argumentos. */
function crearPega(despues: readonly string[] = ESCRIBIR_PDF, nombre = 'pega.sh'): Pega {
  const registro = path.join(carpeta, `registro-${nombre}.txt`);
  const ejecutable = escribirScript(carpeta, nombre, cuerpoDeConversion(registro, despues));
  return { ejecutable, registro };
}

/** Los argumentos que recibió la pega en su última conversión. */
function argumentosRegistrados(pega: Pega): string[] {
  return readFileSync(pega.registro, 'utf8').split('\n').slice(0, -1);
}

/** La carpeta que se pasó a `--outdir`. */
function carpetaTemporal(pega: Pega): string {
  const argumentos = argumentosRegistrados(pega);
  return argumentos[argumentos.indexOf('--outdir') + 1] ?? '';
}

/** El fichero de entrada: el último argumento. */
function ficheroDeEntrada(pega: Pega): string {
  return argumentosRegistrados(pega).at(-1) ?? '';
}

/** Los nombres que empiezan por `libreoffice-` en la carpeta temporal del sistema (las del adaptador). */
function temporalesDelAdaptador(): string[] {
  return readdirSync(tmpdir())
    .filter((nombre) => nombre.startsWith('libreoffice-') && !nombre.startsWith('libreoffice-prueba-'))
    .sort();
}

describe('instalado', () => {
  it('es true si el programa sale con código 0 al pedirle la versión', async () => {
    const { ejecutable } = crearPega();
    expect(await crearLibreOfficeEnPc({ ejecutable }).instalado()).toBe(true);
  });

  it('es false si el programa sale con código 1', async () => {
    const ejecutable = escribirScript(carpeta, 'falla.sh', ['exit 1']);
    expect(await crearLibreOfficeEnPc({ ejecutable }).instalado()).toBe(false);
  });

  it('es false si el ejecutable no existe, sin rechazar', async () => {
    const ejecutable = path.join(carpeta, 'no-existe');
    expect(await crearLibreOfficeEnPc({ ejecutable }).instalado()).toBe(false);
  });

  it('por defecto busca soffice en el PATH', async () => {
    const bin = path.join(carpeta, 'bin');
    mkdirSync(bin);
    escribirScript(bin, 'soffice', ['exit 0']);
    vi.stubEnv('PATH', `${bin}${path.delimiter}${process.env['PATH'] ?? ''}`);
    expect(await crearLibreOfficeEnPc().instalado()).toBe(true);
  });

  it('por defecto da false si en el PATH no hay ningún soffice', async () => {
    const vacio = path.join(carpeta, 'vacio');
    mkdirSync(vacio);
    vi.stubEnv('PATH', vacio);
    expect(await crearLibreOfficeEnPc().instalado()).toBe(false);
  });
});

describe('convertirAPdf: lo que se lanza y lo que se devuelve', () => {
  it('devuelve los bytes del PDF que deja la pega, con el contenido que se le pasó', async () => {
    const pega = crearPega();
    const pdf = await crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf(
      'informe.pptx',
      textoABytes('contenido'),
    );
    expect(bytesATexto(pdf)).toBe('%PDF-pegacontenido');
  });

  it('conserva los bytes que no son texto', async () => {
    const pega = crearPega();
    const original = Uint8Array.from([0, 255, 10, 13, 128, 1]);
    const pdf = await crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf('a.docx', original);
    expect(Array.from(pdf.slice('%PDF-pega'.length))).toEqual(Array.from(original));
  });

  it('lanza --headless, --convert-to pdf, --outdir y un perfil propio dentro de la carpeta temporal', async () => {
    const pega = crearPega();
    await crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf('informe.pptx', textoABytes('x'));
    const argumentos = argumentosRegistrados(pega);
    const temporal = carpetaTemporal(pega);
    expect(argumentos).toContain('--headless');
    expect(argumentos[argumentos.indexOf('--convert-to') + 1]).toBe('pdf');
    expect(temporal).not.toBe('');
    expect(argumentos).toContain(`-env:UserInstallation=file://${temporal}/perfil`);
    expect(ficheroDeEntrada(pega)).toBe(path.join(temporal, 'informe.pptx'));
  });

  it('el perfil propio se codifica como una URL de fichero con tres barras', async () => {
    const pega = crearPega();
    await crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf('a.docx', textoABytes('x'));
    const perfil = argumentosRegistrados(pega).find((argumento) => argumento.startsWith('-env:UserInstallation='));
    expect(perfil).toMatch(/^-env:UserInstallation=file:\/\/\/.+\/perfil$/);
  });

  it('por defecto convierte con el soffice del PATH', async () => {
    const bin = path.join(carpeta, 'bin');
    mkdirSync(bin);
    const registro = path.join(carpeta, 'registro-soffice.txt');
    escribirScript(bin, 'soffice', cuerpoDeConversion(registro, ESCRIBIR_PDF));
    vi.stubEnv('PATH', `${bin}${path.delimiter}${process.env['PATH'] ?? ''}`);
    const pdf = await crearLibreOfficeEnPc().convertirAPdf('a.docx', textoABytes('hola'));
    expect(bytesATexto(pdf)).toBe('%PDF-pegahola');
  });
});

describe('convertirAPdf: el nombre del fichero', () => {
  const casos: [string, string, string][] = [
    ['con carpetas de subida y /', '../x/informe.pptx', 'informe.pptx'],
    ['con carpetas y \\', 'a\\b.docx', 'b.docx'],
    ['con carpetas mezcladas', '../a\\b/c.odp', 'c.odp'],
    ['absoluto', '/etc/passwd', 'passwd'],
    ['vacío', '', 'documento'],
    ['solo ..', '..', 'documento'],
    ['solo .', '.', 'documento'],
    ['que acaba en /', 'carpeta/', 'documento'],
  ];

  it.each(casos)('un nombre %s se reduce al nombre base', async (_descripcion, nombre, esperado) => {
    const pega = crearPega();
    await crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf(nombre, textoABytes('x'));
    const temporal = carpetaTemporal(pega);
    expect(ficheroDeEntrada(pega)).toBe(path.join(temporal, esperado));
  });

  it('no escribe nada fuera de la carpeta temporal aunque el nombre suba de carpeta', async () => {
    const previos = temporalesDelAdaptador();
    const dentro = path.join(carpeta, 'hijo');
    mkdirSync(dentro);
    const pega = crearPega();
    await crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf(
      `${dentro}/../../escapada.docx`,
      textoABytes('x'),
    );
    expect(existsSync(path.join(carpeta, 'escapada.docx'))).toBe(false);
    expect(existsSync(path.join(tmpdir(), 'escapada.docx'))).toBe(false);
    expect(readdirSync(dentro)).toEqual([]);
    expect(temporalesDelAdaptador()).toEqual(previos);
  });
});

describe('convertirAPdf: fallos', () => {
  it('rechaza si el programa no existe, y no deja ninguna carpeta temporal', async () => {
    const previos = temporalesDelAdaptador();
    const ejecutable = path.join(carpeta, 'no-existe');
    await expect(crearLibreOfficeEnPc({ ejecutable }).convertirAPdf('a.docx', textoABytes('x'))).rejects.toThrow(
      /lanzar LibreOffice/,
    );
    expect(temporalesDelAdaptador()).toEqual(previos);
  });

  it('rechaza si el programa sale con un código distinto de 0, y borra la carpeta temporal', async () => {
    const pega = crearPega(['exit 3']);
    await expect(
      crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf('a.docx', textoABytes('x')),
    ).rejects.toThrow(/código 3/);
    expect(existsSync(carpetaTemporal(pega))).toBe(false);
  });

  it('rechaza si el programa sale bien pero no deja ningún PDF, y borra la carpeta temporal', async () => {
    const pega = crearPega(['exit 0']);
    await expect(
      crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf('a.docx', textoABytes('x')),
    ).rejects.toThrow(/ningún PDF/);
    expect(existsSync(carpetaTemporal(pega))).toBe(false);
  });

  it('no toma por PDF el propio documento de entrada si se llama .pdf', async () => {
    const pega = crearPega(['exit 0']);
    await expect(
      crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf('ya.pdf', textoABytes('x')),
    ).rejects.toThrow(/ningún PDF/);
  });

  it('borra la carpeta temporal tras una conversión que sale bien', async () => {
    const pega = crearPega();
    await crearLibreOfficeEnPc({ ejecutable: pega.ejecutable }).convertirAPdf('a.docx', textoABytes('x'));
    expect(existsSync(carpetaTemporal(pega))).toBe(false);
  });
});

describe('convertirAPdf: el plazo', () => {
  /** Si el proceso `pid` sigue vivo (`kill` con la señal 0 solo comprueba que existe). */
  function vivo(pid: number): boolean {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  }

  const leerPid = (ruta: string) => Number(readFileSync(ruta, 'utf8').trim());

  it('rechaza al pasar el plazo y mata al programa y a su hijo, y borra la carpeta temporal', async () => {
    const pidPadre = path.join(carpeta, 'pid-padre');
    const pidHijo = path.join(carpeta, 'pid-hijo');
    const pega = crearPega([`echo $$ > '${pidPadre}'`, 'sleep 5 &', `echo $! > '${pidHijo}'`, 'sleep 5']);
    await expect(
      crearLibreOfficeEnPc({ ejecutable: pega.ejecutable, plazoMs: 1000 }).convertirAPdf('a.docx', textoABytes('x')),
    ).rejects.toThrow(/plazo/);
    const padre = leerPid(pidPadre);
    const hijo = leerPid(pidHijo);
    expect(padre).toBeGreaterThan(0);
    expect(hijo).toBeGreaterThan(0);
    // El sistema tarda un instante en retirar a los procesos muertos: se reintenta un poco.
    await vi.waitFor(
      () => {
        expect(vivo(padre)).toBe(false);
        expect(vivo(hijo)).toBe(false);
      },
      { timeout: 1500, interval: 50 },
    );
    expect(existsSync(carpetaTemporal(pega))).toBe(false);
  });
});
