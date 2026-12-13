import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { git } from '../../scripts/arnes/comun/git.ts';
import {
  anotarTramo,
  avisoDeRelevoPasado,
  avisoDeRelevoPendiente,
  avisoParaClaude,
  carrilesConRelevo,
  comprobarNotaDeRelevo,
  comprobarTextoDeRelevo,
  leerRegistroContexto,
  MARCA_RELEVO,
  MOTIVO_EDICION_TRAS_RELEVO,
  motivoDeRelevoIncompleto,
  puedePasarElRelevo,
  tokensDeContexto,
  tramoDeContexto,
  ultimoTramo,
} from '../../scripts/arnes/comun/relevo.ts';
import type { TramoAnotado } from '../../scripts/arnes/comun/relevo.ts';
import { directorioTemporal, escribirFicheros, repositorioConWorktree } from './temporal.ts';

/** Una línea del transcript con la respuesta de una llamada al modelo. */
function respuesta(entrada: number, cacheLeida: number, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    type: 'assistant',
    message: {
      usage: { input_tokens: entrada, cache_creation_input_tokens: 500, cache_read_input_tokens: cacheLeida },
    },
    ...extra,
  });
}

function tramo(sesion: string, valor: number): TramoAnotado {
  return { fecha: '2026-10-24T10:00:00.000Z', sesion, tokens: 145_000, tramo: valor };
}

describe('tokensDeContexto', () => {
  it('suma la entrada y la caché de la última respuesta de la conversación principal', () => {
    const transcript = [
      JSON.stringify({ type: 'user', message: { content: 'hola' } }),
      respuesta(10, 50_000),
      respuesta(20, 90_000),
      // Las respuestas de un subagente no cuentan: tienen su propio contexto.
      respuesta(30, 300_000, { isSidechain: true }),
      // Una línea cortada (el transcript se está escribiendo) se salta.
      '{"type":"assistant","message":{"usage":{"input_tok',
      '',
    ].join('\n');
    expect(tokensDeContexto(transcript)).toBe(20 + 500 + 90_000);
  });

  it('da undefined si aún no hay ninguna respuesta con su uso', () => {
    expect(tokensDeContexto('')).toBeUndefined();
    expect(tokensDeContexto(JSON.stringify({ type: 'assistant', message: { usage: {} } }))).toBeUndefined();
  });
});

describe('tramoDeContexto', () => {
  it.each([
    [144_999, 0],
    [145_000, 1],
    [164_999, 1],
    [165_000, 2],
    [210_000, 4],
  ])('%i tokens están en el tramo %i', (tokens, esperado) => {
    expect(tramoDeContexto(tokens)).toBe(esperado);
  });
});

describe('puedePasarElRelevo', () => {
  it('solo deja parar con [RELEVO] desde el umbral', () => {
    expect(puedePasarElRelevo(144_999)).toBe(false);
    expect(puedePasarElRelevo(145_000)).toBe(true);
  });
});

describe('registro de tramos', () => {
  it('guarda los tramos y devuelve el último de cada conversación', () => {
    const raiz = directorioTemporal();
    escribirFicheros(raiz, { '.claude/.vacio': '' });
    anotarTramo(raiz, tramo('a', 1));
    anotarTramo(raiz, tramo('b', 3));
    anotarTramo(raiz, tramo('a', 2));
    const registro = leerRegistroContexto(raiz);
    expect(ultimoTramo(registro, 'a')).toBe(2);
    expect(ultimoTramo(registro, 'b')).toBe(3);
    expect(ultimoTramo(registro, 'c')).toBe(0);
  });

  it('guarda el carril del tramo si lo tiene', () => {
    const raiz = directorioTemporal();
    escribirFicheros(raiz, { '.claude/.vacio': '' });
    anotarTramo(raiz, { ...tramo('a', 1), carril: 'mate-pasos' });
    anotarTramo(raiz, tramo('b', 1));
    expect(leerRegistroContexto(raiz).map(({ carril }) => carril)).toEqual(['mate-pasos', undefined]);
  });
});

describe('carrilesConRelevo', () => {
  it('encuentra los checkouts con un reports/relevo.md, en el orden dado', () => {
    const [principal, pasos, revision] = [directorioTemporal(), directorioTemporal(), directorioTemporal()];
    escribirFicheros(revision, { 'reports/relevo.md': '# Relevo\n\nFalta el paso 3.\n' });
    escribirFicheros(principal, { 'reports/relevo.md': '' });
    escribirFicheros(pasos, { 'reports/otro.md': '' });
    expect(carrilesConRelevo([principal, pasos, revision])).toEqual([principal, revision]);
  });

  it('no encuentra ninguno sin relevos', () => {
    expect(carrilesConRelevo([directorioTemporal()])).toEqual([]);
    expect(carrilesConRelevo([])).toEqual([]);
  });
});

describe('avisoDeRelevoPendiente', () => {
  it('da la ruta absoluta del relevo de cada checkout y pide borrarlo al leerlo', () => {
    const aviso = avisoDeRelevoPendiente(['/repo', '/repo-mate-pasos']);
    expect(aviso).toContain(
      `${path.join('/repo', 'reports/relevo.md')}, ${path.join('/repo-mate-pasos', 'reports/relevo.md')}.`,
    );
    expect(aviso).toMatch(/lee primero el relevo y bórralo/);
  });
});

describe('avisoParaClaude', () => {
  it('da el tamaño en miles y pide terminar con la marca', () => {
    const aviso = avisoParaClaude(151_400, '/repo');
    expect(aviso).toContain('151 k tokens (umbral: 145 k)');
    expect(aviso).toContain(MARCA_RELEVO);
  });

  it('pide rangos de líneas y las búsquedas hechas, no ficheros enteros', () => {
    const aviso = avisoParaClaude(151_400, '/repo');
    expect(aviso).toContain('rangos fichero:líneas');
    expect(aviso).toMatch(/búsquedas que ya has hecho y lo que dieron/);
  });

  it('nombra los siete apartados de la nota de relevo', () => {
    const aviso = avisoParaClaude(151_400, '/repo');
    for (const apartado of [
      'Hecho',
      'Falta',
      'Paso siguiente',
      'Leer primero',
      'Búsquedas',
      'Estado comprobado',
      'No hace falta releer',
    ]) {
      expect(aviso).toContain(`«${apartado}»`);
    }
  });

  it('pide escribir el relevo en la ruta absoluta del checkout de la conversación', () => {
    expect(avisoParaClaude(151_400, '/repo-mate-pasos')).toContain(
      `en ${path.join('/repo-mate-pasos', 'reports/relevo.md')}`,
    );
  });
});

describe('después del relevo', () => {
  it('el aviso a Claude dice que no podrá editar más', () => {
    expect(avisoParaClaude(151_400, '/repo')).toMatch(/ya no podrá editar/);
  });

  it('al editar, Claude ve que el relevo está pasado y cómo acabar', () => {
    expect(MOTIVO_EDICION_TRAS_RELEVO).toContain(MARCA_RELEVO);
    expect(MOTIVO_EDICION_TRAS_RELEVO).toContain('[DECISIÓN PENDIENTE]');
  });

  it('el aviso al dueño distingue el relevo aceptado con nota incompleta', () => {
    expect(avisoDeRelevoPasado(150_000)).not.toContain('incompleta');
    expect(avisoDeRelevoPasado(150_000, true)).toContain('nota de relevo incompleta');
  });

  it('el motivo de bloqueo nombra la ruta del relevo y cada falta', () => {
    const motivo = motivoDeRelevoIncompleto(['falta el apartado «Falta»'], '/repo-carril');
    expect(motivo).toContain(path.join('/repo-carril', 'reports/relevo.md'));
    expect(motivo).toContain('falta el apartado «Falta»');
    expect(motivo).toContain(MARCA_RELEVO);
  });
});

/** Nota de relevo completa de ejemplo; permite omitir o cambiar apartados para probar cada regla. */
function notaDeRelevo(secciones: Partial<Record<string, string | undefined>> = {}): string {
  const base: Record<string, string | undefined> = {
    Hecho: 'Implementada la comprobación.',
    Falta: 'Añadir tests del hook.',
    'Paso siguiente': 'Editar tests/arnes/hooks.test.ts.',
    'Leer primero': '- `scripts/arnes/comun/relevo.ts:130-160`',
    Búsquedas: '`git grep relevoPasado` → 3 sitios.',
    'Estado comprobado': 'Último commit `abc1234`; `make check` en verde en `abc1234`; sin PR aún.',
    'No hace falta releer': '`docs/plan.md` ya revisado.',
    ...secciones,
  };
  return Object.entries(base)
    .flatMap(([titulo, cuerpo]) => (cuerpo === undefined ? [] : [`## ${titulo}\n\n${cuerpo}`]))
    .join('\n\n');
}

describe('comprobarTextoDeRelevo', () => {
  const existe = (hash: string): boolean => hash === 'abc1234';

  it('acepta una nota completa con los siete apartados, rango fichero:líneas y commit existente', () => {
    expect(comprobarTextoDeRelevo(notaDeRelevo(), existe)).toEqual([]);
  });

  it('señala cada apartado ausente o vacío', () => {
    const sinFalta = notaDeRelevo({ Falta: undefined, 'No hace falta releer': '   ' });
    expect(comprobarTextoDeRelevo(sinFalta, existe)).toEqual([
      'falta el apartado «Falta»',
      'el apartado «No hace falta releer» está vacío',
    ]);
  });

  it('exige al menos un rango fichero:líneas en «Leer primero» y no confunde horas ni URLs', () => {
    const sinRango = notaDeRelevo({ 'Leer primero': 'Leer relevo.ts a las 02:20 o https://ejemplo.com/a:80.' });
    expect(comprobarTextoDeRelevo(sinRango, existe)).toEqual(['«Leer primero» no tiene ningún rango fichero:líneas']);
  });

  it('exige un commit en «Estado comprobado» y que exista, ignorando URLs y cifras sueltas', () => {
    expect(
      comprobarTextoDeRelevo(notaDeRelevo({ 'Estado comprobado': 'make check en verde; 1000000 tokens.' }), existe),
    ).toEqual(['«Estado comprobado» no cita ningún commit']);
    expect(comprobarTextoDeRelevo(notaDeRelevo({ 'Estado comprobado': 'Último commit deadbee.' }), existe)).toEqual([
      'el commit deadbee de «Estado comprobado» no existe',
    ]);
    expect(
      comprobarTextoDeRelevo(
        notaDeRelevo({
          'Estado comprobado': 'Commit abc1234; 1000000 tokens; CI https://github.com/a/b/actions/runs/49046806459.',
        }),
        existe,
      ),
    ).toEqual([]);
  });

  it('conserva subencabezados, bloques de código con # y títulos numerados o en negrita', () => {
    const nota = [
      '# Relevo del carril',
      '## 1. Hecho\n\n```sh\n# comentario que no corta la sección\necho ok\n```',
      '## 2. **Falta**\n\nPaso final.',
      '## Paso siguiente\n\nAbrir PR.',
      '## Leer primero\n\n### Código\n- `scripts/arnes/comun/relevo.ts:200-260`',
      '## Búsquedas\n\nNinguna.',
      '## Estado comprobado\n\n### Git\nÚltimo commit abc1234.',
      '## No hace falta releer\n\n`docs/plan.md`.',
    ].join('\n\n');
    expect(comprobarTextoDeRelevo(nota, existe)).toEqual([]);
  });
});

describe('comprobarNotaDeRelevo', () => {
  it('avisa si falta reports/relevo.md', () => {
    expect(comprobarNotaDeRelevo(directorioTemporal())).toEqual(['falta el fichero reports/relevo.md']);
  });

  it('comprueba contra git del checkout que el commit de «Estado comprobado» exista', () => {
    const { worktree } = repositorioConWorktree((carpeta) => `${path.basename(carpeta)}-relevo`);
    const head = git(worktree, ['rev-parse', '--short', 'HEAD']).salida.trim();
    escribirFicheros(worktree, {
      'reports/relevo.md': notaDeRelevo({ 'Estado comprobado': `Commit ${head}; sin PR.` }),
    });
    expect(comprobarNotaDeRelevo(worktree)).toEqual([]);

    escribirFicheros(worktree, {
      'reports/relevo.md': notaDeRelevo({ 'Estado comprobado': 'Commit deadbee; sin PR.' }),
    });
    expect(comprobarNotaDeRelevo(worktree)).toEqual(['el commit deadbee de «Estado comprobado» no existe']);
  });
});
