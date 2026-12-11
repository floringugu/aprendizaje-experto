import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { anotarEnElDiario, carpetaDelOrquestador, leerDiario } from '../../scripts/arnes/comun/diario-noche.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

describe('el diario', () => {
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

  it('anotarEnElDiario: la preparación de una duda lleva su ticket, su stream y su cuenta, y se lee de vuelta', () => {
    const carpeta = directorioTemporal();
    anotarEnElDiario(carpeta, { tipo: 'preparacion', ticket: 'uno', stream: 'uno-duda.tsv', cuenta: '2' });
    const [anotacion, ...resto] = leerDiario(carpeta);
    expect(resto).toEqual([]);
    expect(anotacion).toMatchObject({ tipo: 'preparacion', ticket: 'uno', stream: 'uno-duda.tsv', cuenta: '2' });
    expect(Number.isNaN(Date.parse(anotacion?.fecha ?? ''))).toBe(false);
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
