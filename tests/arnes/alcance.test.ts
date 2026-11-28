import { describe, expect, it } from 'vitest';
import { RUTA_AJUSTES_LOCALES } from '../../scripts/arnes/comun/ajustes-locales.ts';
import {
  areaCumplida,
  areasCerradasEn,
  escenariosEnRojo,
  estaEnAlcance,
  leerAlcance,
  problemaDeArea,
  problemaDeAreaCerrada,
  problemaDeAreaEnFase,
  problemaDeFaseYArea,
  problemaDelAreaACerrar,
  seleccionEnAlcance,
} from '../../scripts/arnes/comun/alcance.ts';
import { directorioTemporal, escribirFicheros, ficherosDeAlcance, repositorioConCommit } from './temporal.ts';

const FEATURE = (area: string): string =>
  `# language: es\n@${area} @evidencia-2.2\nCaracterística: ${area}\n\n  @${area}-1.1 @evidencia-2.2\n  Escenario: E\n    Dado algo\n`;

function raizConAreas(
  cerradas: readonly string[],
  areasDeFeatures: readonly string[],
  enRojo: readonly string[] = [],
): string {
  const raiz = directorioTemporal();
  escribirFicheros(raiz, {
    ...ficherosDeAlcance(cerradas, enRojo),
    ...Object.fromEntries(areasDeFeatures.map((area) => [`features/${area}.feature`, FEATURE(area)])),
  });
  return raiz;
}

/** Fija el área en curso del checkout `raiz` en sus ajustes locales, como «make fase». */
function conAreaEnCurso(raiz: string, area: string): string {
  escribirFicheros(raiz, { [RUTA_AJUSTES_LOCALES]: JSON.stringify({ env: { ARNES_AREA: area } }) });
  return raiz;
}

describe('leerAlcance', () => {
  it('lee las áreas cerradas de config/cerradas/, en orden, y el área en curso de los ajustes locales', () => {
    const raiz = conAreaEnCurso(raizConAreas(['MAST', 'DIAG'], []), 'MATE');
    expect(leerAlcance(raiz)).toEqual({ cerradas: ['DIAG', 'MAST'], pendientes: [], enCurso: 'MATE' });
  });

  it('los pendientes son los escenarios en rojo de las áreas cerradas; los de las demás áreas, no', () => {
    const enRojo = ['DIAG-3.1', 'DIAG-2.4', 'MATE-1.1'];
    expect(leerAlcance(raizConAreas(['DIAG', 'MAST'], [], enRojo)).pendientes).toEqual(['DIAG-2.4', 'DIAG-3.1']);
  });

  it('sin ajustes, o con el área vacía, no hay área en curso', () => {
    expect(leerAlcance(raizConAreas(['DIAG'], [])).enCurso).toBeUndefined();
    expect(leerAlcance(conAreaEnCurso(raizConAreas(['DIAG'], []), '')).enCurso).toBeUndefined();
  });

  it('sin las carpetas no hay áreas cerradas ni pendientes', () => {
    expect(leerAlcance(directorioTemporal())).toEqual({ cerradas: [], pendientes: [], enCurso: undefined });
  });

  it('se niega a un fichero que no es un área o un escenario, y a un área en curso mal formada', () => {
    expect(() => leerAlcance(raizConAreas(['mate'], []))).toThrow(
      'config/cerradas/mate: el nombre tiene que ser un prefijo de área, p. ej. MAST.',
    );
    expect(() => leerAlcance(raizConAreas(['DIAG'], [], ['DIAG-2']))).toThrow(
      'config/en-rojo/DIAG-2: el nombre tiene que ser el ID de un escenario, p. ej. MAST-1.2.',
    );
    expect(() => leerAlcance(raizConAreas(['DIAG'], [], ['diag-2.4']))).toThrow(/config\/en-rojo\/diag-2.4/);
    expect(() => leerAlcance(conAreaEnCurso(raizConAreas([], []), 'mate'))).toThrow(/ARNES_AREA="mate"/);
  });
});

describe('areasCerradasEn', () => {
  it('lee las carpetas del commit, no las del árbol de trabajo', () => {
    const raiz = repositorioConCommit({ ...ficherosDeAlcance(['DIAG'], ['DIAG-2.4', 'MAST-1.1']), 'src/a.ts': '' });
    escribirFicheros(raiz, ficherosDeAlcance(['MAST']));
    expect(areasCerradasEn(raiz, 'HEAD')).toEqual({ cerradas: ['DIAG'], pendientes: ['DIAG-2.4'] });
  });

  it('sin las carpetas en el commit, o sin el commit, ninguna', () => {
    const raiz = repositorioConCommit({ 'src/a.ts': '' });
    expect(areasCerradasEn(raiz, 'HEAD')).toEqual({ cerradas: [], pendientes: [] });
    expect(areasCerradasEn(raiz, 'no-existe')).toEqual({ cerradas: [], pendientes: [] });
  });

  it('se niega a un fichero que no es un área', () => {
    const raiz = repositorioConCommit(ficherosDeAlcance(['Diag']));
    expect(() => areasCerradasEn(raiz, 'HEAD')).toThrow(/config\/cerradas\/Diag/);
  });
});

describe('areaCumplida', () => {
  it('un área se cumple cerrada y sin pendientes', () => {
    const alcance = { cerradas: ['DIAG', 'RECU'], pendientes: ['RECU-1.1'] };
    expect(areaCumplida(alcance, 'DIAG')).toBe(true);
    expect(areaCumplida(alcance, 'RECU')).toBe(false);
    expect(areaCumplida(alcance, 'MATE')).toBe(false);
  });
});

describe('escenariosEnRojo', () => {
  it('lista los escenarios del área que tienen su fichero en config/en-rojo/', () => {
    const raiz = raizConAreas([], [], ['DIAG-2.4', 'MAST-1.1', 'DIAG-1.3']);
    expect(escenariosEnRojo(raiz, 'DIAG')).toEqual(['DIAG-1.3', 'DIAG-2.4']);
  });

  it('sin ninguno, en un área sin cerrar no hay lista y fallan todos; en una cerrada, no falla ninguno', () => {
    const raiz = raizConAreas(['MAST'], [], ['MATE-1.1']);
    expect(escenariosEnRojo(raiz, 'DIAG')).toBeUndefined();
    expect(escenariosEnRojo(raiz, 'MAST')).toEqual([]);
    expect(escenariosEnRojo(directorioTemporal(), 'DIAG')).toBeUndefined();
  });

  it('se niega a un fichero que no es un escenario', () => {
    expect(() => escenariosEnRojo(raizConAreas([], [], ['DIAG']), 'DIAG')).toThrow(/config\/en-rojo\/DIAG:/);
  });
});

describe('seleccionEnAlcance', () => {
  const alcance = { cerradas: ['DIAG', 'MAST'], pendientes: [], enCurso: 'MATE' };

  it('la regresión comprueba solo las cerradas', () => {
    expect(seleccionEnAlcance(alcance, false)).toEqual({ areas: ['DIAG', 'MAST'], excluidos: [] });
  });

  it('con el área en curso, la suma a las cerradas', () => {
    expect(seleccionEnAlcance(alcance, true).areas).toEqual(['DIAG', 'MAST', 'MATE']);
  });

  it('no repite un área en curso que ya está cerrada, ni inventa una que no hay', () => {
    expect(seleccionEnAlcance({ ...alcance, cerradas: ['MATE'] }, true).areas).toEqual(['MATE']);
    expect(seleccionEnAlcance({ ...alcance, cerradas: ['MATE'], enCurso: undefined }, true).areas).toEqual(['MATE']);
  });

  it('deja fuera los pendientes de las cerradas, salvo los del área en curso', () => {
    const conPendientes = { cerradas: ['DIAG', 'MAST'], pendientes: ['DIAG-2.4', 'MAST-1.1'], enCurso: 'DIAG' };
    expect(seleccionEnAlcance(conPendientes, false).excluidos).toEqual(['DIAG-2.4', 'MAST-1.1']);
    expect(seleccionEnAlcance(conPendientes, true)).toEqual({ areas: ['DIAG', 'MAST'], excluidos: ['MAST-1.1'] });
  });
});

describe('estaEnAlcance', () => {
  it('un ID está en alcance si su área lo está y no está excluido', () => {
    const seleccion = { areas: ['DIAG'], excluidos: ['DIAG-2.4'] };
    expect(estaEnAlcance(seleccion, 'DIAG-1.1')).toBe(true);
    expect(estaEnAlcance(seleccion, 'DIAG')).toBe(true);
    expect(estaEnAlcance(seleccion, 'DIAG-2.4')).toBe(false);
    expect(estaEnAlcance(seleccion, 'MAST-1.1')).toBe(false);
  });
});

describe('problemaDeFaseYArea', () => {
  const raiz = raizConAreas(['DIAG'], ['DIAG', 'MATE', 'PANT']);

  it('la fase aceptacion necesita área; las otras no', () => {
    expect(problemaDeFaseYArea(raiz, 'aceptacion', undefined)).toMatch(/necesita el área/);
    expect(problemaDeFaseYArea(raiz, 'impl', undefined)).toBeUndefined();
    expect(problemaDeFaseYArea(raiz, 'specs', undefined)).toBeUndefined();
  });

  it('el área tiene que existir en features/', () => {
    expect(problemaDeFaseYArea(raiz, 'impl', 'MATE')).toBeUndefined();
    expect(problemaDeFaseYArea(raiz, 'impl', 'XXXX')).toMatch(/no existe en features\/. Hay: DIAG, MATE, PANT/);
    expect(problemaDeFaseYArea(raiz, 'impl', 'mate')).toMatch(/no es un prefijo de área/);
  });

  it('el área del arnés vale en impl sin features/, y no en specs ni aceptacion', () => {
    expect(problemaDeFaseYArea(raiz, 'impl', 'ARNES')).toBeUndefined();
    expect(problemaDeFaseYArea(raiz, 'specs', 'ARNES')).toMatch(/ARNES solo vale en la fase impl/);
    expect(problemaDeFaseYArea(raiz, 'aceptacion', 'ARNES')).toMatch(/ARNES solo vale en la fase impl/);
  });

  it('un área cerrada vale en specs, y en aceptacion o impl solo con pendientes', () => {
    expect(problemaDeFaseYArea(raiz, 'specs', 'DIAG')).toBeUndefined();
    expect(problemaDeFaseYArea(raiz, 'impl', 'DIAG')).toMatch(/ya está cerrada y no tiene pendientes/);
    const conPendientes = raizConAreas(['DIAG'], ['DIAG'], ['DIAG-1.1']);
    expect(problemaDeFaseYArea(conPendientes, 'impl', 'DIAG')).toBeUndefined();
    expect(problemaDeFaseYArea(conPendientes, 'aceptacion', 'DIAG')).toBeUndefined();
  });
});

describe('problemaDeAreaCerrada', () => {
  it('solo se queja de aceptacion o impl en un área cerrada y sin pendientes', () => {
    const alcance = { cerradas: ['DIAG', 'RECU'], pendientes: ['RECU-1.1'] };
    expect(problemaDeAreaCerrada(alcance, 'aceptacion', 'DIAG')).toBe(
      'El área DIAG ya está cerrada y no tiene pendientes (ningún DIAG-* en config/en-rojo/): para cambiarla, empieza por specs.',
    );
    expect(problemaDeAreaCerrada(alcance, 'specs', 'DIAG')).toBeUndefined();
    expect(problemaDeAreaCerrada(alcance, 'impl', 'RECU')).toBeUndefined();
    expect(problemaDeAreaCerrada(alcance, 'impl', 'MATE')).toBeUndefined();
  });
});

describe('problemaDeArea', () => {
  it('el área tiene que existir en features/, aunque esté cerrada', () => {
    const raiz = raizConAreas(['DIAG'], ['DIAG', 'MATE']);
    expect(problemaDeArea(raiz, 'DIAG')).toBeUndefined();
    expect(problemaDeArea(raiz, 'XXXX')).toMatch(/no existe en features\/. Hay: DIAG, MATE/);
    expect(problemaDeArea(raiz, 'mate')).toMatch(/no es un prefijo de área/);
  });

  it('el área del arnés no es un área de features/', () => {
    expect(problemaDeArea(raizConAreas([], ['MATE']), 'ARNES')).toMatch(/ARNES no existe en features\//);
  });
});

describe('problemaDeAreaEnFase', () => {
  const raiz = raizConAreas([], ['MATE']);

  it('un área de features/ vale en cualquier fase; las demás, en ninguna', () => {
    for (const fase of ['specs', 'aceptacion', 'impl'] as const) {
      expect(problemaDeAreaEnFase(raiz, fase, 'MATE')).toBeUndefined();
      expect(problemaDeAreaEnFase(raiz, fase, 'XXXX')).toMatch(/XXXX no existe en features\//);
    }
  });

  it('el área del arnés solo vale en impl', () => {
    expect(problemaDeAreaEnFase(raiz, 'impl', 'ARNES')).toBeUndefined();
    expect(problemaDeAreaEnFase(raiz, 'specs', 'ARNES')).toBe(
      'El área ARNES solo vale en la fase impl: specs necesita un área con escenarios en features/.',
    );
    expect(problemaDeAreaEnFase(raiz, 'aceptacion', 'ARNES')).toMatch(/aceptacion necesita un área con escenarios/);
  });
});

describe('problemaDelAreaACerrar', () => {
  it('sin A, da el uso', () => {
    expect(problemaDelAreaACerrar(directorioTemporal(), '')).toBe('Uso: make cerrar-area A=<ÁREA>');
  });

  it('sin área en curso, dice cómo fijarla', () => {
    expect(problemaDelAreaACerrar(directorioTemporal(), 'MATE')).toMatch(/no tiene área en curso.*F=impl A=MATE/);
  });

  it('con otra área en curso, dice cuál es', () => {
    expect(problemaDelAreaACerrar(conAreaEnCurso(directorioTemporal(), 'PANT'), 'MATE')).toBe(
      'El área en curso de este checkout es PANT, no MATE.',
    );
  });

  it('se puede cerrar el área en curso del checkout', () => {
    expect(problemaDelAreaACerrar(conAreaEnCurso(directorioTemporal(), 'MATE'), 'MATE')).toBeUndefined();
  });
});
