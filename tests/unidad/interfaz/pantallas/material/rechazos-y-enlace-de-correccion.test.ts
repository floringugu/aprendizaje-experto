import { describe, expect, it } from 'vitest';
import {
  apuntarRechazo,
  gastarElRechazo,
} from '../../../../../src/interfaz/pantallas/material/rechazos-de-correccion.ts';
import type { CorreccionRechazada } from '../../../../../src/interfaz/pantallas/material/rechazos-de-correccion.ts';
import { enlaceDeCorregir } from '../../../../../src/interfaz/pantallas/material/vista-corregir.ts';

// El enlace al formulario de Corregir y la memoria de la última corrección rechazada de cada pieza (decisión 10 de
// `pant-pantallas-material`). La memoria es del módulo: cada prueba usa su propio dominio.

const correccion = (texto: string, control?: string): CorreccionRechazada => ({
  valores: { texto },
  rechazo: { ...(control === undefined ? {} : { control }), motivo: `Motivo de ${texto}` },
});

describe('enlaceDeCorregir', () => {
  it('es la ruta con el dominio y la pieza, sin filtro si es «pendientes»', () => {
    expect(enlaceDeCorregir('mates', 'I7', 'pendientes')).toBe('/material/corregir?dominio=mates&pieza=I7');
  });

  it.each(['sin_fuente', 'cita_no_encontrada', 'un_solo_paso'] as const)('lleva el filtro «%s» al final', (filtro) => {
    expect(enlaceDeCorregir('mates', 'I7', filtro)).toBe(`/material/corregir?dominio=mates&pieza=I7&filtro=${filtro}`);
  });

  it('escapa el dominio y la pieza con encodeURIComponent', () => {
    expect(enlaceDeCorregir('a&b', 'I 7/ñ', 'pendientes')).toBe(
      '/material/corregir?dominio=a%26b&pieza=I%207%2F%C3%B1',
    );
  });

  it('no escapa para HTML: el que la pone en un atributo lo hace', () => {
    expect(enlaceDeCorregir('mates', 'I7', 'sin_fuente')).toContain('&filtro=');
    expect(enlaceDeCorregir('mates', 'I7', 'sin_fuente')).not.toContain('&amp;');
  });
});

describe('apuntarRechazo y gastarElRechazo', () => {
  it('lo apuntado se lee una vez y después ya no está', () => {
    const rechazada = correccion('uno', 'texto');
    apuntarRechazo('rech-a', 'I7', rechazada);
    expect(gastarElRechazo('rech-a', 'I7')).toStrictEqual(rechazada);
    expect(gastarElRechazo('rech-a', 'I7')).toBeUndefined();
  });

  it('sin nada apuntado no hay nada que gastar', () => {
    expect(gastarElRechazo('rech-b', 'I7')).toBeUndefined();
  });

  it('un rechazo sin control se guarda tal cual', () => {
    const rechazada = correccion('general');
    apuntarRechazo('rech-c', 'I7', rechazada);
    const gastada = gastarElRechazo('rech-c', 'I7');
    expect(gastada).toStrictEqual(rechazada);
    expect(gastada?.rechazo).not.toHaveProperty('control');
  });

  it('apuntar otra vez la misma pieza sustituye a la anterior', () => {
    apuntarRechazo('rech-d', 'I7', correccion('primera'));
    apuntarRechazo('rech-d', 'I7', correccion('segunda'));
    expect(gastarElRechazo('rech-d', 'I7')).toStrictEqual(correccion('segunda'));
    expect(gastarElRechazo('rech-d', 'I7')).toBeUndefined();
  });

  it('cada pieza tiene el suyo: gastar uno no gasta el otro', () => {
    apuntarRechazo('rech-e', 'I7', correccion('de I7'));
    apuntarRechazo('rech-e', 'I8', correccion('de I8'));
    expect(gastarElRechazo('rech-e', 'I8')).toStrictEqual(correccion('de I8'));
    expect(gastarElRechazo('rech-e', 'I7')).toStrictEqual(correccion('de I7'));
  });

  it('el mismo id en dos dominios no se mezcla', () => {
    apuntarRechazo('rech-f1', 'I7', correccion('del primero'));
    expect(gastarElRechazo('rech-f2', 'I7')).toBeUndefined();
    expect(gastarElRechazo('rech-f1', 'I7')).toStrictEqual(correccion('del primero'));
  });

  it('dominio y pieza con guiones no se confunden aunque unidos den lo mismo', () => {
    apuntarRechazo('rech-g', 'x-y', correccion('uno'));
    apuntarRechazo('rech-g-x', 'y', correccion('dos'));
    expect(gastarElRechazo('rech-g', 'x-y')).toStrictEqual(correccion('uno'));
    expect(gastarElRechazo('rech-g-x', 'y')).toStrictEqual(correccion('dos'));
  });
});
