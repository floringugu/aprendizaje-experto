import type { AvisoProgramado, Notificaciones, PermisoDeAvisos } from '../../../src/aplicacion/movil/movil.ts';

/** Los avisos del sistema del móvil: el permiso que da el sistema y lo que hay programado (MOVI-6 a MOVI-8). */
export class NotificacionesDePrueba implements Notificaciones {
  /** Lo que contesta el sistema al pedirle el permiso. */
  permiso: PermisoDeAvisos = 'concedido';
  permisosPedidos = 0;
  programados: readonly AvisoProgramado[] = [];

  pedirPermiso(): Promise<PermisoDeAvisos> {
    this.permisosPedidos += 1;
    return Promise.resolve(this.permiso);
  }

  reemplazarAvisos(avisos: readonly AvisoProgramado[]): void {
    this.programados = avisos;
  }

  /** Los programados para un día (`AAAA-MM-DD`). */
  del(dia: string, de?: AvisoProgramado['de']): readonly AvisoProgramado[] {
    return this.programados.filter((aviso) => aviso.cuando.startsWith(dia) && (de === undefined || aviso.de === de));
  }
}
