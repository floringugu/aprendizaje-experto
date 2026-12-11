// El servicio de usuario de systemd del orquestador, como el de la aplicación
// (~/.config/systemd/user/aprendizaje-experto.service): siempre encendido y corriendo desde la carpeta
// principal, que tiene main. «make orquestador-instalar» lo escribe y lo arranca.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

export const NOMBRE_DEL_SERVICIO = 'orquestador.service';

export interface DatosDelServicio {
  /** La carpeta principal del repositorio. */
  readonly principal: string;
  /** La ruta absoluta de node. */
  readonly node: string;
  /** El PATH del servicio: systemd no lee el del dueño, y el orquestador lanza claude, gh, git y make. */
  readonly path: string;
}

/** El texto de la unidad. Se reinicia si falla; al pararse, systemd para también las sesiones que lanzó. */
export function unidadDeSystemd({ principal, node, path: ruta }: DatosDelServicio): string {
  return [
    '[Unit]',
    'Description=Orquestador de aprendizaje-experto: lanza y reanuda los tickets listos (docs/plan.md §6)',
    'After=network-online.target',
    'Wants=network-online.target',
    '',
    '[Service]',
    'Type=simple',
    `WorkingDirectory=${principal}`,
    `Environment=PATH=${ruta}`,
    `ExecStart=${node} ${path.join(principal, 'scripts', 'arnes', 'orquestador.ts')}`,
    'Restart=on-failure',
    'RestartSec=60',
    '',
    '[Install]',
    'WantedBy=default.target',
    '',
  ].join('\n');
}

/**
 * Escribe la unidad, recarga systemd, la activa y la (re)arranca: tras actualizar main, el orquestador
 * vuelve con el código nuevo y reanuda las sesiones que systemd paró. Devuelve el código de salida.
 */
export function instalarServicio(datos: DatosDelServicio): number {
  const carpeta = path.join(homedir(), '.config', 'systemd', 'user');
  mkdirSync(carpeta, { recursive: true });
  const ruta = path.join(carpeta, NOMBRE_DEL_SERVICIO);
  writeFileSync(ruta, unidadDeSystemd(datos));
  console.log(`Escrito ${ruta}.`);
  for (const argumentos of [['daemon-reload'], ['enable', NOMBRE_DEL_SERVICIO], ['restart', NOMBRE_DEL_SERVICIO]]) {
    const resultado = spawnSync('systemctl', ['--user', ...argumentos], { stdio: 'inherit' });
    if (resultado.status !== 0) return 1;
  }
  console.log(`En marcha: systemctl --user status ${NOMBRE_DEL_SERVICIO}; su diario, make manana.`);
  return 0;
}
