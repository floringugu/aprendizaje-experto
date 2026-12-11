import { describe, expect, it } from 'vitest';
import { NOMBRE_DEL_SERVICIO, unidadDeSystemd } from '../../scripts/arnes/orquestador/servicio.ts';

const DATOS = {
  principal: '/home/dueno/aprendizaje-experto',
  node: '/usr/local/bin/node',
  path: '/usr/local/bin:/usr/bin:/bin',
};

/** Las líneas de la sección `nombre` de la unidad: las que siguen a «[nombre]» hasta la línea en blanco. */
function seccion(unidad: string, nombre: string): string[] {
  const lineas = unidad.split('\n');
  const desde = lineas.indexOf(`[${nombre}]`);
  expect(desde).toBeGreaterThanOrEqual(0);
  const resto = lineas.slice(desde + 1);
  const hasta = resto.indexOf('');
  return hasta === -1 ? resto : resto.slice(0, hasta);
}

describe('unidadDeSystemd', () => {
  const unidad = unidadDeSystemd(DATOS);

  it('el servicio se llama orquestador.service y la unidad tiene sus tres secciones', () => {
    expect(NOMBRE_DEL_SERVICIO).toBe('orquestador.service');
    expect(unidad.split('\n').filter((linea) => linea.startsWith('['))).toEqual(['[Unit]', '[Service]', '[Install]']);
    expect(unidad.endsWith('\n')).toBe(true);
  });

  it('lanza el orquestador con el node de la instalación, desde la carpeta principal', () => {
    const servicio = seccion(unidad, 'Service');
    expect(servicio).toContain('WorkingDirectory=/home/dueno/aprendizaje-experto');
    expect(servicio).toContain(
      'ExecStart=/usr/local/bin/node /home/dueno/aprendizaje-experto/scripts/arnes/orquestador.ts',
    );
  });

  it('lleva el PATH del dueño, porque systemd no lee el suyo y el orquestador lanza claude, gh, git y make', () => {
    expect(seccion(unidad, 'Service')).toContain('Environment=PATH=/usr/local/bin:/usr/bin:/bin');
  });

  it('se reinicia si falla, tras una pausa', () => {
    const servicio = seccion(unidad, 'Service');
    expect(servicio).toContain('Restart=on-failure');
    expect(servicio).toContain('RestartSec=60');
  });

  it('arranca con la sesión del usuario y espera a la red', () => {
    expect(seccion(unidad, 'Install')).toEqual(['WantedBy=default.target']);
    const dependencias = seccion(unidad, 'Unit');
    expect(dependencias).toContain('After=network-online.target');
    expect(dependencias).toContain('Wants=network-online.target');
  });

  it('la ruta del orquestador sigue la carpeta principal que se le da', () => {
    const otra = unidadDeSystemd({ ...DATOS, principal: '/srv/otra' });
    expect(otra).toContain('WorkingDirectory=/srv/otra\n');
    expect(otra).toContain('/srv/otra/scripts/arnes/orquestador.ts');
    expect(otra).not.toContain('/home/dueno');
  });
});
