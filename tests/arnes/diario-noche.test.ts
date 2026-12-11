import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  anotarEnElDiario,
  carpetaDelOrquestador,
  leerDiario,
  textoDeLaManana,
  ultimaNoche,
} from '../../scripts/arnes/comun/diario-noche.ts';
import type { Anotacion } from '../../scripts/arnes/comun/diario-noche.ts';
import type { Accion } from '../../scripts/arnes/orquestador/reglas-de-parada.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

/** Una anotación de sesión: de Sonnet con la cuenta «1» salvo que se diga otra cosa. */
function sesion(
  fecha: string,
  ticket: string,
  cambios: { stream?: string; modelo?: string; cuenta?: string } = {},
): Anotacion {
  const { stream = `${ticket}.tsv`, modelo = 'sonnet', cuenta = '1' } = cambios;
  return { fecha, tipo: 'sesion', ticket, stream, reanudada: false, modelo, cuenta };
}

function decision(fecha: string, ticket: string, accion: Accion): Anotacion {
  return { fecha, tipo: 'decision', ticket, accion };
}

describe('el diario y el resumen de la mañana', () => {
  const noche: Anotacion[] = [
    { fecha: '2026-11-14T01:00:00', tipo: 'inicio' },
    decision('2026-11-14T01:01:00', 'viejo', { tipo: 'hecho', pr: 1 }),
    { fecha: '2026-11-15T00:30:00', tipo: 'inicio' },
    sesion('2026-11-15T00:31:00', 'uno'),
    decision('2026-11-15T00:50:00', 'uno', { tipo: 'sesion-nueva' }),
    sesion('2026-11-15T00:51:00', 'uno', { stream: 'uno-2.tsv', modelo: 'opus', cuenta: '2' }),
    decision('2026-11-15T01:10:00', 'uno', { tipo: 'hecho', pr: 50 }),
    sesion('2026-11-15T01:11:00', 'dos'),
    decision('2026-11-15T01:30:00', 'dos', { tipo: 'cola', motivo: 'paró con una decisión pendiente' }),
    sesion('2026-11-15T01:31:00', 'tres'),
  ];

  it('ultimaNoche: los tickets desde el último inicio, con sus sesiones y su última decisión', () => {
    expect(ultimaNoche([])).toBeUndefined();
    expect(ultimaNoche(noche)).toEqual({
      inicio: '2026-11-15T00:30:00',
      fin: undefined,
      tickets: [
        { ticket: 'uno', sesiones: 2, accion: { tipo: 'hecho', pr: 50 }, avisos: [] },
        { ticket: 'dos', sesiones: 1, accion: { tipo: 'cola', motivo: 'paró con una decisión pendiente' }, avisos: [] },
        { ticket: 'tres', sesiones: 1, accion: undefined, avisos: [] },
      ],
    });
  });

  it('ultimaNoche: sin ningún inicio no hay noche, aunque haya otras anotaciones', () => {
    expect(ultimaNoche(noche.slice(1, 2))).toBeUndefined();
  });

  it('ultimaNoche: el fin es el último de la noche, y el de la noche anterior no cuenta', () => {
    const anterior: Anotacion = { fecha: '2026-11-14T05:00:00', tipo: 'fin', motivo: 'la de ayer' };
    const primero: Anotacion = { fecha: '2026-11-15T01:35:00', tipo: 'fin', motivo: 'batería' };
    const ultimo: Anotacion = { fecha: '2026-11-15T01:40:00', tipo: 'fin', motivo: 'no quedan tickets' };
    expect(ultimaNoche([anterior, ...noche.slice(2), primero, ultimo])?.fin).toEqual({
      fecha: ultimo.fecha,
      motivo: 'no quedan tickets',
    });
    expect(ultimaNoche([anterior, ...noche.slice(2)])?.fin).toBeUndefined();
  });

  it('ultimaNoche: una sesión posterior a la decisión deja el ticket sin acción, y un aviso no la borra', () => {
    const aviso: Anotacion = { fecha: '2026-11-15T00:51:30', tipo: 'aviso', ticket: 'uno', texto: 'ojo' };
    const reanudada = ultimaNoche(noche.slice(2, 6));
    expect(reanudada?.tickets).toEqual([{ ticket: 'uno', sesiones: 2, accion: undefined, avisos: [] }]);
    const conAviso = ultimaNoche([...noche.slice(2, 5), aviso]);
    expect(conAviso?.tickets).toEqual([
      { ticket: 'uno', sesiones: 1, accion: { tipo: 'sesion-nueva' }, avisos: ['ojo'] },
    ]);
  });

  it('textoDeLaManana: lo fusionado y la cola, con el motivo y el estado de ahora del PR', () => {
    const fin: Anotacion = {
      fecha: '2026-11-15T01:40:00',
      tipo: 'fin',
      motivo: 'no quedan tickets listos',
    };
    const aviso: Anotacion = {
      fecha: '2026-11-15T01:10:30',
      tipo: 'aviso',
      ticket: 'uno',
      texto: 'El carril no se ha retirado.',
    };
    const resumen = ultimaNoche([...noche.slice(0, 7), aviso, ...noche.slice(7), fin]);
    if (resumen === undefined) throw new Error('falta la noche');
    const texto = textoDeLaManana(resumen, (ticket) => (ticket === 'dos' ? 'PR #51 abierto' : ''));
    expect(texto).toContain('se paró a las 01:40: no quedan tickets listos.');
    expect(texto).toContain('Fusionado (1):\n  uno: PR #50 fusionado (2 sesiones). El carril no se ha retirado.');
    expect(texto).toContain(
      'Cola del dueño y en marcha (2):\n  dos: paró con una decisión pendiente (1 sesión). Ahora: PR #51 abierto.',
    );
    expect(texto).toContain('  tres: con su sesión en marcha o cortada a medias (1 sesión).');
  });

  it('textoDeLaManana: la cabecera dice desde cuándo está en marcha y si sigue así', () => {
    const resumen = ultimaNoche(noche);
    if (resumen === undefined) throw new Error('falta la noche');
    const [cabecera] = textoDeLaManana(resumen, () => '').split('\n');
    expect(cabecera).toBe(
      `Orquestador en marcha desde el ${new Date(resumen.inicio).toLocaleDateString('es-ES')} a las 00:30; sigue en marcha.`,
    );
  });

  it('textoDeLaManana: una sesión que se paró a medias o una cuenta caída dicen qué pasó', () => {
    const paradas: Anotacion[] = [
      { fecha: '2026-11-15T00:30:00', tipo: 'inicio' },
      sesion('2026-11-15T00:31:00', 'medio'),
      decision('2026-11-15T00:32:00', 'medio', { tipo: 'reanudar', frase: 'sigue' }),
      sesion('2026-11-15T00:33:00', 'caida'),
      decision('2026-11-15T00:34:00', 'caida', { tipo: 'cuenta-caida', motivo: 'la cuenta 1 falla' }),
    ];
    const resumen = ultimaNoche(paradas);
    if (resumen === undefined) throw new Error('falta la noche');
    const texto = textoDeLaManana(resumen, () => '');
    expect(texto).toContain('Fusionado (0):\n\nCola del dueño y en marcha (2):');
    expect(texto).toContain('  medio: quedó a medias (reanudar) (1 sesión).');
    expect(texto).toContain('  caida: la cuenta 1 falla (1 sesión).');
  });

  it('anotarEnElDiario y leerDiario: una línea por suceso, con su fecha; las líneas que no son anotaciones se saltan', () => {
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, { 'diario.jsonl': 'basura\n{"otra":"cosa"}\n' });
    anotarEnElDiario(carpeta, { tipo: 'fin', motivo: 'prueba' });
    const [anotacion, ...resto] = leerDiario(carpeta);
    expect(resto).toEqual([]);
    expect(anotacion).toMatchObject({ tipo: 'fin', motivo: 'prueba' });
    expect(Number.isNaN(Date.parse(anotacion?.fecha ?? ''))).toBe(false);
  });

  it('anotarEnElDiario: la sesión lleva su stream, su modelo y su cuenta, y el diario vive en la carpeta dada', () => {
    const carpeta = directorioTemporal();
    anotarEnElDiario(carpeta, { tipo: 'inicio' });
    anotarEnElDiario(carpeta, {
      tipo: 'sesion',
      ticket: 'uno',
      stream: 'uno.tsv',
      reanudada: true,
      modelo: 'opus',
      cuenta: '2',
    });
    expect(leerDiario(carpeta).map(({ tipo }) => tipo)).toEqual(['inicio', 'sesion']);
    expect(leerDiario(carpeta)[1]).toMatchObject({ ticket: 'uno', reanudada: true, modelo: 'opus', cuenta: '2' });
    expect(leerDiario(path.join(carpeta, 'otra'))).toEqual([]);
  });
});

describe('carpetaDelOrquestador', () => {
  it('es «orquestador» dentro de $XDG_STATE_HOME', () => {
    expect(carpetaDelOrquestador({ XDG_STATE_HOME: '/estado' })).toBe('/estado/orquestador');
  });

  it('sin $XDG_STATE_HOME, o vacía, es ~/.local/state/orquestador', () => {
    const porDefecto = carpetaDelOrquestador({});
    expect(porDefecto.endsWith(path.join('.local', 'state', 'orquestador'))).toBe(true);
    expect(carpetaDelOrquestador({ XDG_STATE_HOME: '' })).toBe(porDefecto);
  });
});
