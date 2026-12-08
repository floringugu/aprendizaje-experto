import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';

// MATE-10.7: al abrir una pantalla del dominio, la aplicación pide a la IA el nombre y el icono de los objetivos aprobados que
// no los tienen. La IA tarda, así que la página no la espera: lo que conteste se verá en la siguiente apertura.

/**
 * Pide los nombres y los iconos del dominio (`pedirNombresEIconos`) sin esperar la respuesta ni mirarla: la página sale igual
 * con la IA lenta, sin ella o caída. Lo que no vale lo aparta la aplicación (MATE-10.10), y una promesa que se rompe se
 * traga: un fallo de la IA no tumba el servidor.
 */
export function pedirNombresAlAbrir(aplicacion: Pick<Aplicacion, 'pedirNombresEIconos'>, dominio: string): void {
  aplicacion.pedirNombresEIconos({ dominio }).catch(() => undefined);
}
